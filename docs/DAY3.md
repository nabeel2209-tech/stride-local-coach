# Day 3 · Indian meals and recommendation quality

[Interactive evaluation](https://nabeel2209-tech.github.io/stride-local-coach/evaluation/#day3) · [Reproduction](../evaluation/README.md#day-3-replay) · [Source manifest](../evaluation/day3/photos.json) · [Evidence record](../EVIDENCE.md)

## Try it

1. In **Nutrition**, enter “2 appams and one bowl of tomato rasam”. The initial estimates are 160 g and 150 g. The serving cards show calories, protein, carbohydrate and fat.
2. Change the appams to 130 g total, select **Remember grams per piece** and apply. Two appams now mean 130 g, three mean 195 g. Explicit weights override this preference. Reset it on a later serving card. Logging still requires confirmation.
3. Try an overhead photo. Check the entire draft, including the type of chutney, filling and missing sides. Tap part of the image to see local candidates. **Thali**, **Tiffin** and **Sides** offer manual additions. Remove wrong dishes or edit their quantities before logging.
4. Change goals and check the diary. One confirmed entry contributes once to the daily budget.

## Real photo replay

The pinned quantized CLIP model encoded 43 public photographs. The [source manifest](../evaluation/day3/photos.json) records each file, URL, author, license, image digest and dish labels. We used file titles and descriptions as weak labels for supported dishes. Unlisted sides, different recipes and incomplete descriptions can affect the score. Contributors, cuisines and photography styles are unevenly represented.

The first 20 images formed the reference collection. [Development results](../evaluation/day3/photo-dev.json) leave the queried image out of its own retrieval index. We froze the ranking code at [e157005](https://github.com/nabeel2209-tech/stride-local-coach/commit/e157005) before scoring the other 23 images. A later UI change added region review. The predictions stayed identical. All 43 image file hashes are distinct. Some photographers contributed more than one image, so this is a small image-level split.

Both policies use the same full frame and nine overlapping crops. The baseline uses the original text prompts and tile votes. The update adds regional prompts, visual retrieval against 20 credited references, evidence for co-occurring dishes and a non-food check. Cosine similarities are ranking signals. The app does not present them as calibrated confidence.

| Held-out measure | Before | After |
|---|---:|---:|
| Dish family precision | 40.0% | 63.3% |
| Dish family recall | 25.5% | 40.4% |
| Exact label precision | 36.7% | 56.7% |
| Exact label recall | 23.4% | 36.2% |
| All named dish families matched, no extras | 1/19 | 5/19 |
| Plates needing an edit | 18/19 | 14/19 |
| Mixed plate recall | 20.0% | 35.0% |
| Empty tableware rejected | 3/4 | 4/4 |

The family metric merges plain and masala dosa, chutney variants, and dal variants. The strict metric keeps every label separate. Precision divides correct dish predictions by all predicted dishes, including false positives on controls. Recall divides them by the 47 named families across the meal images. A correction means the predicted and labelled sets differ, including abstention. This is a proxy for required edits, not observed user behavior. The old and new policies have identical denominators. No manual region or list choices count as predictions.

All 12 mixed plates needed correction. B01 found idli and vada but missed the accompaniments. B12 confused a multi-dish lunch with breakfast. B20 confused poha and upma. B21 regressed from samosa to vada. [Inspect every prediction](../evaluation/day3/photo-test.json). The next evaluation needs weighed plates, more regional diversity, additional non-food scenes and independent annotation. None of these images includes a scale reading. The photo portion error is unmeasured.

The browser gets CLIP features and text vectors in [the index](../photo-index.json). Every image-derived vector carries its author, source and license. The transformation decodes and resizes the image, extracts a CLIP feature and rounds its coordinates. Each entry retains the named source terms, including CC BY-SA where applicable. No source photograph, user upload or model weights are committed. The worker processes a user photo in memory. Optional saved servings contain only food names, units and amounts.

## Text, portions and nutrient arithmetic

The [legacy set](../evaluation/meals.json) improved from 12/16 to 16/16 exact ordered names and grams. Four unknown descriptions stayed blocked. That compatibility check includes older non-Indian items. The separate [Indian regression set](../evaluation/day3/text.json) improved from 8/16 to 16/16 with six review controls. These inputs informed implementation. They are regression cases, so the figures do not estimate unseen user accuracy.

[Eight additional checks](../evaluation/day3/portions.json) compare parser output with independent sums of the listed weights using the same nutrient catalog. Coverage rose from six cases to eight. All eight now match the expected rounded energy and macros. This tests arithmetic on declared ingredient equivalents. It cannot validate nutrient composition, frying losses or actual serving sizes in a kitchen.

Recipe sources informed ingredient selection. The following weights are Stride defaults for the benchmark and are editable. Water contributes to serving mass. Ingredient equivalents can differ from cooked weight.

| Phrase | Default | Recipe basis and uncertainty |
|---|---|---|
| Glass of milk | 240 ml, approximated as 240 g | Stride uses its cup convention. Glasses vary. [ICMR-NIN dietary guidelines](https://www.nin.res.in/downloads/DietaryGuidelinesforNINwebsite.pdf#page=119) illustrate different beverage measures. Use the actual glass volume when known. |
| Medu vada | 60 g per piece | 20 g dry urad and 6 g estimated absorbed oil. Size and frying change the result. [Medu vada recipe](https://www.vegrecipesofindia.com/medu-vada-recipe-medu-vada/) |
| Appam | 80 g per piece | 20 g dry rice, 3 g coconut, 1 g poha and 1 g sugar. Pan size and batter vary. [Kerala appam recipe](https://www.vegrecipesofindia.com/appam-recipe-kerala-appam/) |
| Tomato rasam | 150 g per bowl | Tomato, tamarind, garlic, cumin, pepper and ghee in water. Dal and seasoning differ across homes. [Tomato rasam recipe](https://www.indianhealthyrecipes.com/tomato-rasam-recipe/) |

## Workout and menu replay

The browser's MiniLM weights and the semantic threshold stayed fixed. Explicit intent rules now cover common swimming strokes, mobility phrases, jumping, leg strength, cycling and bar holds. Original focus matches rose from 17/24 to 24/24. On a [separate 18-prompt set](../evaluation/day3/goals.json), the hybrid matched 15 both [before](../evaluation/day3/hold-before.json) and [after](../evaluation/day3/hold-after.json). Offline matching scored 13/18. Kayaking, a straight-legged reach and a bar hang remained difficult. The cases were authored in this project, not independently blinded. The four general fallbacks survived in each set.

Across 42 offline prompts, the expected first area improved from 25 to 33. All 42 resulting plans stayed within the session cap, referenced evidence and reduced a subsequent session after a hard log. These are engineering checks. They cannot establish long-term effectiveness, event readiness or safety for a particular person.

[Before](../evaluation/day3/before.json) and [after](../evaluation/day3/after.json) use the same shared planner inputs, three fictional diets and seven dates. For each nutrient we average the absolute percentage difference between the projected total and the profile target. The 10% band is an evaluation convention.

| Diet | Calories | Protein | Carbs | Fat |
|---|---:|---:|---:|---:|
| Mixed | 1.94% | 7.22% | 10.16% | 5.38% |
| Vegetarian | 1.62% | 1.96% | 2.13% | 5.01% |
| Restricted vegan, before | 10.69% | 13.08% | 25.09% | 67.16% |
| Restricted vegan, after | 6.42% | 8.27% | 21.94% | 48.05% |

The mixed and vegetarian figures stayed unchanged. The nine-item vegan list had almonds and no eligible oil. The solver can now use a measured 5–15 g nut or seed side at each main meal if explicitly selected, compatible and fat budget remains. All seven calorie estimates fell within the comparison band. All seven still missed the carbohydrate and fat bands. The UI shows residual shortfalls. The search is bounded and cannot prove mathematical infeasibility. The separate swap replay passed all 458 cases.
