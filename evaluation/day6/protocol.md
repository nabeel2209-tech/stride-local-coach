# Day 6 experiment protocol

Freeze this file, the [task](task.md), [grader](../../tools/grade-trials.mjs) and [new cases](goals.json) before observing candidate answers. Use the app at 3d83227. Keep outcomes even when they fail.

## Coding

Four new Codex agents with no inherited conversation, one attempt per cell, no revision or grader feedback. Request GPT-6.2 Sol and GPT-6.2 Astra at low and high effort. Each receives the identical instruction below. Only the task file is permitted as input. The workspace is shared, so isolation is by context and instruction, without an OS access barrier. Preserve returned source as a text artifact. Inspect it before local execution. Never run submitted text from a remote source.

> Read only outputs/stride/evaluation/day6/task.md using a single shell cat. Do not read other files, edit files, run tests, call other tools or delegate. Return only the requested ES module as plain code, without fences or commentary.

Grade 12 comparison cases and 12 scheduling cases plus 100 seeded cases per function. Each case requires exact output, unchanged inputs and a repeatable result. A solution must pass every case on both functions to qualify. Keep functions separate in reporting. Prefer a lower effort on a tie for similarly scoped work. If models tie, report no model winner. This sample cannot establish general model superiority, token use, price, speed or stochastic reliability. No hidden reasoning is requested. Record only configured metadata and observable results.

## App inference

Run the 18 Day 3 prompts followed by 12 new fictional prompts, once in order, with the same beginner gym, Indian vegetarian, no-paneer settings. Compare the current offline matcher, browser MiniLM hybrid and local Qwen pipeline. Score the primary focus after reconciliation. Record raw top labels where available for diagnosis. Keep errors as misses, report invalid candidate IDs and forbidden choices separately, and check unsupported goals for false specialization. Exclude only the first case from warm-up for each pipeline, use the nearest-rank method on successful timings and report the first call separately. Do not use the reference labels in prediction. Run live inference separately from CI. CI replays the saved outputs.

Any confirmed constraint violation disqualifies automatic selection. Keep deterministic planning and manual confirmation. A recommended default must also preserve offline operation and the zero-paid-service requirement. Report observed tradeoffs without tuning on these cases. The challenge cases were written by the implementer and are deliberately adversarial in wording. No user records or clinical conclusions.
