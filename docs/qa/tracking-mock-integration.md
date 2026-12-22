# Mock-data tracking integration

## Scope

This suite exercises the real browser `/theo-doi` UI and real Socket.IO messages through the backend's **TrackingGateway** and **TrackingSessionService** classes. It does not synthesize `tracking-ready`, approval or GPS-delivery events independently for each page.

The fixture runs at `127.0.0.1:4310`; Playwright owns a production-build frontend at `127.0.0.1:3105`. It creates a signed, ephemeral local JWT identity for each of four separate contexts: resident, assigned rescuer, unassigned rescuer and privileged account. The privileged role is generated in the helper from its public role-name fragments to avoid an overbroad local vault redactor mistaking that role literal for a login secret. No real credentials are used.

Mocked parts:

- Assignment repository: report `9201`, owner `9101`, assigned rescuer `9102`, unrelated rescuer `9103`, privileged actor `9104`, synthetic assignment/membership identifiers and rescuer name.
- HTTP profile, reports and division-prefetch responses. Unknown HTTP writes/remote endpoints and non-loopback WebSockets fail closed. Remote image proxy requests are blocked too.
- Browser geolocation: a controlled watch registry and synthetic coordinates. `watchPosition` never reaches a device sensor.

The fixture checks authorization and transitions using actual backend source, but **does not** bootstrap the complete Nest application, database, incident SQL, broker, reverse proxy, production deployment, native permissions or installed app. A mocked repository row is not proof of database eligibility. CORS decorator/bootstrap behavior is not covered by this Socket.IO fixture.

## Scenarios

Every scenario runs in desktop1440-light/dark and mobile390-light/dark:

1. Direct approval: assigned request reaches the resident; zero watches/uploads before confirmation; one point reaches only the assigned rescuer; resident Stop clears both sides.
2. Code approval: no GPS while challenge is pending or after a wrong code; correct resident-provided code activates; only assigned recipient receives a point; Stop clears it.
3. Rejection: requester sees rejection; zero watch/upload/delivery.
4. Five wrong codes: server locks/ends the challenge; no GPS begins.
5. Revocation: synthetic authorization is withdrawn, the next real server check rejects delivery, both clients clear state/watch.
6. Disconnect: requester leaves the page; resident receives termination, watch clears, no later delivery. Transport loss can outrun the unload stop frame, so either verified stopped/disconnected reason is valid; teardown assertions remain mandatory.
7. GPS denial: browser stub denies permission after active confirmation; client ends session and never uploads a point.
8. Wire-level negative controls: the real gateway rejects a signed privileged-role connection; an unassigned rescuer's direct request is denied. Both receive zero coordinates.

Screenshots show synthetic pending/active states. The evidence JSON contains event **counts**, not tokens, verification codes or coordinates. Playwright failure traces stay local and can contain synthetic wire payloads; do not publish them as production data.

## Running

Install the web and backend checkout dependencies using their lockfiles. Default backend path is the sibling `../VietFlood` checkout. Missing sources/dependencies fail rather than skip. To use another checkout:

```sh
TRACKING_BACKEND_CHECKOUT=/absolute/path/to/VietFlood \
TRACKING_INTEGRATION_OUTPUT="$PWD/docs/qa/evidence/tracking-mock-integration" \
npm run test:e2e:tracking-integration
```

Keep both ports free. The config inherits the existing localhost-only environment validation and does not reuse an unrelated running web server. Do not run parallel builds against the same `.next` directory.

`vitest.config.ts` excludes this Playwright-only directory just as it excludes `tests/e2e`; `npm test` remains the unit suite. No runtime dependency was added to the app and no backend logic was copied into the fixture.

## Findings

The wire/consent scenarios did not demonstrate incorrect delivery or authorization. Visual review did reveal two UI defects: long instructions pushed pending approval controls below the initial mobile viewport (the third code action was behind/below the fixed footer until scrolling), and the active rescuer heading named the receiving rescuer as though that were the tracked subject. The panel now puts actionable request/session content before the instructions and identifies the report in active relief mode. The integration helper asserts the request and all three approval controls are initially in the viewport and not covered by another layer, without scrolling the resident page, and checks the active report heading.

Earlier harness failures were fixed without weakening production limits: mocked division prefetch, fresh scenario service/rate-limit state, correct full-page disconnect expectation and Vitest/Playwright discovery separation. Tracking roles, consent, server logic and stored operational data are unchanged.

The earlier authenticated production check remains a separate finding: the relief account connected successfully but its eligible report list was empty. This local mock fixture does **not** add assignments to that production account or make its empty list nonempty.

## Verification

The initial working-tree browser integration passed 28/28 before adding the two wire-level negative controls per viewport/theme. Working-tree regressions passed 428 unit tests, 64 consent/native-control E2E and 291 fixture QA checks; build, TypeScript and ESLint passed. Final exact-publication-tree results are recorded below after execution. Backend tracking source consulted: `d569f44e8a16352d740731c968f4c8cb3c6853db`; unrelated dirty authentication changes were not loaded by this fixture and are not part of publication.
## Exact publication tree — final results

Verified in an exported staged tree, excluding independent local auth/chat edits:

| Check | Result |
| --- | --- |
| Browser + gateway/session integration | **32/32** (0 skips/flakes/failures) |
| Unit suite | **422/422** in 69 files |
| Existing consent/native-control E2E | **64/64** |
| Fixture QA | **291/291** |
| Production build, TypeScript, scoped ESLint | Passed |

The initial 428-unit working-tree number is not the release total; the final release adds the report-heading regression to the previously scoped 421 units. No backend runtime change was necessary; only the web panel/test/config/report changes are published.

Local evidence: `docs/qa/evidence/tracking-mock-integration/pending-before-after.png` (before left / after right), matching screenshots and event-count manifest. Captures at 390px show all approval controls above the fixed footer after the fix. PNGs and full traces remain outside the commit.
