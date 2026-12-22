# Full-feature Playwright acceptance

## Scope and evidence boundaries

This audit covers the web checkout by feature and role, with desktop/mobile viewport and light/dark synthetic suites. Mobile browser coverage is not native iOS/Android coverage. Operational writes, photo bytes, confirmation, role assignment and GPS are exercised only against explicit local fixtures. Production acceptance is read-only and does not seed reports, reassign real incidents, edit accounts or grant GPS.

The baseline is an isolated archive of published `929dcbb79563c7a7d19ee5ea3d1c51fe60c4d150`, not the dirty development tree. Independent local auth/chat/shell changes are not automatically included in publication or certified by release-tree results.

## Coverage matrix

| Feature | Existing evidence | Added / reviewed coverage | Production boundary |
| --- | --- | --- | --- |
| Landing, phone artwork, theme, keyboard, reflow | phone-artwork, UI benchmark and visual audit | Full suite rerun | Public/read-only |
| Sign-in, registration, logout, role guards | auth E2E + unit contracts | Full suite and guarded route checks | Vault sign-in and protected navigation; no real registration |
| Weather map | visual/reflow and native-control callbacks | Full suite | Iframe load/read only; no live-weather correctness claim |
| Resident reports | report/detail views and legacy smoke | Create/photo multipart, GPS/reverse lookup, coordinate-free confirmation, edit cancel/save/reload, edit boundaries and failure/retry. No deletion or dedicated report-revision-history UI exists; neither is claimed tested. | Lists only; no operational writes |
| Relief list/analytics | report-relief, report-analysis, fixture QA | Full suite | Both staff roles can read their rendered views |
| Incident operations | Visual audit; older runners had superseded `/cuu-tro` assumptions | `incident-operations.spec.ts`: assignment cancellation/confirm, unchanged deployment status, status/severity, verify, split, merge, 409 refresh and assigned/unassigned relief boundaries | Synthetic mutations only; not backend persistence/RBAC proof |
| User profile/password | Visual audit + unit contracts | Profile save/readback, pending-address validation, password mismatch/reuse/visibility, success/reset and unavailable-endpoint handling | Profile read only; no password changes |
| User management | Visual audit + RBAC unit contracts | User save/readback, role-only assignment, self-role protection, delete cancellation/confirmation, failure/retry and relief restrictions | Navigate/read; no role or identity edits |
| Chat/history/sources | chat UI and attachment-confirm runners | Full suite + fixture QA | Workspace load only; no live AI send/confirm |
| Location sharing | Consent E2E + actual gateway/session mock integration | Full rerun of both suites | Authenticated ready state only; synthetic integration does not create production assignments |

A screenshot or route guard alone is not a pass for a create/update/delete workflow. Final results must distinguish completed functional checks from gaps/blockers rather than treating the matrix as exhaustive proof of all possible data combinations.

## Production read-only pass

Independent Playwright contexts were signed in using existing vault handles; no passwords/tokens were exported. Operational HTTP writes were blocked, with the existing auth refresh path permitted for session maintenance. Forty-two route/viewport visits completed across privileged, relief and resident accounts at 1440px/390px: no navigation failures, HTTP >=400 responses, uncaught page exceptions or document horizontal overflow were observed. No operational write attempt was made by these navigations.

The navigation matrix includes `/trang-chu`, `/cuu-tro`, `/bao-cao`, `/phan-cong`, `/nguoi-dung`, `/ho-so`, `/chat`, `/theo-doi` as relevant per role, with negative-role visits included. A resident visiting staff areas redirected to `/trang-chu`; the privileged account visiting tracking redirected to `/cuu-tro`; resident and relief tracking displayed authenticated **Đã kết nối**. An alert-role element alone was not treated as an error: captured alerts were informational report banners, route announcements or empty live-region nodes.

Screenshots and detailed results remain local under the audit scratch `production-readonly/` directory, not publicly committed, since live account data can appear. This pass does not establish backend mutation persistence, AI correctness, photo storage, realtime delivery or native-device permissions.

## Synthetic incident actions

`incident-operations.spec.ts` passed 24/24 initial standalone cases against the published baseline UI (six scenarios × four projects). Explicit page-level HTTP overrides model only the permitted incident mutations; unmatched operations fall through to the existing visual fixture's fail-closed write/unknown-endpoint assertions. Payload checks include reason, current expectedVersion, selected report/fact identifiers, source/survivor versions and idempotency key. Cancellation is asserted to send zero mutations. Fixtures are not a server authorization test.

## Final release-tree execution

All implementation/config/test blobs were exercised in an isolated staged export, excluding independent auth/chat/shell changes still in the working tree.

| Check | Verified result |
| --- | --- |
| Full Playwright coverage | **780 unique cases have a latest passing result**, 195 per project |
| New functional operations | **92** of those 780 cases (68 report/profile/user + 24 incident operations) |
| Separate browser + real tracking gateway/session fixture | **32/32** |
| Unit tests | **422/422**, 69 files |
| Guarded fixture regressions | **291/291** |
| Standalone guarded web-smoke | **50/50**, no unknown API paths |
| Production read-only navigation | **42 visits**, no observed uncaught JS/HTTP >=400/document overflow |
| Production build, TypeScript, scoped ESLint, whitespace check | Passed |

The final full-suite invocation was **not uninterrupted green**: 619 passed, one phone slideshow screenshot timed out, then the global run/teardown budget expired leaving 160 unrun. That single screenshot call took far longer than its configured timeout; its underlying cause was not established and no product change was made on that evidence alone. The entire last project (`mobile390-dark`) was re-run under a temporary `caffeinate -i` wrapper and passed 195/195, including the same slideshow in 4.8 seconds. A join by stable Playwright spec ID + project verified all 780 distinct cases now have passing results, with no residual missing case. Initial failure/global errors are retained in evidence; this is aggregate coverage over two executions, not a claim that the original interrupted invocation passed.

`release-interrupted-results.json`, `release-resume-results.json`, `release-coverage.json` and `release-tracking-results.json` are retained in the local audit directory. Raw screenshots/traces are not committed. The earlier 429-unit count belongs to the dirty development tree; 422 is the actual publication-tree total.

## Baseline findings and fixes

The complete published baseline finished **686 passed / 2 failed**, no skipped/flaky cases. Both failing projects were desktop light/dark responsive checks: the long manual-address fallback button shrank to **21px** tall at 991/992/1023px. Its automatic wrapping is preserved, with a minimum height now taken from Ant's native controlHeight token instead of letting the text button collapse below the existing 24px interaction criterion. No global 44px skin was introduced and legacy/manual address behavior is unchanged.

A separate browser diagnostic confirmed that profile name/email/address labels exposed **zero** matching getByLabel controls, and clicking the name label left focus on MAIN. Both profile and managed-user editor now associate field labels with stable unique input IDs, including the assigned-role selector; new tests click each label and assert focus. Payloads, validation and role permissions are unchanged.

The legacy standalone smoke needed maintenance, not a change to product authorization: native *** locators were updated, the privileged tracking-route case now expects the established redirect, and explicit empty incident fixtures replace unmodeled 404 shells. The runner now enforces localhost, blocks service workers/WebSockets and unknown proxy writes, and fails on unmodeled API paths. This does not make empty-list smoke equivalent to incident-mutation coverage; the separate incident operations suite provides that.

The new functional suite initially passed **60/60** after correcting two selector assumptions (duplicate description/heading and native Select's input versus displayed value). Two additional label/focus scenarios were then added; their final executions are included in the full release-tree run.
## Re-run

```sh
npm test
npx tsc --noEmit
npx eslint src tests/e2e tests/tracking-integration docs/qa/web-smoke.cjs
npm run test:e2e -- --global-timeout=2400000
TRACKING_BACKEND_CHECKOUT=/absolute/path/to/VietFlood npm run test:e2e:tracking-integration
npm run test:qa
```

For standalone web smoke, start the fixture-built application on loopback in a separate controlled process, keep `QA_WEB_URL` local and preload the matching checkout's `tests/e2e/network-guard.cjs` via `NODE_OPTIONS=--require=...` (the preload and runner must resolve the same Playwright instance). Do not run concurrent `.next` builds or borrow a live production browser context for mocked mutations.

## Publication boundary

This release contains the form label associations, native minimum manual-toggle size, new functional/incident suites, maintained fail-closed smoke runner and this report. It does not include independent in-progress auth/chat/shell changes, does not add mock production data, and does not certify native app or live operational mutations. Source push, CI and hosting deployment must be checked separately.
