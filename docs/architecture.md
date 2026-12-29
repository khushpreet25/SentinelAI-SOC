# Architecture

## 1. Abstract
SentinelAI SOC is a mini Security Operations Center that converts raw security events into explainable, correlated incidents with investigation guidance. It combines transparent rules with two scikit-learn models (Isolation Forest for anomalies, Random Forest for classification) and explains predictions with SHAP.

## 2. Problem statement
SOC analysts face thousands of low-context alerts. They need events normalized, scored, grouped into incidents, mapped to attacker behaviour, and explained so that an L1 analyst knows what to check next.

## 3. Objectives
Ingest and normalize logs; detect with rules and ML; score risk transparently; correlate alerts into incidents; map to MITRE ATT&CK; explain with SHAP; guide investigation; show everything on a role-protected dashboard.

## 4. Components
| Component | Responsibility |
|---|---|
| `frontend/` | React SPA (14 pages), JWT in `localStorage`, role-aware navigation |
| `backend/` | REST API, auth/RBAC, normalization, feature building, rules, risk, alerts, correlation, MITRE, story, investigation, reports |
| `ml-service/` | `/predict` (anomaly score, class, probabilities, SHAP), `/metrics`, training script |
| MongoDB | Users, SecurityLogs, NormalizedLogs, DetectionResults, Alerts, Incidents, DetectionRules, AuditLogs |

## 5. Data flow (what happens to one batch of logs)
```
raw log(s) --> parse + validate (normalizer.js) --rejected--> SecurityLog(status=rejected, reason)
   |ok
   v
SecurityLog + NormalizedLog stored (MongoDB)
   v
featureBuilder.js  (queries recent history of the same source IP: failed logins 10 min, distinct ports 5 min, ...)
   v                                   v
ruleEngine.js (DB rules)       ML service POST /predict  -> Isolation Forest score, Random Forest class + probability, SHAP
   \_______________  ________________/
                   v
 risk.js  risk = 100*(0.30 severity + 0.25 anomaly + 0.25 attack confidence + 0.10 frequency + 0.10 rule signal)
                   v
 DetectionResult saved; alert if rule fired OR (attack class, conf>=0.6, risk>=35) OR (anomaly and risk>=50)
                   v
 Alert created or merged (same source + category within 10 min) + MITRE technique + reason
                   v
 correlation.js -> join open incident (same IP / same user / host previously accessed, within 60 min),
                   else group with related loose alerts, else open an incident if high/critical
                   v
 Incident: timeline, MITRE list, template story, risk (+5 per extra tactic)  -> investigation.js on demand
```

## 6. Risk score (transparent)
`severity`: low .25 / medium .5 / high .75 / critical 1 (max of log severity and fired rules). `anomaly`: Isolation Forest 0-1. `attack confidence`: Random Forest probability of the predicted class (0 when "normal"). `frequency`: min(max(failed, ports, dests)/20, 1). `rule signal`: 1 if any rule fired. Levels: <25 low, <50 medium, <75 high, >=75 critical. The per-component breakdown is stored in `DetectionResult.riskBreakdown`.

## 7. Correlation logic
An alert joins an open/investigating incident when, within 60 minutes, it shares (a) the source IP, (b) a non-generic username, or (c) its source is a host that was the destination of a suspicious-login or lateral-movement alert in the incident. Unrelated alerts are **not** grouped; an isolated medium/low alert gets no incident. Manual incidents can be created from selected alerts.

## 8. Limitations
- Synthetic training data (see `ml-methodology.md`); real data would need retraining and re-evaluation.
- Isolation Forest is trained on normal events only; it flags about 58% of synthetic attack events at a 3% false-positive rate, so it is a second signal, not the only detector.
- Rule windows (10/5/30 min) are fixed; only thresholds/severity/enable are editable.
- Features are computed per source IP; distributed attacks from many IPs are not linked unless they share a username.
- Attack story and investigation are templates over real data, not an LLM.
- MITRE mapping is one technique per category (see `backend/src/services/mitre.js`); verify IDs at https://attack.mitre.org before submission.
- Timestamps and "off hours" use UTC.
- Alerts from ML-only anomalies get category `anomalous_activity` and no ATT&CK technique.

## 9. Future scope
Real log shippers (syslog/Filebeat), multi-source correlation graphs, LLM-written summaries with analyst review, SOAR actions with approval workflow, retraining on real labelled data, httpOnly cookie sessions, email/Slack notifications.

## 10. Use cases
Analyst: ingest logs, triage alerts, update status, investigate incidents, add notes, create manual incidents. Admin: everything an analyst does plus manage users and roles, edit detection rules, reset data, view audit log.
