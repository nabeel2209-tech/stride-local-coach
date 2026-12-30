# Stride

A local-first personal trainer prototype. Describe one goal at a time, confirm the suggested training focus, and choose a time budget, experience level, schedule and meal preference. Train for multiple goals with one daily time limit, one Indian menu and one food diary. Each goal keeps its own progress.

[Day 5 quality](docs/DAY5.md) · [Privacy audit](docs/PRIVACY.md) · [Independent review](docs/REVIEW.md) · [Day 4 experience](docs/DAY4.md) · [Bug register](docs/BUGS.md) · [Day 3 results](docs/DAY3.md) · [Day 2 walkthrough](docs/DAY2.md) · [Evaluation and issue tracker](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/) · [Architecture diagrams](docs/ARCHITECTURE.md) · [Requirements](docs/REQUIREMENTS.md) · [Judging guide](docs/DAY1.md) · [Codex Evidence Pack](EVIDENCE.md)

![Stride dashboard](evidence/day4/after-1366-today.png)

## [Open the live app](https://nabeel2209-tech.github.io/stride-local-coach/)

Choose **Set up my plan** in the sample dashboard or **New goal**. Enter one goal, choose your experience and equipment, then set a schedule. The first plan includes an optional Indian meal step. On **Review**, check the proposed first workout, adjust the focus or choose **Generate with browser AI**. Confirm with **Create my plan**.

GitHub Pages serves the static app from main. No laptop server, API key or paid AI endpoint is required. The browser downloads Transformers.js 2.17.2, WebAssembly and the quantized [MiniLM model](https://huggingface.co/Xenova/all-MiniLM-L6-v2) on demand. A browser worker compares your goal with training areas and ranks eligible exercises, ingredients and findings. The planner builds the routine and menu on your device. Unrecognized goals require confirmation. If model loading fails, the app labels the offline fallback.

The model file is about 23 MB plus the runtime. Caching depends on browser settings. Hosting and model providers receive normal file requests. The app keeps your goal text, plans and tracking data in the browser. History from localhost, the downloaded version and other devices remains separate.

## Privacy and recovery

Open **Privacy & data** in the app footer to inspect what stays in this browser and erase Stride data with confirmation. Anyone with access to this browser profile can read the diary. If browser storage is full, use **Retry save** after making space. A stale tab offers **Reload latest**, which discards its unsaved edits. A temporary session loses changes when closed.

See the [privacy audit](docs/PRIVACY.md) for the local model path, storage keys, third-party downloads, tested scenarios and limits.

## Run locally

Download the [current source archive](https://github.com/nabeel2209-tech/stride-local-coach/archive/refs/heads/main.zip), extract it, and open **index.html**. No build or account required. The sample plan is replaced when you create your first goal. Browser storage is specific to the browser and origin. File mode and server mode have separate histories. For photo scanning, use the hosted site or serve the app over HTTP.

For local AI, use Node 22+ and Ollama with the qwen2.5:7b model installed. Start Ollama if needed, then run these commands from the project directory.

```sh
ollama pull qwen2.5:7b
node server.mjs
```

Open http://127.0.0.1:4173 and choose **New goal → Review → Generate with local AI**. The local model receives your goal, experience, schedule, time limits, available equipment, terrain, meal preference, preferred foods and exclusions alongside retrieved exercise IDs, food IDs and published findings. Weight and workout logs stay in the browser. If unavailable, the form labels its keyword fallback. Choose up to three focus areas and confirm them before creating a plan. Use OLLAMA_PORT for a nondefault local Ollama port. The server binds to loopback only.

## Verify the release

Use Node 22 or newer. The default tests and benchmarks require no paid services. Run from a Git checkout for source revision metadata.

```sh
node --test
node tools/benchmark.mjs > /tmp/stride-evaluation.json
```

[Stride CI](https://github.com/nabeel2209-tech/stride-local-coach/actions/workflows/experience.yml) runs Node 22 and 24, static review and two Chrome suites. The [Day 5 report](docs/DAY5.md) includes the original failures, corrective changes and independent AI review. [Replay the release checks](evaluation/README.md#day-5-engineering-checks) with locked development packages and Chrome.

See [evaluation methods](evaluation/README.md) to replay the earlier guide comparison, run the optional real MiniLM experiment, replay the two multi-goal checks or rebuild the report. The [Day 1 guide](docs/DAY1.md) separates release checks from quality measurements.

## Research workflow

Run this with Ollama active to extract one draft record from the included [ACSM sample](https://acsm.org/resistance-training-guidelines-update-2026/).

```sh
node model.mjs https://acsm.org/resistance-training-guidelines-update-2026/ sample.txt
```

Replace the arguments with a source identifier and a permitted plain-text excerpt of up to 8,000 characters. The command prints JSON to stdout. Check population, dose, applicability and source context manually before considering a rule. Drafts stay outside the planner.

## Using the coach

Set the primary focus and any supporting work independently for each goal. For a new activity, start with a comfortable baseline. The Plan tab shows upcoming sessions. Open a session for timed blocks, exercise cues and a **Why this plan?** panel linking to relevant findings. Log actual time and effort to adjust later sessions. An event taper is available for trained runners and cyclists on blocks of at least four weeks.

### Track progress

In a routine, use **Log workout** to jump to actual minutes, date, effort and an optional performance measure. Open **Progress** to choose a rolling seven-day or four-week view. Select a bar for its entries. **Compare goals** switches the training detail while the food diary stays shared. Before logging, **Preview an example week** shows a fictional chart without saving it.

[See phone and desktop layouts](docs/DAY4.md) · [Replay the browser journey](evaluation/README.md#day-4-browser-journey)

### One schedule across goals

Open **Plan → Edit schedule** to set your daily limit (10–180 minutes), available weekdays and priority. The default on upgrade is the smallest active session limit. Your session maximum still limits each workout. The calendar protects completed work, avoids overlapping training and explains moved or shorter sessions. Flexible goals can use up to one extra week by default. Turn this off for a firm end date. Event plans keep their deadlines. Any sessions that still need dates appear above the calendar. [See the scheduling rules and limitations](docs/DAY2.md).

### Goals and movement guides

Create up to three active goals. Open **Goals** to switch, archive or restore plans. The goal selector changes training details. It keeps the same schedule, targets and food diary. **Developer mode** removes the cap in this browser. Anyone using the app can turn it on. Switching it off retains the current goal and up to two others, with additional goals archived. Earlier users with more than three goals can restore extras from the archive.

Open **Today → Full routine** or choose a session in **Plan**. The day number counts calendar days from the start of this goal. The summary shows the planned time for each category, coaching cues and the next scheduled session. Tap a colour tile to go to the first movement in that category. The exercise order stays the same, even when a category occurs more than once. In a logged session, the recorded duration appears separately from the planned breakdown.

![Squat, wall slide and bridge movement previews](evidence/routine.gif)

Check **What you’ll need** in a routine for the combined setup. Each guide lists its equipment above the figure. Try searching the **Library** for “chair”, “exercise mat”, “kettlebell” or “resistance band”. The search includes supports and accessories even when the original catalogue has a broad equipment tag.

The faded figure shows the starting position. The solid figure moves along the red arrow. Select **Start** or **Finish** to inspect a pose, **Pause** to freeze the current frame and **Play** to continue. The 2.6-second loop illustrates movement. Follow the written timing for reps, holds and rest. Reduced-motion settings start with a still view.

![Chair stretch, standing biceps stretch, finger curl close-up, kneeling forearm stretch, kettlebell swing, resistance band raise, supported dumbbell row, goblet squat and push-up](evidence/equipment.gif)

Routines and the Library share illustrated instructions for all 887 exercises, including 123 stretches. There are 885 animated guides and two stationary holds, Plank and Brachialis-SMR. The equipment layer covers free weights, bands, seats, floor mats, sport equipment and other supports. All 68 machine and 81 cable entries retain their apparatus. Green pads and gold contact points help distinguish equipment from the figure.

The illustrations simplify depth, joint angles and grip. Some use estimated poses or a related movement. Read the steps before trying an exercise. Seek qualified instruction for unfamiliar techniques. The figures and instructions work offline. For 873 exercises, optional links below the steps open two [Free Exercise DB reference photos](https://github.com/yuhonas/free-exercise-db/tree/40ffb4040e8a7cc3f54d9f2b112ee24ad2a150f0/exercises) on GitHub. No photos are requested until you select a link.

![Machine curl, cable rope curl and leg extension](evidence/machines.gif)

### Usual diet

When creating your first goal or in **Nutrition → Food settings**, label each meal on its own line. Use “or” for alternatives and “with” for combinations. Here is a sample.

```text
Breakfast - upma, poha or dosa
Lunch - roti and dal daily with vegetables
Snack - guava or apple
Pre-workout - banana
Post-workout - milk and dates
Dinner - rice with rajma
```

Open **Nutrition → 7-day menu** to review the week starting on any date. Select **View day** to edit or log a meal. Calendar rotation continues before the first session. Your breakfast list guides recipe choices. Daily lunch staples can stay the same while compatible sides change. “Rarely” makes an ingredient eligible on one day in fourteen. A “light rice” portion defaults to 100 g cooked. Mutton and fish use cooked goat and tilapia as estimates. Confirm the ingredients, quantities and product labels.

Workout slots appear on scheduled and recorded training days when there are matching usual foods. They count towards the same budget. Logging a replacement removes the corresponding suggestion. Existing saved meal descriptions are parsed locally on load. Check the preview for unrecognized entries and conflicts. Use **Add missing usual ingredients to my shopping list** to include compatible ingredients when strict selection is enabled.

Review the meal matches before creating the plan. Choose South Indian, North Indian, Mixed Indian or automatic detection. Entries outside the pantry are flagged and skipped in suggestions. Training-day slots can use compatible alternatives such as banana, dates, dahi or roasted peanuts.

### Change one meal

Open **Nutrition**, choose a date and tap **Change meal** beside a suggestion. Compare up to six recipes with serving sizes and nutrition estimates. Open **Daily macros & portion changes** to see the projected day and the ingredients that would change in other servings. Use **Ingredients & recipe** to review the food before choosing. A smaller shopping list or exclusions can leave fewer options.

**Choose this meal** saves that selection for the selected date across goals on this device. You can change several meals independently, plan ahead in the seven-day menu or use **Undo** immediately after a change. **Change all meals** resets the recipe choices for the displayed day and rotates the suggestions. Updating the usual diet text or cuisine refreshes shared menus. Food logs remain intact.

**Set daily targets** enables portion fitting. The planner counts all logged food once, keeps the other dishes and their ingredients, and adjusts eligible serving weights. A measured staple, workout portion or explicitly weighed snack stays fixed during fitting. Choosing an alternative to the weighed snack itself replaces that snack. Changing a suggestion does not record it as eaten. Use **Ate this** or log the food you actually ate.

### Photo estimates

In **Nutrition**, use **Take photo** on a phone or **Choose photo** for an existing image. Use an overhead shot with a clear view of the dishes. The first scan downloads about 90 MB of [CLIP](https://huggingface.co/Xenova/clip-vit-base-patch32) weights plus a browser runtime. Images stay in memory on this device. Only the confirmed food log is stored. If loading fails, type the meal or enter measured amounts.

The scanner compares the full plate and nine regions with dish descriptions and retrieves similar meals from 20 credited public examples. Tap a part of the photo to see nearby matches. Use **Thali**, **Tiffin** or **Sides** for manual additions. Check small accompaniments, similar curries, fillings and oil before logging. All 12 mixed plates in the held-out evaluation needed a correction. [Results and image credits](docs/DAY3.md#real-photo-replay).

Each serving shows estimated grams, calories and macros. Edit the weight and choose **Apply**. Check **Remember grams per piece** or the corresponding unit to reuse your measured portion for that food in this browser. Explicit gram weights take precedence. Photos cannot establish true weight. Defaults and saved amounts are estimates.

### Daily calorie and macro estimates

Go to **Nutrition → Set daily targets**. Choose the adult equation, age, height, weight, usual activity including exercise and a nutrition goal. Preview and apply across all goals. Use **Edit profile** to change or remove it. Profiles stay in browser storage. The current profile also applies when reviewing past dates. Eaten foods stay unchanged.

The [Health Canada DRI energy equations](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/equations-estimate-energy-requirement.html) estimate maintenance for adults aged 19 and older. Stride uses maintenance for general, strength and endurance goals. The gain and loss options adjust this by +5% and −5% respectively. These are planning assumptions. Protein starts at 1.4 g/kg or 1.6 for strength, gain or loss, bounded to 10–25% of energy. Fat receives 30% or 25% for endurance. Remaining energy goes to carbohydrates. See [adult macro distribution ranges](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/reference-values-macronutrients.html). Estimates do not replace individual advice. Pregnancy, breastfeeding and medical or eating disorder needs are outside scope.

The local solver subtracts that day's logged calories and macros, then compares bounded portions and eligible protein choices for uneaten dishes. Explicitly planned snacks stay fixed. Ingredient restrictions or limited remaining meals can leave a difference from target, shown in the daily panel. Workouts inform recipe and serving choices without adding exercise calories again.

### Type what you ate

In Nutrition, enter a description such as “3 idlis with sambar and coconut chutney” or “2 rotis, 1 katori dal and 100 g curd”. Review assumed servings, select the meal and press **Log meal**. The diary updates the remaining menu. Choose Extra to keep all suggestions. Edit the entry for finer adjustments.

Try “three medu vadas”, “2 appams with a bowl of tomato rasam”, “one and a half katoris of dal” or “half a glass of milk”. Review the serving cards and edit grams before logging. Use **Find AI matches** for an unknown name. Any unresolved item keeps automatic logging disabled. You can still use the ingredient editor or enter macros. See [recipe assumptions](docs/DAY3.md#text-portions-and-nutrient-arithmetic).

Meals rotate through compatible choices while preserving diet, exclusions and strict availability. A restricted list may necessarily repeat. When possible, rice and dal can take different forms including kanji, pancakes, dumplings and khichdi.

### Daily nutrition and food diary

Nutrition opens on today's date. Pick any date using the calendar or arrows. The calendar combines completed workouts with any remaining scheduled sessions on that date across goals. Each workout counts once. The planner adjusts staple and protein portions using workout type, minutes and effort. It also ranks eligible Indian breakfasts by estimated macros. These are bounded planning heuristics. Exact dietary needs cannot be inferred from exercise alone.

Use **Ate this** to save a suggested dish, **Adjust portion** to edit weights, or **Ate something else** for a replacement. Search for multiple ingredients by name or USDA ID and enter edible weights in grams. Alternatively choose **Enter macros** for a whole meal with known nutrition. Each occupied meal slot removes its suggestion. Extras add to the day. Edit or remove entries in Nutrition. Eaten totals include only logged foods. The projection includes remaining suggestions. Manual entries omit micronutrient estimates. Use Food settings for the optional adult protein comparison.

The shared diary stays in this browser. The first upgrade combines previous diaries, including archived goals. Check any profile conflicts and possible duplicates on the review screen. Both matching rows are selected by default. The original data remains available in **Goals → Original import**. [Import and recovery details](docs/DAY2.md#migration-and-recovery).

## Library and preferences

Library searches 887 exercises, 100 Indian pantry entries and 76 research summaries. Change the gram weight to calculate a serving. Nutrient totals omit fields missing for any ingredient. Search results include advanced techniques and raw ingredients.

### Indian staples and available foods

The menu, ingredient search and suggestions use Indian foods. In Food settings, use **Foods I can buy** for choices and **Foods to avoid** for exclusions. To restrict the menu to a shopping list, enable **Use only foods I select**. Exclusions and diet take precedence. Unavailable groups are flagged and omitted. A partial menu is an ingredient estimate and may be nutritionally incomplete. The Indian pantry contains 100 entries. Local names link to USDA ingredient approximations, the [Vijay Gold medium poha label](https://www.bigbasket.com/pd/40216184/vijay-medium-poha-1-kg/) or the [Everest paneer label](https://www.tesco.com/shop/en-GB/products/282412588). Dal refers to cooked pulses and roti uses commercially prepared plain chapati.

### Measured recipes

Expand a meal for weighed ingredients, cooking steps and USDA links. **Change all meals** rotates eligible choices for the displayed date. The browser model ranks compatible breakfast templates when generating a goal with Indian staples or a strict list. The planner rotates templates, combines compatible sides and recalculates nutrients as preferences change.

Select cooked white rice for meals and dry white rice plus dry urad dal for idli or dosa. The batter amounts are dry equivalents per serving. For rava upma choose dry rava. Water is implicit. Extra seasonings and changes to the recipe need separate accounting. A katori here means an estimated 150 g of cooked rice, dal or curd, or 100 g of vegetables. A prepared roti is estimated at 40 g. These are app conventions and actual serving sizes vary. Grams drive calculations. Daily totals use unrounded inputs.

### How plans use the library

1. In local server mode, Qwen identifies up to three training areas. Explicit activity names and user-confirmed settings take priority. Offline mode uses keywords and named exercise matching.
2. The planner ranks 887 exercises using the goal, muscles, equipment, level, preferences and training focus. It separates main movements from stretches. Original drills cover gaps. Use **Plan → Exercise preferences** to change future sessions. Some advanced or partner exercises require explicit selection. Verify equipment and technique before starting.
3. The 7,795 nutrient entries remain available to decode earlier logs. A curated list of 100 Indian pantry entries limits new menu suggestions, ingredient searches, meal swaps and assisted logging. Diet, exclusions and a strict shopping list narrow the eligible foods further.
4. In local server mode, Qwen receives the highest-ranking choices and relevant findings in a second pass. Returned IDs are checked against that shortlist. The browser rechecks suitability and generates sessions, portion weights, daily totals and research links. Exercise order, rest cues, recovery, carbohydrate portions and optional protein comparisons use selected evidence and planner heuristics. Individual studies do not validate complete plans.
5. Search **Nutrition → Food settings** for automatic ingredients, including by USDA ID. Under **Browse food library**, choose a weight for any pantry ingredient. Plan a custom snack, log an extra or replace a snack with what you ate. Custom foods are user choices. Check safe preparation, diet and allergens yourself. Logs stay in the totals even after preference changes. The optional adult protein comparison considers these foods when selecting lunch and dinner. If you have already eaten a suggested meal, logging it as an extra counts it twice.

Filters use names and categories. They can miss ingredients, cross-contact or preparation details. Verify labels independently. Only select specialist exercises you can perform safely.

## Rebuilding the knowledge base

The 76 findings from 74 source URLs in [sources.json](sources.json) include 63 additional research summaries paraphrased from indexed abstracts retrieved through Europe PMC. Scope and links accompany each finding. Topic and keyword retrieval supplies local AI with scoped findings and links them to the relevant sessions or menus. Newly summarized research has no automatic authority to change numeric coaching rules.

Use Python 3 with the [USDA SR Legacy CSV archive](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip) and [Free Exercise DB JSON](https://raw.githubusercontent.com/yuhonas/free-exercise-db/40ffb4040e8a7cc3f54d9f2b112ee24ad2a150f0/dist/exercises.json). USDA data is [CC0](https://fdc.nal.usda.gov/api-guide/) and Free Exercise DB is [public domain](https://github.com/yuhonas/free-exercise-db/blob/40ffb4040e8a7cc3f54d9f2b112ee24ad2a150f0/LICENSE.md). The exercise snapshot uses text and metadata only.

```sh
python3 build.py /path/to/FoodData_Central_sr_legacy_food_csv_2018-04.zip /path/to/exercises.json
node --test
```

Run `node extract.mjs` to reprocess the 13 original excerpt-bearing records through local Qwen. This writes only matching quotes to candidates.json, reports failures and exits nonzero if any failed. Work in a scratch checkout to preserve the captured run. The app does not load this draft file. Every published reference is accessible in sources.json.

## Scope

This experimental coach targets general fitness in healthy adults. The model chooses among 30 activity areas, exercise sequences and meal bases. It can map unfamiliar goals to foundation work. Confirm the selections. It cannot certify sport-specific readiness, medical suitability, altitude acclimatization or nutritional adequacy. Plans for different goals have independent calendars. Recovery across calendars, specialized technical instruction and clinical nutrition require separate assessment. Meal energy values estimate the listed food. An optional adult profile provides separate estimated daily targets. Exclusions cover listed ingredients only. No professional review or outcome study has been conducted.

Run `node --test` for regression checks. See [Codex Evidence Pack](EVIDENCE.md) and [contributor guide](AGENTS.md).
