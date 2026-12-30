# Day 4 · From the first goal to a logged week

[Open Stride](https://nabeel2209-tech.github.io/stride-local-coach/) · [Compare layouts](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/#day4) · [Browser run](https://github.com/nabeel2209-tech/stride-local-coach/actions/runs/52715888592) · [Measurements](../evaluation/day4/browser.json) · [Replay](../evaluation/README.md#day-4-browser-journey)

## Try the changes

1. Open the sample dashboard in a fresh browser profile. In **Progress**, expand **Preview an example week** and choose a bar. The fictional entries remain separate from saved workouts.
2. Choose **New goal** and enter a training goal. Check your available minutes and add a few usual meals. Go back from **Review** to see your entries preserved. Check the first workout and any schedule conflicts before saving. AI matching on the review step is optional. Later goals use the same menu, diary and targets.
3. In **Today**, open a routine category and use **Log workout** to reach the recording form. After a completed workout, enter the actual minutes, effort and any performance measure. Choose **View progress**.
4. Switch between **7 days** and **4 weeks**. Select a bar for workout details. Add another goal to compare time and completion by goal. In **Nutrition**, jump to the remaining meals, change lunch and inspect the projected portions.

| First goal | Logged activity | Meal swap |
|---|---|---|
| ![Goal, experience and equipment](../evidence/day4/after-390-setup.png) | ![Selected training day](../evidence/day4/after-390-training.png) | ![Change just lunch](../evidence/day4/after-390-swap.png) |

## What changed and how it was measured

The [browser script](../tools/experience.mjs) compared [the earlier app](https://github.com/nabeel2209-tech/stride-local-coach/tree/09939ab) and [the revised app](https://github.com/nabeel2209-tech/stride-local-coach/tree/0cd3d71) using Chrome 159.0.8154.58, fresh contexts, India time and reduced motion. Each comparison used the offline files. Only the revised version ran the new journey. Each screen size completed that journey once in the recorded run.

| Viewport in CSS pixels | Open fields at first setup | Navigation buttons at least 44 × 44 px | Revised screens without horizontal overflow |
|---|---:|---:|---:|
| 320 × 640 | 24 → 3 | 0 → 5 | 23/23 |
| 390 × 844 | 24 → 3 | 0 → 5 | 23/23 |
| 768 × 1024 | 24 → 3 | 0 → 5 | 23/23 |
| 844 × 390 | 24 → 3 | 5 → 5 | 23/23 |
| 1366 × 900 | 24 → 3 | 5 → 5 | 23/23 |

Fields are inputs, selects and text areas available on the opening step. The count excludes closed disclosures and includes fields below the fold. It measures how many controls are presented together. Total effort, time to finish and abandonment remain unmeasured. The target size is a project design criterion for the five navigation buttons.

The script compares the scroll width and client width of the document or active dialog. This check missed a partially obscured setup button on the [first 320 px layout](https://github.com/nabeel2209-tech/stride-local-coach/actions/runs/52715140725). We shortened the sample card and compacted the landscape layout. A [first visibility check](https://github.com/nabeel2209-tech/stride-local-coach/actions/runs/52715669938) incorrectly treated the desktop header as a bottom bar. The final check tests which element receives input near the top and bottom of the button. Inspect the [narrow layout](../evidence/day4/after-320-today.png) and [landscape layout](../evidence/day4/after-844-today.png).

The journey also verifies required fields, Back, Enter, Escape, foundation-plan confirmation, a [reduced-motion machine illustration](../evidence/day4/after-390-machine.png), a meal swap, a typed food entry, reload, three goals and a long unbroken goal name. Browser testing leaves physical iOS and Android devices, screen readers, virtual keyboards, user comprehension and camera capture unverified.

## How to read progress

* **Training time** counts actual minutes on completion dates. The rolling window ends today. Four weeks means four consecutive seven-day intervals. Two sessions on the same day count as two sessions and one active day. Empty bars mean no recorded workout.
* **Goal progress** divides recorded completions through today by the goal’s planned session count. The ring measures sessions completed. It cannot predict readiness for an event or changes in appearance.
* **Performance** groups entries by activity and unit. A blank measurement is skipped and an explicit zero is retained. Changes compare the latest and first recorded values within the period. The chart makes no assumption that a higher number is better.
* **Nutrition** counts the shared diary once. Daily averages include partially logged days, exclude unlogged days and omit planned snacks. They describe what was recorded and can underestimate intake.

The fictional replay logged 20, 32, 28 and 40 minutes. The selected goal showed 120 minutes, a second goal showed zero, and undoing the most recent log left 80 minutes on the first goal. [See the desktop view](../evidence/day4/after-1366-progress.png) and [calculation tests](../progress.test.cjs).

## Evidence for the judging criteria

| Criterion | Inspectable evidence |
|---|---|
| Lifecycle coverage | [R11](REQUIREMENTS.md), historical baseline, a failed check, corrected test and [S10 decision](../evaluation/day4/resolutions.json) |
| Codex capability use | [Dashboard](../dashboard.js), [illustration](../ridge.svg), [browser workflow](../.github/workflows/experience.yml) and screenshot inspection |
| Model and reasoning discipline | [Evidence record](../EVIDENCE.md) separates the actual MiniLM setup check from deterministic progress calculations and the offline browser run |
| Working result and craft | Five screen sizes, validation, keyboard interactions, saved diary and goal isolation after reload |
| Problem and originality | One time budget and Indian food diary alongside distinct training histories and activity-specific performance measures |

These are engineering results. They provide no official judging score or independent user assessment.
