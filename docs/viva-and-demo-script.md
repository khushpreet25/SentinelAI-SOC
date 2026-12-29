# Demo script (about 8 minutes) and viva questions

## Demo script (who speaks)
1. **M1 (1.5 min)** Architecture slide: React -> Express -> MongoDB + FastAPI. Log in as Admin (JWT). Open Log Ingestion, show an invalid paste being rejected with a reason, then upload the sample CSV. Show Raw vs Normalized logs.
2. **M2 (2 min)** Click *Full attack story*. Open Detection Results: rules fired, anomaly score, predicted class, risk. Show model evaluation and say clearly: synthetic data, Isolation Forest recall ~58%.
3. **M3 (2 min)** Alerts (priority sort, search, status change). Open the critical incident: attack sequence, correlation reasons, MITRE table. Create a manual incident from two alerts.
4. **M4 (2 min)** Alert -> SHAP chart (orange vs blue). Incident story (labelled template-based), Investigation Assistant, Remediation (recommendations only). Dashboard and Reports.
5. **M1 (0.5 min)** Log in as Analyst to show RBAC; stop ML service to show graceful error.

## Team questions
- **What does the project do end to end?** Logs -> normalize -> rules + Isolation Forest + Random Forest -> risk -> alerts -> correlation -> incidents -> MITRE -> SHAP -> story -> investigation/remediation -> dashboard.
- **What is synthetic and what is real?** Training data and sample logs are synthetic; code paths, models, SHAP values and database are real. Metrics apply to the synthetic data.
- **Is the AI story an LLM?** No. It is a template filled with real alert data, labelled as such.

## Member 1 (backend, auth, ingestion)
1. **How is authentication done?** bcrypt-hashed passwords; login returns a JWT (8 h); middleware verifies it and loads the user on each request; disabled users are rejected.
2. **How does RBAC work?** `requireRole('admin')` on user, rule-edit, reset and audit routes; the UI also hides those links, but the server is the real enforcement.
3. **What does normalization do?** Parses JSON/syslog/CSV, maps aliases, validates IP, port, timestamp, event type, severity, and stores standard fields; invalid rows are stored as rejected with a reason.
4. **Why store raw and normalized separately?** Evidence/audit and re-parsing; normalized data is what detection uses.
5. **What happens if the ML service is down?** `requireMl()` returns 503 with instructions before anything is saved.
6. **How do you avoid injection in search?** Regex input is escaped; Mongoose schemas cast types; IDs are validated.

## Member 2 (ML)
1. **Why Isolation Forest and Random Forest?** IF needs no attack labels and finds unusual behaviour; RF names the attack type with probabilities.
2. **How was it trained and evaluated?** Seeded synthetic data with overlap and 2% label noise; stratified 75/25 split; accuracy, macro F1, per-class report, confusion matrix, 5-fold CV; IF false-positive rate and per-class recall.
3. **Why is accuracy so high?** Generated classes are fairly separable and train/test share a generator; do not generalise to real networks.
4. **Which features matter most?** See feature-importance chart (failed logins, ports, privilege/process flags).
5. **How is risk computed?** Weighted sum of severity, anomaly, attack confidence, frequency and rule signal; breakdown stored.
6. **Limits of Isolation Forest here?** Trained on normal only; misses attacks that look numerically normal (e.g. one suspicious process).

## Member 3 (alerts, correlation, MITRE)
1. **When is an alert created?** A rule fires, or the classifier predicts an attack with confidence >= 0.6 and risk >= 35, or an anomaly has risk >= 50.
2. **Why merge alerts?** One brute-force run produces many events; same source + category within 10 minutes becomes one alert with an event count.
3. **How does correlation avoid grouping everything?** Needs shared IP, username or a previously accessed host within 60 minutes; benign users are not pulled in (tested).
4. **How is MITRE mapped?** Each category maps to one technique/tactic with a reason built from the alert; e.g. brute force -> T1110 Credential Access.
5. **How is incident severity decided?** Maximum alert severity, risk-based level, and +5 risk per extra tactic; 3+ tactics -> critical.
6. **Incident statuses?** open, investigating, resolved, closed; assignment and notes are audited.

## Member 4 (SHAP, investigation, dashboard)
1. **What is SHAP?** It splits a prediction into per-feature contributions (Shapley values); here TreeExplainer on the Random Forest for the predicted class.
2. **Is it real or hand-written?** Computed live by the ML service for the stored feature vector each time.
3. **How to read the chart?** Orange pushes toward the predicted class, blue away; length = strength.
4. **How is the story generated and why not an LLM?** Templates per category filled from alert data; transparent, deterministic, no hallucination; labelled in the UI.
5. **What does the investigation assistant guarantee?** Nothing is executed or invented; it lists rules fired, top SHAP drivers, logs to check, indicators, next steps.
6. **Where do dashboard numbers come from?** MongoDB aggregations (counts, grouping, risk trend by event hour); no random data.
