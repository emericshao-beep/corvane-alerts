# Corvane Command Center

A React prototype for a night-shift decision at Hall 01. At 02:52, Ana opens a snapshot of 340 alerts. The question is whether the available evidence warrants checking cooling pump P3 first.

## Run locally

Use Node.js 22.12 or newer with npm. From the directory containing `package.json`, run:

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. To build and serve the production version:

```sh
npm run build
npm run preview
```

The application runs in the browser from local assets and a bundled JSON fixture. The first install needs access to the npm registry.

The accompanying PDF, `Corvane-Design-Engineer.pdf`, contains the decision note, screenshots and build notes. You can also [try the interactive Figma prototype](https://www.figma.com/proto/kNCP1N77ltKSZpR3s2gFZx/portfolioautumn?page-id=4267-216&node-id=4366-16728&starting-point-node-id=4366%3A16728&scaling=scale-down&content-scaling=fixed).

## Try the decision

1. Under **GPU temperature**, select **View evidence**. Compare the pump record with the first temperature warning. Read the equipment path and the separate switch observations.
2. Close the panel. It is safe to inspect evidence without taking ownership. The same alert feed remains available. The five category rows filter the feed and the sort control changes its time order.
3. Open **View evidence** again and select **Start P3 investigation**. Ana is assigned to check P3. Select **Return to alerts** to see **P3 investigation · Ana**. Reopen this record to review the evidence with the investigation already active.

The prototype simulates one session. Reload to start a fresh walkthrough.

## Data and interpretation

[`src/data/alerts.json`](src/data/alerts.json) contains the same 340 records used in the design snapshot. Each has an ID, time, device, location, type, observation, severity and origin. Time is local scenario time. The snapshot ends at 02:52 and its newest event is at 02:51:59. IDs keep records distinct when timestamps coincide.

| Category | Provided | Simulated | Total |
| --- | ---: | ---: | ---: |
| GPU temperature | 2 | 298 | 300 |
| Fan speed | 0 | 24 | 24 |
| Workload slowdown | 1 | 12 | 13 |
| Network port errors | 2 | 0 | 2 |
| Cooling flow | 1 | 0 | 1 |

The six **Provided** records retain the starter devices, locations, times, severities and observations. Wording and field labels are normalized for display. The extension distributes GPU warnings across R21–R30, with fan-speed and workload records in the same interval. Each of the 300 GPUs gets one temperature warning in this particular fixture. The per-minute distribution and the fan and workload counts are simulation choices. The remaining 334 records are labeled **Simulated**.

The supplied equipment map places P3 on Loop 3, serving R21–R30. P3's critical alert reports a pump stop and loss of flow at 02:40:00. The first GPU temperature warning follows at 02:42:10. Timing and shared equipment support the recommendation to check P3. A technician still needs to verify causation. Both switch locations remain unknown. Job failures from the later 03:06 retrospective are excluded from this 02:52 snapshot.

## How the prototype works

- [Dashboard.jsx](src/Dashboard.jsx) groups the records by type and minute. The feed supports chronological sorting, category filtering and a scrollable record list. The chart and list share the same source.
- [EvidenceDrawer.jsx](src/EvidenceDrawer.jsx) selects source records, compares rack locations with the supplied equipment map, calculates the interval and renders the event timeline. The recommendation is deterministic copy grounded in this exercise. The prototype makes no model requests.
- [App.jsx](src/App.jsx) owns two independent states. Opening the drawer changes the viewing state. Choosing **Start P3 investigation** sets ownership for the current session. Subsequent openings preserve it.
- **Radix Dialog** supplies modal focus management, keyboard dismissal and a portal for the overlay. Custom CSS implements the Figma layout, a 280 ms slide-in, a 200 ms slide-out and reduced-motion support. The body of the panel scrolls while its action stays accessible.

## Build notes

Codex assisted with Figma iteration, React implementation, preparing the mock data, browser verification and editing the submission. The evidence drawer opens with a recommended action, **Check cooling pump P3 first**. A vertical timeline shows when the pump stopped and when the first GPU warning arrived. A separate note explains why the two switch errors still need investigation.

The exercise covers a single operator's desktop triage flow. Multi-user assignment, equipment control, a live telemetry pipeline and a hall-wide overview are outside this build. Before production, validate the equipment inventory and signal timestamps, persist ownership with concurrent-update handling, and validate the recommendation with operators and additional incidents.
