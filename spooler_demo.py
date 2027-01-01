"""Compare simulated print service observations offline."""
from enterprise import ROOT, assess, load


def main():
    for case in ("before", "missing", "after"):
        snapshot, _, _ = load(ROOT / "fixtures" / f"enterprise-{case}.json")
        for name, status, detail in assess(snapshot):
            if name == "Spooler":
                print(f"{case}: {status} ({detail})")


if __name__ == "__main__":
    main()
