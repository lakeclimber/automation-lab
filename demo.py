"""Educational offline examples. No network, credentials, phone files or user messages."""
from pathlib import Path
from datetime import datetime
import csv
import hashlib

path = Path(__file__).with_name("synthetic_views.csv")
rows = list(csv.DictReader(path.open(newline="")))
measurements = [(datetime.fromisoformat(r["observed_at_utc"]), int(r["views"])) for r in rows]
assert all(t.tzinfo is not None and v >= 0 for t, v in measurements)
print("Time-series validation:")
for (t0, v0), (t1, v1) in zip(measurements, measurements[1:]):
    seconds = (t1 - t0).total_seconds()
    if seconds <= 0 or v1 < v0:
        raise ValueError("Counter reversal or invalid timestamp")
    suffix = " [missing interval: preserve the gap]" if seconds > 90 else ""
    print(f"{t1.isoformat()} | +{v1 - v0} observed in {seconds/60:g} min{suffix}")

files = {"certificate-a.txt": b"synthetic certificate", "copy.txt": b"synthetic certificate", "photo-demo.txt": b"different fixture"}
groups = {}
for name, data in files.items():
    groups.setdefault(hashlib.sha256(data).hexdigest(), []).append(name)
print("\nContent hash groups (synthetic):")
for names in groups.values():
    print(names)
assert len(groups) == 2
print("\nPASS: two unique contents; no file was transmitted or deleted.")
