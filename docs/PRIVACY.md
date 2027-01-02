# Day 5 privacy audit

[Browser checks](../tools/privacy.mjs) · [Results](../evaluation/day5/privacy.json) · [Service tests](../server.test.mjs) · [Independent review](REVIEW.md)

## What a person using Stride should know

Training history, food logs, profile and preferences are readable in this browser profile. Anyone using the same profile can open the app and see them. There is no Stride account, server backup, encryption layer or device sync. Use a separate browser profile on shared devices. Avoid identifying details in goal names and diet descriptions.

Open **Privacy & data** at the bottom of the app to erase Stride data for this site. Confirm only when you want to lose every plan, archived goal, log, setting and import backup in that copy. Erasure leaves other apps' keys alone. Check the other browser profiles or devices you used separately. Original photos, provider records, browser caches and device backups are outside this control.

### Data inventory

| Path | Data and reason | Persistence and limits |
|---|---|---|
| [Diary](../storage.js) | `stride-v2` holds goals, active and archived workouts, preferences, shared food diary, portion corrections, schedule and optional body profile. `stride-v1` keeps an earlier import and `stride-previous` can hold one undo snapshot. | Browser storage until erased or cleared by the browser. [Storage is origin-scoped](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage). Paths on the same host, scheme and port may share access. File URL behavior varies. |
| [Drafts](../app.js) | Goal and diet fields, unsaved edits and selected image previews live in the page. | Closing onboarding drops the form. Leaving Nutrition clears the preview. A failed write leaves the current edit in memory with a warning. Reloading can lose temporary edits. |
| [Browser AI](../semantic-worker.js) | A worker receives text and candidate names for optional goal or unknown-food matching. | The worker returns scores and terminates. Hosted or file-based ordinary planning uses the shipped rules. |
| [Photo review](../photo.js) | Stride decodes a local image and sends pixels for the frame and nine crops to the [vision worker](../vision-worker.js). | The worker scores candidates. A proposed match needs review before logging. The app stores the confirmed meal. It never saves image files or filenames. Clearing the preview revokes its object URL. |
| Optional plate memory | With **Remember this plate** checked at log time, the browser saves a quantized 512-number CLIP signature and normalized dishes and amounts in the shared nutrition record. This derived data may reveal meal details. | Up to 12 examples per browser copy. Similar photos can reuse a draft. **Forget saved plates** removes these examples without changing logs or per-food servings. **Erase Stride data** also removes the logs and import backups. |
| Network providers | GitHub Pages serves static assets. Optional workers import Transformers.js 2.17.2 via jsDelivr and request model files from Hugging Face and delivery hosts. External exercise and reference links contact their hosts when opened. | Hosts can observe request and connection metadata. Browser caching can retain model assets. Versioned downloads still require trusting third-party code and distribution. |
| [Local service](../server.mjs) | Only the optional local goal action uses `POST /interpret`. Goal text, selected training settings, cuisine, recognized food names, preferences and exclusions can go to loopback Ollama. | [Field selection](../coach.js) excludes raw usual-diet text, nested meals, profile measurements, images and workout history. Free text may itself identify someone. The app sets no-store on the response. Local software controls its own records. |

## Verification and findings

The [paired run](https://github.com/nabeel2209-tech/stride-local-coach/actions/runs/52810760533) used isolated Chrome contexts, synthetic meal data and a canvas image. The hosted-mode test routes a synthetic HTTPS origin to the exact checkout. It accepts listed application files, checks outgoing requests for a sentinel in the URL, request body and headers, rejects other destinations and records page errors and WebSocket attempts. Results contain counters, scenario names and code revisions. No real histories or personal images were tested.

* **Download failures**. Blocked the three runtime imports for goal, food and photo matching. The selected focus survived, an unknown meal stayed unloggable and a typed replacement survived reload once.
* **Completion**. Three intercepted imports returned a deterministic test module. Real worker logic ran, including the photo index requests. Suggested matches stayed outside the diary until confirmation. This test measures data flow. Its artificial scores tell us nothing about recognition quality.
* **Abandonment**. A separate non-returning worker stub counted cancellation after closing a goal, changing meal text and navigating away from a photo. The test requires three terminations and one URL revocation.
* **Storage**. Rechecked unreadable JSON, damaged nested data, blocked access, quota failures, two tabs and cancellation of erasure. Confirmed erasure removes only the three named keys. The [storage event](https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event) alerts other tabs. Each save also checks the last snapshot. Writes across tabs and multi-key backups are still non-atomic. Avoid simultaneous edits.
* **Loopback**. Node tests start a real HTTP server on an ephemeral loopback port with a substitute interpreter. They check field filtering, origin rejection, JSON and size handling, disconnects and response headers. The local LLM and any logs it retains are outside the test.
* **Browser controls**. The page suppresses referrers and restricts base, frame, object and [form submissions](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/form). This is a partial content security policy. The test allowlist is enforced by the test harness only.

## Open risks

The observed runs had zero unexpected requests and zero marked requests on the repaired revision. The checks cover first-party paths with controlled imports. They cannot establish the behavior of downloaded runtime code, untested browser APIs, extensions, provider retention or a compromised same-origin page. Clearing the UI is not secure memory erasure. A future release should verify a real model download with public fixtures, evaluate bundling reviewed assets and isolate sensitive storage on a dedicated origin. This engineering review provides no legal or regulatory certification.
