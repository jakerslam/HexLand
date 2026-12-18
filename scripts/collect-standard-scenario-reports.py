"""Collect completed benchmark outputs without losing per-seed diagnostics."""
import argparse
import json
from pathlib import Path
import shutil

parser = argparse.ArgumentParser()
parser.add_argument("input", type=Path)
parser.add_argument("--output", type=Path, default=Path("docs/benchmarks/standard-scenarios"))
args = parser.parse_args()
scenarios = {
    "tradersBarbarians": ["rivers", "merchantTrains", "caravans", "fishing", "barbarianAttack", "tradersTrade"],
    "seafarers": ["newShores", "fourIslands", "fogIslands", "throughDesert", "forgottenTribe",
                  "cloth", "pirate", "officialWonders", "newWorld"],
}
reports = []
for mode, names in scenarios.items():
    for name in names:
        source_name = "newWorld-players" if name == "newWorld" else name
        data = json.loads((args.input / f"{source_name}.json").read_text())
        if data["mode"] != mode or data["games"] != 100:
            raise ValueError(f"Unexpected report: {name}")
        reports.append({"mode": mode, "scenario": name, "attempts": data["games"],
                        "outcomes": data["outcomes"], "averageRound": data["averageRound"],
                        "accountingViolations": data["accountingViolations"],
                        "invalidActions": data["eventTotals"].get("AI:invalidAction", 0),
                        **({"tradeInvariantViolations": data["tradeInvariantViolations"]} if "tradeInvariantViolations" in data else {}),
                        "unresolved": [r["seed"] for r in data["results"] if r["result"] != "completed"]})
expeditions = [json.loads(line) for line in (args.input / "expeditions-invariants.jsonl").read_text().splitlines()]
if len(expeditions) != 5 or any(d["attempts"] != 100 for d in expeditions):
    raise ValueError("Incomplete expedition reports")
for data in expeditions:
    reports.append({"mode": "explorersPirates", "scenario": data["scenario"], "attempts": data["attempts"],
                    "outcomes": {"completed": data["completed"]}, "averageTurns": data["averageTurns"],
                    "accountingViolations": data["violations"], "unresolved": data["unresolved"]})
args.output.mkdir(parents=True, exist_ok=True)
for names in scenarios.values():
    for name in names:
        source_name = "newWorld-players" if name == "newWorld" else name
        shutil.copyfile(args.input / f"{source_name}.json", args.output / f"{name}.json")
shutil.copyfile(args.input / "expeditions-invariants.jsonl", args.output / "expeditions.jsonl")
(args.output / "summary.json").write_text(json.dumps({"firstSeed": 65000, "lastSeed": 65099,
    "standardPlayers": 4, "expeditionPlayers": 3, "turnLimit": 500,
    "reports": reports}, indent=2) + "\n")
