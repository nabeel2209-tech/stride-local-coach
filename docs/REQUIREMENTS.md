# Requirements and acceptance evidence

[Day 1 overview](DAY1.md) · [Architecture](ARCHITECTURE.md) · [Live tracker](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/#issues) · [Tracker source](../evaluation/issues.json)

**Primary user.** A person with limited time wants training for several independent goals and meals that reflect available foods. They may train offline and may eat something different from the menu. The person must be able to see and correct a suggestion before recording it.

**Release boundary.** The hosted path should work without a paid key or a running laptop. Offline use means a local copy with deterministic matching. Machine demonstrations are illustrations. Clinical suitability, event readiness and exact nutrition from a photo are outside the tested scope.

| ID | Acceptance criterion | Evidence or next check | Status through Day 7 |
|---|---|---|---|
| R01 | Propose an editable primary focus. Expose uncertainty on unfamiliar activities. Preserve explicit intent when suggestions conflict. | [Goal cases](../evaluation/goals.json), S06 | [49/54 hybrid decisions](DAY7.md) including 20/20 controls. S14 remains open for independent testing. |
| R02 | Respect equipment, experience and exclusions even when an AI preference conflicts. Ordinary runs stay on land. | [Regression tests](../expansion.test.cjs), S02–03 | Verified on 2,160 sessions |
| R03 | Schedule only the requested days within the time limit. Reflect recorded effort without marking missing workouts complete. | [Schedule and effort checks](../tools/benchmark.mjs) | Verified on 360 plans |
| R04 | Include setup and steps in both routine and library. Show machines and moving attachments with a pause or static view. | [Motion tests](../machines.test.cjs), S01 | 149/149 machine and cable entries |
| R05 | Resolve the sources attached to a session and keep unreviewed extractions out of runtime decisions. | [Guidance](../guidance.js), [extraction](../extract.mjs), source and evidence checks | IDs and metadata verified. Content quality remains unreviewed |
| R06 | Translate supported meal text into named items with reviewable quantities. Block automatic logging of unknown fragments. | [Text cases](../evaluation/meals.json), S07 | 16/16 Indian regression meals and 6/6 review controls |
| R07 | Swap one dish, preserve the others, count actuals once and fit permitted portions within the stated diet. Explain limited options and residual gaps. | [Meal tests](../meal-options.test.cjs), S08 | 458/458 Indian swaps. Restricted fat and carb gaps remain |
| R08 | Let a person review, correct or discard a photo estimate. Quantify label and portion errors separately. | [Photo pipeline](../photo.js), S09 | 23 held-out photos. Dish family recall 40.4%. Weighed portions still needed |
| R09 | Coordinate up to three active goals with a shared time limit and visible conflict resolution. Preserve independent history and developer mode. | [Coordinator tests](../coach.test.cjs), S04 | Verified · 9 sessions, 270 min, 0 dates over cap |
| R10 | Count completed sessions and the day's food once across goals. Migrate legacy entries without silent data loss. | [Day 2 probes](../tools/day2-probes.mjs), S05 | Verified · one 475 kcal entry visible across all three views |
| R11 | Complete onboarding, logging, swapping and review using phone and desktop layouts, keyboard and reduced motion. | [S10](DAY4.md) | Verified in five Chrome layouts · physical device pending |
| R12 | Keep sensitive data on device in hosted mode, verify download boundaries and run regression checks on every proposed release. | [Audit](PRIVACY.md), [S11](DAY5.md) | Verified in controlled replay · five jobs and 12 scenarios passed. Live provider behavior untested |
| R13 | Record model versions, available effort settings, controlled comparisons and failures. | [Evidence pack](../EVIDENCE.md), S12 | [Four matched trials](DAY6.md) and runtime replay verified. Cost and token records unavailable. |
| R14 | Publish a reproducible free release with a working demo, evidence, limitations and source history. | [README](../README.md), S13 | [Version 1.0.0, walkthrough and verification](DAY7.md) |

## How to close an issue

The tracker lives in [issues.json](../evaluation/issues.json) alongside the code. P0 marks a blocker for the combined coaching experience. P1 marks work needed before the submission review. Each record carries a requirement, a reproduction, an observable exit condition and a link. Change its state to Verified only after recording the evidence. Keep the Day 1 snapshots immutable. Create a separate dated result for later experiments.

### Day 2 acceptance scenarios

* **Conflicting days.** Given three distinct goals requesting Monday, Wednesday and Friday at 30 minutes each, when the person sets 45 minutes per date, no accepted date should exceed the cap. Surface unresolved work and account for each proposed session. A blank calendar is a failure.
* **Shared food.** Given one confirmed 475 kcal entry and three active goals, switching goals should show the same 475 kcal in each view. Editing, undoing and restoring must act on the same row. The combined total must remain 475 kcal.
* **Rescheduling.** Given a scheduled run logged on Tuesday instead of Monday, count it once on Tuesday. Keep its original goal attribution. Show conflicts with any other Tuesday work.
* **Migration.** Given two identical-looking rows with different legacy owners, preserve both until reviewed. Verify a second migration has no further effect and that rollback restores both original histories.

See the [replay and migration walkthrough](DAY2.md), [tests](../coach.test.cjs) and [Day 2 tracker updates](../evaluation/day2/resolutions.json). [Day 3 results](DAY3.md) include recognition failures and remaining nutrition gaps.

### Day 4 acceptance scenarios

* **First use**. Keep the sample available while a new plan is being drafted. Validate the current step and retain entries on Back. Verify that cancelling a foundation plan does not save it.
* **Small screens**. Keep the setup button reachable above the phone navigation. Check the page or active dialog at each stage, including a long goal name. Operate the machine illustration using the keyboard with reduced motion enabled.
* **Progress**. Count actual dates and durations. Keep goal metrics separate when switching or undoing. Preserve the shared diary after a meal swap, log and reload. Keep the example chart out of saved data.

See the [Day 4 walkthrough](DAY4.md), [browser results](../evaluation/day4/browser.json) and [S10 resolution](../evaluation/day4/resolutions.json).

### Day 5 acceptance scenarios

* **Saving a meal**. After a quota failure, retry and reload once. Exactly one breakfast should remain. When another tab saves a newer meal, a stale tab cannot replace it.
* **Recovery and control**. Protect unreadable bytes, render a temporary session and keep unrelated keys on confirmed erasure. Ensure valid current records remain usable alongside malformed original data.
* **AI requests**. Intercept hosted traffic, force each optional model import to fail and check the fallback. Discard a pending draft and release its worker. Verify the loopback service with a substitute interpreter.
* **Release**. Run [CI](../.github/workflows/experience.yml) on pushes and pull requests. Keep the [independent review](REVIEW.md) and [paired evidence](DAY5.md) together with the reproduced failures.

### Day 6 acceptance scenarios

* **Identical work**. Two coding models at two requested effort levels receive one prompt with two problems. Regrade all four candidates with the same pinned examples and seed. Preserve the original score separately from later exploration.
* **Deployment choice**. Compare offline, browser and local predictions with identical fictional prompts and constraints. Expose both the failure rate and the primary-focus score. Keep unsuccessful backend runs in the evidence.
* **Traceability**. Link recorded settings, source modules, model revisions, case-level predictions, limitations and commands. See [S12](../evaluation/day6/resolutions.json) and the [case studies](CASES.md).
