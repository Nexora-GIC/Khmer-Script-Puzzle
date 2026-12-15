# Lambda Plan

- **Team:** Team 15
- **Project name:** NEXORA - Khmer Script Puzzle
- **Team repository URL:** https://github.com/Nexora-GIC/Khmer-Script-Puzzle
- **Lab session date:** [Enter date]
- **Members present:** [Enter names from attendance]
- **Report written by:** MA SOVITCHEA

## 1. Our app and where Lambda fits

Our project is a Khmer learning game for Grade 1-2 pupils. Children learn Khmer by building words, tracing letters and practicing handwriting. We plan to use Lambda to check and organize uploaded handwriting samples in the background while children continue playing the game.

## 2. Event inventory

| # | When an event happens | Event source | Function name | What the function does | Result goes to | Now / Later |
|---|---|---|---|---|---|---|
| 1 | A handwriting sample is uploaded (C10, T3) | S3 bucket `team15-samples-<Account ID>`, `ObjectCreated:*`, prefix `incoming/` | `team15-process-handwriting` | Checks the stroke JSON and sorts valid and invalid samples | S3 `processed/` or `rejected/` | Now |
| 2 | A teacher updates parent consent (T3) | EventBridge `nexora.consent.updated` (not implemented) | `team15-record-consent-change` | Saves a record of the change | Audit storage | Later |
| 3 | A child completes an answer (C5, C8) | EventBridge `nexora.attempt.saved` (not implemented) | `team15-refresh-progress` | Updates the child's learning progress summary | Progress storage | Later |
| 4 | It is time for the weekly parent report (P2) | EventBridge Scheduler weekly schedule (not configured) | `team15-build-parent-summary` | Creates a weekly progress summary | Report storage | Later |

## 3. The first function we will build

| Item | Our answer |
|---|---|
| Function name | `team15-process-handwriting` |
| User story it serves | C10: A child writes each piece of a word without an outline to show they can write it. T3 requires parent consent before collecting a child's sample. |
| Trigger | Bucket: `team15-samples-<Account ID>`; event: `ObjectCreated:*`; prefix: `incoming/`; no suffix filter |
| What it reads from the event | The event name, bucket name and URL-encoded object key; it reads the sample body from S3. |
| What it does, step by step | 1. Decode the key and check the `incoming/` prefix. 2. Read at most 256 KiB. 3. Validate the JSON stroke array against the API format: points are `[x, y, ms]`, x/y are 0 to 1, with a maximum of 10,000 points. 4. Copy valid files to `processed/` and invalid files to `rejected/`. 5. Delete the input after a successful copy and log the result. |
| What it writes, and where | The original JSON is copied unchanged to `processed/<relative-key>` or `rejected/<relative-key>` in the same bucket. |
| Runtime | Python 3.12 |
| Handler | `lambda_function.lambda_handler` |
| Execution role | `LabRole`; S3 read access to `incoming/`, write access to `processed/` and `rejected/`, delete access to `incoming/`, and CloudWatch Logs access. |
| Memory and timeout | 128 MB and 10 seconds should be enough for small JSON files and standard-library validation. |
| Resource tag | `Project=team15` |
| What it writes to CloudWatch Logs | For example: `accepted sample-001.json (842 bytes, 2 strokes, 18 points) -> processed/sample-001.json`. Use anonymous sample keys; do not log child names or stroke contents. |
| What happens if it fails | Invalid files are moved to `rejected/`. Transient S3 errors are raised so Lambda can retry. If a duplicate event arrives after the source has moved, the function skips it. |

### Loop check

- Does it write into the bucket that triggers it? Yes.
- The S3 notification watches only `incoming/`. Output goes to `processed/` or `rejected/`, so it cannot trigger the function again.

## 4. Event flow

![Event flow for the first function](images/01-event-flow.png)

The API-to-S3 upload path is planned but not implemented; `api/src/samples/samples.module.ts` is currently empty. For a lab prototype, upload a consent-safe, anonymous sample directly to S3. The Go engine continues to perform handwriting recognition; this Lambda only validates and organizes files.

## 5. Test plan

| # | What we do | What we expect to see |
|---|---|---|
| 1 | Upload a valid JSON sample to `incoming/` | The file moves to `processed/` and an accepted log line appears. |
| 2 | Upload malformed JSON to `incoming/` | The file moves to `rejected/` and the log reports invalid JSON. |
| 3 | Upload a non-JSON file to `incoming/` | The file moves to `rejected/`. |
| 4 | Upload a file outside `incoming/` | The S3 prefix filter does not invoke Lambda. |
| 5 | Repeat an event after its source has moved | Lambda skips the missing source; it does not create another result. |

## 6. Evidence

Local syntax and mocked-S3 checks passed. No AWS deployment or AWS test has been performed, so there are no AWS screenshots or CloudWatch evidence yet.

## 7. Who did what

| Member | Part of the work today |
|---|---|
| MA SOVITCHEA | Project manager and assignment submitter; responsible for final review and submission. |
| ENG MENGHEANG | No task delegated for this individual assignment preparation. |
| MAI HONGLENG | No task delegated for this individual assignment preparation. |
| MANY VINATO | No task delegated for this individual assignment preparation. |
| SRENG PANHA | No task delegated for this individual assignment preparation. |

## 8. Questions

1. Lambda is suitable because sample checking happens after upload and does not need to delay the child's game. The API and Go engine remain responsible for interactive play and handwriting recognition.
2. The consent-change event is marked Later because the current API does not publish an EventBridge event. The event publisher and audit destination still need to be designed.
3. Lambda can process concurrent uploads within the account's concurrency limits. An EC2 server would need to queue the work and provide enough worker capacity while continuing to serve the game API.
