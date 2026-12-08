# Project plan: Khmer script-building puzzle for primary pupils

NEXORA · Final Year Project Team · IT Project Management (I5, 2026-2027 Semester 1)

Keep this file at the root of the repository (or in `docs/`) and update it every week: the weekly progress check compares it with the code. Tick a task when it is done (`- [x]`), and change the dates, the owners and the tasks when the plan changes; write why under "Changes to the plan".

## Team

| Member | Role |
|---|---|
| MA SOVITCHEA | Project manager |
| ENG MENGHEANG | Developer |
| MAI HONGLENG | Developer |
| MANY VINATO | Developer |
| SRENG PANHA | Developer |

The project manager is also a developer in one of the teams. Work is shared inside each team: one person leads a task, another reviews it.

Platform: mobile first. The game is designed for phones (touch, small screens) and also works on tablets and laptops. One codebase: a web app, packaged as an Android app. The teacher dashboard and parent report work in any browser. Final deployment is on AWS.

## Way of working

- Two teams: Frontend (2 people: game screens, drawing canvas, login, teacher dashboard, parent report, Android app) and Backend (3 people: API and database, game engine, handwriting recognition, AWS deployment).
- Client (product owner): a lecturer in our department (to be found).
- Sprints run Tuesday to Monday. Sprint 1 is 1 week (design and first code); Sprints 2–4 are 2 weeks of development; Sprint 5 is deployment and delivery.
- Planning on the first Tuesday, a daily check-in in the team chat (done, next, blocked), review and retrospective on the last Monday. The review is shown to the client.
- Tasks are tracked on the course site. Code goes through GitHub: each member works on their own branch and merges it into `main` with a pull request, reviewed by another member, at least every few days; pull `main` into your branch often.
- Small commits, pushed every day you work.
- This file is updated before the weekly progress check (Sunday evening).
- Done means: code reviewed by one other member, tests pass in CI, works on a phone and a tablet, Khmer text renders correctly, merged to `main`, ticked in this file.

## Milestones

| Milestone | Date |
|---|---|
| Design ready, first code running | 2026-12-07 |
| First working version (Match and Tap, answers saved, online) | 2026-12-21 |
| Midterm demo: Match, Tap, Trace and adaptive learning | 2027-01-04 |
| Feature complete (four game modes, dashboard, parent report, Android app) | 2027-01-18 |
| Feature freeze | 2027-01-22 |
| Deployed on AWS | 2027-01-28 |
| Final presentation | 2027-02-05 |

## 1. Sprint 1: system design and first code (week 1, 2026-11-30 to 2026-12-07)

Goal: the team agrees on what we build and how the parts talk to each other, and the first pieces of code run.

Planning
- [x] Project kickoff: scope, roles and tools · 2026-11-30 to 2026-12-02
- [x] Project plan (this file) in the repository · 2026-12-02
- [x] GitHub rules: pull request template, `main` only changed through reviewed pull requests · 2026-12-02
- [x] Draft user stories with acceptance criteria for child, teacher and parent, from the project brief (the client confirms and orders them) · 2026-11-30 to 2026-12-02

User experience
- [ ] Wireframes in Figma: game screens (Match, Tap, Trace, Write), phone first · 2026-12-02 to 2026-12-05
- [ ] Wireframes in Figma: login, teacher dashboard, parent report · 2026-12-02 to 2026-12-05
- [ ] UI style guide in Figma: colours, Khmer font, button sizes for children's fingers · 2026-12-03 to 2026-12-05
- [ ] UI design in Figma: Tap, Match and login screens (phone) · 2026-12-04 to 2026-12-08
- [x] Game flow: how a child moves through words, modes, stars and levels · 2026-12-02 to 2026-12-05
- [ ] First 10 curriculum words chosen (word, letter pieces, picture idea) · 2026-12-03 to 2026-12-05

System
- [x] System architecture diagram · 2026-12-02 to 2026-12-03
- [x] Cloud architecture on AWS (which service runs what) · 2026-12-03 to 2026-12-05
- [x] Database design (ERD) · 2026-12-02 to 2026-12-04
- [x] Word format (`words.json`: word, pieces, picture, audio, level) · 2026-12-02 to 2026-12-04
- [x] Engine API contract (`engine.yaml`): child state, judge request and response, stroke format · 2026-12-03 to 2026-12-05
- [x] API contract for the web: login, words, sessions, attempts · 2026-12-03 to 2026-12-05
- [ ] Handwriting plan: list of letter pieces, which Hugging Face models to test, how we collect samples · 2026-12-02 to 2026-12-05

First code
- [x] Docker setup: the whole system starts with one command on every member's laptop · 2026-11-30 to 2026-12-07
- [x] CI: build and test web, api and engine on every pull request · 2026-12-06 to 2026-12-07
- [x] First database tables and migration (users, classes, children) · 2026-12-06 to 2026-12-07
- [x] Engine loads the words and judges a Tap answer (first version, with tests) · 2026-12-06 to 2026-12-07
- [x] Images of every letter piece made from Khmer fonts · 2026-12-06 to 2026-12-07
- [ ] Game screen layout with sample data: picture, audio button, piece slots · 2026-12-06 to 2026-12-07
- [ ] Login screen layout · 2026-12-06 to 2026-12-07

- [ ] Design review with the whole team · 2026-12-07
- [ ] Sprint 1 review and retrospective · 2026-12-07
- [ ] **Milestone: design ready, first code running** · 2026-12-07

## 2. Sprint 2: first working version (weeks 2–3, 2026-12-08 to 2026-12-21)

Goal: a child can play Tap and Match on a phone, every answer is checked by the engine and saved, and it runs on a test server.

- [x] Mock API (follows the API contract) so the game screens can be built before the backend is ready · 2026-12-08 to 2026-12-09
- [ ] Khmer font and rendering check on phone, tablet and laptop · 2026-12-08 to 2026-12-09
- [ ] UI design in Figma: Trace, Write and child progress screens · 2026-12-09 to 2026-12-15
- [ ] Clickable Figma prototype shown to the client for feedback · 2026-12-16 to 2026-12-18
- [ ] First 10 words with pictures and audio · 2026-12-08 to 2026-12-14
- [ ] Tap mode screen · 2026-12-09 to 2026-12-14
- [ ] Match mode screen · 2026-12-14 to 2026-12-17
- [ ] Login, classes and children: screens · 2026-12-15 to 2026-12-18
- [ ] Drawing canvas: capture strokes with finger, pen and mouse · 2026-12-15 to 2026-12-21
- [x] Database tables for sessions and attempts · 2026-12-08 to 2026-12-09
- [x] Engine judges Match answers and returns the next word (with tests) · 2026-12-08 to 2026-12-14
- [x] API: start session, send answer → engine → save · 2026-12-09 to 2026-12-14
- [x] Login, classes and children: API · 2026-12-14 to 2026-12-17
- [ ] Save answers end to end (web, api, engine, database) · 2026-12-15 to 2026-12-17
- [x] Learner model: mastery per letter piece (BKT) and confused pieces · 2026-12-15 to 2026-12-21
- [ ] Test server online (team and client can play from a phone) · 2026-12-17 to 2026-12-19
- [ ] Test Hugging Face handwriting models as they are on single letter pieces; pick the best one · 2026-12-08 to 2026-12-15
- [ ] Simple stroke matcher ($P) as a backup recognizer · 2026-12-15 to 2026-12-21
- [ ] Sprint 2 review (demo) and retrospective · 2026-12-21
- [ ] **Milestone: first working version (Match and Tap, answers saved, online)** · 2026-12-21

## 3. Sprint 3: Trace mode, adaptive learning and midterm demo (weeks 4–5, 2026-12-22 to 2027-01-04)

Goal: Match, Tap and Trace work, the game picks the next word from each child's mistakes, and the midterm demo is presented.

- [ ] Trace mode screen · 2026-12-22 to 2026-12-24
- [ ] Collect screen: write each letter piece, saved as a training sample · 2026-12-22 to 2026-12-24
- [ ] UI design in Figma: teacher dashboard and parent report · 2026-12-22 to 2026-12-30
- [ ] Content grown to 30 words · 2026-12-22 to 2026-12-30
- [ ] Child progress screen (stars, level map) · 2026-12-28 to 2026-12-31
- [ ] Trace scoring in the engine (with tests) · 2026-12-22 to 2026-12-24
- [ ] Save handwriting strokes with each answer · 2026-12-22 to 2026-12-23
- [ ] Save training samples and export them for the model · 2026-12-23 to 2026-12-28
- [ ] Adaptive next word, decoys and hints · 2026-12-22 to 2026-12-30
- [ ] Strokes → image identical in Python and Go (shared test cases) · 2026-12-22 to 2026-12-30
- [ ] API: child mastery, progress and history · 2026-12-28 to 2026-12-30
- [ ] Collect handwriting samples from the team (children's samples too, if available) · 2026-12-28 to 2027-01-02
- [ ] Midterm slides: progress, plan vs actual, recognition results · 2026-12-28 to 2026-12-30
- [ ] Midterm demo rehearsal · 2026-12-31
- [ ] **Milestone: midterm demo (Match, Tap, Trace and adaptive learning)** · 2027-01-04
- [ ] Sprint 3 review and retrospective · 2027-01-04

## 4. Sprint 4: Write mode, dashboard, parent report and Android app (weeks 6–7, 2027-01-05 to 2027-01-18)

Goal: every feature is done: four game modes, teacher dashboard, parent report and the Android app.

- [ ] Write mode screen · 2027-01-05 to 2027-01-11
- [ ] Teacher dashboard screens · 2027-01-05 to 2027-01-12
- [ ] Stars, levels and unlocks on screen · 2027-01-11 to 2027-01-13
- [ ] Parent report screen · 2027-01-13 to 2027-01-18
- [ ] Android app built from the web app, installed on test phones · 2027-01-12 to 2027-01-18
- [ ] Test the chosen model on the collected samples; fine-tune it on them only if it is not accurate enough · 2027-01-05 to 2027-01-08
- [ ] **Handwriting recognition decision: Hugging Face model (as it is or fine-tuned) or $P backup** · 2027-01-08
- [ ] Run the chosen recognizer inside the engine (with tests) · 2027-01-11 to 2027-01-15
- [ ] Engine moves each child through the modes (Match → Tap → Trace → Write) · 2027-01-05 to 2027-01-07
- [ ] Scores, stars, levels and unlocks in the engine · 2027-01-07 to 2027-01-11
- [ ] Practice recommendations in the engine · 2027-01-11 to 2027-01-13
- [ ] Teacher dashboard API: class summary, hard pieces, child timeline · 2027-01-05 to 2027-01-08
- [ ] Parent code and consent flag · 2027-01-08 to 2027-01-12
- [ ] Parent report API · 2027-01-12 to 2027-01-14
- [ ] Data export (CSV, consented children only) · 2027-01-14 to 2027-01-15
- [ ] Security check: hashed passwords, child data only visible to their teacher and parent · 2027-01-15 to 2027-01-18
- [ ] AWS trial run: one container deployed with Terraform, then removed · 2027-01-14 to 2027-01-18
- [ ] Content complete (all words for the try-out) · 2027-01-12 to 2027-01-16
- [ ] Sprint 4 review (demo) and retrospective · 2027-01-18
- [ ] **Milestone: feature complete (four game modes, dashboard, parent report, Android app)** · 2027-01-18

## 5. Sprint 5: deployment on AWS and delivery (weeks 8–10, 2027-01-19 to 2027-02-05)

Goal: the finished app runs on AWS, has been tested by the team, and the final presentation is rehearsed.

Try-out and freeze
- [ ] Try-out by the team on phones, playing as a child, teacher and parent; notes on what is confusing · 2027-01-19 to 2027-01-20
- [ ] Fix the problems found in the try-out · 2027-01-20 to 2027-01-22
- [ ] Sounds, animations and feedback for right and wrong answers · 2027-01-19 to 2027-01-22
- [ ] Improve Write mode recognition with the try-out samples, if needed · 2027-01-19 to 2027-01-21
- [ ] **Milestone: feature freeze** · 2027-01-22

AWS deployment (all infrastructure written in Terraform)
- [ ] Network and database on AWS: VPC, security groups, RDS (PostgreSQL) · 2027-01-19 to 2027-01-23
- [ ] api and engine on EC2 (2 instances in 2 zones) behind a load balancer · 2027-01-22 to 2027-01-26
- [ ] Web app, pictures and audio on S3 and CloudFront · 2027-01-22 to 2027-01-26
- [ ] Lambda function: process handwriting samples uploaded to S3 · 2027-01-25 to 2027-01-27
- [ ] Android app connected to the AWS server, release build · 2027-01-25 to 2027-01-28
- [ ] Demo data on AWS; cost check against the budget · 2027-01-27 to 2027-01-28
- [ ] **Milestone: deployed on AWS** · 2027-01-28

Delivery
- [ ] System testing on the AWS version against every user story · 2027-01-28 to 2027-01-29
- [ ] Handwriting model report (accuracy, backup used or not) · 2027-01-27 to 2027-01-29
- [ ] Technical documentation (setup, architecture, API, AWS deployment) · 2027-01-28 to 2027-02-01
- [ ] User guide for teachers and parents · 2027-01-28 to 2027-02-01
- [ ] Presentation slides · 2027-01-28 to 2027-02-01
- [ ] Final presentation rehearsals · 2027-02-02 to 2027-02-03
- [ ] Final fixes · 2027-02-03 to 2027-02-04
- [ ] Final update of the project plan · 2027-02-04
- [ ] **Milestone: final presentation** · 2027-02-05

## Risks

| Risk | Chance | Impact | What we do |
|---|---|---|---|
| A member is ill or leaves the team | Medium | High | Work is shared inside each team and every task is reviewed by a second person; code is pushed every day |
| The features take longer than planned | High | Medium | Core use cases first; tasks are 3 days or less so delays show early; the rest moves to the next sprint |
| Holidays (end of December, New Year) slow the team down | High | Medium | Agree who is away at the start of Sprint 3; smaller tasks in those weeks |
| No client (lecturer) found, or the client has little time | Medium | Medium | Ask several lecturers early; recorded demos the client can watch later |
| The midterm date comes before the demo version is ready | Medium | Medium | From 2026-12-21 a working version is always on the test server; we demo the latest one |
| The handwriting model is not accurate enough | High | High | Start from a ready-made Hugging Face model, tested in Sprint 2; fine-tune it on the collected samples if needed; decision on 2027-01-08; $P stroke matcher as a backup so Write mode always works |
| No children available to test the game | High | Medium | The team tests every mode on phones; children's handwriting added if any become available; the model report states it was tested on adult writing |
| Not enough handwriting samples | Medium | High | Collect screen in Sprint 3; samples from the team and font-made images as well |
| AWS is new to the team and takes longer than planned | Medium | High | Cloud design in Sprint 1; trial run in Sprint 4; the test server stays as a backup for the demo |
| The AWS budget runs out | Medium | High | Resources created with Terraform only when needed and removed after; cost checked weekly in Sprint 5 |
| The Android app build has problems | Medium | Medium | Same code as the web app; the game still works in the phone's browser |
| Frontend and backend disagree on the API | Medium | Medium | Contracts agreed in Sprint 1; code generated from them; CI catches mismatches |
| Khmer text renders wrongly on some phones | Medium | Medium | Bundled Khmer font; checked on phone, tablet and laptop at the start of Sprint 2 |

## Changes to the plan

| Date | Change | Why |
|---|---|---|
| 2026-11-30 | First plan | |
| 2026-12-01 | Frontend and Backend teams added; contracts, CI, handwriting data and docs tasks added; recognition backup ($P) added | First plan was too thin for 5 people; recognition is the highest risk |
| 2026-12-01 | Midterm demo added; final moved to early February | Teacher's timeline: midterm late December or early January, final presentation early February |
| 2026-12-01 | Sprint 1 is design and first code and ends 2026-12-07; sprints run Tuesday to Monday | A clear design before most of the coding |
| 2026-12-01 | Mobile first; Android app in Sprint 4 | Most children will play on phones |
| 2026-12-01 | Feature complete moved to 2027-01-18; Sprint 5 is AWS deployment | The final product must run on AWS; the cloud work needs its own sprint |
| 2026-12-01 | Handwriting: start from a Hugging Face model, fine-tune only if needed | Saves training time; training from zero needs far more samples than we can collect |
| 2026-12-01 | Plan added to the repository; tasks tracked on the course site; small daily commits | Progress check of 2026-11-29 found no plan and only one commit |
| 2026-12-01 | Testing done by the team; children's samples only if available | No children confirmed for testing |
| 2026-12-01 | Task owners removed from this file | Owners are chosen on the course site |
| 2026-12-01 | UI designs and a clickable prototype in Figma added | Screens are designed before they are built; the client sees the design early |
| 2026-12-01 | AWS tasks shortened; api and engine on EC2 instead of Fargate; Lambda function added | Cloud course requires 2 instances in 2 zones and one event-triggered function; AWS details are planned in the cloud course |
