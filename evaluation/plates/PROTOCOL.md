# New Indian meal test

Freeze the 40 E labels before predicting with either system. All 40 are new to this project. Thirty have multiple dishes. No E case may be used for training, reference retrieval, prompt selection, thresholds or deciding exclusions. Keep every photo, including ambiguous ones. Public images can have appeared in model pretraining. The developer selected and labelled these Wikimedia Commons cases, so this is a small internal check.

Compare the deployed automatic draft at 88e082c with a candidate frozen on older development images. Both see the same source images, processed as required by each model. Filenames, metadata, expected labels, user confirmations and personal examples are unavailable to inference. Report extraction and inference failures. No manual or corrected drafts count. A fallback counts exactly as shown to the user.

## Primary measure

Use the existing set metric. A match requires exactly the expected dishes with neither omissions nor extras. Group dosa and masala dosa, chutney varieties, and dal and dal tadka, as in the earlier test. Include green chutney in the chutney family. Abstentions on a meal are misses. Report exact names separately. Counts, hidden ingredients, calories, safety and weights are outside this target. The target requires at least 32/40 automatic complete plates overall and 24/30 mixed. Also report results by meal type, micro precision and recall. Do not merge these with the previous 16 photos.

## Labels

Use file descriptions, titles and what is visible on the plate. Count separate sides, drinks and pickle, excluding garnishes such as sliced onions and lime, ingredients, repeats and unrelated background plates. Labels can be incomplete or wrong. Different chutneys count once. Bread, curries and dairy sides remain distinct. This set spans idli dishes (E01–10), dosas (E11–16), lunch plates (E17–24), fried breads (E25–29), poha and upma (E30–36), samosas and roti (E37–40).

- E06 uses chutney for the pale sauce. E08 treats the pumpkin and gravy as the named pumpkin sambar. E15 follows the dosa title. E16 is tightly cropped.
- E17–24 are difficult. Some curry labels rely on appearance. E19 counts masala rice as rice and stuffed eggplant as baingan. E22 groups uncertain vegetables as sabzi. E23 and E24 use the detailed source descriptions, with sweet suji labelled halwa.
- E25 shows one bhatura. E26 follows the source's poori and potato label. E27 and E29 include the named pickle. E34 appears to include pickle. E35 uses the upma title despite its unusual appearance. E39 is a tray of samosas. E40 excludes the out-of-focus bowls behind the roti.
