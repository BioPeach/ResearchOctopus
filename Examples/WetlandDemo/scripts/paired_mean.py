"""Read synthetic matched events. Print the summary without changing any files."""
import csv
from pathlib import Path
from statistics import mean, median

source = Path(__file__).resolve().parents[1] / "data" / "pairs.csv"
with source.open(encoding="utf-8-sig", newline="") as f:
    rows = list(csv.DictReader(f))


def differences(field, unit, ratio=True):
    for row in rows:
        high = float(row[f"{field}_high_{unit}"])
        low = float(row[f"{field}_low_{unit}"])
        yield high / low if ratio else high - low


peak = mean(differences("peak", "ntu"))
delay = median(differences("lag", "min", ratio=False))
load = median(differences("load", "kg"))
print("n_pairs,peak_ratio,lag_difference_min,load_ratio")
print(f"{len(rows)},{peak:.2f},{delay:.0f},{load:.2f}")
