# Day 2 · One training calendar and one food diary

[Open Stride](https://nabeel2209-tech.github.io/stride-local-coach/) · [Compare before and after](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/#day2) · [Architecture](ARCHITECTURE.md) · [Replay tests](../coach.test.cjs)

## Try the conflict

In a fresh browser profile, add three independent goals with one focus each. Use hiking, shoulders and running. Give each the same start, one week, three sessions, a 30-minute baseline and a 30-minute session maximum. Set the shared limit to 45 minutes. Keep all days available and allow the extra week.

1. Open **Plan → Edit schedule**. The nine whole sessions take nine dates. Inspect the adjustments to see why sessions moved. Turn off the extra week to see how the preview changes. Reducing availability to one weekday exposes unresolved sessions. Close the preview to discard edits.
2. Log a workout with its actual duration. Review **Nutrition** on that date. Training drives a combined activity description. A recorded workout replaces its proposal, including when logged on another date. **Progress** keeps the selected goal’s log.
3. In **Nutrition → Log ingredients or enter macros**, choose Breakfast and Enter macros. A synthetic meal of 475 kcal, 22 g protein, 63 g carbs and 15 g fat should appear once. Change the goal selector, edit the meal, undo and reload. Check that all views agree. Archive and restore a goal in **Goals**.
4. Change lunch, inspect the new daily totals and switch goals. The recipe stays chosen for that date. A narrow pantry can reduce the alternatives or leave gaps.

## Results

The [Day 1 snapshot](../evaluation/baseline/verified.json) and [Day 2 replay](../evaluation/day2/verified.json) use the same three goals and breakfast. The fictional adult profile in the benchmark produces a 2,306 kcal target.

| Check | Day 1 | Day 2 |
|---|---|---|
| S04 · minutes on busiest date | 90 | 30 |
| S04 · dates over 45 minutes | 3 | 0 |
| S04 · total time retained | 270 min | 270 min |
| S05 · breakfast per goal | 475 / 0 / 0 kcal | 475 / 475 / 475 kcal |
| S05 · remaining budget in each view | Different budgets | 1,831 kcal in every view |

The production menu replay covers three diets over seven days each. All 90 meal slots respected the Indian ingredient and diet checks. All 458 swaps preserved the other recipes and reproduced projected totals. 83 of 90 slots had at least two alternatives. This checks arithmetic and eligibility. It cannot establish that a serving is nutritionally appropriate or that every regional dish is represented.

## Decisions and limits

* The AI can suggest the goal focus and rank eligible exercises. The [coordinator](../coach.js) enforces the daily limit with deterministic rules so every change can be explained and replayed. The selected goal is never a scheduling preference. The user can choose one in **Edit schedule**.
* Reserve recorded time first, including archived work. Try full sessions on or after the requested date. Preserve order and respect available weekdays. Limit a long session by regenerating its timed steps. For competing dates, event plans go first, then the chosen priority, then rotating ties. The optional extra week applies only to flexible goals. Overdue flexible plans can restart from today.
* Recovery checks separate similar upper-body, lower-body, core or impact work on adjacent dates. Other lower-body combinations also conflict on the same day and around a hard log. These tags approximate overlap. They do not model individual fatigue or guarantee recovery.
* A second pass can share spare time in blocks of at least ten minutes. Accept the second pass only if it fits more sessions overall and no goal loses a session. The search is greedy and bounded, so another arrangement might fit more work. Any outstanding session remains visible. Actual work can exceed the cap and is flagged.
* The goal switcher changes the training detail. The menu combines completed and scheduled work across the calendar. One profile supplies energy and macro targets. The activity level already includes exercise. There is no extra calorie credit per goal.
* The Indian pantry includes regional staples, produce, pulses, spices, dairy and mixed-diet foods. The full underlying nutrient catalog is retained for old logs. A saved meal outside the pantry can remain in history but cannot automatically re-enter suggestions. Direct macro entry remains available.

## Migration and recovery

The old browser key stays intact. The app checks active and archived goals for conflicting profiles, settings, choices and matching rows. It asks which settings to prefer and keeps the union of exclusions. The review lists matching rows across diaries and defaults to keeping both. Similar meals recorded with different amounts, slots or methods can still require manual cleanup. Check **Nutrition → Food history** after import.

The shared record uses `stride-v2`. Each goal and diary row receives a local ID. A session uses goal ID and original sequence index. Reloading uses the migrated record directly. **Goals → Original import** offers a fresh import from the original copy. Before replacing current data the app saves a browser-local snapshot under `stride-previous`. **Undo last import** restores that snapshot. Browser storage is device-specific and unencrypted. Clearing site data removes these copies.
