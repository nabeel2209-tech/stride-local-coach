# How Stride makes a coaching decision

[Start with the Day 1 results](DAY1.md) · [Requirements](REQUIREMENTS.md) · [Run the benchmarks](../evaluation/README.md)

A runner training for a trek can also want stronger shoulders. Each goal has its own training history. The person still has one calendar and one daily food intake. The third diagram expands the [shared calendar and diary](DAY2.md).

## 1. Where computation and data live

```mermaid
flowchart TB
  Pages["GitHub Pages or local files"] -->|HTML, JS, catalogs| UI
  CDN["Model hosts and jsDelivr"] -->|runtime and model files| W
  subgraph device["Browser on the user's device"]
    UI["app.js • goal, routine and food diary"]
    W["Web Workers • MiniLM and CLIP"]
    Local["coach.js • shared calendar and menu"]
    Data["catalog.js and knowledge.js"]
    Store[("localStorage • stride-v2")]
    UI -->|goal text or image crops| W
    W -->|scores| UI
    UI <-->|goal state, logs and settings| Storage["storage.js • snapshot and recovery"]
    Storage <--> Store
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
| Page and model hosts | Static requests for code, data, WASM and weights | The hosted app performs inference locally. Providers receive normal requests. Downloaded JavaScript executes with browser privileges. The [privacy replay](PRIVACY.md) intercepts requests and substitutes or blocks the import. Live dependencies remain a trust boundary. |
| [Semantic worker](../semantic-worker.js) | Query and candidate strings in memory | Normalized MiniLM embeddings become cosine scores. A worker failure falls back to offline matching. File mode can run the planner without model downloads. |
| [Photo worker](../vision-worker.js) | A decoded frame, nine crops, prompt vectors and 36 credited public reference vectors | [Photo review](../photo.js) ranks items, rejects some non-food scenes and offers local crop matches. Regional and whole-frame evidence rank breakfast sides and thali items. Count prompts cover five piece foods. Optional browser-only memory compares quantized signatures with up to 12 confirmed examples. Every draft requires review. [Replay](../evaluation/README.md#indian-plate-replay) |
| [Browser state](../app.js) | One current snapshot, a possible legacy original and one undo backup | Browser storage includes food, profile and workout entries in readable form. There is no account sync. A confirmed erase removes all three keys. [Storage](../storage.js) checks for stale reads and protects damaged records. The benchmark does not access this storage. |
| [Local Qwen route](../server.mjs) | Goal text, training settings, food preferences and exclusions | Loopback HTTP with field selection, origin checks and [cancellation tests](../server.test.mjs). [The shortlist](../model.mjs) constrains returned IDs. A person could put identifying information in free text. This route is separate from GitHub Pages. |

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
  Plan --> Shared["coach.js • calendar and conflict checks"]
  Shared --> Guide["routine.js, guides.js, machines.js and motion.js"]
  Shared -->|planned and completed work| Menu["nutrition.js • dated menu"]
  Logs["Confirmed food log"] --> Menu
  Menu --> Fit["targets.js • bounded serving search"]
  Fit --> Choice["Meal preview, swap and undo"]
  Choice -->|confirm eaten| Logs
  Guide -->|log effort and actual minutes| Plan
```

1. **Interpret.** [Offline matching](../engine.js) recognizes explicit goals. [BrowserCoach](../browser-coach.js) tries a semantic suggestion only when the offline primary is general and the best similarity reaches 0.38. The model can still rank compatible ingredients, exercise IDs and findings. The user can edit focus areas. A focus area within a goal and a separate goal have different histories.
2. **Constrain.** [Training](../training.js) filters for equipment, level, exclusions and movement type before applying ranking preferences. The engine replans from saved state. A hard previous session can reduce duration. Historical logs are snapshots. Catalog IDs can be audited directly. Free-text fallback drills need separate review.
3. **Account.** [Nutrition](../nutrition.js) uses actual sessions and the remaining booked sessions on the chosen date. The shared planner limits new ingredients to the Indian pantry. [Targets](../targets.js) derives the estimated budget from an eligible adult profile and subtracts logged food once. Workouts can change servings without a second calorie credit. [Meal rotation](../meal-rotation.js) and [recipes](../recipes.js) provide named dishes. A swap preserves other recipes, refits eligible amounts from base weights and saves the date's choices. Logging and selecting are separate actions.
4. **Trace.** [build.py](../build.py) prepares the offline catalog and published records from source data. [Guidance](../guidance.js) returns source IDs for the plan. Optional [extraction](../extract.mjs) writes draft candidates with quote checks to a file outside the app's load path. A quote match does not validate a training recommendation. Keep new candidates separate until reviewed and tested.
5. **Render.** The routine and library share one guide renderer. Machine setups bind the animated SVG attachments to the same joint coordinates as the figure. Static SVG retains the machine and finish position with reduced motion. This is an illustration of a movement, with no camera-based form assessment.

## 3. Shared schedule and nutrition

```mermaid
flowchart TB
  A["Trek goal and its training log"] --> P["Candidate sessions with stable goal and session IDs"]
  B["Shoulder goal and its training log"] --> P
  C["Optional third goal and log"] --> P
  P --> Resolve["Calendar coordinator"]
  Limits["Available dates, time budget and priorities"] --> Resolve
  Resolve -->|conflict| Explain["Show reason and offer another date or shorter session"]
  Explain -->|adjust settings| Resolve
  Resolve --> Calendar["One accepted calendar"]
  Calendar -->|distinct completed sessions and remaining planned work| Budget["One dated activity summary and daily budget"]
  Diary["One reviewed food diary per date"] --> Budget
  Budget --> Plan["Shared remaining meals and portions"]
```

**State and identity.** [SharedCoach](../coach.js) derives one calendar from independent proposals. Goal IDs and session indices identify work across date changes. Archived goals contribute only completed work. All food actions use a shared profile, diary, pantry and date-specific recipe choices. The active goal controls the progress view.

**Upgrade.** The browser reads the original `stride-v1` without overwriting it. Ambiguous rows and settings are reviewed before the first `stride-v2` write. Reopening the app reads v2 directly. [Import and recovery](DAY2.md#migration-and-recovery) documents the rollback path.

**Verification.** The [Day 1 failure](../evaluation/baseline/verified.json) and [Day 2 replay](../evaluation/day2/verified.json) use a 45-minute cap and one 475 kcal breakfast. [Regression tests](../coach.test.cjs) also cover actual time, recovery, constrained calendars and changes of goal.
