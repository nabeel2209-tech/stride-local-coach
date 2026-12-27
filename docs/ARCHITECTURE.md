# How Stride makes a coaching decision

[Start with the Day 1 results](DAY1.md) · [Requirements](REQUIREMENTS.md) · [Run the benchmarks](../evaluation/README.md)

A runner training for a trek can also want stronger shoulders. Each goal has its own training history. The person still has one calendar and one daily food intake. The first two diagrams describe the current release. The last diagram describes a proposed change for Day 2.

## 1. Where computation and data live

```mermaid
flowchart TB
  Pages["GitHub Pages or local files"] -->|HTML, JS, catalogs| UI
  CDN["Model hosts and jsDelivr"] -->|runtime and model files| W
  subgraph device["Browser on the user's device"]
    UI["app.js • goal, routine and food diary"]
    W["Web Workers • MiniLM and CLIP"]
    Local["engine.js • planner and menu"]
    Data["catalog.js and knowledge.js"]
    Store[("localStorage • stride-v1")]
    UI -->|goal text or image crops| W
    W -->|scores| UI
    UI <-->|goal state, logs and settings| Store
    UI -->|confirmed inputs| Local
    Data --> Local
    Local -->|dated sessions and meals| UI
  end
  subgraph optional["Optional loopback server"]
    Node["server.mjs • POST /interpret"]
    Model["model.mjs and local Ollama • Qwen 2.5 7B"]
    Node <--> Model
  end
  UI -.->|local server mode only| Node
  Node -.->|validated suggestions| UI
```

| Boundary | Data crossing it | Control and remaining risk |
|---|---|---|
| Page and model hosts | Static requests for code, data, WASM and weights | The hosted app performs inference locally. Providers receive normal requests. Downloaded JavaScript executes with browser privileges. A network trace and dependency review remain open. |
| [Semantic worker](../semantic-worker.js) | Query and candidate strings in memory | Normalized MiniLM embeddings become cosine scores. A worker failure falls back to offline matching. File mode can run the planner without model downloads. |
| [Photo worker](../vision-worker.js) | Locally decoded crops and a 48-label index including “other” | [Photo logic](../photo.js) uses one full view and nine tiles. CLIP ranks labels. Coverage heuristics propose servings. The editable food text goes through the usual parser. The image is not saved in the diary. |
| [Browser state](../app.js) | One JSON object per browser origin, with active and archived goals | Browser storage includes food, profile and workout entries in readable form. There is no account sync. Clearing site data loses history. The benchmark does not access this storage. |
| [Local Qwen route](../server.mjs) | Goal text, training settings, food preferences and exclusions | Loopback HTTP to the optional local service. [The shortlist](../model.mjs) constrains returned IDs. A person could put identifying information in free text. This route is separate from GitHub Pages. |

## 2. What makes a suggestion eligible

```mermaid
flowchart LR
  Goal["Goal and settings"] --> Match["Explicit patterns and activity match"]
  Match -->|uncertain| Sim["Optional semantic match"]
  Match --> Rank
  Sim --> Rank
  Sources["Published findings"] --> Evidence["guidance.js • topic and population context"]
  Evidence --> Rank["Training and food eligibility"]
  Rank --> AI["Optional preference ranking"]
  Rank --> Review["User reviews training focus"]
  AI --> Review
  Review --> Plan["engine.js • schedule and effort history"]
  Plan --> Guide["routine.js, guides.js, machines.js and motion.js"]
  Plan -->|planned or completed work| Menu["nutrition.js • dated menu"]
  Logs["Confirmed food log"] --> Menu
  Menu --> Fit["targets.js • bounded serving search"]
  Fit --> Choice["Meal preview, swap and undo"]
  Choice -->|confirm eaten| Logs
  Guide -->|log effort and actual minutes| Plan
```

1. **Interpret.** [Offline matching](../engine.js) recognizes explicit goals. [BrowserCoach](../browser-coach.js) tries a semantic suggestion only when the offline primary is general and the best similarity reaches 0.38. The model can still rank compatible ingredients, exercise IDs and findings. The user can edit focus areas. A focus area within a goal and a separate goal have different histories.
2. **Constrain.** [Training](../training.js) filters for equipment, level, exclusions and movement type before applying ranking preferences. The engine replans from saved state. A hard previous session can reduce duration. Historical logs are snapshots. Catalog IDs can be audited directly. Free-text fallback drills need separate review.
3. **Account.** [Nutrition](../nutrition.js) takes completed sessions on the chosen date in preference to scheduled ones. [Targets](../targets.js) derives the estimated budget from an eligible adult profile and subtracts logged food once. Workouts can change servings without a second calorie credit. [Meal rotation](../meal-rotation.js) and [recipes](../recipes.js) provide named dishes. A swap preserves other recipes, refits eligible amounts from base weights and saves the date's choices. Logging and selecting are separate actions.
4. **Trace.** [build.py](../build.py) prepares the offline catalog and published records from source data. [Guidance](../guidance.js) returns source IDs for the plan. Optional [extraction](../extract.mjs) writes draft candidates with quote checks to a file outside the app's load path. A quote match does not validate a training recommendation. Keep new candidates separate until reviewed and tested.
5. **Render.** The routine and library share one guide renderer. Machine setups bind the animated SVG attachments to the same joint coordinates as the figure. Static SVG retains the machine and finish position with reduced motion. This is an illustration of a movement, with no camera-based form assessment.

## 3. Proposed Day 2 boundary

```mermaid
flowchart TB
  A["Trek goal and its training log"] --> P["Candidate sessions with stable goal and session IDs"]
  B["Shoulder goal and its training log"] --> P
  C["Optional third goal and log"] --> P
  P --> Resolve["Calendar coordinator"]
  Limits["Available dates, time budget and priorities"] --> Resolve
  Resolve -->|conflict| Explain["Show reason and offer another date or shorter session"]
  Explain -->|person confirms| Resolve
  Resolve --> Calendar["One accepted calendar"]
  Calendar -->|distinct completed sessions or planned work| Budget["One dated activity summary and daily budget"]
  Diary["One reviewed food diary per date"] --> Budget
  Budget --> Plan["Shared remaining meals and portions"]
```

**Decision to test.** Keep per-goal progress and exercise preferences. Place a coordination step above the existing planner. This preserves the ability to explain which goal proposed each session and avoids merging unrelated goals into one label. The current API takes a single goal. It has no shared calendar or shared daily diary.

**Proposed contracts.** Give goals, sessions and diary rows stable local IDs. Key the shared day by local calendar date. Reserve completed sessions before proposing future ones. Treat a moved completion as a replacement for its planned session. Keep an unresolved conflict visible if no date fits. A person chooses a shared nutrition profile if saved profiles disagree.

**Migration test.** Read legacy data without modifying it, preview conflicts and preserve a rollback copy before writing a versioned state. Reopening migrated data must be idempotent. Identical food rows across goals may represent either duplicates or two meals, so ask for a decision on ambiguous rows. Archive and restore must preserve completed history. Developer mode may increase goal count without multiplying food entries or the available time.

**Counterexample.** [The synthetic conflict case](../evaluation/baseline/verified.json) schedules three 30-minute sessions on each of three dates against a hypothetical 45-minute cap. A 475 kcal breakfast appears only in the first diary. The proposed coordinator should expose every conflict and show the same single breakfast from every active goal. This is a future acceptance test.
