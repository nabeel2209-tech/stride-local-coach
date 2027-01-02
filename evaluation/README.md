# How to reproduce the coaching evaluations

The [bug register](../docs/BUGS.md) and [Day 3 CSV](day3/bug-register.csv) connect symptoms to causes, changes, commits and evidence. Run `node tools/meal-history.mjs` from a full clone to check H03–H06 against the original versions and the current checkout.

Use Node 22 or newer in the repository root. The offline evaluation reads source files and synthetic fixtures. It never reads browser history or account data. Output goes to stdout so a new run leaves the committed results intact.

```sh
node --test
node tools/benchmark.mjs > /tmp/stride-evaluation.json
node tools/benchmark.mjs --compare > /tmp/stride-comparison.json
```

The optional comparison loads the three previous guide scripts from commit `d852e6f` into a temporary directory and removes it afterwards. It needs that commit in the Git history. The normal run works in a shallow clone. The script returns a nonzero status for a missing or failed gate. Quality observations and timings remain visible even when a gate fails. Run with a clean app checkout because HEAD identifies the tested version.

## Definitions

* **Plan matrix.** Every training focus × four equipment settings × three levels. Each plan has three sessions per week for two weeks starting on a fixed Monday. The first selected ID is both blocked and sent back as an AI preference before replanning. Each planned day checks its steps, total minutes, evidence IDs and selected catalog exercise IDs. The gear rule permits sport-specific equipment for cycling, rowing and swimming only. A separate run-specific check flags pool jogging even for gym profiles. Free-text drills without catalog IDs are outside the equipment audit. A logged hard first session must leave five future sessions open and reduce the second from 30 to 25 minutes.
* **Menus.** One fictional adult profile with three different food settings over seven dates each. Mixed and vegetarian menus use Indian recipes. The vegan case permits only nine ingredients. For every offered swap, save and reload the date, check every food against the diet and pantry, preserve all other dish names and ingredients, and reproduce the preview totals and portions. Check one manually logged breakfast per day against an independent sum over ingredient grams. This tests arithmetic against the app's food data. It does not validate the underlying food composition or serving estimates.
* **Target fit.** For each nutrient, measure 100 × absolute difference between projected and target amount divided by target amount before logging. The 10% band describes the benchmark and has no clinical meaning. Pooled gaps depend on the particular pantry fixtures. Every eligible meal slot counts once for choice coverage even when no alternatives are available.
* **Guides and evidence.** Audit every exercise for markup, steps and invalid numeric text. Require an animated machine frame for every machine and cable entry. Presence does not assess form. Reference checks cover ID, population, summary and HTTPS source fields. They cannot establish the validity of a claim.
* **Food text.** [Sixteen labelled entries and four review cases](meals.json). Exact match requires all ordered canonical dish names, assumed grams and zero unknown fragments. The four X cases require at least one unknown fragment so automatic submission remains blocked. Portion references are fixture assumptions. Some examples are deliberate vocabulary gaps. This is a development set, including previously explored cases.
* **Timing.** Five warmups and 40 sequential calls per function, nearest-rank median and p95 in milliseconds. The timing case is a six-week hiking plan using the mixed profile. The menu is one day, the options are for lunch and the week is seven successive dated menus. Node timings exclude UI, rendering, worker downloads and user interaction.

## Optional MiniLM experiment

```sh
node tools/goal-benchmark.mjs > /tmp/stride-minilm.json
```

This requires internet access and downloads the pinned browser runtime, WASM and model assets. The script checks the runtime digest, provides a Node worker bridge for the browser worker and reuses one loaded worker across [24 fictional prompts](goals.json). Model inputs stay in that worker. It fails on download or inference errors. No synthetic embeddings are substituted. No model weights are checked in.

Score the first suggested focus before the person edits it. D cases use direct language, P cases use indirect language and U cases target the general fallback. That fallback does not refuse a request. Each row records the offline match, raw top embedding label and similarity, hybrid result, coverage label, ID validity and elapsed time. `valid` checks that recommended exercise IDs resolve to beginner entries, suggested foods exist and pass the fixture restrictions, and all evidence IDs resolve. It does not grade recommendation quality. Raw scores are similarities, not probabilities.

The first call includes worker and model startup after the runtime fetch. Later calls reuse the worker. Production starts a worker per request and browser caching varies. The benchmark does not measure end-user latency. The prompts were selected to probe known strengths and gaps. No held-out accuracy, photo recognition accuracy or coaching outcomes can be inferred. Keep the fixtures stable for replay and use a separate blind set for future claims.

## Read the results

[Day 1 report](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/) · [Architecture](../docs/ARCHITECTURE.md) · [Requirements](../docs/REQUIREMENTS.md) · [Tracker data](issues.json)

The [first recording](baseline/initial.json) used the machine update at `9feb1e9` and preserves the failing checks. The [replay](baseline/verified.json) uses the corrected planner at `3f5b627`. The model runs are [initial](baseline/minilm.json) and [verified](baseline/minilm-verified.json). The optional guide comparison uses the earlier `d852e6f` implementation. These files contain aggregate counts, per-case predictions, failures and timing metadata.

Run `node tools/report.mjs` to build the self-contained HTML tables from the committed data. Keep the evidence GIF beside the repository when using the local report. Run `node --test evaluation.test.mjs` to check fixture digests, summaries, issue links and generated HTML. The report keeps the [Day 1 tracker](issues.json) and overlays [Day 2 resolutions](day2/resolutions.json).

## Day 2 replay

```sh
node tools/benchmark.mjs --compare > /tmp/stride-day2.json
node tools/day2-probes.mjs /tmp/stride-day2.json
node --test coach.test.cjs
```

With no argument the probes use the [Day 2 results](day2/verified.json). Use `node tools/day2-probes.mjs evaluation/baseline/verified.json` to reproduce both historical failures and an expected exit status of 1. The probes require the full 270 minutes, all dates within 45 minutes and a single breakfast visible from every goal.

The earlier menu matrix still exercises the single-goal engine for comparison. The additional checks call the shared planner on all 21 days, apply the Indian pantry, replay each offered swap, validate permitted ingredients and compare saved totals to previews. The timing fields for the coordinator and shared menu refer to the three-goal fixture. [See Day 2 decisions and limits](../docs/DAY2.md).

## Day 3 replay

Run the following from the repository root with Node 22 or later. The quality script reports text recognition, arithmetic, workout checks and per-diet signed gaps. Its optional first argument is an earlier Git checkout, used for the [before recording](day3/before.json) at `982cad9`. The two MiniLM commands require network access. The separate prompts were written before the intent changes.

```sh
node --test day3.test.cjs evaluation.test.mjs
node tools/day3-quality.mjs > /tmp/stride-quality.json
node tools/goal-benchmark.mjs > /tmp/stride-focus.json
node tools/goal-benchmark.mjs --holdout > /tmp/stride-focus-extra.json
```

### Optional image replay

The photo run uses public Wikimedia Commons files, the app's pinned Transformers.js runtime and CLIP model. A temporary working directory keeps the optional JPEG decoder, raw files and image features out of the checkout. Client photos are never inputs. Run it only if you want to download the public images and model assets.

```sh
cache=$(mktemp -d)
npm install --prefix "$cache" --ignore-scripts jpeg-js@0.4.4
node tools/photo-features.mjs "$cache"
node tools/photo-evaluate.mjs "$cache" > /tmp/stride-photo-dev.json
node tools/photo-evaluate.mjs "$cache" --held > /tmp/stride-photo-test.json
```

The downloader checks source digests and stops on changed images or rate limits. Keep the cache and rerun after the indicated delay. A changed source requires a reviewed fixture update. The CLI uses nearest-neighbour sampling of the same ten crop rectangles as the browser canvas. Differences in JPEG decoding, EXIF orientation or resampling can affect predictions. The comparison runs both policies on identical decoded pixels. The [manifest](day3/photos.json) and [method notes](../docs/DAY3.md) explain labels and licensing. Each prompt in [prompts.json](day3/prompts.json) was encoded with the pinned CLIP text model using the template “a photo of {description} served on a plate”. The current worker uses the saved reference index.

The interactive report combines immutable Day 1 and Day 2 recordings with [Day 3 status](day3/resolutions.json). Run `node tools/report.mjs` after updating published results.

## Day 4 browser journey

Run from a full Git clone with Node 22+, Chrome and the optional test driver. The app and its unit tests still have no installation step. The [workflow](../.github/workflows/experience.yml) can also run manually on GitHub.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node tools/experience.mjs
```

The [driver](../tools/experience.mjs) opens fresh Chrome contexts on local files, with reduced motion enabled. It loads the earlier scripts and styles from Git revision `09939ab` into a temporary folder. Only the revised app runs the new multi-step journey. See [measurements](day4/browser.json) and [definitions](../docs/DAY4.md). New results and fictional screenshots go to the ignored `browser-results/` directory. No user profiles, model service or credentials are needed.

The issue tracker preserves the original S10 and applies [Day 4 verification](day4/resolutions.json) after the previous updates. Run `node tools/report.mjs` to refresh the static report.

## Day 5 engineering checks

Use a full Git clone, Node 24, npm and installed Google Chrome. The browser driver is a development dependency. The core tests run on Node 22 or 24 without installing packages. The server tests open an ephemeral loopback port and use a substitute interpreter. No model credentials or real profiles are needed.

```sh
node --test
node tools/benchmark.mjs > /tmp/stride-evaluation.json
node tools/day2-probes.mjs /tmp/stride-evaluation.json
node tools/report.mjs
git diff --exit-code -- evaluation/index.html
npm ci --ignore-scripts --no-audit --no-fund
npm run lint
node tools/review.mjs
npm audit --audit-level=high
node tools/privacy.mjs --baseline
npm run test:browser
```

The [privacy driver](../tools/privacy.mjs) reads the earlier app with Git at revision `6b8db37` for the optional baseline. That comparison records expected failures. The current suite exits unsuccessfully if any scenario fails. The [workflow](../.github/workflows/experience.yml) can also run the comparison from **Run workflow**. The intercepted HTTPS origin never needs a DNS entry. Results use isolated browser contexts and do not read your existing diary. View `browser-results/baseline.json`, `privacy.json` and `results.json` in the ignored output directory.

[Recorded run](day5/ci.json) contains the run and job IDs with the test and audit counts from the logs. The [Node 22](day5/offline-22.json), [Node 24](day5/offline-24.json), [journey](day5/browser.json), [baseline](day5/baseline.json), [privacy](day5/privacy.json) and [review](day5/review.json) JSON files are the selected CI outputs. The [initial static scan](day5/initial-review.json) used `node tools/review.mjs PATH_TO_6b8db37_CHECKOUT`. The [follow-up scan](day5/follow-up.json) was checked against the later CI output. Earlier snapshots and issue definitions are kept unchanged. The report applies [S11](day5/resolutions.json) after the previous resolutions.

After publishing a clean checkout, run `node tools/verify-release.mjs`. This separate network check compares public Pages responses with the local app, workers, model indexes and evaluation report. It sends only asset requests with the checkout revision. A mismatch fails the check. It does not run model inference.

## Day 6 model and effort trials

### Recompute without downloading models

From the repository root with Node 22 or 24, run the commands below. All outputs use synthetic prompts and archived predictions. The grader executes the four reviewed project modules.

```sh
node tools/grade-trials.mjs
node tools/effort-probe.mjs
node tools/model-study.mjs
node --test day6.test.mjs
node tools/report.mjs
git diff --exit-code -- evaluation/index.html
```

Compare the outputs with [coding scores](day6/coding.json), [the separate post-hoc probe](day6/boundary.json) and [runtime results](day6/summary.json). Tests recompute all three, including running the four candidate summaries against the actual experiment data. The [protocol](day6/protocol.md) was committed first. To repeat code generation, use the same one-shot instruction, fresh contexts and the [dispatch settings](day6/effort.json). Save new answers separately and inspect them before execution. Identical settings do not guarantee identical generations.

### Optional live inference

Run the commands from a clean Git checkout. The first uses the existing MiniLM harness, fetches the pinned browser runtime and model, checks the runtime hash and uses a worker bridge. The second requires a running local Ollama with the same qwen2.5:7b model. Use OLLAMA_PORT to point at another local port. The scripts run the same 30 prompts without any user history. Local inference can take many minutes.

```sh
node tools/goal-benchmark.mjs --day6 > /tmp/stride-mini.json
node tools/day6-local.mjs > /tmp/stride-local.json
```

In the recorded environment the default local backend could not initialize Metal. For the CPU replay, start a separate instance on a free loopback port with an installed model, then use the same local harness from another terminal.

```sh
OLLAMA_NO_CLOUD=1 OLLAMA_HOST=127.0.0.1:12576 LLAMA_ARG_DEVICE=none LLAMA_ARG_FIT=off ollama serve
```

```sh
OLLAMA_PORT=12576 node tools/day6-local.mjs > /tmp/stride-cpu.json
```

The original local and MiniLM runs recorded HEAD at completion. The CPU replay spanned the commit adding coding answers. The [app revision](day6/effort.json) was unchanged across all three. Compare fresh outputs separately by case ID. Keep the recorded snapshots immutable. Provider availability, hardware and caching can affect timings and predictions.

## Day 7 release

Run from a full checkout. Node 22+ runs the offline tests. Chrome and the locked development packages are needed for browser checks. The online replay downloads the pinned Transformers.js runtime and MiniLM model and uses only checked-in prompts.

```sh
node --test
node tools/benchmark.mjs > /tmp/stride-evaluation.json
node tools/day2-probes.mjs /tmp/stride-evaluation.json
node tools/report.mjs
git diff --exit-code -- evaluation/index.html
npm ci --ignore-scripts --no-audit --no-fund
npm run lint
node tools/review.mjs
npm audit --audit-level=high
npm run test:browser
node tools/goal-benchmark.mjs --day7 > /tmp/stride-after.json
```

To compare with the previous application, use the new harness and prompts on the old code. Keep the original Day 6 predictions frozen. Timings vary by machine.

```sh
base=$(mktemp -d)
git worktree add --detach "$base" 15f1872
mkdir -p "$base/evaluation/day7"
cp evaluation/day7/goals.json "$base/evaluation/day7/"
cp tools/goal-benchmark.mjs "$base/tools/"
(cd "$base" && node tools/goal-benchmark.mjs --day7) > /tmp/stride-before.json
git -C "$base" restore tools/goal-benchmark.mjs
rm "$base/evaluation/day7/goals.json"
git worktree remove "$base"
```

To regenerate the walkthrough, run the manual **Capture demo** workflow or use Chrome locally. Optional export uses FFmpeg with libx264, Avenir Next, Helvetica Neue and Menlo on macOS. Other fonts may change layout. Check the resulting MP4 visually. The following commands replace the local demo media.

```sh
node tools/capture-demo.mjs
renderer=$(mktemp -d)
npm install --prefix "$renderer" --no-audit --no-fund @napi-rs/canvas@1.2.1
NODE_PATH="$renderer/node_modules" node tools/film.cjs
ffprobe -v error -show_streams demo/stride.mp4
```

After Pages publishes this revision, run `node tools/verify-release.mjs` from the matching checkout. A later update to main can change the hosted bytes. The [release guide](../docs/DAY7.md) explains the metrics and remaining errors.

## Indian plate replay

[Protocol and limitations](vision/PROTOCOL.md) · [Automatic results](vision/results.json) · [Correction retrieval](vision/recall.json)

Run from the repository root. The normal offline tests recompute the metrics from every prediction and check the source hashes. The optional full replay uses public files, local CLIP inference and an external cache. It requires a connection for initial downloads. Keep the cache on rate limits. The Day 3 implementation is archived under `evaluation/day3/original/` to preserve the original comparison.

```sh
node --test plates.test.mjs
cache=$(mktemp -d)
npm install --prefix "$cache" --ignore-scripts jpeg-js@0.4.4
node tools/photo-features.mjs "$cache" --plates
node tools/plate-evaluate.mjs "$cache" > "$cache/results.json"
diff -u evaluation/vision/results.json "$cache/results.json"
node tools/photo-features.mjs "$cache" --repeat
node tools/plate-recall.mjs "$cache" > "$cache/recall.json"
diff -u evaluation/vision/recall.json "$cache/recall.json"
```

The first replay scores the B and C photos using each version of the app. The second compares each C image to a 94% centre crop of itself and of all other C images. Each example has a distinct synthetic rice weight for retrieval testing. It is unrelated to the actual dish. Do not add B or C to the index. Only the new D references and the two prompt lists are used to rebuild the supplementary index. To regenerate it after preparing the external cache, run the following from the repo root. This overwrites `plate-index.json`.

```sh
repo="$PWD"
(cd "$cache" && node "$repo/tools/build-food-index.mjs" "$cache/runtime.mjs" descriptions)
(cd "$cache" && node "$repo/tools/build-food-index.mjs" "$cache/runtime.mjs" counts)
node tools/build-plate-index.mjs "$cache"
```

The original A and B labels and original image vectors are unchanged. The supplemental vectors are rounded to five decimals. Image resizing, model runtime and hardware differences may affect exact numeric reproduction. The benchmark does not use private photos.
