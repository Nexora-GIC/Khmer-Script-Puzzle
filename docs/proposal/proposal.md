# Proposal and Architecture Design

- **Team:** Team 15
- **App name:** NEXORA – Khmer Script Puzzle
- **Team repository URL:** https://github.com/Nexora-GIC/Khmer-Script-Puzzle
- **Report written by:** Team 15
- **Date:** December 22, 2026

## 1. The problem and the users

Grade 1–2 pupils learning Khmer need practice connecting the sound and meaning of a word to the pieces that make up its written form. A worksheet gives them practice, but they may have to wait for a teacher to check each answer. Our phone-first game will use pictures, audio and immediate feedback, with teachers setting up classes and parents getting progress reports in a later version. Cloud hosting lets pupils use the game from a shared tablet or a phone, saves their progress in one place and processes uploaded handwriting samples in the background.

## 2. Features

### Minimum features (we commit to these)

| # | User story | How we will show it works in the demo |
|---|---|---|
| 1 | As a pupil, I want to hear a Khmer word and pick its picture so that I can connect the word to its meaning. | Play Match, submit an answer and verify that the game gives feedback and records the attempt. |
| 2 | As a pupil, I want to choose the missing letter piece so that I can learn how the word is built. | In Tap, try a wrong piece, then the correct one, and check the feedback. |
| 3 | As a pupil, I want to trace a letter with my finger so that I can practise forming its shape. | Trace on a phone and check that the engine returns a score. |
| 4 | As a pupil, I want the game to use my past mistakes so that I can practise difficult pieces. | Repeat a mistake and check that the next-word selection uses the saved attempts. |
| 5 | As a teacher, I want to set up my class and add pupil avatars so that pupils can start on a shared device. | Sign in, add a demo pupil and start a session from their avatar. |

### Stretch goals (only after the minimum works)

- Freehand Write mode with handwriting recognition.
- Teacher progress dashboard, parent reports with home practice suggestions, and Android packaging.

## 3. Architecture

[Explore the architecture in Archboard](https://archboard.rathpisey.site/share/4TNonnguiVaJFyJlxV1-Nw)

![Architecture diagram](../architecture/architecture.svg)

### How a request moves through it

In `us-east-1`, the internet-facing `team15-alb` spans `team15-public-a` and `team15-public-b` in `team15-vpc`. The diagram shows one ALB block in `team15-public-a`. Its EC2 targets are `team15-api-a` in private subnet `team15-app-a` (`us-east-1a`) and `team15-api-b` in private subnet `team15-app-b` (`us-east-1b`).

1. The browser opens `team15-cdn`. CloudFront serves the React app, pictures and audio from the private `team15-web` bucket using origin access control.
2. When a pupil picks a picture in Match, the browser posts the answer to `/api/attempts` on the same CloudFront address. CloudFront forwards the request and session cookie to `team15-alb` with caching disabled for `/api/*`. The ALB strips `/api` and routes the request to a healthy EC2 target.
3. NestJS calls the Go engine on the same instance to judge the answer, saves the attempt in `team15-db` (private RDS PostgreSQL in `us-east-1a`), and returns feedback along the same path.

**Event flow.** For the demo, a team member uploads an anonymous training sample to `incoming/` in `team15-samples`. An S3 `ObjectCreated` event invokes `team15-process-handwriting`, which validates the file and sorts it into `processed/` or `rejected/`. The `incoming/` filter prevents a second trigger from the output. A future API upload will check parental consent before storing a pupil sample. During Trace or Write, the browser sends strokes to NestJS for immediate scoring by Go.

### Design decisions

| Decision | Why | What we give up |
|---|---|---|
| Two Availability Zones | Both EC2 targets run NestJS and Go, so the ALB can route to either healthy instance. | We pay for two instances and need to keep their builds in sync. |
| Private, Single-AZ RDS PostgreSQL | NestJS shares one database for accounts and progress. The subnet group spans both private subnets, and the security group permits PostgreSQL access from the app tier. | There is no standby database to take over during a zone outage. |
| Private app instances with an S3 gateway endpoint | Both private subnets can reach S3 for staged builds and future sample uploads, without NAT gateways or paid interface endpoints. | We must bundle runtime dependencies because instances cannot fetch packages or container images directly from the internet. |
| Separate sample processing | A Lambda outside the VPC can validate and sort files while Go handles interactive scoring. | Sorting is asynchronous, so we need logs to check failed uploads. |

### If one Availability Zone fails

The ALB can send requests to the healthy EC2 instance in the surviving zone, and CloudFront can still serve the S3 frontend. If the failed zone hosts `team15-db`, game requests that depend on PostgreSQL stop until the database recovers, even if one app instance stays healthy. The S3-to-Lambda path can still process samples already uploaded.

## 4. AWS services

| Service | Block name(s) in the diagram | What it does in our app | Why this service (one line) |
|---|---|---|---|
| Amazon VPC | `team15-vpc` and its four subnets | Uses an internet gateway for the public ALB and an S3 gateway endpoint for private S3 access. | Keeps the app and database off the public internet. |
| Application Load Balancer | `team15-alb` | Rewrites API paths, checks target health and routes requests. | Uses either healthy EC2 target. |
| Amazon EC2 | `team15-api-a`, `team15-api-b` | Runs NestJS and Go together on each instance with a gp3 EBS boot volume. | Runs our existing app components with the same build in both zones. |
| Amazon RDS | `team15-db` | Stores accounts, sessions and attempts in PostgreSQL. | Gives both API instances a shared managed database. |
| Amazon CloudFront | `team15-cdn` | Serves the frontend and media from S3; forwards `/api/*` to the ALB. | Caches static files and gives the frontend and API one HTTPS address. |
| Amazon S3 | `team15-web`, `team15-samples` | Stores the site, media and private samples. | Stores files separately from the app instances and emits upload events. |
| AWS Lambda | `team15-process-handwriting` | Checks uploaded JSON in the background. | Runs when uploads arrive. |
| Amazon CloudWatch | Lambda log group (not drawn) | Records whether samples were processed or rejected. | Lets us check the event flow during the demo. |

## 5. Cost estimate

- **Shared link to the estimate:** [Team 15 AWS Pricing Calculator estimate](https://calculator.aws/#/estimate?id=32900c54b54e145d97b7b1aef4d60aa37e9c1c4d)
- **Monthly total (USD):** $33.63 before tax, leaving $16.37 of the $50 Learner Lab budget.
- **The three most expensive items:** ALB ($16.66), public IPv4 and data transfer ($7.43), and RDS ($4.99).

| Item | Settings | Monthly cost (USD) |
|---|---|---|
| EC2 and EBS | N. Virginia, two Linux t3.micro On-Demand shared instances, 168 hours each. Standard CPU credits. Two 8 GB gp3 volumes provisioned for the 168-hour demo window, default IOPS and throughput, no snapshots. | $3.78 |
| RDS PostgreSQL | N. Virginia, one db.t4g.micro On-Demand Single-AZ instance, 168 hours, 20 GB gp3 storage retained for the month. No billable excess backup storage or provisioned add-ons. | $4.99 |
| Elastic Load Balancing | N. Virginia, one public ALB, 730 hours. Average 1 new connection/s, 5-second connection duration, 1 request/s, 1 rule evaluated per request and 0.0014 GB/hour processed (about 1 GB/month). | $16.66 |
| Amazon VPC and transfer | Two in-use public IPv4 addresses for the ALB, 730 hours each. Zero private-tier public IPs, NAT gateways and interface endpoints. One S3 gateway endpoint. Budget 1 GB in each direction between EC2 and RDS across zones and 1 GB of API internet egress. | $7.43 |
| CloudFront | Pay as you go, Asia Pacific, 5 GB viewer data out, 50,000 HTTPS requests, 0 GB upload to origin. | $0.66 |
| S3 Standard | N. Virginia, 2 GB combined, 2,000 PUT/COPY/POST/LIST and 10,000 GET requests. Same-region sample processing and S3-to-CloudFront delivery. | $0.06 |
| Lambda | N. Virginia, x86, 128 MB, 1,000 requests, 200 ms average, 512 MB ephemeral storage, and no provisioned concurrency. | $0.00 (rounded) |
| CloudWatch Logs | N. Virginia, 0.1 GB of standard logs ingested and one-month retention with calculator-estimated compression. | $0.05 |

![Pricing Calculator estimate summary](images/01-cost-estimate.png)

The one-month budget assumes up to seven days of total compute time and conservatively leaves the ALB and its addresses in the estimate for the full month. We will stop both EC2 instances and RDS between sessions, then terminate the instances and remove their root volumes at the end of the seven-day demo window. We will delete the ALB as soon as the team finishes testing. Storage still costs money while instances are stopped, and RDS automatically restarts after seven days. [AWS Pricing Calculator](https://calculator.aws/), [RDS stop/start](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_StopInstance.html), [VPC pricing](https://aws.amazon.com/vpc/pricing/).

## 6. Team and roles

| Member | Student ID | Role | Owns in the diagram | Backup for |
|---|---|---|---|---|
| MA SOVITCHEA | e20221575 | Infrastructure and team leader | VPC, subnets, ALB, EC2, CloudFront and budget | MANY VINATO |
| MANY VINATO | e20210816 | Backend | NestJS API, Go integration, RDS, samples S3 bucket, Lambda and its logs | MA SOVITCHEA |
| ENG MENGHEANG | e20220892 | Frontend | Match, Tap and Trace screens and touch input | MAI HONGLENG |
| MAI HONGLENG | e20221084 | Frontend | React build, web S3 bucket, API integration and Khmer layout | ENG MENGHEANG |
| SRENG PANHA | e20221112 | Quality and documents | Diagram checks, test evidence and report | Frontend smoke tests |

MAI HONGLENG backs up SRENG PANHA on device checks and collecting test evidence.

## 7. Risks

| Risk | What we will do if it happens |
|---|---|
| The Learner Lab blocks an action or spend approaches $50. | Check service access early, shorten demo runtime and use the local stack for rehearsal if provisioning is blocked. |
| Trace scoring or Khmer fonts differ across devices. | Test on a phone and tablet using a small Khmer word set, with Match and Tap available for the demo. |
| A sample contains pupil information. | Use anonymous team samples in the demo and require parental consent before any pupil sample upload. Keep raw strokes out of logs. |

## 8. Plan until the next milestone

| Task | Owner | Done when | Due |
|---|---|---|---|
| Verify AWS access, diagram and estimate | Sovitchea and Panha | The SVG matches the share link, Learner Lab supports the proposed routing, and costs fit the lab budget | Dec 24 |
| Connect Trace and test saved attempts | Vinato and Mengheang | The engine returns feedback and the API records attempts | Dec 28 |
| Check adaptive practice and phone layout | Vinato, Hongleng and Panha | Saved mistakes affect the next word and Khmer text renders on the demo phone | Dec 30 |
| Rehearse and present the midterm demo | Team 15 | Match, Tap, Trace and adaptive practice can be shown end to end | Jan 4, 2027 |

Project references [README](../../README.md), [project plan](../../PLAN.md), [user stories](../user-stories.md), [game flow](../game-flow.md) and [Lambda plan](../lambda/lambda-plan.md).

---

## Before the leader sends

- [ ] The read-only Archboard link opens in a private window without signing in and shows the same version as the SVG.
- [x] The diagram was exported from the editor with **Export SVG picture** and is at `docs/architecture/architecture.svg`.
- [ ] The SVG reopens in Archboard with editable blocks. The network, compute, data and event paths match our report.
- [ ] GitHub shows the diagram and cost screenshot. Explore the diagram opens in the course workspace.
- [ ] **Check the repository** on the course website shows every file as **Ready**.
- [ ] Every member has read this report and agrees with it.
- [ ] The reviewed pull request is merged. The leader will send the latest commit.
