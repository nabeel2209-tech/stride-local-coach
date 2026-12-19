# Stride

A local-first personal trainer prototype. Describe one goal at a time, confirm the suggested training focus, and choose a time budget, experience level, schedule and meal preference. Use the goal switcher to track independent plans.

![Stride dashboard](evidence/desktop.png)

## Run

Download the [v0.2.0 archive](https://github.com/nabeel2209-tech/stride-local-coach/archive/refs/tags/v0.2.0.zip), extract it, and open **index.html**. No build or account required. The sample plan is replaced when you create your first goal. Browser storage is specific to the browser and origin. File mode and server mode have separate histories.

For local AI, use Node 22+ and Ollama with the qwen2.5:7b model installed. Start Ollama if needed, then run these commands from the project directory.

```sh
ollama pull qwen2.5:7b
node server.mjs
```

Open http://127.0.0.1:4173 and choose **New goal → Generate with local AI**. The local model receives your goal, experience, schedule, time limits, available equipment, terrain and meal preference alongside published findings and the exercise catalog. Weight and workout logs stay in the browser. If unavailable, the form labels its keyword fallback. Choose up to three focus areas and confirm them before creating a plan. Use OLLAMA_PORT for a nondefault local Ollama port. The server binds to loopback only.

## Research workflow

Run this with Ollama active to extract one draft record from the included [ACSM sample](https://acsm.org/resistance-training-guidelines-update-2026/).

```sh
node model.mjs https://acsm.org/resistance-training-guidelines-update-2026/ sample.txt
```

Replace the arguments with a source identifier and a permitted plain-text excerpt of up to 8,000 characters. The command prints JSON to stdout. Check population, dose, applicability and source context manually before considering a rule. Drafts stay outside the planner.

## Using the coach

Set the primary focus and any supporting work independently for each goal. For a new activity, start with a comfortable baseline. The Plan tab shows upcoming sessions. Open a session for timed blocks, exercise cues and a **Why this plan?** panel linking to relevant findings. Log actual time and effort to adjust later sessions. An event taper is available for trained runners and cyclists on blocks of at least four weeks.

Nutrition shows a menu for each date in the block. Change the day with the arrows and expand dishes for weights and USDA entries. Food settings control exclusions, serving size, diet and an optional protein comparison for healthy adults training for muscle. Menus recalculate after logging. The menu uses the active goal and one activity per day. When multiple sessions are logged on one date, the most recent takes precedence. Do not add menus from different goals together.

## Rebuilding the knowledge base

The 13 structured findings in [sources.json](sources.json) are paraphrased from abstracts, guidelines and institutional guidance with brief supporting excerpts. Each entry includes a URL, scope and locator. The browser uses a generated snapshot containing these references and 24 foods. Rebuild it from the [USDA SR Legacy CSV archive](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip) with Python 3.

```sh
python3 build.py /path/to/FoodData_Central_sr_legacy_food_csv_2018-04.zip
node --test
```

Run `node extract.mjs` to reprocess the excerpts through local Qwen. This writes only matching quotes to candidates.json, reports failures and exits nonzero if any failed. Work in a scratch checkout to preserve the captured run. The app does not load this draft file. Every published reference is accessible in sources.json.

## Scope

This experimental coach targets general fitness in healthy adults. The model chooses among 17 activity areas, exercise sequences and meal bases. It can map unfamiliar goals to foundation work. Confirm the selections. It cannot certify sport-specific readiness, medical suitability, altitude acclimatization or nutritional adequacy. Plans for different goals have independent calendars. Recovery across calendars, specialized technical instruction and clinical nutrition require separate assessment. Energy values are estimates of listed food, not daily targets. Exclusions cover listed ingredients only. No professional review or outcome study has been conducted.

Run `node --test` for regression checks. See [Codex Evidence Pack](EVIDENCE.md) and [contributor guide](AGENTS.md).
