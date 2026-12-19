# Codex Evidence Pack · Stride v0.1.0

[Repository](https://github.com/nabeel2209-tech/stride-local-coach) · [Commit history](https://github.com/nabeel2209-tech/stride-local-coach/commits/main/)

## Stages and models

| Stage | Model or implementation | Evidence |
| --- | --- | --- |
| Project setup | OpenAI Codex, GPT-6.3 Astra | 2b05e59 · AGENTS.md and ignore rules |
| Local inference | Codex implementation, Ollama Qwen 2.5 7B inference | 254afbd · model.mjs, server.mjs and sample.txt |
| Planning and extraction correction | Codex, Qwen 2.5 7B retest, deterministic JavaScript planner | 5d056d5 · engine.js and population prompt |
| User interface | Codex, HTML/CSS, original canvas landscape | 0e4269f · app.js, index.html and style.css |
| Verification | Codex, Node test runner, Chrome via Playwright Core | b0092f5 · engine.test.cjs and screenshots below |

Codex authored the code and documentation. Qwen ran locally via Ollama 0.32.15 under the tag qwen2.5:7b. No fine-tuning, hosted inference API or model training was performed. The release uses a hand-authored activity library. Model output helps choose focus areas. JavaScript builds the schedule and food suggestions.

## Observed model runs

The sample input is a short excerpt from the [ACSM resistance training update](https://acsm.org/resistance-training-guidelines-update-2026/). The initial extraction assigned the training objective to the population field. After a prompt correction, the second run returned these fields.

```json
{
  "status": "pending_review",
  "population": "unknown",
  "dose": "~10 sets per muscle group",
  "limitations": "unknown",
  "quote": "Aim for higher weekly volume (~10 sets per muscle group)"
}
```

The passage omits the population. The full source covers healthy adults. Exact quote matching checks text presence only. The one-sample retest shows a specific correction and gives no estimate of accuracy across papers.

In the browser, the goal “Build broader shoulders” produced the primary area “shoulders” and the question “How many days per week do you currently train your shoulders?” The model question is informational. The form uses confirmed fields to construct the plan. The same browser workflow in file mode displayed the offline label and matched shoulders.

## Release checks

- Node v26.13.1, `node --test` — five passed, zero failed. Coverage includes year rollover, minimum and maximum session time, effort changes, goal isolation and meal context.
- Headless Chrome, desktop 1280 × 900 and mobile 390 × 844. Created a shoulder goal, recorded eight raises and hard effort, reloaded, verified history, added a marathon goal with zero completed sessions, switched back, changed the menu and navigated weeks. Both loopback and file-mode runs passed with no uncaught page errors or mobile horizontal overflow.
- The sample artwork and the screenshots use fictional data. Browser checks were run externally during development. Only the Node tests are bundled as executable tests.
- Clinical outcomes, event readiness and dietary adequacy were outside these tests. All exercise and food suggestions remain prototype content.

[Desktop dashboard](evidence/desktop.png) · [Mobile after logging](evidence/mobile.png) · [Run locally](README.md)
