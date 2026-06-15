"""
train.py — raw CSV → feature engineering → training → dashboard JSON

Flow:
  1) Read data/*.csv with pandas.
  2) From the weekly logs, build the 7 risk signals the dashboard uses.
       - Trends come from comparing the last 4 weeks (recent) vs the prior 4 (prior).
  3) Train a logistic regression on the past (train) cohort: churn prob → risk score.
       - The learned coefficients ARE each signal's weight (replacing the hand-tuned ones).
  4) Score the live cohort, attach the product breakdown + 16-week history, and write
     output/agencies.json (a shape the dashboard can consume directly).

Run:  python3 train.py
"""
import os
import json
import datetime

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.model_selection import cross_val_score

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(ROOT, "data")
OUT = os.path.join(ROOT, "output")
os.makedirs(OUT, exist_ok=True)

REPORT = pd.Timestamp("2026-06-15")
FEATURES = ["pacingDelta", "spendTrendMoM", "campaignCountDelta", "roasDelta",
            "daysSinceOptimization", "daysSinceContact", "openTickets"]

# Maps each learned weight onto its normalized signal (FEATURE → normSignals key)
NORM_KEY = {"pacingDelta": "pacing", "spendTrendMoM": "spend", "campaignCountDelta": "camp",
            "roasDelta": "roas", "daysSinceOptimization": "opt", "daysSinceContact": "contact",
            "openTickets": "tickets"}


# Same tier cutoffs as the dashboard's scoring.js
def tier_of(score):
    if score <= 30: return {"key": "Healthy", "label": "Healthy", "fg": "#0F7A52", "bg": "#E7F4EE", "dot": "#16A06B"}
    if score <= 55: return {"key": "Watch", "label": "Watch", "fg": "#8A6310", "bg": "#FAF0D6", "dot": "#D9A327"}
    if score <= 75: return {"key": "AtRisk", "label": "At-Risk", "fg": "#B5490C", "bg": "#FBE7DA", "dot": "#E2700F"}
    return {"key": "Critical", "label": "Critical", "fg": "#BC1426", "bg": "#FBE1E3", "dot": "#D32436"}


# Port of the dashboard scoring.js normSignals — normalize each signal to a 0..100
# risk value (higher = riskier). Direction (sign) is fixed here by domain knowledge.
def norm_signals(s):
    c = lambda x: max(0.0, min(1.0, x))
    return {
        "pacing": c((8 - s["pacingDelta"]) / 45) * 100,
        "spend": c((6 - s["spendTrendMoM"]) / 30) * 100,
        "camp": c((5 - s["campaignCountDelta"]) / 35) * 100,
        "roas": c((5 - s["roasDelta"]) / 30) * 100,
        "opt": c((s["daysSinceOptimization"] - 3) / 30) * 100,
        "contact": c((s["daysSinceContact"] - 5) / 40) * 100,
        "tickets": c(s["openTickets"] / 5) * 100,
    }


def weighted_score(signals, weights):
    """Same formula as the dashboard (normalize × weighted sum), but learned weights."""
    nz = norm_signals(signals)
    return round(sum(weights[f] * nz[NORM_KEY[f]] for f in FEATURES))


def pct_delta(recent, prior):
    """Percent change vs prior. 0 if prior is 0."""
    return ((recent - prior) / prior * 100) if prior else 0.0


def window_signals(g, recent_slice, prior_slice):
    """Slice the recent/prior windows from weekly series g and build the 4 trend signals."""
    r, p = g.iloc[recent_slice], g.iloc[prior_slice]
    return {
        "pacingDelta": round(pct_delta(r["pacing"].mean(), p["pacing"].mean())),
        "spendTrendMoM": round(pct_delta(r["actual_spend"].sum(), p["actual_spend"].sum())),
        "campaignCountDelta": round(pct_delta(r["active_campaigns"].mean(), p["active_campaigns"].mean())),
        "roasDelta": round(pct_delta(r["roas"].mean(), p["roas"].mean())),
    }


def build_features(agencies, weekly):
    """Per-agency: 7 current signals + 4 trend signals from one period earlier."""
    weekly = weekly.sort_values(["agency_id", "week_start"]).copy()
    weekly["pacing"] = weekly["actual_spend"] / weekly["planned_budget"]
    weekly["roas"] = weekly["revenue"] / weekly["actual_spend"]

    cur_rows, prev_rows = [], []
    for aid, g in weekly.groupby("agency_id"):
        # Current view: last 4 weeks vs prior 4 weeks
        cur = window_signals(g, slice(-4, None), slice(-8, -4))
        # A month-ago view: those 4 weeks vs the 4 before them (for the WoW arrow)
        prev = window_signals(g, slice(-8, -4), slice(-12, -8))
        cur["agency_id"] = aid
        prev["agency_id"] = aid
        cur["openTickets"] = int(g["open_tickets"].iloc[-1])
        prev["openTickets"] = int(g["open_tickets"].iloc[-5])
        cur_rows.append(cur)
        prev_rows.append(prev)

    cur = pd.DataFrame(cur_rows)
    prev = pd.DataFrame(prev_rows).add_prefix("prev_").rename(columns={"prev_agency_id": "agency_id"})

    # Event-based signals (elapsed days)
    a = agencies.copy()
    a["last_optimization_date"] = pd.to_datetime(a["last_optimization_date"])
    a["last_contact_date"] = pd.to_datetime(a["last_contact_date"])
    a["daysSinceOptimization"] = (REPORT - a["last_optimization_date"]).dt.days
    a["daysSinceContact"] = (REPORT - a["last_contact_date"]).dt.days
    # One period earlier these were ~a week shorter
    a["prev_daysSinceOptimization"] = (a["daysSinceOptimization"] - 7).clip(lower=0)
    a["prev_daysSinceContact"] = (a["daysSinceContact"] - 7).clip(lower=0)

    df = a.merge(cur, on="agency_id").merge(prev, on="agency_id")
    return df, weekly


def train_model(df):
    """Train logistic regression on the past cohort. (Pipeline: standardize → logistic)"""
    train = df[df["cohort"] == "train"].copy()
    X, y = train[FEATURES], train["churned"].astype(int)

    pipe = Pipeline([
        ("scaler", StandardScaler()),
        ("clf", LogisticRegression(max_iter=1000, class_weight="balanced")),
    ])
    auc = cross_val_score(pipe, X, y, cv=5, scoring="roc_auc").mean()
    pipe.fit(X, y)

    # Standardized-space coefficients → normalize by absolute share = "learned weights".
    coef = pipe.named_steps["clf"].coef_[0]
    weights = dict(zip(FEATURES, (np.abs(coef) / np.abs(coef).sum()).round(3)))
    return pipe, auc, weights, dict(zip(FEATURES, coef.round(3)))


def signals_dict(row, prefix=""):
    return {
        "pacingDelta": int(row[f"{prefix}pacingDelta"]),
        "spendTrendMoM": int(row[f"{prefix}spendTrendMoM"]),
        "campaignCountDelta": int(row[f"{prefix}campaignCountDelta"]),
        "roasDelta": int(row[f"{prefix}roasDelta"]),
        "daysSinceOptimization": int(row[f"{prefix}daysSinceOptimization"]),
        "daysSinceContact": int(row[f"{prefix}daysSinceContact"]),
        "openTickets": int(row[f"{prefix}openTickets"]),
    }


def history_for(weekly, aid):
    g = weekly[weekly["agency_id"] == aid]
    return [{"spend": int(r.actual_spend), "camp": int(r.active_campaigns), "roas": round(float(r.roas), 2)}
            for r in g.itertuples()]


def products_for(prod, aid):
    g = prod[prod["agency_id"] == aid]
    total = g["spend_recent_mo"].sum() or 1
    out = []
    for r in g.itertuples():
        mom = round(pct_delta(r.spend_recent_mo, r.spend_prior_mo))
        roas_d = round(pct_delta(r.roas_recent, r.roas_prior))
        status = "Falling" if (mom < -10 or roas_d < -10) else ("Growing" if mom > 6 else "Steady")
        out.append({
            "name": r.product,
            "sharePct": round(r.spend_recent_mo / total * 100),
            "spendMo": int(r.spend_recent_mo),
            "momPct": mom,
            "roas": round(float(r.roas_recent), 2),
            "roasDeltaPct": roas_d,
            "status": status,
        })
    return out


def main():
    agencies = pd.read_csv(os.path.join(DATA, "agencies.csv"))
    weekly = pd.read_csv(os.path.join(DATA, "weekly_metrics.csv"), parse_dates=["week_start"])
    prod = pd.read_csv(os.path.join(DATA, "product_lines.csv"))

    df, weekly = build_features(agencies, weekly)
    pipe, auc, weights, coef = train_model(df)

    print(f"Trained — 5-fold ROC AUC: {auc:.3f}")
    print("Learned signal weights (absolute share):")
    for k, v in sorted(weights.items(), key=lambda kv: -kv[1]):
        print(f"   {k:<22} {v:>5.1%}   (coef {coef[k]:+.3f})")

    # ---- Score the live cohort ----
    # Score = same formula as the dashboard (normalize × weighted sum), learned weights.
    # The model probability (predict_proba) is kept alongside for validation/reference.
    live = df[df["cohort"] == "live"].copy()
    live["churnProb"] = pipe.predict_proba(live[FEATURES])[:, 1].round(3)
    live["score"] = [weighted_score(signals_dict(live.loc[i]), weights) for i in live.index]
    live["prevScore"] = [weighted_score(signals_dict(live.loc[i], prefix="prev_"), weights) for i in live.index]

    out = []
    for r in live.itertuples():
        row = live.loc[r.Index]
        tier = tier_of(row["score"])
        out.append({
            "id": row["agency_id"],
            "name": row["name"],
            "vertical": row["vertical"],
            "region": row["region"],
            "owner": row["owner"],
            "advertisers": int(row["advertisers"]),
            "totalSpend": int(row["monthly_budget"]),
            "seasonal": bool(row["seasonal"]),
            "seasonalDip": int(row["seasonal_dip"]),
            "seasonalSpendDip": int(row["seasonal_spend_dip"]),
            "score": int(row["score"]),
            "prevScore": int(row["prevScore"]),
            "churnProb": float(row["churnProb"]),
            "tier": tier["key"],
            "signals": signals_dict(row),
            "prevSignals": signals_dict(row, prefix="prev_"),
            "history": history_for(weekly, row["agency_id"]),
            "products": products_for(prod, row["agency_id"]),
        })

    out.sort(key=lambda a: -a["score"])
    with open(os.path.join(OUT, "agencies.json"), "w") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    with open(os.path.join(OUT, "model_weights.json"), "w") as f:
        json.dump({"note": "score = normSignals(signals) · weights  (same formula as scoring.js, weights learned)",
                   "roc_auc": round(float(auc), 3), "weights": weights, "coef": coef,
                   "features": FEATURES}, f, ensure_ascii=False, indent=2)

    # Flat CSV for inspection
    live[["agency_id", "name", "vertical", "score", "prevScore", "churnProb"] + FEATURES] \
        .sort_values("score", ascending=False) \
        .to_csv(os.path.join(OUT, "scored_agencies.csv"), index=False)

    tiers = pd.Series([tier_of(s)["label"] for s in live["score"]]).value_counts()
    print("\nLive cohort tier distribution:")
    for label in ["Critical", "At-Risk", "Watch", "Healthy"]:
        print(f"   {label:<9} {int(tiers.get(label, 0))}")
    print(f"\n→ output/agencies.json  ({len(out)} agencies)")
    print(f"→ output/model_weights.json")
    print(f"→ output/scored_agencies.csv")


if __name__ == "__main__":
    main()
