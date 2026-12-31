# Stride bug register

## Day 7 · S14 ambiguous goals

| Reproduction | Root cause | Change | Verification and remaining work |
| --- | --- | --- | --- |
| Enter “I want to run a book club”, “Finish a marathon of films this weekend” or “Get better at my tennis video game”. | Sport keywords and subsequent model ranking could assign a training goal without checking context. | Check context before matching or inference, ask for a physical activity and clear stale overrides after edits. | All three now pause. False assignments on the expanded controls fell from 15/20 to 0/20. Independent evaluation remains open. [Paired results](DAY7.md) |
| During development, enter “I want to join the running club for a 10K”. | The first context rule interpreted club membership as managing a club. | Distinguish the noun phrase from the verb and preserve distance cues. | D73 and all 11 other new training cases passed. [Regression tests](../intent.test.mjs) |

**Day 6 update** · [S14](../evaluation/day6/issues.json) records false fitness matches for unrelated prompts, with [case-level results](DAY6.md#failure-analysis).

**Day 5 update** · [Five independent review findings, causes, changes and retests](REVIEW.md) · [Paired browser replay](DAY5.md). The counts below preserve the earlier snapshot.

**Through Day 3** · [Code under review](https://github.com/nabeel2209-tech/stride-local-coach/tree/df8dd893d840f43aae26648e61b9b4c861e8a05a) · [CSV](../evaluation/day3/bug-register.csv) · [Issue tracker](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/#issues) · [Evidence pack](../EVIDENCE.md)

Of **16 issues**, **13** have a verified fix for the reported case, **2** remain open and **1** has only a single successful retest. Both P0 issues, the highest priority, passed replay. The biggest remaining gaps are mixed-plate recognition and macro balance with a restricted pantry.

| Area | Verified | Open | Single retest |
|---|---|---|---|
| [Shared calendar and food diary](#shared-calendar-and-food-diary) | S04, S05 | — | — |
| [Nutrition and photos](#nutrition-and-photos) | — | S08, S09 | — |
| [Menus and food text](#menus-and-food-text) | H03–H07, S07 | — | — |
| [Exercise selection and movement guides](#exercise-selection-and-movement-guides) | S01–S03 | — | — |
| [Goal matching and research extraction](#goal-matching-and-research-extraction) | H02, S06 | — | H01 |

S01–S09 retain their tracker IDs, priorities and [requirements](REQUIREMENTS.md). H01–H07 identify earlier findings reconstructed from commits, tests and model records. Those findings had no assigned priority. S10–S13 cover planned usability, engineering, evaluation and release work. They are outside these defect counts.

Each verification applies to the named case. Results on synthetic plans and labelled examples do not establish accuracy on every goal or meal.

## Shared calendar and food diary

### S04 · Three goals exceeded one daily time limit

**Verified** · P0 · R09 · Day 2 · [Evidence](../evaluation/day2/verified.json) · [c9a8d14](https://github.com/nabeel2209-tech/stride-local-coach/commit/c9a8d1419576107b497f76f52a42da134e0340a2)

- **Reproduce** — Schedule hiking, shoulders and running for 30 minutes each on the same three days. Set a daily limit of 45 minutes.
- **Root cause** — Each goal checked its own schedule. No step added the minutes across goals.
- **Fix** — The coordinator reserves recorded workouts first, fits other sessions around availability and recovery, and flags any work that cannot fit.
- **Verification** — Three 90-minute dates became nine 30-minute dates. The plan retained all 270 minutes and no date exceeded the limit.
- **Scope** — Two sessions used the optional extra week. The planner cannot guarantee a fit under tighter constraints.

### S05 · A logged breakfast disappeared when switching goals

**Verified** · P0 · R10 · Day 2 · [Evidence](../coach.test.cjs) · [c9a8d14](https://github.com/nabeel2209-tech/stride-local-coach/commit/c9a8d1419576107b497f76f52a42da134e0340a2)

- **Reproduce** — Log 475 kcal under the first of three goals and open the other two for the same date.
- **Root cause** — The selected goal owned the food diary and calorie budget. Changing goals switched the underlying data.
- **Fix** — All goals share one profile, diary and daily menu. Migration asks users to review potential duplicates and keeps workout histories separate.
- **Verification** — The three views changed from 475 / 0 / 0 to 475 / 475 / 475 kcal. Each showed 1,831 kcal remaining from 2,306. The diary contains one breakfast.
- **Scope** — Similar imported entries with different amounts may still need manual review.

## Nutrition and photos

### S08 · A restricted menu comes close on calories but misses macro targets

**Open** · P1 · R07 · Day 3 · [Evidence](../evaluation/day3/after.json) · [e157005](https://github.com/nabeel2209-tech/stride-local-coach/commit/e157005c8d7ed4c0757ebe0f8e0f0dd8dcba0d03)

- **Reproduce** — Run the nine-ingredient vegan menu for seven days. The list includes almonds and no eligible oil.
- **Contributing factors** — The initial search could not add selected nuts to main meals as a fat source. The remaining ingredient and portion limits constrain the fit.
- **Mitigation** — The planner can add 5–15 g of selected nuts or seeds when eligible. It shows remaining shortfalls and preserves exclusions.
- **Verification** — All seven days came within 10% of target calories. Mean absolute error fell from 10.69% to 6.42% for calories, 67.16% to 48.05% for fat and 25.09% to 21.94% for carbohydrate.
- **Next check** — Fat and carbohydrate both missed the 10% comparison band on all seven days. Compare against a wider search with the same foods before declaring a target infeasible.

### S09 · Photo estimates miss sides and sometimes replace the main dish

**Open** · P1 · R08 · Day 3 · [Evidence](../evaluation/day3/photo-test.json) · [e157005](https://github.com/nabeel2209-tech/stride-local-coach/commit/e157005c8d7ed4c0757ebe0f8e0f0dd8dcba0d03) · [5579b83](https://github.com/nabeel2209-tech/stride-local-coach/commit/5579b83430aeb61581a8f44ab4dda13983e3533b)

- **Reproduce** — Inspect held-out B01, a mixed breakfast, and B21, a samosa. Compare the labelled dishes with the automatic selections.
- **Contributing factors** — B01 had only one supporting reference per side. Chutney ranked first in one of nine image regions and sambar in none, so neither cleared the selection rules. On B21 the nearest vada reference outweighed the full-image samosa match.
- **Mitigation** — The model now uses regional prompts, reference images and a non-food check. People can inspect regions, add sides and correct weights before saving.
- **Verification** — The model identified all dish families without extras on 5/19 meals, up from 1/19. All 12 mixed plates still needed edits. B21 regressed from samosa to vada. All four empty settings were rejected.
- **Next check** — Test on new, independently labelled mixed plates with measured portions. No photo in this set had a reference weight. Gram error is unknown.

## Menus and food text

### H03 · One missing food group erased the entire menu

**Verified** · [Evidence](../nutrition-india.test.cjs) · [92185a5](https://github.com/nabeel2209-tech/stride-local-coach/commit/92185a5e16aa0f1ed53f3772487c69007f810485)

- **Reproduce** — Exclude every ingredient tagged as fat while leaving other groups available.
- **Root cause** — The menu builder returned immediately if any ingredient group was empty.
- **Fix** — The planner assembles dishes from permitted ingredients, flags missing groups and keeps the partial menu.
- **Verification** — The same exclusions produced zero dishes before and four after. A separate rice, dal and cucumber test keeps three dishes.

### H04 · Two ingredient choices still produced the same meals

**Verified** · [Evidence](../food-text.test.cjs) · [13bfbe3](https://github.com/nabeel2209-tech/stride-local-coach/commit/13bfbe3553544048b51bbf195494381b81658e7b)

- **Reproduce** — Offer two grains, two pulses and two vegetables for seven days.
- **Root cause** — Advancing two positions per day in a two-item list always returned the same item. Breakfast also had too few preparations.
- **Fix** — The planner rotates by day and meal so each choice is reachable. More preparations use the same staples.
- **Verification** — Distinct breakfast, lunch and dinner names went from 1 / 1 / 1 to 3 / 2 / 2. No other ingredients entered the menu.

### H05 · Every date before the goal start repeated day one

**Verified** · [Evidence](../meal-rotation.test.cjs) · [9499ac4](https://github.com/nabeel2209-tech/stride-local-coach/commit/9499ac4048fd676ab7638b521b079097b3f078cf)

- **Reproduce** — Set the goal start to 1 January and compare 25–31 December with seven available breakfasts.
- **Root cause** — The date calculation replaced every negative day offset with zero. Each date used the same position in the menu rotation.
- **Fix** — The planner keeps signed day offsets and rotates through dates on both sides of the start date and year boundary.
- **Verification** — Each meal slot went from one distinct dish to seven across the same week, including snacks.
- **Scope** — This result depends on available choices. A smaller pantry can legitimately repeat dishes.

### H06 · Usual foods lost their meal labels

**Verified** · [Evidence](../meal-rotation.test.cjs) · [9499ac4](https://github.com/nabeel2209-tech/stride-local-coach/commit/9499ac4048fd676ab7638b521b079097b3f078cf)

- **Reproduce** — Enter separate preferences for breakfast, dinner, pre-workout and post-workout meals.
- **Root cause** — The parser stripped meal labels and pooled familiar ingredients. The planner could not tell which foods belonged to each meal.
- **Fix** — The parser retains labels by meal and recovers them from saved text. Workout meals rotate on training dates.
- **Verification** — The parser retained zero of four meal labels before and all four after. Moving a logged workout also moves its workout meals.

### H07 · Changing one meal could change another recipe during portion fitting

**Verified** · [Evidence](../meal-options.test.cjs) · [d852e6f](https://github.com/nabeel2209-tech/stride-local-coach/commit/d852e6f79dccd86a1f846fe1ef9e0ffd6b41c8bb)

- **Reproduce** — Preview a replacement breakfast with a calorie target. Compare lunch and dinner ingredients before and after saving and reloading.
- **Root cause** — The portion search could substitute a main protein while adjusting quantities. The earlier rotation also applied to the whole date.
- **Fix** — The picker saves choices by date and meal. It locks other recipes and main proteins before resizing remaining portions.
- **Verification** — All 458 Indian menu swaps preserved other recipes and matched the preview after reload. Separate tests cover six meal slots, measured portions and undo.
- **Scope** — This risk was identified during development of the single-meal picker. The earlier version offered a whole-day swap.

### S07 · Regional dishes and household measures failed to parse

**Verified** · P1 · R06 · Day 3 · [Evidence](../day3.test.cjs) · [e157005](https://github.com/nabeel2209-tech/stride-local-coach/commit/e157005c8d7ed4c0757ebe0f8e0f0dd8dcba0d03)

- **Reproduce** — Try “1 glass milk”, “3 medu vadas”, “2 appams”, “one bowl of rasam” and “one and a half katoris of dal”.
- **Root cause** — The parser stripped the final s from glass. Some dish names, plural forms and fractional measures were missing.
- **Fix** — The parser checks units before stripping plurals, recognises regional names and fractions, and prioritises explicit weights over editable defaults.
- **Verification** — Exact matches rose from 12/16 to 16/16 on the original cases and from 8/16 to 16/16 on the Indian cases. All six Indian review controls were flagged.
- **Scope** — The tests verify specified serving assumptions. Real portion sizes and recipes vary.

## Exercise selection and movement guides

### S01 · Machine and cable animations showed only the person

**Verified** · P1 · R04 · Day 1 · [Evidence](../machines.test.cjs) · [9feb1e9](https://github.com/nabeel2209-tech/stride-local-coach/commit/9feb1e91012d6db604aa33e752f099e63742a41d)

- **Reproduce** — Open Machine Bicep Curl and Cable Hammer Curls in a routine or the library.
- **Root cause** — The renderer drew body landmarks and an arrow. Those landmarks contained no equipment geometry.
- **Fix** — The renderer draws a frame and moves levers, cables and grips with the figure’s joints.
- **Verification** — Apparatus coverage rose from 0/149 to 149/149. The tests check hand contact and weight-stack movement for both curls.
- **Scope** — The tests check drawing geometry. They do not validate exercise technique.

#### S01 follow-up · Missing supports and unreadable hand positions

**Day 4 follow-up** · [Playback checks](../equipment.test.cjs) · [Animation preview](../evidence/equipment.gif)

- **Reproduce** — Open Chair Lower Back Stretch, Standing Biceps Stretch, Finger Curls and Kneeling Forearm Stretch. Compare the illustrations with the written setup.
- **Root cause** — Machine scenes covered selected IDs. The remaining renderer had only 13 body landmarks, ending at the wrists and ankles. A single equipment tag could omit the seat, mat or second implement. Independent elbow interpolation could separate clasped hands.
- **Fix** — Share one equipment resolver across the overview, routine and library. Use fixed supports and joint-driven props. Author distinct views and grip details for the reported movements. Constrain common wrist coordinates through interpolation.
- **Verification** — Check the four reported guides at 65 points in the loop. Exercise the Start and Finish buttons and pause the grip close-up. See the [evidence pack](../EVIDENCE.md#workout-equipment-and-motion-guides).
- **Scope** — The historical Day 1 count above measures machines and cables only. This follow-up is outside the Day 3 totals.

### S02 · Cool-downs required unavailable equipment

**Verified** · P1 · R02 · Day 1 · [Evidence](../expansion.test.cjs) · [3f5b627](https://github.com/nabeel2209-tech/stride-local-coach/commit/3f5b6278c671ff9dfdc0b7c4826082f76fd1705d)

- **Reproduce** — Plan beginner swimming with bands and inspect the stretches for chair-based exercises.
- **Root cause** — The sport equipment exception also applied during stretch selection. It allowed items tagged as other equipment.
- **Fix** — Only the main cardio exercise can use the exception. Stretches must meet the equipment list.
- **Verification** — Off-list stretch selections fell from 34 to zero. After S02 and S03, all 2,160 sessions passed the equipment check.

### S03 · Road running could select aqua jogging

**Verified** · P1 · R02 · Day 1 · [Evidence](../expansion.test.cjs) · [3f5b627](https://github.com/nabeel2209-tech/stride-local-coach/commit/3f5b6278c671ff9dfdc0b7c4826082f76fd1705d)

- **Reproduce** — Request a road run, exclude the first drill and rank Aqua Jogging first.
- **Root cause** — The running filter matched the word jogging in the pool exercise name.
- **Fix** — The filter excludes aqua jogging from ordinary runs unless the user requests it or marks it as a favourite. Model ranking alone cannot override this filter.
- **Verification** — Land-only sessions rose from 48/72 to 72/72. An explicit aqua jogging request still works.
- **Scope** — Eighteen of the 24 original misses also failed the equipment check. The counts overlap.

## Goal matching and research extraction

### H02 · The local model could omit the named activity

**Verified** · [Evidence](../knowledge.test.cjs) · [4515ae1](https://github.com/nabeel2209-tech/stride-local-coach/commit/4515ae130f3d202fd36d60355eddcea8b3aafc2a)

- **Reproduce** — Request a 100 km bike ride while the local model proposes legs, core and strength.
- **Root cause** — For a broad goal the planner could accept the suggested areas without preserving the activity explicitly named by the person.
- **Fix** — The planner prioritises explicit activities, validates model suggestions and preserves a single narrow focus such as shoulders.
- **Verification** — Cycling and hiking stay first with conflicting suggestions. The shoulder test excludes unrelated coordination.

### S06 · The browser coach missed seven original goal prompts

**Verified** · P1 · R01 · Day 3 · [Evidence](../evaluation/day3/hold-after.json) · [e157005](https://github.com/nabeel2209-tech/stride-local-coach/commit/e157005c8d7ed4c0757ebe0f8e0f0dd8dcba0d03)

- **Reproduce** — Compare D08, “Get stronger legs for skiing”, and P10, “Train to pedal for 100 miles”, with the expected areas.
- **Root cause** — The broad strength rule overrode the correct legs ranking. For pedalling, cycling ranked first but its 0.3655 similarity fell below the 0.38 threshold.
- **Fix** — The matcher recognises more activity phrases and prioritises specific matches. The threshold and editable focus stay unchanged.
- **Verification** — The original hybrid benchmark improved from 17/24 to 24/24. The separate set stayed at 15/18.
- **Scope** — The seven original misses are resolved. Kayaking and monkey bars still fall below threshold. A straight-leg reach still ranks legs above mobility.

### H01 · Research extraction put a training goal in the population field

**Sample only** · [Evidence](../EVIDENCE.md#observed-model-runs) · [5d056d5](https://github.com/nabeel2209-tech/stride-local-coach/commit/5d056d52b13bc0cfe0ea15e6f7eb8f33ba980d0b)

- **Reproduce** — Run the local extraction prompt on the short passage in sample.txt, which identifies no study participants.
- **Root cause** — The original prompt requested a population without defining who qualified. The model put the training objective in that field.
- **Fix** — The revised prompt requires “unknown” when the passage names no participants. Drafts stay pending review.
- **Verification** — The recorded Qwen rerun returned unknown for the sample. The automated suite checks draft isolation.
- **Scope** — One corrected example cannot establish extraction accuracy. A broader annotated test is still needed.

## Reproduce the checks

Use Node 22 or newer from a full Git clone. The [historical replay](../tools/meal-history.mjs) runs the indicated versions in temporary directories and checks the same inputs against the working tree. It uses fictional meal preferences and leaves the checkout untouched.

```sh
node tools/meal-history.mjs
node --test
node tools/benchmark.mjs --compare > /tmp/stride-replay.json
node tools/day2-probes.mjs /tmp/stride-replay.json
node tools/day3-quality.mjs > /tmp/stride-quality.json
```

| Finding | Baseline | Fixed revision or later result |
|---|---|---|
| H03 · retained dishes | 374d3a5 | 92185a5 |
| H04 · distinct meal names | 090a37f | 13bfbe3 |
| H05–H06 · date rotation and meal labels | c67df82 | 9499ac4 |
| S01–S03 · machines and equipment | [Initial](../evaluation/baseline/initial.json) with an earlier guide comparison at d852e6f | [Day 1 replay](../evaluation/baseline/verified.json) |
| S04–S05 · shared day | [Day 1](../evaluation/baseline/verified.json) | [Day 2](../evaluation/day2/verified.json) |
| S06 · original focus cases | [Day 1](../evaluation/baseline/minilm-verified.json) | [Day 3](../evaluation/day3/minilm.json) |
| S07–S08 · food text and target gaps | [Before](../evaluation/day3/before.json) | [After](../evaluation/day3/after.json) |
| S09 · dish predictions | [Image labels and sources](../evaluation/day3/photos.json) | [Paired predictions](../evaluation/day3/photo-test.json) |

To see the original P0 failures, run `node tools/day2-probes.mjs evaluation/baseline/verified.json`. Both checks should fail on that saved baseline. The replay above should pass.

See the [model replay instructions](../evaluation/README.md#day-3-replay) for optional MiniLM and CLIP downloads. The S09 diagnosis compares whole-image scores, crop winners and the four nearest references in [the photo ranking code](../photo.js). For B21, removing reference support in a diagnostic replay restored samosa. The published score uses the unchanged model and ranking policy.
