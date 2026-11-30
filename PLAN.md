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

## Milestones

| Milestone | Date |
|---|---|
| Milestone: initial design ready | 2026-12-02 |
| Milestone: first working demo (Match and Tap, answers saved) | 2026-12-11 |
| Milestone: adaptive game working | 2026-12-25 |
| Milestone: feature complete | 2027-01-08 |
| Milestone: feature freeze | 2027-01-13 |
| Milestone: final submission | 2027-01-25 |

## 1. Sprint 1: planning, design and first working version (weeks 1–2, 2026-11-30 to 2026-12-11)

- [ ] Project kickoff: scope, roles and tools · 2026-11-30 · (owner)
- [ ] Development environment set up for all members · 2026-11-30 to 2026-12-01 · (owner)
- [ ] User stories for child, teacher and parent · 2026-11-30 to 2026-12-01 · (owner)
- [ ] System architecture diagram · 2026-12-01 · (owner)
- [ ] Wireframes: game screens (Match, Tap, Trace, Write) · 2026-11-30 to 2026-12-02 · (owner)
- [ ] Wireframes: login, teacher dashboard, parent report · 2026-11-30 to 2026-12-02 · (owner)
- [ ] Database design (ERD) · 2026-12-01 to 2026-12-02 · (owner)
- [ ] **Milestone: Milestone: initial design ready** · 2026-12-02
- [ ] Word format and engine API contract · 2026-12-01 to 2026-12-03 · (owner)
- [ ] First 10 curriculum words with pictures and audio · 2026-12-01 to 2026-12-07 · (owner)
- [ ] Database tables and migrations · 2026-12-03 to 2026-12-04 · (owner)
- [ ] Tap mode screen · 2026-12-03 to 2026-12-07 · (owner)
- [ ] Judge answers in the game engine · 2026-12-03 to 2026-12-08 · (owner)
- [ ] Save answers end to end (web, api, engine, database) · 2026-12-07 to 2026-12-09 · (owner)
- [ ] Login, classes and children · 2026-12-08 to 2026-12-11 · (owner)
- [ ] Match mode screen · 2026-12-09 to 2026-12-11 · (owner)
- [ ] **Milestone: Milestone: first working demo (Match and Tap, answers saved)** · 2026-12-11

## 2. Sprint 2: Trace mode and adaptive learning (weeks 3–4, 2026-12-14 to 2026-12-25)

- [ ] Trace mode and drawing canvas · 2026-12-14 to 2026-12-17 · (owner)
- [ ] Trace scoring · 2026-12-14 to 2026-12-17 · (owner)
- [ ] Save handwriting strokes with each answer · 2026-12-14 to 2026-12-15 · (owner)
- [ ] Content grown to 30 words · 2026-12-14 to 2026-12-18 · (owner)
- [ ] Evaluate existing handwriting recognition models · 2026-12-16 to 2026-12-18 · (owner)
- [ ] Learner model: mastery per letter piece (BKT) · 2026-12-18 to 2026-12-23 · (owner)
- [ ] Adaptive next word, decoys and hints · 2026-12-21 to 2026-12-25 · (owner)
- [ ] **Milestone: Milestone: adaptive game working** · 2026-12-25

## 3. Sprint 3: dashboard, report and Write mode (weeks 5–7, 2026-12-28 to 2027-01-11)

- [ ] Teacher dashboard (class progress) · 2026-12-28 to 2027-01-04 · (owner)
- [ ] Write mode screen · 2026-12-28 to 2027-01-06 · (owner)
- [ ] Handwriting recognition go/no-go decision · 2026-12-31 · (owner)
- [ ] Parent report with recommended practice · 2026-12-31 to 2027-01-08 · (owner)
- [ ] Scores, stars, levels and unlocks · 2027-01-04 to 2027-01-06 · (owner)
- [ ] Handwriting recognition in Write mode (stretch) · 2027-01-04 to 2027-01-11 · (owner)
- [ ] **Milestone: Milestone: feature complete** · 2027-01-08

## 4. Sprint 4: testing and delivery (weeks 7–9, 2027-01-11 to 2027-01-25)

- [ ] System testing and bug fixing · 2027-01-11 to 2027-01-13 · (owner)
- [ ] Informal try-out with 2-3 children · 2027-01-12 to 2027-01-13 · (owner)
- [ ] **Milestone: Milestone: feature freeze** · 2027-01-13
- [ ] Deployment · 2027-01-13 to 2027-01-15 · (owner)
- [ ] Presentation slides · 2027-01-14 to 2027-01-18 · (owner)
- [ ] Demo rehearsals · 2027-01-19 to 2027-01-20 · (owner)
- [ ] Final fixes · 2027-01-20 to 2027-01-22 · (owner)
- [ ] Final update of the project plan · 2027-01-22 · (owner)
- [ ] **Milestone: Milestone: final submission** · 2027-01-25

## Risks

| Risk | Chance | Impact | What we do |
|---|---|---|---|
| A member is ill or leaves the team | Medium | High | Two members know each part; the code is pushed every day |
| The features take longer than planned | High | Medium | Core use cases first; the rest moves to Sprint 4 |
| The demo server or a service we use is down | Low | High | A local demo is ready too |
| Words, pictures or audio arrive late | Medium | High | Word format agreed by 3 Dec; placeholder words until real content exists |
| Handwriting recognition is not accurate enough | High | Medium | Stretch goal only; go/no-go on 31 Dec; Write mode falls back to trace-style checking |
| The learner model is harder than expected | Medium | High | Start simple on a few letter pieces; progress checked every week |
| Web, api and engine do not fit together | Medium | Medium | First end-to-end version by 11 Dec; API changes reviewed before merging |

## Changes to the plan

| Date | Change | Why |
|---|---|---|
| 2026-11-30 | First plan | Start of the project plan; classroom trial out of scope, handwriting recognition made a stretch goal |
