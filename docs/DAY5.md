# Day 5 · Engineering quality

[Public evaluation](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/#day5) · [Paired CI run](https://github.com/nabeel2209-tech/stride-local-coach/actions/runs/52810760533) · [Independent AI review](REVIEW.md) · [Privacy audit](PRIVACY.md) · [Reproduce](../evaluation/README.md#day-5-engineering-checks)

## What changed for a user

A failed write could count breakfast twice. A second tab could overwrite the shared diary. Quota failure now leaves the edit visible and offers **Retry save**. A stale tab offers **Reload latest**. Unreadable records stay untouched while the user explores a temporary plan. **Privacy & data** explains browser storage and lets a person erase their copy, including import backups, with confirmation.

## Same tests, two releases

The [original release](../evaluation/day5/baseline.json) passed **2 of 11** Chrome scenarios. The [repaired app](../evaluation/day5/privacy.json) passed **11 of 11**. The same driver loaded both code versions in Chrome 159.0.8154.58 on a single runner. This is a deliberately targeted regression suite, so the ratio describes the tested scenarios only.

| Scenario group | Before | After | What a pass requires |
|---|---:|---:|---|
| Blocked imports and simulated model completion | 2/2 | 2/2 | Manual fallback, review before logging, no unexpected requests |
| Blocked storage, damaged JSON, damaged food record and bad legacy copy | 0/4 | 4/4 | App starts and safeguards previous records |
| Quota failure on first plan and on meal submission | 0/2 | 2/2 | Recover exactly once |
| Newer edits and confirmed erasure in another tab | 0/2 | 2/2 | Preserve newer data and leave unrelated keys alone |
| Abandoned AI work | 0/1 | 1/1 | Release three pending workers, discarded form fields and a photo URL |

**How the tests evolved.** The [first run](https://github.com/nabeel2209-tech/stride-local-coach/actions/runs/52809184104) passed one of five scenarios. The reviewer identified additional cases. One [intermediate run](https://github.com/nabeel2209-tech/stride-local-coach/actions/runs/52810084765) also exposed a fixture writing to a blank document. We scoped the fixture to the HTTPS origin and replayed the complete suite against both versions. Only that final matched set is used above.

## Continuous integration

[Stride CI](../.github/workflows/experience.yml) runs on pushes, pull requests and manual dispatch. Manual dispatch also replays the earlier release. Only current app failures block the privacy job. A fresh checkout can run the core tests without installing packages. Development dependencies are locked and installed with lifecycle scripts disabled. Following [GitHub's secure-use guidance](https://docs.github.com/en/actions/reference/security/secure-use), action references are pinned to commit SHAs, the workflow requests read-only repository contents and checkout credentials are not persisted.

| Recorded job | Result at [479a70d](../evaluation/day5/ci.json) |
|---|---|
| [Node 22](../evaluation/day5/offline-22.json) and [Node 24](../evaluation/day5/offline-24.json) | Each passed 135 tests and 12,191 checks in 21 benchmark groups. Both also replayed shared-day invariants and regenerated the report without a diff. |
| [Static checks](../evaluation/day5/review.json) | ESLint, 16 SonarJS rules and dependency audit passed. npm reported zero known vulnerabilities at the time of the run. The check fails on high or critical advisories. Browser model assets are outside npm's scope. |
| [Chrome journey](../evaluation/day5/browser.json) | Five layouts from 320 to 1,366 pixels. All 140 page and dialog width checks passed. Coverage includes onboarding, training logs, three goals, a shared food diary, meal swap, progress and equipment controls. |
| [Chrome privacy](../evaluation/day5/privacy.json) | 11 scenarios passed with zero unexpected or marked requests and zero page errors. Network tests use intercepted requests, synthetic data and controlled model imports. |

The subsequent [server refactor](https://github.com/nabeel2209-tech/stride-local-coach/actions/runs/52811228365) removed a new complexity warning. [Evidence consistency tests](../evaluation.test.mjs) were added after the recorded run. They check matched revisions, case names, denominators, review findings and the S11 resolution. The stored counts describe the build that produced them.

CI artifacts expire after five days. The repository retains the selected JSON evidence. The browser journey uses fictional screenshots. The privacy suite stores counters and fixed descriptions. No CI job needs a model key, paid service or real diary. GitHub Pages publishes from main independently of the checks. For this release the candidate branch was tested before promotion. See [release verification](../tools/verify-release.mjs) for the public byte comparison.

## Where to inspect the judging evidence

| Criterion | Evidence |
|---|---|
| Lifecycle coverage and depth · 30 | [R12](REQUIREMENTS.md), [S11](../evaluation/day5/resolutions.json), failure replay, [review decisions](REVIEW.md) and release verification |
| Codex capability use and fit · 25 | A separate read-only reviewer reproduced bugs. The implementing agent converted them into executable tests and replayed both versions in hosted Chrome. |
| Model and reasoning-effort discipline · 20 | [Evidence pack](../EVIDENCE.md) records the agents, tools, unavailable settings and distinction between simulated model output and measured recognition accuracy. A controlled effort comparison remains open for Day 6. |
| Working result and engineering craft · 15 | Five automatic jobs, pinned actions, locked development dependencies, browser checks and a visible recovery path |
| Problem worth solving and originality · 10 | One mistaken meal duplication changes the remaining menu across every goal. The new test reproduces that exact problem and requires one entry after reload. |

Testing covers a desktop Chrome runner with simulated viewports. Physical devices, assistive technology, real provider behavior, fully concurrent writes and an independent human audit remain outside the evidence.
