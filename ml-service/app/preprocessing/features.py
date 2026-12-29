"""Feature definition shared by training and prediction (MEMBER 2).
The backend computes these numbers from normalized logs (e.g. how many failed logins
came from the same IP in the last 10 minutes) and sends them to /predict."""
import numpy as np

FEATURES = [
    "failed_count_10m",     # failed logins from the same source IP in the last 10 minutes
    "distinct_ports_5m",    # distinct destination ports touched by the source in 5 minutes
    "distinct_dests_10m",   # distinct destination hosts contacted by the source in 10 minutes
    "off_hours",            # 1 if event happened outside 08:00-19:00
    "is_failed_login",
    "is_success_login",
    "is_priv_event",        # privilege escalation indicator (sudo/admin group change, etc.)
    "is_susp_process",      # suspicious process execution
    "is_lateral_port",      # internal traffic to SMB/RDP/WinRM/SSH/RPC
    "is_external_src",      # source IP is outside private ranges
    "success_after_fail",   # successful login after >= 5 recent failures
    "is_unusual_conn",      # unusual outbound connection event
    "severity_num",         # 1=low .. 4=critical
]
CLASSES = ["normal", "brute_force", "port_scan", "suspicious_login", "privilege_escalation",
           "lateral_movement", "suspicious_process", "unusual_network"]
LIMITS = {"failed_count_10m": 500, "distinct_ports_5m": 1000, "distinct_dests_10m": 200, "severity_num": 4}


def vectorize(d: dict) -> list:
    """Dict of features -> ordered numeric list. Missing -> 0, values clamped to sane limits."""
    row = []
    for f in FEATURES:
        try:
            v = float(d.get(f, 0) or 0)
        except (TypeError, ValueError):
            v = 0.0
        v = max(0.0, min(v, LIMITS.get(f, 1)))
        row.append(v)
    return row


def to_matrix(list_of_dicts):
    return np.array([vectorize(d) for d in list_of_dicts], dtype=float)
