# Stride · Codex Evidence Pack

[Live app](https://nabeel2209-tech.github.io/stride-local-coach/) · [Interactive model trials](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/#day6) · [Engineering cases](docs/CASES.md) · [Verification commands](evaluation/README.md#day-6-model-and-effort-trials) · [CI runs](https://github.com/nabeel2209-tech/stride-local-coach/actions/workflows/experience.yml)

Stride helps someone preparing for a trek and building stronger shoulders fit both goals into one day, with one Indian food diary. The project uses models for recognition and ranking. Deterministic logic protects the time budget, food exclusions and logged measurements.

## Indian meal recognition update

OpenAI Codex GPT-6 built and tested this update. The exact variant and numeric reasoning effort were unavailable. No new model training, paid inference endpoint or external reviewer was used. The app still runs quantized [CLIP ViT-B/32](https://huggingface.co/Xenova/clip-vit-base-patch32/tree/6b7c523703ae26e39be4b03774966f8571c7f523) with Transformers.js 2.17.2 locally. The new index adds 16 attributed reference photos, 28 meal descriptions and 20 count descriptions. Scores are relative visual similarities. Handwritten rules reconcile them with the frame, crops and references. Corrections use optional nearest-example retrieval in this browser.

- [cb8125a](https://github.com/nabeel2209-tech/stride-local-coach/commit/cb8125a) froze new labels and scoring rules before prediction. [8e8e34e](https://github.com/nabeel2209-tech/stride-local-coach/commit/8e8e34e) froze the candidate before the new replay. The subsequent UI changes left all paired predictions identical. Both versions used the same JPEG features. Browser resizing can differ.
- [Paired results](evaluation/vision/results.json) show 1/16 to 4/16 exact sets of dish families on fresh photos and 5/19 to 16/19 on earlier development cases. Literal names reached 2/16 on fresh photos. Seven visible groups support a small count check. No weighed portions, independent annotators or real-user accuracy test were available. C09 gained a correct chutney and an incorrect sambar. C15 and C16 still gained an extra vada. C07 missed the thali entirely.
- [Local correction replay](evaluation/vision/recall.json) recovered 12/16 slightly cropped copies and no unrelated pairs in 240 comparisons. This checks the retrieval function using one artificial saved entry at a time. It does not measure performance on a different photograph of the same recipe.
- [Chrome and Node checks](https://github.com/nabeel2209-tech/stride-local-coach/actions/runs/53297629362) at [1e67ee5](https://github.com/nabeel2209-tech/stride-local-coach/commit/1e67ee5) passed five jobs, including all 13 privacy journeys. The mobile photo journey used a public reference vector in a simulated model runtime. It checked logging, consent, serving edits, reload, fresh suggestions, forgetting and preservation of typed meals. Real model accuracy comes from the separate replay.
- [Reproduce the evaluation](evaluation/README.md#indian-plate-replay) with Node, public files and the pinned worker. Local checks included Node 26.15.1, `node --test`, `npm run lint`, `node tools/review.mjs`, `node tools/report.mjs` and `node tools/verify-release.mjs` for publication.

## Distribution

OpenAI Codex GPT-6 separated the interactive judging materials from the Pages site and the local coach. The exact variant and reasoning effort were unavailable. The public evidence pack, release history and technical evaluation remain available. Run `node --test evidence.test.mjs` to check the site and local routes. After deployment, `node tools/verify-release.mjs` also checks the retired URLs. These checks cover the current deployment. They cannot revoke previous downloads or historical copies.

## Day 7 · Release evidence

[Walkthrough](https://nabeel2209-tech.github.io/stride-local-coach/demo/) · [Judging guide](docs/DAY7.md#where-to-look) · [Screenshots](evidence/day7/) · [Release](https://github.com/nabeel2209-tech/stride-local-coach/releases/tag/v1.0.0) · [Reproduction](evaluation/README.md#day-7-release)

| Stage | Tool and decision | Evidence |
| --- | --- | --- |
| Reproduce | Codex authored 12 sport and 12 non-training prompts and committed them before the change. A fresh reviewer was declined. | [Prompts](evaluation/day7/goals.json) · [54-case baseline](evaluation/day7/before.json) |
| Implement | Codex traced both keyword matching and model reconciliation. A context check now blocks ambiguous assignments before inference. The UI accepts a new description or an explicit focus. | [Code and checks](https://github.com/nabeel2209-tech/stride-local-coach/commit/3bf7e0e) · [Chrome privacy scenarios](tools/privacy.mjs) |
| Measure | Node 26.15.1 ran the real MiniLM worker with the same settings and prompts. The hybrid improved from 34 to 49 correct. All 15 gains were non-training controls. The five remaining fitness misses are disclosed. | [After](evaluation/day7/after.json) · [Assertions](day7.test.mjs) · [Limitations](docs/DAY7.md) |
| Demonstrate | Playwright captured synthetic offline sessions in Chrome. Canvas and FFmpeg composed a 71.5-second silent film. Video Understanding sampled 11 frames across the export. | [Capture manifest](evaluation/day7/capture.json) · [Renderer](tools/film.cjs) · [Video](demo/stride.mp4) |
| Verify | Node tests, coaching probes, lint, dependency audit, Chrome interaction and privacy suites, local server smoke check and static byte comparison. | [Candidate CI](https://github.com/nabeel2209-tech/stride-local-coach/actions/runs/53023934856) · [Benchmark](evaluation/day7/benchmark.json) · [Public verifier](tools/verify-release.mjs) |

OpenAI Codex GPT-6 handled Day 7. The specific variant, reasoning effort, token use and price were unavailable. No additional coding agents were dispatched. The new prompts were visible during iteration and one running-club regression changed the rule. They measure regression behavior. Independent validation remains open under S14. The historical comparison below uses the recorded Day 6 offline outputs so later matcher changes cannot rewrite those results.

## Day 6 · Model comparison

| Question | Evidence and decision |
|---|---|
| Did a different coding model or higher effort help? | Four separately dispatched Codex submissions passed [224 frozen checks each](evaluation/day6/coding.json). There was no accuracy winner. Both high-effort versions handled a [later integer boundary probe](evaluation/day6/boundary.json) that both low-effort versions missed. That observation remains separate from the original score. |
| Did browser AI help? | [30 prompts](docs/DAY6.md#experiment-b--matching-the-users-goal) produced 19 correct offline predictions, 22 with MiniLM and 23 with local Qwen on CPU. The warm medians for MiniLM and Qwen were 547 ms and 62.7 s respectively. Three unrelated requests were incorrectly specialized by both paths. Keep the editable focus and inspect [S14](evaluation/day6/issues.json). |
| Can someone reproduce the result? | Run `node --test day6.test.mjs` in a checkout with Node 22+. This regrades the checked-in submissions, recalculates the archived predictions and checks all four summaries against real experiment outputs. No model service is needed. |
| Which decisions were consequential? | [Five engineering cases](docs/CASES.md) connect failures to changes, verification and limits. They include an overloaded calendar, uncertain Indian meal recognition, duplicate meals, ambiguous goals and a tied model comparison. |

## Day 6 · Experiment record

| Stage | Tool or model | Record |
|---|---|---|
| Specify | Implementing Codex agent, Git and Node | [Protocol, task, fixtures and grading oracles](https://github.com/nabeel2209-tech/stride-local-coach/commit/faba05c) committed before dispatch. |
| Generate | GPT-6.2 Sol and GPT-6.2 Astra, each with low and high effort requested | [Dispatch order and metadata](evaluation/day6/effort.json) · [Four reviewed answers](evaluation/day6/trials/) · [Frozen prompt](evaluation/day6/task.md) |
| Grade | Node, seeded data and independent reference algorithms | [Grader](tools/grade-trials.mjs) · [Answer hashes and results](evaluation/day6/coding.json) · [Exploratory precision test](tools/effort-probe.mjs) |
| Replay real inference | Offline matcher, quantized MiniLM and Qwen 2.5 7B | [MiniLM](evaluation/day6/minilm.json) · [Failed local backend](evaluation/day6/qwen-default.json) · [CPU replay](evaluation/day6/qwen-cpu.json) · [Summary](evaluation/day6/summary.json) |
| Integrate and verify | Node tests, Playwright with Chrome, GitHub Actions and Pages | [Report generator](tools/study-report.mjs), [case filters and phone layout](tools/experience.mjs), [release checks](tools/verify-release.mjs) and [R13 / S12](evaluation/day6/resolutions.json). |

**Scope of the records.** The implementing agent is OpenAI Codex GPT-6. Its precise variant and effort were unavailable. The four requested settings are explicit invocation arguments. No historical settings were inferred. Codex usage was authorized. Per-trial tokens, billable amounts and comparable generation times were unavailable. No paid inference endpoint or additional credits were used. [Selection rationale, limitations and rubric map](docs/DAY6.md)

## Earlier stages

[Day 1 · baseline](docs/DAY1.md) · [Day 2 · shared plans](docs/DAY2.md) · [Day 3 · recognition](docs/DAY3.md) · [Day 4 · user experience](docs/DAY4.md) · [Day 5 · quality and privacy](docs/DAY5.md)

The stage records below preserve what was known at each release. New results and limitations are recorded above.

# Codex Evidence Pack · Day 5

[Judging guide](docs/DAY5.md) · [Paired CI run](https://github.com/nabeel2209-tech/stride-local-coach/actions/runs/52810760533) · [Independent code review](docs/REVIEW.md) · [Privacy audit](docs/PRIVACY.md) · [Reproduce](evaluation/README.md#day-5-engineering-checks)

| Stage | Work and evidence |
|---|---|
| Inspect | Traced startup, local storage writes, import snapshots, worker lifecycles, HTTP requests and the former branch-only browser workflow. Retained the original revision and the [initial failing CI run](https://github.com/nabeel2209-tech/stride-local-coach/actions/runs/52809184104). |
| Design and build | [db9b991](https://github.com/nabeel2209-tech/stride-local-coach/commit/db9b991) added automatic CI, exact development dependencies, Chrome request interception, lint and static checks. App startup and the core tests remain independent of npm installation. |
| Independent review | With user approval, a separate read-only Codex agent reproduced five defects using fictional Node and jsdom data. It verified the first repairs and found an additional malformed-record case. [Findings and dispositions](docs/REVIEW.md) |
| Fix and retest | [c7a0f98](https://github.com/nabeel2209-tech/stride-local-coach/commit/c7a0f98) protected the diary and released abandoned drafts. [e256df2](https://github.com/nabeel2209-tech/stride-local-coach/commit/e256df2) validated nested data, narrowed a fixture to HTTPS and exercised worker completion with controlled scores. [479a70d](https://github.com/nabeel2209-tech/stride-local-coach/commit/479a70d) reduced local AI inputs and added disconnect checks. |
| Evaluate | The same [11 cases](evaluation/day5/privacy.json) improved from [2 passes](evaluation/day5/baseline.json) to 11. The [five CI jobs](evaluation/day5/ci.json) passed. [Follow-up](https://github.com/nabeel2209-tech/stride-local-coach/actions/runs/52811228365) removed a new complexity warning and added [public byte verification](tools/verify-release.mjs). |
| Preserve | Added a consistency test for the recorded evidence, published the failure counts and resolved [S11](evaluation/day5/resolutions.json) without editing the original issue list. [Commands and artifacts](evaluation/README.md#day-5-engineering-checks) |

**Models and tools.** The implementing and independent read-only agents were both OpenAI Codex GPT-6. No explicit effort setting was available. The reviewer ran separately and did not author the fixes. No coding-model comparison or human sign-off is claimed. Deterministic Node, Playwright, ESLint and SonarJS checks handled repeatable assertions. A local Chrome launch was blocked by the macOS sandbox. Real browser runs used GitHub-hosted Chrome. Node and jsdom were also used locally. The app's MiniLM, CLIP and optional Qwen selections were unchanged. Tests blocked model downloads, substituted a deterministic module for worker completion and used a substitute local interpreter. They do not measure recognition accuracy or live provider behavior. See [Day 3](docs/DAY3.md) for the actual recognition evaluation.

## Workout equipment and motion guides

[Animated examples](evidence/equipment.gif) · [Reported cases](docs/BUGS.md#s01-follow-up--missing-supports-and-unreadable-hand-positions) · [Tests](equipment.test.cjs) · [Chrome verification](https://github.com/nabeel2209-tech/stride-local-coach/actions/runs/52799578602)

| Stage | Evidence |
|---|---|
| Diagnose | The previous guide identified 161 machine scenes but omitted equipment on other movements. Full-body estimates ended at the wrists. The four reported examples exposed missing supports, hand orientation and grip. |
| Implement | [Equipment mapping](equipment.js) combines catalogue details and explicit accessory choices. [Selected views](demonstrations.js) provide dedicated poses for 96 catalogue exercises and additional routine drills. [SVG parts](apparatus.js) use the same joint positions as the moving person. The setup is shared across Library search, routine summaries and individual exercises. |
| Review | Rendered start, intermediate and finish frames locally with jsdom and resvg. The checks exposed a small separation between clasped hands, inconsistent bar heights and a false chair requirement for Sit Squats. Added regression tests for all three. [Fixes and follow-up](https://github.com/nabeel2209-tech/stride-local-coach/compare/f7884a5...bb50d75). |
| Coverage | All 887 records have a diagram and steps. 885 animate and two show static holds. 830 specify equipment, a support, an environment or a partner. The other 57 require none. 873 records offer links to two upstream reference images. Link paths were checked against the pinned archive. The app does not redistribute those photos. |
| Verify | Node v26.15.1 passed 126 tests. The equipment tests sample 33 points for animated prop paths and 65 points for contact checks on the reported guides. The benchmark passed 12,191 assertions across 21 groups. The [browser replay](evidence/equipment/browser.json) covers five viewport sizes, per-exercise Start and Finish, reduced motion and a paused grip detail. |
| Limits | The poses are illustrative. Catalogue-wide tests check drawing geometry, content and controls. Visual inspection covered selected movements. Individual variants, equipment configurations and technique have not been independently reviewed by a trainer. The planner still uses the original equipment eligibility rules. |

The mobile views show [the chair](evidence/equipment/chair.png), [joined hands](evidence/equipment/clasp.png), [the barbell grip](evidence/equipment/grip.png) and [palms on the mat](evidence/equipment/palms.png).

OpenAI Codex (GPT-6) inspected the catalogue, authored the SVG geometry, compared renders, wrote tests and prepared the release. A reasoning-effort setting was unavailable. No inference service was added. Run `node --test`, then `node tools/benchmark.mjs --compare > /tmp/stride-replay.json` and `node tools/day2-probes.mjs /tmp/stride-replay.json`. The isolated Chrome workflow runs `node tools/experience.mjs` with synthetic entries.

# Codex Evidence Pack · Day 4

[Walkthrough and measurement limits](docs/DAY4.md) · [Before and after](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/#day4) · [Chrome run](https://github.com/nabeel2209-tech/stride-local-coach/actions/runs/52715888592)

| Stage | Evidence |
|---|---|
| Baseline | Compared the [old goal form](evidence/day4/before-390-setup.png) with the [new first step](evidence/day4/after-390-setup.png). Retained the earlier Git revision and counted open controls in the same browser. |
| Design and build | Added a non-blocking sample dashboard, an original SVG landscape, staged onboarding and an editable preview that runs the shared calendar on a draft. Progress uses actual completion dates and one shared food ledger. [Implementation](https://github.com/nabeel2209-tech/stride-local-coach/commit/5dce51f) |
| Inspect and revise | Local browser launches failed under macOS sandbox restrictions. An isolated GitHub-hosted Chrome run exposed a small-screen visibility issue. Added a compact setup action, a goal comparison and a separate sample chart. Corrected a desktop false positive with [input hit testing](https://github.com/nabeel2209-tech/stride-local-coach/commit/0cd3d71). |
| Verify | Five viewport journeys, 115 width checks, [raw results](evaluation/day4/browser.json), [progress tests](progress.test.cjs) and [reproduction commands](evaluation/README.md#day-4-browser-journey). Separate simulated DOM checks covered legacy diary review, rollback, three goals and swaps. |
| Boundaries | The full Chrome journey uses local files and fictional inputs. Physical phones, screen readers, user studies and independent review remain open. |

OpenAI Codex (GPT-6) handled source inspection, interface code, test design, visual review and documentation. The session exposed no configurable reasoning-effort value or controlled coding-model comparison. The app uses the existing optional MiniLM matcher. A separate jsdom check with a Node worker bridge ran the pinned model for a fictional gym shoulder goal. The confirmed plan retained ranked exercise, Indian food and evidence IDs. The Chrome journey requires no model download. Calendar previews and chart arithmetic are deterministic and have no new inference cost. No user history was exported.

# Codex Evidence Pack · Day 3

[Bug register](docs/BUGS.md) · [CSV for review](evaluation/day3/bug-register.csv) · [Historical meal replay](tools/meal-history.mjs)

OpenAI Codex (GPT-6) reviewed Git diffs and compared reported symptoms with the tests and saved results. No reasoning-effort setting was exposed. Run `node tools/meal-history.mjs` in a full clone to replay four earlier menu failures against six historical revisions and the checkout. Two separate causes of repeated menus were an index that skipped every other ingredient and a date calculation that treated all earlier dates as day one.

The audit also replayed the 23 held-out cases using cached CLIP features. The predictions matched the published results. For B21, the full frame favoured samosa, while the nearest reference favoured vada. With reference support removed for diagnosis, the same scores produced samosa. This single example explains a regression. The production ranking and test split are unchanged. See the [register](docs/BUGS.md#reproduce-the-checks) for verification commands and limits.

[Interactive results](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/#day3) · [Methods and limitations](docs/DAY3.md) · [Reproduction](evaluation/README.md#day-3-replay)

| Stage | Decision and evidence |
|---|---|
| Establish a baseline | Replayed the regional parser misses and the Day 2 shared planner. Created a separate goal set before changing intent matching. [Prior results](evaluation/day3/before.json) |
| Build a photo benchmark | Collected attributed, openly licensed Commons sources. Scored 20 reference images with leave-one-out retrieval, then reserved 23 for a held-out replay. Kept pixels and model weights outside Git. [Sources](evaluation/day3/photos.json) |
| Implement and compare | Combined regional CLIP prompts, reference retrieval, tile support and non-food checks. Corrected serving units and ingredient equivalents. Added explicit serving memory. Adjusted the constrained menu solver. [Implementation](https://github.com/nabeel2209-tech/stride-local-coach/commit/e157005) |
| Inspect failures | All 12 mixed plates required corrections. Added region review and manual sides, then checked that the candidate policy and predictions stayed unchanged. [Failure cases](evaluation/day3/photo-test.json) |
| Verify | Node tests cover amounts, exclusions, intent, references and controls. A Node bridge ran the actual pinned CLIP worker on B01 and reproduced idli and vada. A jsdom flow injected its computed scores, added sambar, edited grams and confirmed one 522 kcal entry. It also checked serving reset and unknown fragments. |
| Release | Rebuilt the static report with paired metrics, source links and updated tracker. Kept S08 and S09 open for residual target gaps and weighed mixed meals. |

OpenAI Codex (GPT-6) handled source review, coding, testing and analysis. The session exposed no numeric reasoning-effort setting. Quantized MiniLM ran on goal prompts and CLIP ViT-B/32 on public meal and control images. The app continues to use fixed model weights. Deterministic code handles serving conversion, macro arithmetic, eligibility and scoring. The original goal fixture improved while the second set stayed at 15/18. The remaining evidence gaps include independent annotation, true food weights and real coaching outcomes.

# Codex Evidence Pack · Day 2

[Adaptive coaching walkthrough](docs/DAY2.md) · [Before and after](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/#day2) · [Implementation](https://github.com/nabeel2209-tech/stride-local-coach/commit/c9a8d14) · [Raw results](evaluation/day2/verified.json)

| Stage | Decision and verification |
|---|---|
| Reproduce | Replayed the Day 1 failures for S04 and S05. Three calendars exceeded the limit and a confirmed breakfast disappeared in two views. |
| Design | Added a deterministic coordinator above the per-goal engine. Pinned actuals, explained changes and kept unresolved sessions visible. Centralized the profile, menu choices and diary with reviewed migration. |
| Implement | Connected the calendar, goal creation, logging, progress, meal options, quick entry, photo candidates and library. Restricted new menu ingredients to 100 Indian pantry entries. |
| Verify | Used Node tests, synthetic jsdom flows and a local browser. Checked a 17-minute cap, Wednesday unavailable, a shifted Thursday workout and a 412 kcal sample diary entry after reload. The jsdom flow checked three goals, archive, restore, profile migration, duplicate review, rollback, edit and undo. |
| Evaluate | The three-goal replay retained all 270 minutes across nine dates. A new 21-day Indian menu matrix checked 458 swaps. Some slots had fewer than two alternatives. [Tests](coach.test.cjs) and [reproduction commands](evaluation/README.md#day-2-replay) are included. |

OpenAI Codex (GPT-6) handled design, code, testing and documentation. No reasoning-effort setting was exposed. The existing browser and optional local models are unchanged. Deterministic coordination makes budget enforcement and data migration repeatable. The replay uses synthetic fixtures and does not measure user outcomes, photo accuracy or clinical safety.

# Codex Evidence Pack · Day 1

[Interactive report and issue tracker](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/) · [Judging map](docs/DAY1.md) · [Architecture](docs/ARCHITECTURE.md) · [Requirements](docs/REQUIREMENTS.md) · [Exact replay commands](evaluation/README.md)

## What Codex did

| Stage | Work and verification | Trace |
|---|---|---|
| Reproduce and design | Inspected both reported curl guides and the body-only SVG renderer. Traced library and routine calls to the same code. Separated fixed machine geometry from moving attachments. | [Before](https://github.com/nabeel2209-tech/stride-local-coach/commit/d852e6f) · [Machine change](https://github.com/nabeel2209-tech/stride-local-coach/commit/9feb1e9) |
| Exercise the design | Rendered motion samples with jsdom, resvg and gifenc. Checked contact paths and reduced-motion controls. Compared old and current renderers on the same 887 entries. | [Recorded animation](evidence/machines.gif) · [Contact tests](machines.test.cjs) |
| Evaluate the system | Built a Node matrix spanning all 30 focus areas, four equipment choices and three levels. Ran the deployed worker code through a Node bridge and saved raw predictions from a paired comparison. | [Initial failures and experiment](https://github.com/nabeel2209-tech/stride-local-coach/commit/b888bf5) |
| Diagnose and repair | Traced off-list stretches to the equipment exception and water jogging to a substring match. Both added tests failed before the patch. Replayed the matrix with the same exclusions and model settings. | [Correction](https://github.com/nabeel2209-tech/stride-local-coach/commit/3f5b627) · [Verified results](evaluation/baseline/verified.json) |
| Document and release | Linked risks to acceptance criteria, generated a static report, tested filters, checked the release script list and verified the app using a simulated DOM. | [Report generator](tools/report.mjs) · [Evidence integrity tests](evaluation.test.mjs) · [Open and verified issues](evaluation/issues.json) |

## Model and effort record

OpenAI Codex (GPT-6) handled code inspection, implementation, test design, diagnosis, documentation and release checks. The session did not expose a numeric reasoning-effort setting, token cost or controlled alternative coding run. Those fields are unreported. The evidence for this stage is the sequence of inspectable artifacts and outcomes. A controlled coding comparison remains S12.

The app's pinned quantized MiniLM worker ran twice on the same 24 synthetic prompts. A deterministic offline baseline tests whether local inference earns its download and startup overhead. The hybrid matched five more indirect prompts, with no change in direct or general-fallback totals. Both runs yielded 17/24 versus 12/24 for offline matching. [Per-case predictions, revision, runtime digest and timings](evaluation/baseline/minilm-verified.json) include failures. The Node worker bridge reuses the loaded model. User-facing startup latency requires a real-browser trial.

Use deterministic code for exclusions, catalog ID checks, calorie arithmetic, SVG geometry and repeatable evaluation. This makes the checks cheap to rerun and failures traceable to a fixture. CLIP image inference and local Qwen were outside this Day 1 comparison. Previous evidence entries below describe earlier work. Their test counts and limitations apply to those revisions.

## Release status

The final local Day 1 run passed 92 Node tests and all 16 offline benchmark groups. A separate future-feature probe reproduces two open failures. At that revision the app had no cross-goal time coordinator or shared food ledger. Tests do not establish physical phone layout, medical or nutritional validity, or an independent code review.

# Machines and cable attachments

OpenAI Codex (GPT-6) reproduced the missing apparatus in the arm curl and rope hammer curl. The previous photo landmarks described a body only. The new local SVG renderer pairs authored poses with machine frames, attachments and moving contact points. All 149 machine or cable entries and 12 additional setups use these illustrations. There is no new runtime model or external image request.

![Arm curl machine, low pulley with split rope and leg extension](evidence/machines.gif)

Run `node --test machines.test.cjs` to audit coverage, path updates across 33 samples per exercise and the wrist contacts and stack travel for both curls. The preview uses the app's SVG playback in jsdom, rendered by resvg and gifenc at 25 fps. These are simplified mechanical illustrations. Visual inspection and numerical checks cannot establish exercise safety, exact machine fit or realistic loading.

# Single-meal choices and serving adjustments

OpenAI Codex (GPT-6) traced how the initial portion search could switch proteins, separated recipe selection from serving weights, added the meal picker and wrote regression tests. The picker reuses the existing ingredient and recipe rankings, including any saved model preferences. No new model call, training or remote food diary is required.

For the selected date, Stride tries up to 14 rotations of the requested meal against the other displayed recipes. It subtracts logged food, preserves measured amounts and runs the local serving search for each candidate. The comparison weights relative squared errors in calories, protein, carbohydrate and fat by 5, 2, 1 and 1. It includes different main ingredients and prioritizes familiar workout combinations. These weights and the six-option display limit are product choices. The solver is approximate and can leave a gap. Without a daily target it offers recipe changes with standard or selected portions.

Run `node --test` for 84 tests. `meal-options.test.cjs` compares previewed and saved totals across six slots, reloads, independent dates, undo, changes to workout and serving sizes, manual entries, weighed snacks, limited ingredients and dietary restrictions. A jsdom walkthrough also exercised the buttons, weekly navigation, logging, unsaved text and the whole-day reset. A fictional training day offered six alternatives per slot and every selected preview matched its saved totals. The DOM tests simulate browser APIs and do not verify layout on a physical phone. No clinical validation was performed.

# Date-based menu rotation and meal-specific preferences

OpenAI Codex (GPT-6) reproduced a sequence of identical menus on dates before the goal start. The previous implementation clamped all such dates to zero. The parser also discarded meal labels and merged familiar foods into one list. The fix uses signed day offsets, separate meal preferences, workout-day rotation and a seven-day preview. Rest days and logged sessions use the same calendar as the planner. Local logic rotates foods and fits remaining portions. No new inference service or profile upload is involved.

The planner uses USDA SR Legacy records and adds the [Vijay Gold medium poha product listing](https://www.bigbasket.com/pd/40216184/vijay-medium-poha-1-kg/) for dry rice flakes. See README for portion and ingredient assumptions. Variety depends on available recipes and dietary restrictions. The parser recognizes supported foods and familiar patterns. It cannot infer an exact recipe or a supplement brand from text.

Run `node --test` for 75 tests. Regression cases cover dates spanning a year boundary and a future goal start, preference migration, menu variety, explicit quantities, dietary restrictions, moved workouts, replacements and day-specific swaps. Simulated DOM tests verified a saved profile upgrade, preserved food logs, shopping-list conflict controls, week navigation and workout meal logging. One unrestricted fixture yielded seven different suggestions for each main slot and snack over seven days. No clinical evaluation was performed.

# Routine summaries and animated movement guides

OpenAI Codex (GPT-6) implemented a display layer over the existing session planner using the supplied visual reference. The app computes scheduled day numbers, per-category minutes, interval cues and the next session locally. A category shortcut goes to its first occurrence. Earlier logs preserve actual minutes separately from the original timed steps. No new model inference or training is involved.

The SVG renderer uses existing MoveNet landmarks with hand-authored sequences for selected common movements. It aligns photo poses, interpolates limb angles and draws a faded starting pose with a direction arrow. Animations stop outside the viewport. Reduced motion defaults to a still reference. Of 887 exercises, 868 have a movement preview and 19 show a still pose. These are approximate projections, with no form assessment or professional validation. The 2.6-second loop is a visual aid. Exercise timing comes from the plan.

![Squat, wall slide and bridge at 25 frames per second](evidence/routine.gif)

Run `node --test` for 68 tests, including category totals across 30 areas, mixed sections, effort history, finite animation coordinates and squat foot positions. A jsdom walkthrough with simulated visibility and animation frames checked navigation, playback, reduced motion, logging and review. The sample GIF was rendered from the app's SVG output using resvg and gifenc. Headless Chrome failed to launch in the sandbox, so these checks do not verify full page layout on a physical phone.

# Photo diary, usual meals, goal manager and movement guides

OpenAI Codex (GPT-6) implemented the local UI, meal ranking, portion heuristics, goal management, diagrams, build scripts and tests. The hosted planner continues to use MiniLM for semantic ranking. Ingredient frequencies, restrictions and macro calculations run locally.

## Photo recognition

Transformers.js 2.17.2 runs quantized [CLIP ViT-B/32](https://huggingface.co/Xenova/clip-vit-base-patch32/tree/6b7c523703ae26e39be4b03774966f8571c7f523) in a browser worker. The checked-in index holds 47 food prompt embeddings and a non-food prompt. Cosine similarity on a full frame and nine crops suggests dishes. Region counts and typical portions give editable serving guesses. The thresholds are heuristics. There is no calibrated accuracy, depth measurement or reliable ingredient detection. No model weights or meal images are bundled.

One smoke test used a resized and cropped copy of [Idly Chutney Sambar by Sarathprabhavu](https://commons.wikimedia.org/wiki/File:Idly_Chutney_Sambar.jpg) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Node ran the worker code with a JPEG decoder, a local copy of the same browser runtime and a worker shim. Idli was the top full-image match and won seven of nine regions, yielding an estimated three pieces. Sambar and chutney were optional sides. This single example cannot establish recognition accuracy or verify portions. The phone camera itself was not tested.

Rebuild the index with Node 22+ and a local copy of [the browser runtime](https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js) saved as transformers.mjs. Run the following from the repository root. Model files download on demand.

```sh
node tools/build-food-index.mjs /path/to/transformers.mjs
```

## Movement guide production

The offline extraction uses [MoveNet SinglePose Thunder](https://huggingface.co/Xenova/movenet-singlepose-thunder/resolve/38296077a99667cdad67af5096ce7eeb9b327453/onnx/model.onnx) and the [Free Exercise DB archive](https://codeload.github.com/yuhonas/free-exercise-db/zip/40ffb4040e8a7cc3f54d9f2b112ee24ad2a150f0). Python with ONNX Runtime 1.19.2, Pillow 11.3.0 and NumPy 2.0.2 produced 1,729 usable frames for 870 exercises. The rest use related or hand-authored poses. Free Exercise DB provides 885 sets of steps. Stride supplies instructions for Iron Cross, Side Jackknife and additional session drills. Estimated landmarks may be incorrect or obscured. Diagrams have no equipment or load information and have not been professionally reviewed.

```sh
python3 tools/build-frames.py /path/to/movenet.onnx /path/to/free-exercise-db.zip
```

## Verification

Run `node --test` for 63 tests. Cases include all 887 guide outputs, 47 food label conversions, synthetic region scores, user exclusions, repeated ingredients, the archive and the developer toggle. Nutrition retains the 7,793 USDA entries and adds [Everest paneer](https://www.tesco.com/shop/en-GB/products/282412588) as a product-specific example. Recipes and portions vary.

A simulated DOM walkthrough created four fictional plans, switched goals, toggled developer mode, archived and restored goals, and opened session diagrams. The photo UI replayed the worker scores described above. Adding sambar and coconut chutney yielded a 507 kcal estimate with 15 g protein, 81 g carbohydrates and 14 g fat. Confirming breakfast left 1,863 kcal against a fictional 2,370 kcal target and changed the lunch suggestion.

# Meal descriptions and menu rotation

OpenAI Codex (GPT-6) added local portion parsing, ingredient-based nutrient estimates, optional MiniLM suggestions for unknown text, and rotation across compatible recipes. The model ranks candidates only. Weights and nutrition use local calculations. Recipes and serving defaults are estimates.

Node ran 56 passing tests. A simulated DOM walkthrough used a 2,370 kcal target. Three idlis with one katori of sambar and two tablespoons of coconut chutney yielded an estimated 507 kcal, leaving 1,863 kcal. The lunch suggestion changed. A seven-day sample with Indian staples produced seven distinct names per main meal slot. This is a sample, not a guarantee across restricted ingredient lists.

# Profile targets and remaining meals

OpenAI Codex (GPT-6) implemented the eight adult DRI equation variants from Health Canada, goal assumptions and a bounded local portion optimizer. See README for sources and assumptions. MiniLM does not receive the target profile. App eligibility limits are ages 19–100, height 120–230 cm, weight 30–300 kg, BMI 18.5 to below 45, BMI at least 20 for loss, and an estimate of 1,500–5,500 kcal. These software boundaries are not clinical cutoffs.

Node ran 51 passing tests. Additional cases exercise equal-energy meals with different macros, profile validation, overages, constrained pantries, diary preservation and exercise accounting. A jsdom walkthrough used a fictional profile with a 2,370 kcal maintenance estimate and a 1,000 kcal breakfast. The diary showed 1,370 kcal left and changed the lunch suggestion. Removing the profile preserved the food log. No clinical validation was performed.

# Workout-aware daily nutrition and diary

OpenAI Codex (GPT-6) implemented local meal logging, exercise aggregation, and deterministic macro-based reranking of eligible recipes. No new model or API is required. The serving adjustments are engineering estimates, without clinical validation. Node ran 44 passing tests including separate suggested and eaten totals, multiple completed workouts, replacements, goal dates, and portion changes. A simulated DOM walkthrough covered confirming food, weighed and manual replacements, edits, deletion, date changes and restoring local storage.

# Indian recipe planning

OpenAI Codex (GPT-6) added ten South Indian breakfast templates, meal assembly, household measures and recipe tests. Browser MiniLM ranks eligible breakfast options during AI goal creation. Local code computes portions and estimated macros from existing USDA records, including dry rice and black gram equivalents for batter. The [Directorate of Pulses Development](https://www.dpd.gov.in/Pulses%20in%20India-Final.pdf#page=78) describes black gram and its use in idli and dosa. Portions and yields are developer estimates. Recipes were not kitchen tested.

Node ran 38 passing tests. Recipe coverage includes selected-only menus, scaled amounts, vegan substitutions, AI ranking with controlled scores, rotation and measured snacks.

# Nutrition availability fix

OpenAI Codex (GPT-6) updated the deterministic menu builder and ingredient controls. No new model or nutrition values were added. Node ran 32 passing tests, including a 30-day rotation for three diets, a missing oil group, limited shopping lists and conflicting exclusions. See nutrition-india.test.cjs. This verifies menu construction only, without assessing nutritional adequacy.

# Hosted browser AI

[Public app](https://nabeel2209-tech.github.io/stride-local-coach/) · [Deployment](https://github.com/nabeel2209-tech/stride-local-coach/actions/runs/50597214178)

OpenAI Codex (GPT-6) added the static deployment and on-device semantic matching. Transformers.js 2.17.2 runs quantized Xenova/all-MiniLM-L6-v2 with mean pooling and normalized 384-dimensional embeddings. The model ranks candidates by cosine similarity. The existing planner provides the schedules, progression and nutrient calculations. Hosted mode has no dependency on the Ollama server. No model weights were committed.

Node 26 ran 28 passing tests with `node --test`. An external smoke test fetched the published HTML and scripts, exercised the form in jsdom and ran the published worker in Node worker_threads with the CDN runtime and real model. The test used a local module path for the downloaded runtime. For a fictional gym shoulder goal it saved two exercise IDs, seven USDA IDs and six research IDs. Chrome could not start in this sandbox, so this check does not verify a physical phone or browser-specific restrictions. Model downloads require access to jsDelivr and Hugging Face.

# Codex Evidence Pack · Stride v0.4.0

[Planner tests](personalization.test.cjs) · [Session](evidence/session.png) · [Menu](evidence/meals.png) · [Dashboard](evidence/desktop.png)

## Catalog planning and verification

1. OpenAI Codex (GPT-6) implemented ranking, browser controls, model validation and tests. Python rebuilt the two JS data files from the v0.3.0 inputs below without changing the rebuilt files. No new papers were extracted in this stage. The 76 records inform retrieval, explanation and selected rules. Drafts remain outside runtime.
2. Node 26.13.1 ran 26 tests with zero failures. Across compatible advanced profiles with explicit preferences, all 887 exercise IDs were reachable. 1,782 of 7,793 classified foods have automatic meal roles. All rows resolve by USDA ID for weighed custom foods and logs. Tests include Zottman curls, cooked spelt, measured pizza replacing a snack, exclusions across variants, recovery, exercise order and date isolation.
3. Playwright Core drove Chrome with fictional profiles on desktop and mobile. For “Build broader shoulders” with full gym access, local Ollama Qwen 2.5 7B returned a foundation plan with Cable Shoulder Press, Cable Rear Delt Fly, Cable Seated Lateral Raise and Chair Upper Body Stretch. The first session contained those four movements in order. All five returned USDA IDs (175168, 173718, 169229, 170407, 170287) appeared on day one. The workout included strength, muscle, loadRange and flex. The protein comparison stayed off until opt-in. This single trace demonstrates integration only.
4. Both the local server and file-mode fallback passed browser checks for saving goals, logging, reload, a vegan menu with spelt and tofu exclusion, a 200 g banana snack replacement and its removal, library search and mobile width. File mode used local ranking without Qwen. Captures show the server run. The browser driver ran outside the release archive.

Menus, name matching, equipment filters and training adjustments are experimental. They cannot establish safety, event readiness, dietary adequacy or allergy suitability. Individual studies cover specific populations. No expert review or user outcome testing was performed.

## Earlier releases

# Codex Evidence Pack · Stride v0.3.0

[Research records](sources.json) · [Search](evidence/library.png) · [Daily menu](evidence/meals.png) · [Workout](evidence/session.png)

## Data and models

1. OpenAI Codex (GPT-6.3 Astra) queried Europe PMC for systematic reviews and meta-analyses, screened indexed abstracts and wrote 63 scoped summaries with PubMed links. Selection was targeted, without a systematic quality assessment. No new clinical or expert review was conducted. The original Qwen candidate file stays outside runtime. The research snapshot has 76 findings across 74 distinct URLs.
2. Python converted the USDA FoodData Central SR Legacy CSV release to 7,793 foods with complete energy, protein, carbohydrate and fat records. Fiber and five micronutrients are included where reported. 98 selected menu ingredients link to USDA IDs. The Free Exercise DB snapshot contains 887 exercise descriptions, including two metadata-only entries. The code selects from 64 named catalog movements plus the original exercises and new sport drills.
3. Local Qwen 2.5 7B receives relevant research summaries and permitted exercise IDs with the user's goal and planning constraints. The browser checks equipment, experience, exclusions and preferences. Program duration, effort adjustments and food calculations use JavaScript. Exact times, selection weights, menus and exercise sequences remain experimental design choices.
4. The live API returned swimming, cycling and running for triathlon, badminton, coordination and balance for badminton footwork, and glutes with Leg_Press for gym-based glute training. Goal-specific examples demonstrate routing, not verified training outcomes.

## Reproduction and checks

Follow [README](README.md) for build and run instructions. Input SHA-256 digests follow.

```text
e8a035c4656705f139901ee7f9b35247c8751aa621f45d2138d877dd41fc6cc9  exercises.json
b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0  USDA SR Legacy CSV ZIP
```

Node ran 19 passing tests, including all 30 areas, catalog ID checks, schedule limits, food exclusions, micronutrient gaps, equipment variants and goal isolation. The fiber check detected a missing value for cooked tempeh, so the app omits a daily fiber total for that menu. Chrome via Playwright Core exercised local Qwen and offline matching, preferences, logging, persistence, mobile layout and library search. Searching raw bananas at 200 g yielded 178 kcal. Browser tests used fictional profiles and ran outside the release archive.

Historical notes below describe earlier releases. For previous captures use the corresponding Git tag.

---

# Codex Evidence Pack · Stride v0.2.0

[Repository and history](https://github.com/nabeel2209-tech/stride-local-coach/commits/main/) · [Source records](sources.json) · [Local model drafts](candidates.json)

## Research and integration

- Codex (GPT-6.3 Astra) located and summarized 13 findings from 11 distinct research and guidance URLs. The evidence spans are short excerpts from abstracts and public guidance, not a systematic review. Each record includes its population, source location and relevant numerical units. Commit f033e27 includes the source records, draft extraction and USDA build script.
- Local Ollama Qwen 2.5 7B processed 13 excerpts. Seven outputs passed the verbatim-span test. Six failed (strength, flexibility, balance, hiking, taper and protein). The fuel draft placed the time unit in a limitations field. All drafts remain pending review. None are imported by the app. The runtime uses separately transcribed, source-checked findings and experimental application logic. No external expert review was performed.
- The offline snapshot includes calories, protein, carbohydrate and fat per 100 g from 24 USDA SR Legacy records. The app computes totals before rounding. The diet examples and exercise sequences are authored for this prototype. The five-minute adjustments, portion choices and activity scheduling are implementation choices.
- Commit c047fe2 adds the evidence panels, local model context, day-specific meals, exclusions, portion matching, equipment choices and exercise variations. Codex implemented the planner and tests. Qwen proposes training areas, a sequence variant and a food base. The browser applies constraints. No weights were trained.

## Verification

Node 26.13.1 passed 14 tests with `node --test`. Checks cover all 17 areas, time budgets, recovery spacing, goal separation, schedule changes, model evidence isolation, USDA arithmetic, ingredient restrictions, logged exercise and opt-in protein comparisons.

Chrome via Playwright Core exercised file and local server modes. Tests created independent goals, logged a session, reloaded history, opened sources, excluded tofu, updated the diet, checked the 70 kg reference and navigated daily menus. Desktop and mobile screenshots use fictional data.

Qwen initially added unrelated coordination to a shoulder goal and omitted the primary activity for cycling and hiking. After the matching correction, local API tests returned hiking / legs / core for hiking, cycling / legs / core for a 100 km cycling event, and grip / pulling / core for bouldering. These checks verify focus selection. The planner has no technical climbing instruction or race-readiness model.

[Workout](evidence/session.png) · [Menu](evidence/meals.png) · [Dashboard](evidence/desktop.png) · [Mobile](evidence/mobile.png)

---

# Codex Evidence Pack · Stride v0.1.0

[Repository](https://github.com/nabeel2209-tech/stride-local-coach) · [Commit history](https://github.com/nabeel2209-tech/stride-local-coach/commits/main/)

## Stages and models

| Stage | Model or implementation | Evidence |
| --- | --- | --- |
| Project setup | OpenAI Codex, GPT-6.3 Astra | 2b05e59 · AGENTS.md and ignore rules |
| Local inference | Codex implementation, Ollama Qwen 2.5 7B inference | 254afbd · model.mjs, server.mjs and sample.txt |
| Planning and extraction correction | Codex, Qwen 2.5 7B retest, deterministic JavaScript planner | 5d056d5 · engine.js and population prompt |
| User interface | Codex, HTML/CSS, original canvas landscape | 0e4269f · app.js, index.html and style.css |
| Verification | Codex, Node test runner, Chrome via Playwright Core | b0092f5 · engine.test.cjs and screenshots below |

Codex authored the code and documentation. Qwen ran locally via Ollama 0.32.15 under the tag qwen2.5:7b. No fine-tuning, hosted inference API or model training was performed. The release uses a hand-authored activity library. Model output helps choose focus areas. JavaScript builds the schedule and food suggestions.

## Observed model runs

The sample input is a short excerpt from the [ACSM resistance training update](https://acsm.org/resistance-training-guidelines-update-2026/). The initial extraction assigned the training objective to the population field. After a prompt correction, the second run returned these fields.

```json
{
  "status": "pending_review",
  "population": "unknown",
  "dose": "~10 sets per muscle group",
  "limitations": "unknown",
  "quote": "Aim for higher weekly volume (~10 sets per muscle group)"
}
```

The passage omits the population. The full source covers healthy adults. Exact quote matching checks text presence only. The one-sample retest shows a specific correction and gives no estimate of accuracy across papers.

In the browser, the goal “Build broader shoulders” produced the primary area “shoulders” and the question “How many days per week do you currently train your shoulders?” The model question is informational. The form uses confirmed fields to construct the plan. The same browser workflow in file mode displayed the offline label and matched shoulders.

## Release checks

- Node v26.13.1, `node --test` — five passed, zero failed. Coverage includes year rollover, minimum and maximum session time, effort changes, goal isolation and meal context.
- Headless Chrome, desktop 1280 × 900 and mobile 390 × 844. Created a shoulder goal, recorded eight raises and hard effort, reloaded, verified history, added a marathon goal with zero completed sessions, switched back, changed the menu and navigated weeks. Both loopback and file-mode runs passed with no uncaught page errors or mobile horizontal overflow.
- The sample artwork and the screenshots use fictional data. Browser checks were run externally during development. Only the Node tests are bundled as executable tests.
- Clinical outcomes, event readiness and dietary adequacy were outside these tests. All exercise and food suggestions remain prototype content.

[Original screenshots](https://github.com/nabeel2209-tech/stride-local-coach/tree/v0.1.0/evidence) · [Run locally](README.md)
