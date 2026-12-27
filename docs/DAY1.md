# Day 1 · Architecture and evaluation

[Interactive report and issue tracker](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/) · [Architecture diagrams](ARCHITECTURE.md) · [Requirements](REQUIREMENTS.md) · [Reproduction](../evaluation/README.md) · [Evidence pack](../EVIDENCE.md)

## What a judge can verify in three minutes

1. In [Stride](https://nabeel2209-tech.github.io/stride-local-coach/), open **Library** and search for **Machine Bicep Curl** or **Cable Hammer Curls**. Pause the animation to see the arm pad, lever or low pulley. [Watch the recorded output](../evidence/machines.gif).
2. In **Nutrition**, select **Change meal** and preview the daily totals. Compare the other dishes after applying a choice, then undo. The [swap tests](../meal-options.test.cjs) check persistence, portions, logging and exclusions.
3. Open the [report](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/). Compare offline and hybrid results, filter the misses, inspect the failed equipment checks and open the two P0 issues. Every number has a fixture or saved run.

## What changed because we measured it

| Observation | First run | Replay | Action |
|---|---:|---:|---|
| Cable and machine guides showing apparatus | 0/149 | 149/149 | Attach SVG equipment to joint coordinates. Both views share the renderer. |
| Equipment checks | 2,108/2,160 | 2,160/2,160 | Scope the sport exception to main cardio activities. |
| Ordinary running sessions without water jogging | 48/72 | 72/72 | Reject an unintended word match. Keep explicit pool requests available. |
| Primary focus including general fallback | 12/24 offline | 17/24 hybrid | Keep the hybrid option and editable review. Examine all seven misses before changing thresholds. |

The first row compares the previous guide implementation at `d852e6f` with `9feb1e9`. The equipment rows compare [the initial run](../evaluation/baseline/initial.json) with [the verified run](../evaluation/baseline/verified.json) at `3f5b627`. Eighteen water-jogging failures overlap with the equipment check, so the failed counts cannot be added. The last row compares methods on identical examples. Both [initial](../evaluation/baseline/minilm.json) and [verified](../evaluation/baseline/minilm-verified.json) runs used the actual pinned worker.

## Findings that guide the next six days

* **Coordination comes first.** Three goals independently booked 90 minutes on each of three dates against a hypothetical 45-minute cap. One 475 kcal log appeared as 475, 0 and 0 across the views. This is the highest priority because users experience one day. Keep per-goal progress while sharing scheduling and intake. See S04 and S05.
* **The model helps with paraphrases.** Five of ten indirect prompts improved, while direct prompts stayed at 8/10 and general fallbacks at 4/4. For D08 the embedding winner was legs, but the explicit matcher chose strength. For P10 cycling won at 0.3655, below the 0.38 threshold. Lowering it indiscriminately risks incorrect matches such as U01, where tennis scored 0.3502 for chess. Scores are similarities. This small development set cannot estimate real-world accuracy.
* **Menu correctness and target fit differ.** All 470 saved alternatives matched their previews. At least two choices existed for 83/90 slots. Seventeen of 21 day estimates were within 10% of the calorie target. For fat, only 12/21 were within the band. A nine-item vegan pantry produced an absolute fat gap of 67.53%. Keep restrictions intact and explain the gap. The 10% band is an engineering comparison.
* **Food understanding needs independent labels.** Twelve of 16 typed entries matched exact reference portions. The four remaining cases involve milk, medu vadas, appams and rasam. All four separate unknown-fragment controls were flagged. No photo accuracy claim follows from parser tests or synthetic image scores.

## Judging map

| Weight | Evidence available today | What would strengthen the submission |
|---|---|---|
| Lifecycle coverage and depth · 30 | [Requirements](REQUIREMENTS.md), [design and decisions](ARCHITECTURE.md), failing baseline, issue tracker, regression tests and deployed repair | Carry open issues through acceptance, review and a tagged release. |
| Codex capability use and fit · 25 | [Evidence record](../EVIDENCE.md) links source inspection, SVG work, automated evaluation, model execution, Git history and deployment checks | Add independent code review, real-browser tests and a short end-to-end demonstration. |
| Model and reasoning-effort discipline · 20 | Pinned runtime, same-input offline comparison, per-case failures, explicit limits and separate deterministic arithmetic | Record comparable coding trials using observable model and effort settings. Never infer unreported effort. |
| Working result and engineering craft · 15 | Live app, offline paths, 16 benchmark checks, automated tests, replayable JSON and bounded failure handling | Automate checks in CI and verify on a phone with blocked model downloads. |
| Problem worth solving and originality · 10 | Independent goal histories, Indian household measures, editable meals and real counterexamples showing why one shared day matters | Demonstrate the working multi-goal coordinator and validate the workflow with users. |

These weights describe the rubric. They do not predict an award or the judges' score.
