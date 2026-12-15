# Lambda Plan

- **Team:** Team 15
- **Project name:** NEXORA - Khmer Script Puzzle
- **Team repository URL:** https://github.com/Nexora-GIC/Khmer-Script-Puzzle
- **Lab session date:** 2026-12-15
- **Members present:** MA SOVITCHEA, ENG MENGHEANG, MAI HONGLENG, MANY VINATO, SRENG PANHA
- **Report written by:** MA SOVITCHEA, MANY VINATO

## 1. Our app and where Lambda fits

Our project is a Khmer learning game for Grade 1-2 pupils. Children learn Khmer by building words, tracing letters and practicing handwriting. To train and test the handwriting model behind Write mode, we will collect handwriting samples (from the team, and from children only with parent consent). We plan to use Lambda to check and sort each uploaded sample in the background, so nobody waits for it and the api only has to save the file.

## 2. Event inventory

| # | When an event happens | Event source | Function name | What the function does | Result goes to | Now / Later |
|---|---|---|---|---|---|---|
| 1 | A handwriting sample is uploaded (C10) | S3 bucket `team15-samples-<Account ID>`, `ObjectCreated:*`, prefix `incoming/` | `team15-process-handwriting` | Checks the sample (piece, writer code, strokes) and sorts valid and invalid samples | S3 `processed/` or `rejected/` | Now |
| 2 | A teacher updates parent consent (T3) | EventBridge `nexora.consent.updated` (not implemented) | `team15-record-consent-change` | Saves who changed the consent flag and when (the api keeps only the current value and its date) | S3 `audit/`, one file per change | Later |
| 3 | A picture or audio file for a word is uploaded (C2) | S3 bucket `team15-content-<Account ID>`, `ObjectCreated:*`, prefix `incoming/` | `team15-check-media` | Checks the file type and size and moves it to the right folder | S3 `pictures/`, `audio/` or `rejected/` | Now |
| 4 | It is time for the weekly parent report (P2) | EventBridge Scheduler weekly schedule (not configured) | `team15-build-parent-summary` | Builds each child's weekly summary ahead of time (in our design the api builds the report when the parent opens it) | S3 `reports/` | Later |

Now = starts from an S3 event, so we can build it with what the course has covered; Later = needs something not covered yet. Nothing in this plan is deployed on AWS yet.

## 3. The first function we will build

This is the design. The function code is drafted in `lambda/team15-process-handwriting/lambda_function.py` but not deployed.

| Item | Our answer |
|---|---|
| Function name | `team15-process-handwriting` |
| User story it serves | C10: a child writes each piece of a word without an outline (Write mode). The samples train and test the handwriting model that judges Write mode. Parent consent (T3) is checked by the api before a child's sample is uploaded, not by this function. |
| Trigger | Bucket: `team15-samples-<Account ID>`; event: `ObjectCreated:*`; prefix: `incoming/`; no suffix filter |
| What it reads from the event | The event name, bucket name and URL-encoded object key; it reads the sample body from S3. |
| What it does, step by step | 1. Decode the key and check the `incoming/` prefix; skip a folder (key ending in `/`) or a file that is already gone (the event came twice). 2. Reject files that are not `.json` or are larger than 256 KiB. 3. Validate the sample `{"piece": "ក", "writer": "w1", "strokes": [...]}`: `piece` is a known letter piece (same list as the engine), `writer` is an anonymous code (`w1`, `w2`, …), never a name, and `strokes` follow the API's stroke format: points are `[x, y, ms]`, x and y from 0 to 1, ms never going back; plus our own limit of 10,000 points. 4. Copy valid files to `processed/` and invalid files to `rejected/`. 5. Delete the input after a successful copy and log the result. |
| What it writes, and where | The original JSON is copied unchanged to `processed/<relative-key>` or `rejected/<relative-key>` in the same bucket. |
| Runtime | Python 3.12 |
| Handler | `lambda_function.lambda_handler` |
| Execution role | `LabRole` (the Learner Lab's pre-made role; we cannot create or narrow roles). It allows what the function will need: read and delete in `incoming/`, write to `processed/` and `rejected/`, and CloudWatch Logs. |
| Memory and timeout | 128 MB and 10 seconds should be enough for small JSON files and standard-library validation. |
| Resource tag | `Project=team15` |
| What it writes to CloudWatch Logs | For example: `accepted sample-001.json (842 bytes, piece ក, writer w1, 2 strokes, 18 points) -> processed/sample-001.json`. Use anonymous sample keys; do not log child names or stroke contents. |
| What happens if it fails | Invalid files are moved to `rejected/`. Transient S3 errors are raised so Lambda retries the run (twice); if every try fails, the file stays in `incoming/` and can be re-run. If a duplicate event arrives after the source has moved, the function skips it. |

### Loop check

- Does it write into the bucket that triggers it? Yes.
- The S3 notification watches only `incoming/`. Output goes to `processed/` or `rejected/`, so it cannot trigger the function again.

## 4. Event flow

![Event flow for the first function](images/01-event-flow.png)

The API-to-S3 upload path is planned but not implemented; `api/src/samples/samples.module.ts` is currently empty. When we build the prototype, a team member will upload an anonymous sample directly to S3. Handwriting recognition stays in the Go engine (our design); this Lambda will only check and sort files.

## 5. Test plan

| # | What we do | What we expect to see |
|---|---|---|
| 1 | Upload a valid JSON sample to `incoming/` | The file moves to `processed/` and an accepted log line appears. |
| 2 | Upload malformed JSON to `incoming/` | The file moves to `rejected/` and the log reports invalid JSON. |
| 3 | Upload a non-JSON file to `incoming/` | The file moves to `rejected/`. |
| 4 | Upload a file outside `incoming/` | The S3 prefix filter does not invoke Lambda. |
| 5 | Send the same event again from the Lambda console's Test tab, after the file has moved | Lambda skips the missing source; it does not create another result. |
| 6 | Upload valid JSON with a point at x = 1.5 | The file moves to `rejected/` and the log says `point_out_of_range`. |
| 7 | Upload a `.json` file larger than 256 KiB | The file moves to `rejected/` and the log says `file_too_large`. |
| 8 | Upload a sample with an unknown `piece` or a name as `writer` | The file moves to `rejected/` and the log says `unknown_piece` or `invalid_writer`. |

## 6. Evidence

Nothing built on AWS yet: the function code is only a draft and has not been deployed or tested on AWS, so there are no screenshots.

## 7. Who did what

| Member | Part of the work today |
|---|---|
| MA SOVITCHEA | Led the event hunt; wrote the first draft of the report and of the function code (not deployed); final review and submission. |
| ENG MENGHEANG | Event hunt on the child stories; planned how the Collect screen will send a sample (piece, writer code, strokes). |
| MAI HONGLENG | Event hunt on the teacher and parent stories; planned events 2–4 (consent record, picture and audio upload, weekly report). |
| MANY VINATO | Checked the plan against the api and engine design; revised the draft function code (piece and writer checks, not deployed); drew the planned event flow; co-wrote the report. |
| SRENG PANHA | Planned the api side: how `POST /samples` will upload to S3 after the consent check; wrote the test plan. |

## 8. Questions

1. Checking a sample happens after it is saved, and nobody waits for the result, so it does not belong in the api's request. On EC2 it would use CPU that the game's answer requests need, and we would have to build our own queue and retries; with Lambda, S3 would start the check for each file and nothing would run when no samples arrive. The api and the Go engine would keep the interactive work: judging answers and recognizing handwriting.
2. The consent-change event is marked Later because the current API does not publish an EventBridge event. The event publisher and audit destination still need to be designed.
3. Lambda starts a separate copy of the function for each upload and runs them side by side, up to the account's concurrency limit; events over the limit wait and are retried. To do the same work itself, our api on EC2 would have to queue the 50 files and check them with background workers, while still answering the children's game requests on the same machine.
