# ChargeWindow · EV charging under hourly energy tariffs

**How much can a driver save by delaying charging, and when is the requested departure charge impossible?**

[Interactive demo](https://salmankm9202.github.io/ChargeWindow.html) · [Algorithm](model.mjs) · [Sample input](sample.json) · [Tests](tests.mjs)

![EV charging under hourly energy tariffs dashboard](preview.png)

## Worked example

A 75 kWh vehicle arrives at 18:00 with 24% charge and leaves 13 hours later. A charger rated at 11 kW operates at 92% efficiency. Reaching 88% takes 48 kWh in the battery and about 52.17 kWh at the meter. The sample optimized cost is €7.96, saving €11.13 over immediate charging.

## Explore the decision

1. Pin the default plan. Set the connection window to two hours and inspect the missing energy.
2. Restore 13 hours. Select 03:00 in the tariff editor and raise its price above the evening rates. Observe how the overnight allocation moves.
3. Change battery size and inspect partial final intervals in the exported schedule.

Use **Pin current baseline** before changing parameters. Each difference is the current metric minus the pinned metric. Export run saves both input and computed results. Import only trusts the inputs and recalculates the outputs. CSV export uses the visible rows.

## Engineering approach

The objective is minimum total energy cost subject to an upper limit per slot and a target amount of grid energy. With no switching penalties, each kWh in an expensive hour can be traded for the same amount in a cheaper hour with free capacity. Repeating this exchange justifies filling slots in ascending price order. The tie-breaker favors earlier hours. Reconstructing chronological order after optimization prevents misleading state-of-charge plots.

For H connected hours the cost is O(H log H) time and O(H) storage. The test suite covers all 576 combinations of arrival hour and connection duration for the supplied tariff, including midnight rollover, efficiency losses and an unreachable target.

## Architecture

```mermaid
flowchart LR
    A[React scenario editor] --> B[Validation and domain model]
    B --> C[Metrics and detailed ledger]
    A --> D[Browser storage in demo]
    A --> E[Local Node.js API]
    E --> B
    E --> F[(SQLite history)]
```

[Editor.jsx](Editor.jsx) contains the domain-specific controls. [app.jsx](app.jsx) handles report comparisons, import, export and saved runs. [server.mjs](server.mjs) runs the same model on the server before storing the submitted scenario with a fresh result. The browser and server both call [model.mjs](model.mjs).

## Input and limits

The prices array contains exactly 24 nonnegative integer euro-cent prices indexed from midnight. Capacity is usable battery kWh. Arrival, duration, efficiency and target charge use the units printed on the controls.

The model assumes a constant power limit, no time-of-use demand charge, no tapering and a repeating 24-hour day. It does not communicate with charging hardware.

## Run locally

Use Node.js 24.10+ in the 24.x line with npm. From the repository root:

```bash
npm ci
npm run build
npm test
npm start
```

Open [localhost:3310](http://127.0.0.1:3310/). Set PORT to run multiple projects and DB_FILE to choose a different database. The hosted demo and standalone index.html use browser storage for up to 50 scenarios. The local root URL uses SQLite, listing the most recent 100 runs. No cloud account is required.

## API walkthrough

| Method | Path | Behavior |
|---|---|---|
| POST | /api/run | Evaluate an input without saving |
| POST | /api/history | Validate a named scenario, recompute it and return an ID |
| GET | /api/history | List recent IDs and labels |
| GET | /api/history/1 | Read the saved input and result |

From a second terminal:

```bash
node --input-type=module -e "import input from './sample.json' with {type:'json'}; console.log(JSON.stringify({input,label:'Baseline'}))" | \
  curl -i http://127.0.0.1:3310/api/history -H 'Content-Type: application/json' --data-binary @-
```

The server accepts JSON requests up to 150 KB and uses bound SQL parameters. It listens on loopback with no authentication. Keep it local and use non-sensitive data.
