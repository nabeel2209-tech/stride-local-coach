# Stride 1.0 · Release review

[App](https://nabeel2209-tech.github.io/stride-local-coach/) · [Watch the walkthrough](https://nabeel2209-tech.github.io/stride-local-coach/demo/) · [Tagged source](https://github.com/nabeel2209-tech/stride-local-coach/tree/v1.0.0) · [Release and ZIP](https://github.com/nabeel2209-tech/stride-local-coach/releases/tag/v1.0.0) · [Evaluation](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/#day7)

## Where to look

| Judging criterion | Inspect | What to check |
| --- | --- | --- |
| Lifecycle coverage and depth · 30 | [Requirements](REQUIREMENTS.md), [architecture](ARCHITECTURE.md), [bugs](BUGS.md), [tracker](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/#issues) | Trace R01 from a failed prompt to a UI change and the paired replay below. R14 covers distribution. |
| Codex capability use and fit · 25 | [Evidence Pack](../EVIDENCE.md), [case studies](CASES.md), [review](REVIEW.md) | Compare a reproduced failure, an independent AI review, the chosen fix and its test. Inspect the [Chrome capture code](../tools/capture-demo.mjs). |
| Model and reasoning-effort discipline · 20 | [Frozen protocol](../evaluation/day6/protocol.md), [four trials](DAY6.md), [effort metadata](../evaluation/day6/effort.json) | All four passed 224 checks apiece. No accuracy winner emerged. Compare the separate boundary probe and limits on effort and cost data. |
| Working result and engineering craft · 15 | [CI](https://github.com/nabeel2209-tech/stride-local-coach/actions/workflows/experience.yml), [privacy](PRIVACY.md), [release checks](../evaluation/README.md#day-7-release) | Replay the offline flow. Test a storage failure and retry, keyboard controls, report filters and video playback. |
| Problem worth solving and originality · 10 | [Film](https://nabeel2209-tech.github.io/stride-local-coach/demo/), [shared-day decisions](DAY2.md), [Indian meal experiments](DAY3.md) | A second goal uses the same time and food budget. Changing lunch keeps breakfast logged and the dinner dish in place. |

## S14 · When “run” means organize

The original matcher picked a sport from a keyword. An optional ranking path could also restore a sport after a fallback. A film marathon, virtual tennis and running a book club all triggered workouts. A shared context check now runs before offline matching, browser ranking, local interpretation and reconciliation. The form asks for a physical focus. Rewording clears a stale choice. No workout is saved merely by typing the ambiguous phrase.

[See the prompt](../evidence/day7/clarify.png) · [Input commit](https://github.com/nabeel2209-tech/stride-local-coach/commit/2cd0453) · [Implementation](https://github.com/nabeel2209-tech/stride-local-coach/commit/3bf7e0e) · [Regression tests](../intent.test.mjs)

| Correct first decision | Offline before | Offline after | Hybrid before | Hybrid after |
| --- | ---: | ---: | ---: | ---: |
| Direct fitness requests | 22/23 | 22/23 | 22/23 | 22/23 |
| Fitness paraphrases | 4/11 | 4/11 | 7/11 | 7/11 |
| Unrelated or unclear controls | 5/20 | 20/20 | 5/20 | 20/20 |
| All prompts | 31/54 | 46/54 | 34/54 | 49/54 |

The same 54 labels, runtime digest, model revision and profile were used on [15f1872](../evaluation/day7/before.json) and [3bf7e0e](../evaluation/day7/after.json). The optional MiniLM path used the real worker through a Node bridge. The change is in application logic. Fifteen controls stopped before inference. The other five received a general result. A control succeeds if it avoids a specific sport. This does not measure a model’s standalone accuracy, the quality of generated workouts or clinical outcomes. We tested the local guard without loading Qwen and did not rerun Qwen prediction quality.

The original 30 cases rose from 22 to 25 correct on the hybrid path. The [24 additional prompts](../evaluation/day7/goals.json) rose from 12 to 24. They were authored before the fix and visible during development. An early rule misread “join the running club” and was refined. These are regression tests. S14 stays open for independent validation. Mixed intent, unfamiliar idioms and other languages can still confuse this English-language heuristic.

**Five misses remain.** The hybrid path returned general for a kayak distance goal (D33, labeled rowing), a monkey-bar grip goal (P34) and a peloton goal (P62). Reaching the floor (P31) mapped to legs and a rucksack climb (P63) mapped to strength. A user can edit the proposed focus. The kayak label also illustrates how a limited set of training areas constrains evaluation. The [earlier 30-case study](DAY6.md) retains its original predictions for comparison.

## S13 · Reproduce the release

- The [capture job](https://github.com/nabeel2209-tech/stride-local-coach/actions/runs/53023259307) used a fresh Chrome profile and fictional data. The [manifest](../evaluation/day7/capture.json) records the revision, browser, touch targets and 40 distinct pose states sampled in 52 frames. The silent film combines those app captures with captions, cuts and tap indicators. It shows offline planning. The model experiment is separate.
- The [benchmark](../evaluation/day7/benchmark.json) exercised 360 plans and 2,160 sessions. All 12,191 structural checks across 21 groups passed. These assertions include repeated constraints. Results for semantic quality are separate, including four missed paraphrases in the original offline benchmark.
- The [release workflow](../.github/workflows/experience.yml) runs tests on Node 22 and 24, lint and static analysis, dependency audit, Chrome journeys and privacy scenarios. Playback checks exercise a chapter jump from a local file at 320 and 1366 pixels. The [public verifier](../tools/verify-release.mjs) compares the deployed app, report, evidence and media with the checkout.
- For the offline path, extract the ZIP and open **index.html**, **demo/index.html** and **evaluation/index.html** directly. Full history is needed to rerun the historical browser comparison. The live Pages site follows main. Use the version tag for an exact copy.

## Limits and follow-up

Hosted inference depends on external runtime and model downloads. The browser stores readable profile data locally. There is no cross-device sync. [Photo results](DAY3.md) still require portion and dish review. Controlled Chrome tests do not establish physical-device compatibility or coaching effectiveness. The static review reports complexity warnings in existing code. A next evaluation should collect unseen, independently labeled examples including mixed intents and measure clarification burden on real fitness goals.
