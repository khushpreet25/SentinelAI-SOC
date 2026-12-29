# ML methodology and evaluation

## Dataset (synthetic, disclosed)
`ml-service/train.py` generates 9300 labelled rows (seed 42) over 13 features and 8 classes (normal + 7 attack types). Class distributions overlap on purpose (e.g. normal users sometimes mistype passwords, legitimate admins use SMB/RDP) and 2% of labels are randomly flipped. The CSV is saved to `ml-service/datasets/synthetic_security_events.csv` on training. **Real network data would behave differently; these numbers do not predict real-world accuracy.**

Features: failed_count_10m, distinct_ports_5m, distinct_dests_10m (counted over the same event type from the same source), off_hours, is_failed_login, is_success_login, is_priv_event, is_susp_process, is_lateral_port, is_external_src, success_after_fail, is_unusual_conn, severity_num. The backend computes them from MongoDB history (`featureBuilder.js`).

## Models
- **Isolation Forest** (200 trees) trained on the normal rows of the training split only. Raw scores are calibrated against normal data (median -> 0, 99th percentile -> 1); an event is "anomalous" above the 97th percentile of normal scores.
- **Random Forest** (200 trees, max depth 14, balanced class weights) trained on a stratified 75% split; evaluated on the held-out 25% (2325 rows) and with 5-fold cross-validation.
- **SHAP**: `shap.TreeExplainer` on the Random Forest; values are for the predicted class and are recomputed live by `POST /api/explainability/shap`.

## Measured results (from `app/models/metrics.json`, produced by `python train.py`)
Random Forest: accuracy **0.9776**, macro F1 **0.9758**, 5-fold CV accuracy 0.9787 (std 0.0236).

| Class | Precision | Recall | F1 | Support |
|---|---|---|---|---|
| normal | 0.9799 | 0.9879 | 0.9839 | 741 |
| brute_force | 0.9911 | 0.978 | 0.9845 | 227 |
| port_scan | 0.969 | 0.9777 | 0.9733 | 224 |
| suspicious_login | 0.9646 | 0.9689 | 0.9667 | 225 |
| privilege_escalation | 0.9697 | 0.9868 | 0.9782 | 227 |
| lateral_movement | 0.9732 | 0.9561 | 0.9646 | 228 |
| suspicious_process | 0.9866 | 0.9779 | 0.9822 | 226 |
| unusual_network | 0.9821 | 0.9648 | 0.9733 | 227 |

Isolation Forest (test split): false-positive rate on normal events **3.2%**, detection rate on all attack events **58.3%**.

| Attack class | Flagged anomalous |
|---|---|
| brute_force | 97.4% |
| port_scan | 56.2% |
| suspicious_login | 81.3% |
| privilege_escalation | 29.1% |
| lateral_movement | 86.8% |
| suspicious_process | 15.0% |
| unusual_network | 41.9% |

Top Random Forest feature importances:

| Feature | Importance |
|---|---|
| distinct_ports_5m | 0.1241 |
| is_priv_event | 0.1226 |
| is_unusual_conn | 0.1209 |
| is_susp_process | 0.1202 |
| failed_count_10m | 0.0964 |
| severity_num | 0.079 |

## Why the numbers are high / low
Random Forest scores are high because the generated classes are fairly separable and the same generator produced train and test data. Isolation Forest recall is modest because several attacks (suspicious process, privilege escalation) look like normal rows in numeric terms; that is why rules and the classifier run alongside it. Re-run `python train.py` to reproduce (seeded).
