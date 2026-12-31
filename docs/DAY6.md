# Day 6 · Model selection and reasoning effort

[Interactive results](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/#day6) · [Frozen protocol](../evaluation/day6/protocol.md) · [Five engineering cases](CASES.md) · [Reproduce](../evaluation/README.md#day-6-model-and-effort-trials)

## Decisions

1. **Coding.** Start with low effort for a narrowly specified pure function with independent tests. Use higher effort and independent review for ambiguous or high-impact changes, including migrations and shared diary state. The first choice follows the predeclared tie rule. The second is an engineering precaution. The timing and expense of either choice remain unknown.
2. **Goal matching.** Keep offline focus suggestions and offer the browser hybrid on request. The hybrid recovered three paraphrases. A user must still review the proposed focus. Qwen remains optional for a local installation.
3. **Planning.** Keep availability, time limits, ingredient exclusions and nutrient arithmetic in deterministic code. A recognition or ranking model can propose candidates. It cannot validate daily constraints or determine what was eaten.
4. **Photos.** Retain the review step. On Day 3, 14 of 19 held-out meals needed a correction and no measured weights were available. [Photo case](CASES.md#2-when-a-photo-misses-the-sides)

## Experiment A · Codex coding

The [protocol commit](https://github.com/nabeel2209-tech/stride-local-coach/commit/faba05c) fixed the task, grading logic, pass rule and data before any answers were collected. Four separately dispatched Codex agents received the same instruction and [task file](../evaluation/day6/task.md), with no inherited conversation. Each was allowed one file read, one answer, no tests and no feedback. The workspace was shared. The isolation relied on instructions and separate contexts. Neither the agents nor their source were included in production planning.

| Requested model | Requested effort | Summarize a model run | Schedule one date | Source |
|---|---|---:|---:|---|
| GPT-6.2 Sol | Low | 112/112 | 112/112 | [Answer](../evaluation/day6/trials/gpt-6.2-sol-low.mjs) |
| GPT-6.2 Sol | High | 112/112 | 112/112 | [Answer](../evaluation/day6/trials/gpt-6.2-sol-high.mjs) |
| GPT-6.2 Astra | Low | 112/112 | 112/112 | [Answer](../evaluation/day6/trials/gpt-6.2-astra-low.mjs) |
| GPT-6.2 Astra | High | 112/112 | 112/112 | [Answer](../evaluation/day6/trials/gpt-6.2-astra-high.mjs) |

**What counted.** The [independent grader](../tools/grade-trials.mjs) uses 12 fixed and 100 seeded examples per function, identical across candidates. It checks exact results, repeatability and unchanged inputs. The first oracle separates gains, losses, unavailable results, invalid picks and latency. The second enumerates choices by goal and ranks them by score, count, minutes and input order. The scheduling problem uses a deliberately small contract. It does not test the multi-week production scheduler.

**What the tie means.** All four answers met the preregistered standard. There were four model calls for coding, each producing two exports. The 224 checks per answer are not 224 independent model calls. No price, token count, comparable generation time, or independent provider attestation was available. See the [dispatch record](../evaluation/day6/effort.json), [source hashes and scores](../evaluation/day6/coding.json) and [candidate commit](https://github.com/nabeel2209-tech/stride-local-coach/commit/6c0b7d9). The recorded settings are the arguments requested through the Codex agent interface.

**Exploratory follow-up.** The two high-effort agents used BigInt for priority sums. Both low-effort agents used Number. Only the high-effort answers handled an [extreme, artificial priority tie](../evaluation/day6/boundary.json) precisely. This test was selected after inspecting the submissions. It does not change the frozen scores or show that high effort generally works better.

## Experiment B · Matching the user's goal

[Twelve new prompts](../evaluation/day6/goals.json) follow [18 existing prompts](../evaluation/day3/goals.json). The 30 cases include 11 direct goals, 11 paraphrases and eight unsupported or unclear controls. One primary training focus is expected. Labels are implementer judgments and never enter inference. A kayak prompt mapped to rowing illustrates the limits of this vocabulary. Results describe these fixtures only.

| Path | Correct | Direct | Paraphrase | Controls | Failed | Invalid picks | First attempt | Warm median | Warm p95 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Offline | 19/30 | 10/11 | 4/11 | 5/8 | 0 | — | <1 ms | <1 ms | <1 ms |
| MiniLM hybrid | 22/30 | 10/11 | 7/11 | 5/8 | 0 | 0 | 11.1 s | 547 ms | 689 ms |
| Qwen original | 0/30 | 0/11 | 0/11 | 0/8 | 30 | — | 363 ms | — | — |
| Qwen CPU | 23/30 | 11/11 | 7/11 | 5/8 | 0 | 0 | 76.3 s | 62.7 s | 70.9 s |

**Why keep MiniLM on the hosted site?** Qwen's CPU replay gained D33 (kayaking) and P62 (cycling) over the hybrid and lost P37 (mountain paths). Its net gain was one prompt, with a 62.7 second warm median against 547 ms for MiniLM. This small difference in accuracy gives little reason to require a local installation. No change was made to the production model or thresholds.

The controls column counts correct general responses. Failed requests get no credit. A dash means the check was inapplicable or there were no successful predictions.

* **Offline** measures the focus matcher. Timings exclude the rest of planning.
* **Browser AI** runs the production semantic worker under a Node worker bridge using Transformers.js 2.17.2 and pinned quantized MiniLM. Times cover matching and candidate ranking, including the first model load but excluding the separate runtime file fetch. The hybrid keeps an explicit focus and otherwise uses a similarity threshold of 0.38.
* **Local AI** runs the application's two-stage Qwen 2.5 7B pipeline with Ollama 0.32.15, Q4_K_M, temperature 0 and a 600-token generation limit per request. Returned focus labels are reconciled with explicit rules. Local time includes loopback HTTP, candidate selection, ranking and the harness reading the first response. No requests used a paid model endpoint.
* **Failure and retry**. The default local runner failed to create a Metal command queue inside this environment. All 30 attempts returned no usable result. We preserved that run, then repeated the same sequence on CPU with device offloading and automatic fitting disabled. The CPU process passed a smoke check, then the model was unloaded before measurement. Both records identify the same local model digest. This environment-specific failure does not measure the model's reasoning ability.
* **Scoring**. The primary focus after reconciliation must equal the reference. A failed request remains in the denominator. Warm p95 excludes the first case and failed requests. A failed run has no successful warm distribution. The paths do different amounts of work, so these are user-path timings, not interchangeable model throughput measurements.
* **Candidate checks**. The replay checks returned exercise IDs and beginner level, Indian vegetarian food IDs with paneer excluded, and known reference IDs. Empty candidate lists can pass these checks. A valid ID cannot establish coaching quality or medical suitability. The offline focus path returns no ranked IDs.

### Failure analysis

* P36, P37 and P61 were recovered by the hybrid. They describe single-leg balance or long mountain paths without a clear keyword.
* D33 and P34 had the intended raw MiniLM winner but insufficient confidence. P63 had the intended raw winner and a conflicting explicit match. These cases call for different repairs.
* U61, U62 and U63 specialized incorrectly on both the offline and browser paths. The framework now tracks them as [S14](../evaluation/day6/issues.json). On U61 and U63, Qwen actually returned general initially, but the reconciliation rule prioritized running. This locates a concrete failure in the application logic. Retest any future remedy on fresh examples.

[MiniLM predictions](../evaluation/day6/minilm.json) · [Local failure](../evaluation/day6/qwen-default.json) · [CPU predictions](../evaluation/day6/qwen-cpu.json) · [Computed summary](../evaluation/day6/summary.json)

## Evidence for the judging criteria

| Criterion | What to inspect |
|---|---|
| Lifecycle coverage and depth · 30 | [Requirements](REQUIREMENTS.md), [architecture](ARCHITECTURE.md), frozen experiments, outcome replays, new issue S14 and release verification |
| Codex capability use and fit · 25 | [Case studies](CASES.md) trace user reports to commits, code review, debugging, test design and measured results |
| Model and reasoning-effort discipline · 20 | [Task](../evaluation/day6/task.md), two-by-two comparison, [requested settings](../evaluation/day6/effort.json), original answers, independent checks, failure record and explicit uncertainty |
| Working result and engineering craft · 15 | [CI](../.github/workflows/experience.yml), [reproducibility tests](../day6.test.mjs), [browser checks](../tools/experience.mjs) and [deployment checks](../tools/verify-release.mjs) |
| Problem worth solving and originality · 10 | [A single shared budget](DAY2.md), editable regional meals and the measured limits of mixed-plate recognition |

The rubric weights guide the evidence. The judging panel assigns scores.
