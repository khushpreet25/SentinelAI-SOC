# API documentation
Base URL `http://localhost:5000/api`. All routes except `/health` and `/auth/login` need `Authorization: Bearer <JWT>`. Errors: `{ "error": "message" }` with 400/401/403/404/409/503.

| Method | Path | Role | Owner | Purpose |
|---|---|---|---|---|
| GET | /health | public | M1 | backend, MongoDB and ML status |
| POST | /auth/login | public | M1 | `{email,password}` -> `{token,user}` |
| GET | /auth/me | any | M1 | current user |
| POST | /auth/register | admin | M1 | create user (password 8+ chars, letters + digits) |
| GET/PATCH | /users, /users/:id | admin | M1 | list / change role, active, password |
| GET | /users/assignable | any | M1 | active users for assignment |
| POST | /logs/ingest | any | M1 | `{log}` or `{logs:[...]}` or `{text:"one per line"}`; max 500 |
| POST | /logs/upload | any | M1 | multipart `file` (.csv, 2 MB, 1000 rows) |
| POST | /logs/sample | any | M1 | `{scenario}`; list at GET /logs/scenarios |
| GET | /logs | any | M1 | `view=raw|normalized`, `search`, `eventType`, `severity`, `limit` |
| GET | /logs/:id | any | M1 | normalized log + raw + detection |
| POST | /detection/analyze | any | M2 | dry run (nothing saved): `{log}` or `{logs}` (max 50) |
| GET | /detection/results | any | M2 | filters `predictedClass`, `level`, `ruleOnly`, `anomaly`, `minRisk` |
| GET | /detection/metrics | any | M2 | measured model evaluation from the ML service |
| GET/PATCH | /detection/rules, /detection/rules/:id | read any, edit admin | M2 | rules (enabled, threshold, severity) |
| GET | /alerts, /alerts/:id | any | M3 | filters `search,severity,status,category,sort` |
| PATCH | /alerts/:id | any | M3 | `{status?, note?}` |
| GET/POST | /incidents | any | M3 | list; manual create `{title,description,alertIds}` |
| GET/PATCH | /incidents/:id | any | M3 | detail; `{status?, assignedTo?, note?}` |
| GET | /mitre/mapping, /mitre/observed | any | M3 | reference table, techniques seen in alerts |
| POST | /explainability/shap | any | M4 | `{alertId}` or `{detectionId}` -> live SHAP values |
| GET | /explainability/global | any | M4 | feature importance + metrics |
| POST | /investigation/analyze | any | M4 | `{incidentId}` -> story, why, logs to check, indicators, next steps, remediation |
| GET | /dashboard/stats, /reports/summary | any | M4 | aggregated numbers |
| POST | /admin/reset | admin | M1 | delete security data |
| GET | /admin/audit | admin | M1 | audit log |

ML service (port 8000): `GET /health`, `POST /predict {events:[{id,features}], include_shap}`, `GET /metrics`, `GET /feature-importance`.

**Log formats**: JSON `{"timestamp","source_ip","destination_ip","username","event_type","protocol","port","device","severity","description"}`; syslog-style `2026-11-22T10:15:00Z event=login_failed src=1.2.3.4 dst=10.0.0.5 user=admin port=22`; CSV with those headers. Event types: login_failed, login_success, suspicious_ip_activity, port_scan, brute_force_attempt, privilege_escalation, unusual_network_connection, suspicious_process, lateral_movement_indicator.
