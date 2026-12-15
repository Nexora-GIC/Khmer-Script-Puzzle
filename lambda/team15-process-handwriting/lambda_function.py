"""Validate and route NEXORA handwriting samples uploaded to S3.

Expected JSON is the value of the API's `slots[].strokes` field:
[[[x, y, ms], ...], ...]. Coordinates follow engine/api/engine.yaml: x/y are 0..1.
Configure the S3 trigger for ObjectCreated:* under incoming/ only.

This function validates and organizes samples. Khmer handwriting recognition
continues to run in the Go engine; this Lambda does not classify handwriting.
"""

import json
import math
import urllib.parse

import boto3
from botocore.exceptions import ClientError


s3 = boto3.client("s3")
INPUT_PREFIX = "incoming/"
VALID_PREFIX = "processed/"
INVALID_PREFIX = "rejected/"
MAX_BYTES = 256 * 1024
MAX_POINTS = 10_000


def _missing_object(error):
    code = error.response.get("Error", {}).get("Code")
    return code in {"404", "NoSuchKey", "NotFound"}


def _validate_sample(payload):
    """Return stroke and point counts, or raise ValueError for invalid JSON data."""
    # The uploaded JSON is the serialized `slots[].strokes` value itself.
    if not isinstance(payload, list) or not payload:
        raise ValueError("invalid_strokes")

    point_count = 0
    previous_ms = -1
    for stroke in payload:
        if not isinstance(stroke, list) or not stroke:
            raise ValueError("invalid_stroke")
        for point in stroke:
            if not isinstance(point, list) or len(point) != 3:
                raise ValueError("invalid_point")
            x, y, elapsed_ms = point
            values = (x, y, elapsed_ms)
            if any(isinstance(value, bool) or not isinstance(value, (int, float)) for value in values):
                raise ValueError("non_numeric_point")
            if any(isinstance(value, float) and not math.isfinite(value) for value in values):
                raise ValueError("non_finite_point")
            if not 0 <= x <= 1 or not 0 <= y <= 1 or elapsed_ms < 0:
                raise ValueError("point_out_of_range")
            if elapsed_ms < previous_ms:
                raise ValueError("time_out_of_order")
            previous_ms = elapsed_ms
            point_count += 1
            if point_count > MAX_POINTS:
                raise ValueError("too_many_points")

    return len(payload), point_count


def _move_object(bucket, source_key, destination_key):
    """Copy first, then delete; a retry can safely repeat the deterministic copy."""
    s3.copy_object(
        Bucket=bucket,
        Key=destination_key,
        CopySource={"Bucket": bucket, "Key": source_key},
    )
    s3.delete_object(Bucket=bucket, Key=source_key)


def lambda_handler(event, context):
    """Validate S3 ObjectCreated records and move each JSON file to its result prefix."""
    for record in event.get("Records", []):
        event_name = record.get("eventName", "")
        if not event_name.startswith("ObjectCreated:"):
            continue

        bucket = record["s3"]["bucket"]["name"]
        key = urllib.parse.unquote_plus(record["s3"]["object"]["key"])
        if not key.startswith(INPUT_PREFIX):
            continue

        relative_key = key[len(INPUT_PREFIX):]
        if not relative_key:
            destination_key = INVALID_PREFIX + "_empty-key"
            _move_object(bucket, key, destination_key)
            print(f"rejected empty input key -> {destination_key}")
            continue

        try:
            head = s3.head_object(Bucket=bucket, Key=key)
        except ClientError as error:
            if _missing_object(error):
                # A duplicate S3 notification can arrive after an earlier run moved the object.
                print(f"already handled {relative_key}")
                continue
            raise

        invalid_reason = None
        sample_info = None
        size = head.get("ContentLength", 0)
        if not relative_key.lower().endswith(".json"):
            invalid_reason = "unsupported_file_type"
        elif size > MAX_BYTES:
            invalid_reason = "file_too_large"
        else:
            try:
                response = s3.get_object(Bucket=bucket, Key=key)
                body = response["Body"].read(MAX_BYTES + 1)
                if len(body) > MAX_BYTES:
                    invalid_reason = "file_too_large"
                else:
                    payload = json.loads(body)
                    sample_info = _validate_sample(payload)
            except (UnicodeDecodeError, json.JSONDecodeError, RecursionError):
                invalid_reason = "invalid_json"
            except ValueError as error:
                invalid_reason = str(error)

        if invalid_reason:
            destination_key = INVALID_PREFIX + relative_key
            _move_object(bucket, key, destination_key)
            print(f"rejected {relative_key} ({size} bytes): {invalid_reason} -> {destination_key}")
        else:
            destination_key = VALID_PREFIX + relative_key
            _move_object(bucket, key, destination_key)
            stroke_count, point_count = sample_info
            print(
                f"accepted {relative_key} ({size} bytes, {stroke_count} strokes, "
                f"{point_count} points) -> {destination_key}"
            )

    return {"statusCode": 200}
