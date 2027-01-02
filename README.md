# Stride

**[Open the app](https://nabeel2209-tech.github.io/stride-local-coach/) · [Watch the 72-second demo](https://nabeel2209-tech.github.io/stride-local-coach/demo/) · [Download v1.0.0](https://github.com/nabeel2209-tech/stride-local-coach/archive/refs/tags/v1.0.0.zip) · [Codex Evidence Pack](EVIDENCE.md)**

You have 40 minutes a day. A five-day trek is coming up, and you want broader shoulders. Stride fits both goals into one calendar, keeps their progress separate and adjusts one Indian menu around what you actually eat.

[![Stride demo. Two goals, 40 minutes. A mobile dashboard shows the hill session.](demo/poster.jpg)](https://nabeel2209-tech.github.io/stride-local-coach/demo/)

## Try the same day

1. **Set up my plan** with “Train for a five-day trek”. Choose three sessions per week and 40 minutes a day. Review the suggested focus and create the plan.
2. Choose **+ New goal** for broader shoulders with the same start date. Open **Plan** to see how the two routines share the time limit. In the demo, Monday gets 20 minutes of each and Tuesday stays free.
3. In **Nutrition**, type “3 idlis with sambar and coconut chutney”. Check the portions and log breakfast. Add an eligible adult profile to see remaining calorie and macro estimates.
4. **Change meal** at lunch. Preview the portion changes, choose a dish and check that breakfast stays logged. Open **Progress** after a workout to compare actual minutes across days.

<p>
  <img src="evidence/day7/schedule.png" width="23%" alt="Two 20-minute sessions under one 40-minute limit">
  <img src="evidence/day7/machine.png" width="23%" alt="Bicep curl with the lever, arm pad and weight stack">
  <img src="evidence/day7/macros.png" width="23%" alt="Idli breakfast and remaining calories and macros">
  <img src="evidence/day7/progress.png" width="23%" alt="Four logged sessions across one week">
</p>

[Desktop dashboard](evidence/day7/desktop-Today.png) · [Swap preview](evidence/day7/swap.png) · [Clarification example](evidence/day7/clarify.png) · [Download the video](https://nabeel2209-tech.github.io/stride-local-coach/demo/stride.mp4)

## What the AI does

- **Understand the goal.** Optional browser AI uses MiniLM to rank training areas and eligible library items. Try “I want to run a book club” to see the new clarification step. Confirm or edit the focus before saving.
- **Build the day.** The planner checks availability, time, equipment and exclusions across up to three active goals. It draws on 887 exercises with illustrated guides. The [architecture](docs/ARCHITECTURE.md) explains the boundary between suggestions and planning rules.
- **Track Indian meals.** Text matching and optional CLIP photo suggestions produce editable dishes and portions. The planner uses a curated Indian pantry, measured recipes, logged intake and workout history. The full nutrient archive also supports older diary entries.

**Limits matter.** Five of 34 fitness prompts still missed their intended focus in the latest replay. On 16 new photos, 12 plates still needed dish corrections even after grouping variants. Check dishes, weights and allergens. Exercise diagrams are simplified. This prototype has no clinical or outcome validation. [Read the failure analysis](docs/DAY7.md).

## Review a meal photo

In **Nutrition → Choose photo**, start with an empty meal field. Check the proposed dishes, tap an area to find missed sides, swap the chutney type and adjust pieces, katoris or grams. **Remember this plate** saves an optional local example when you log it. [How it works](docs/GUIDE.md#photo-estimates)

On 16 new public photos the automatic draft matched every named dish family on 4 plates, up from 1. It found 11 of 15 named sambar or chutney servings, up from 1. The photos had no measured weights. [See the comparison](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/#photos) · [Replay it](evaluation/README.md#indian-plate-replay)

## Run it free

The hosted app needs no account, paid API or laptop server. To work offline, extract the [current ZIP](https://github.com/nabeel2209-tech/stride-local-coach/archive/refs/heads/main.zip) and open **index.html**. Offline matching and planning require no installation. For optional local Qwen or photo scanning, see the [setup and user guide](docs/GUIDE.md).

Plans and diaries stay in this browser profile. Separate devices and origins have separate histories. Anyone using that profile can read its data. Hosted model downloads contact third parties. See [Privacy & recovery](docs/PRIVACY.md) before entering personal information.

## Verify the work

Use Node 22+ in a full clone. The core tests and benchmark need no package install.

```sh
node --test
node tools/benchmark.mjs > /tmp/stride-evaluation.json
node tools/day2-probes.mjs /tmp/stride-evaluation.json
```

| Question | Evidence |
| --- | --- |
| Did goal matching improve? | [Paired replay](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/#day7) · 34 → 49 correct decisions on the same 54 prompts. All 20 unrelated controls avoided a sport assignment. |
| Why use these models? | [Four Codex trials](docs/DAY6.md) · [Reasoning-effort record](evaluation/day6/effort.json) · [Five engineering cases](docs/CASES.md) |
| Can I reproduce it? | [Release checks](docs/DAY7.md) · [Commands](evaluation/README.md) · [CI runs](https://github.com/nabeel2209-tech/stride-local-coach/actions/workflows/experience.yml) |
| What remains open? | [Requirements](docs/REQUIREMENTS.md) · [Issue tracker](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/#issues) · [Bug register](docs/BUGS.md) · [Independent AI review](docs/REVIEW.md) |

[Contributor guide](AGENTS.md) · [Research and data sources](docs/GUIDE.md#rebuilding-the-knowledge-base) · [Judging guide](docs/DAY7.md#where-to-look)
