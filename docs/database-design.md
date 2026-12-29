# Database design (MongoDB / Mongoose)

| Collection | Key fields | References |
|---|---|---|
| users | name, email (unique), passwordHash (bcrypt, `select:false`), role (admin/analyst), active | - |
| securitylogs | rawText, format (json/syslog/csv), source (manual/upload/sample), status (ingested/rejected), error | normalizedLog, ingestedBy -> users |
| normalizedlogs | timestamp, sourceIp, destinationIp, username, eventType, protocol, port, device, severity, description | rawLog -> securitylogs |
| detectionresults | features, rules[], anomalyScore, isAnomaly, predictedClass, confidence, probabilities, shap, riskScore, riskLevel, riskBreakdown | log -> normalizedlogs, alert -> alerts |
| alerts | alertId (ALR-0001), timestamp, lastSeen, sourceIp, threatCategory, severity, riskScore, riskLevel, detectionMethod (rule/ml/rule+ml), status, eventCount, peak, rules, dests, mitre{tactic, techniqueId, techniqueName, reason, url}, notes | logs[], detections[], incident |
| incidents | incidentId (INC-0001), title, description, severity, riskScore, status (open/investigating/resolved/closed), firstSeen, lastSeen, entities, linkReasons, timeline[], mitre[], story, notes | alerts[], assignedTo -> users |
| detectionrules | ruleId, name, kind, category, severity, threshold, enabled | - |
| auditlogs | userEmail, action, target, details, ip | user -> users |
| counters | _id, seq (atomic ID generation) | - |

Validation: Mongoose enums, min/max, required fields, email regex, unique indexes; indexes on `normalizedlogs(sourceIp,timestamp)`, `alerts(riskScore)`, `alerts(sourceIp,threatCategory,lastSeen)`. All collections have timestamps. Passwords are never stored in plain text.
