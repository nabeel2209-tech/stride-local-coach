# Five Stride engineering case studies

[Evaluation](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/) · [Evidence pack](../EVIDENCE.md) · [Experiment records](DAY6.md)

## 1. Nine sessions competing for the same 45 minutes

**User problem.** A trek and a shoulder goal are independent. There is still only one calendar and one breakfast. The original coordinator put 90 minutes of work on three dates and showed a 475 kcal breakfast in only one goal.

**Decision.** Keep each goal's history and allocate a shared time budget. Reserve recorded sessions first. Resolve conflicts by moving or shortening future work and show unscheduled work explicitly. A single diary owns food entries. The production scheduler is greedy. It can leave a feasible slot undiscovered, so it exposes unresolved dates.

**Codex work.** Converted a conversational example into a [repeatable probe](../tools/day2-probes.mjs), traced per-goal state, [implemented shared scheduling and migration](https://github.com/nabeel2209-tech/stride-local-coach/commit/c9a8d14) and [tested rollback](../coach.test.cjs). A runtime language model can suggest a focus. Code checks minutes, history and diary identity.

**Observed outcome.** The [earlier result](../evaluation/baseline/verified.json) and [replay](../evaluation/day2/verified.json) retained 270 minutes, with over-budget dates falling from three to zero. All three goal views showed the same breakfast and 1,831 kcal remaining. The Day 6 single-date coding exercise has a different contract and never controls the live calendar.

## 2. When a photo misses the sides

**User problem.** A label for the main dish can miss chutney and sambar, and the picture rarely establishes the serving weight.

**Decision.** Use CLIP for visual retrieval, allow review of regions, retain editable quantities and keep explicit meal confirmation. Candidate servings come from the meal dictionary and user corrections. The system has no verified scale reference.

**Codex work.** Separated the [20 reference images and 23 held-out images](../evaluation/day3/photos.json), compared the same model with two ranking policies, then [added ways to correct regions and sides](https://github.com/nabeel2209-tech/stride-local-coach/commit/5579b83). The experiment measures the change in ranking policy. It cannot attribute the improvement to switching models.

**Observed outcome.** On [19 meal images](../evaluation/day3/photo-test.json), exact dish-family sets improved from 1 to 5. All 12 mixed plates still needed a correction. The remaining four images were controls. Missing measured weights keep portion error unavailable. [Detailed limitations](DAY3.md)

## 3. A duplicate breakfast after a failed save

**User problem.** A failed storage write left the original meal form active after appending the entry in memory. Retrying could count one breakfast twice, altering the remaining menu for every goal.

**Decision.** Consume the form once and let a separate retry persist the existing state. Reject newer-snapshot conflicts, protect unreadable data and expose erasure. Local storage has no multi-tab transaction guarantee.

**Codex work.** A separate read-only [reviewer](REVIEW.md) reproduced the issue in jsdom. The implementing agent [changed the save path](https://github.com/nabeel2209-tech/stride-local-coach/commit/c7a0f98) and used Playwright to inject a write failure, retry and reload. A follow-up review caught nested malformed data, now covered by [storage tests](../storage.test.cjs).

**Observed outcome.** The same Chrome driver went from [2 of 11](../evaluation/day5/baseline.json) to [11 of 11](../evaluation/day5/privacy.json) privacy and recovery scenarios. The meal case requires one entry after reload. Requests were intercepted. This is a bounded engineering test of first-party behavior.

## 4. An ambiguous goal with a confident keyword

**User problem.** A request to run a book club selected running. A model can also misclassify a nonfitness request. Knowing which stage produced a suggestion matters for debugging.

**Decision.** Compare raw and reconciled primary labels, with eight unsupported requests as controls. Preserve explicit focus review. Keep the new challenge cases as evidence for a later change with fresh independent examples.

**Codex work.** Froze [12 new prompts](../evaluation/day6/goals.json), replayed the earlier 18 and recorded the output from [the actual browser worker](../semantic-worker.js) through a Node bridge. The [report](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/#day6) can filter cases by error type.

**Observed outcome.** Browser matching improved the 30-case count from 19 to 22. All three gains were paraphrases. In U61 the raw model picked cycling and the explicit rule picked running. Neither matched the intended general focus. In P63 the raw model correctly picked hiking but reconciliation retained strength. On U63 the local model initially proposed general, but the rule selected running. On D37 the rule correctly preserved strength when MiniLM preferred glutes. The benefit of an override depends on the context.

## 5. Identical coding scores, different arithmetic

**Question.** Does higher effort improve correctness for two narrowly specified Stride functions?

**Codex work.** Four isolated submissions used a [frozen task](../evaluation/day6/task.md) and [independent grader](../tools/grade-trials.mjs). Each passed 112 summary and 112 scheduling cases. On review, both high-effort versions used BigInt for priority sums. Both low-effort versions used Number.

**Follow-up.** A separate [exploratory probe](../evaluation/day6/boundary.json) used one base priority of 9,007,199,254,740,991 and two mutually exclusive additions of 1 or 2. Number rounded the totals to a tie. Both high-effort implementations chose the truly larger sum. The original scores stand. These priorities are artificial and far outside ordinary scheduling.

**Decision.** Start small for bounded changes with direct tests. Specify numeric bounds and add boundary checks for work where overflow matters. Use higher effort for risky design and review tasks as an engineering choice. A single trial per setting cannot establish a general advantage.
