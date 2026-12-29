# CONTRIBUTIONS

> Fill the **bold TODO** fields with real data from `git log --author` and your PRs. Do not invent commits.

| | Member 1 (Team Leader) | Member 2 | Member 3 | Member 4 |
|---|---|---|---|---|
| Name / roll no. | **TODO** | **TODO** | **TODO** | **TODO** |
| Module | Backend, Auth, Log Ingestion, Integration | AI/ML Threat Detection & Classification | Alerts, Correlation, Incidents, MITRE | SHAP, Investigation, Dashboard |
| Branch | `backend-integration` | `ai-ml-detection` | `alert-incident-management` | `explainability-dashboard` |

## What each module contains in the delivered baseline
**Member 1** - Express server, MongoDB connection, JWT login, bcrypt hashing, RBAC (Admin/Analyst), user management + audit log, log ingestion (manual / paste / CSV / sample), validation, normalization, storage of raw + normalized logs, the end-to-end pipeline that connects every module, ML service client, backend test suite (`npm test`, 49 checks). APIs: `/auth/*`, `/users*`, `/logs*`, `/admin/*`, `/health`. UI: Login, Log Ingestion, Logs, Users.

**Member 2** - FastAPI service, synthetic data generator, feature definition, Isolation Forest, Random Forest, training + evaluation (`train.py`, `metrics.json`), `/predict`, `/metrics`, feature builder, rule engine with 7 editable rules, risk scoring. APIs: `/detection/*`. UI: Detection Results (with confusion matrix), Detection Rules.

**Member 3** - alert generation/merging logic, prioritisation, correlation engine, incident creation and management (status, assignment, notes, manual incidents), MITRE ATT&CK mapping with reasons, attack-sequence view. APIs: `/alerts*`, `/incidents*`, `/mitre/*`. UI: Alerts, Incidents, Incident Details, MITRE ATT&CK.

**Member 4** - SHAP explainer, SHAP chart UI, template-based attack story, rule-based investigation assistant, remediation recommendations, dashboard and reports. APIs: `/explainability/*`, `/investigation/analyze`, `/dashboard/stats`, `/reports/summary`. UI: Dashboard, SHAP Explainability, Investigation Assistant, Remediation, Reports.

## Actual completed contributions (fill in)
| Member | Commits (count / hash range) | Pull requests | Files you changed or added after the baseline | Testing evidence (screenshots, test output) |
|---|---|---|---|---|
| 1 | **TODO** | **TODO** | **TODO** | **TODO** |
| 2 | **TODO** | **TODO** | **TODO** | **TODO** |
| 3 | **TODO** | **TODO** | **TODO** | **TODO** |
| 4 | **TODO** | **TODO** | **TODO** | **TODO** |

Testing evidence available now: `docs/testing.md`, `backend/src/tests/e2e.test.js`, `ml-service/app/models/metrics.json` (after training).
