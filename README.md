# Stride

A local-first personal trainer prototype. Describe one goal at a time, confirm the suggested training focus, and choose a time budget, experience level, schedule and meal preference. Use the goal switcher to track independent plans.

![Stride dashboard](evidence/desktop.png)

## Run

Download the [v0.1.0 archive](https://github.com/nabeel2209-tech/stride-local-coach/archive/refs/tags/v0.1.0.zip), extract it, and open **index.html**. No build or account required. The sample plan is replaced when you create your first goal. Browser storage is specific to the browser and origin. File mode and server mode have separate histories.

For local AI, use Node 22+ and Ollama with the qwen2.5:7b model installed. Start Ollama if needed, then run these commands from the project directory.

```sh
ollama pull qwen2.5:7b
node server.mjs
```

Open http://127.0.0.1:4173 and choose **New goal → Suggest training focus**. Only the goal text goes to the local model. If unavailable, the form labels its keyword fallback. Choose up to two focus areas and confirm them before creating a plan. Use OLLAMA_PORT for a nondefault local Ollama port. The server binds to loopback only.

## Research workflow

Run this with Ollama active to extract one draft record from the included [ACSM sample](https://acsm.org/resistance-training-guidelines-update-2026/).

```sh
node model.mjs https://acsm.org/resistance-training-guidelines-update-2026/ sample.txt
```

Replace the arguments with a source identifier and a permitted plain-text excerpt of up to 8,000 characters. The command prints JSON to stdout. Check population, dose, applicability and source context manually before considering a rule. Drafts stay outside the planner.

## Scope

This early prototype uses 12 starter activity types, a repeating schedule, time adjustments based on logged effort, and three menus. It accepts free-text goals. Specific event preparation, injury management, combined recovery planning, dietary targets, allergy checks and automatic conversion of research into prescriptions require further development and expert review. No coaching rules have been professionally validated. Use fictional data for evaluation.

Run `node --test` for regression checks. See [Codex Evidence Pack](EVIDENCE.md) and [contributor guide](AGENTS.md).
