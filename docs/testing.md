# Testing

All results below were produced by actually running the tests against a live stack (MongoDB 8.3.7, FastAPI ML service, Express backend, Vite dev server, headless Chromium). Re-run them yourself and record your own screenshots in `docs/screenshots/`.

## 1. Backend API test - `cd backend && npm test` (needs MongoDB + ML + backend running)
**49 passed, 0 failed.** Covers: wrong password / missing / bad token (401); analyst blocked from users, reset, rule edit (403); weak password rejected; admin creates user; empty ingest (400); invalid logs rejected with reasons (bad IP, bad timestamp, unknown event type, garbage); syslog + JSON + alias normalization; raw and normalized storage; CSV upload (1 accepted / 1 rejected) and non-CSV (400); benign traffic raises 0 alerts; brute force -> alert with MITRE T1110 and aggregation (not one alert per event); SHAP returns 13 live contributions with the right top feature; dry-run analyze saves nothing; full attack story -> 7 categories correlated into ONE critical incident with >=6 ATT&CK techniques while benign users are excluded; story labelled template-based; investigation cites SHAP and says "recommendations only"; alert/incident status, assignment, validation, 404/409; admin disables a rule and it stops firing; dashboard/report numbers from real data; ML metrics are measured; audit log written.

## 2. Browser UI test (Playwright + headless Chromium) - 31 checks, all passed
Login redirect and wrong-password error; admin login; reset via UI; empty-state dashboard; manual entry; invalid paste rejection; CSV upload; full attack story; dashboard charts; raw/normalized view and row expansion; detection page and model evaluation; alert search, severity filter, detail modal and status update; alert -> SHAP chart; incident detail (sequence, story, MITRE), status change, assignment, notes; investigation and remediation pages; MITRE page; admin edits a rule; reports; audit log; analyst cannot see/open User Management and sees rules read-only; mobile viewport without page-level horizontal overflow. Console errors seen: Google Fonts unreachable in the sandbox and the intentional wrong-password 401.
(The UI test script is not shipped; the checks above can be repeated manually.)

## 3. ML evaluation
See `docs/ml-methodology.md`. Re-run: `cd ml-service && python train.py`.

## 4. Manual test checklist for the viva
1. Brute force scenario -> one alert (rule+ml), risk >= 75, MITRE T1110.
2. Normal traffic scenario -> no alerts.
3. Full attack story -> one incident, 7 tactics, story, investigation.
4. Disable rule R-004 as Admin -> privilege escalation no longer fires via the rule.
5. Log in as Analyst -> no User Management; rule edit buttons absent.
6. Stop the ML service -> ingestion returns a clear 503 message; the sidebar shows "ML service offline".

## 5. Known gaps
No automated unit tests for individual functions; no load testing; Atlas not tested; the UI was tested in Chromium only.
