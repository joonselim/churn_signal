"""
fetch_external.py — fetch & cache external real data (Google Trends + stock)

Option 2: attach it as market context that is *independent* of the churn score.
The unofficial APIs (pytrends/yfinance) are flaky/rate-limited, so this script pulls
**ahead of time** and caches. In the demo/interview there are zero live calls —
the dashboard only reads the cached JSON.

  Google Trends (pytrends) → brand search interest (weekly, 0~100 self-normalized)
  Stock (yfinance)         → listed parent's weekly close (a health proxy)

Outputs:
  external/trends.csv     term,   date, interest     (raw cache)
  external/stocks.csv     ticker, date, close        (raw cache)
  output/external.json    product -> {trend/stock summary + mini series}  (for the dashboard)

Run (once, on your own machine):  python3 fetch_external.py
"""
import os
import csv
import json
import time
import datetime
import warnings

warnings.filterwarnings("ignore")

from mappings import PRODUCT_MAP

ROOT = os.path.dirname(os.path.abspath(__file__))
EXT = os.path.join(ROOT, "external")
OUT = os.path.join(ROOT, "output")
os.makedirs(EXT, exist_ok=True)
os.makedirs(OUT, exist_ok=True)

KEEP = 26          # recent weeks to keep in the JSON (for the sparkline)
TODAY = datetime.date.today().isoformat()


# ---------------- Google Trends ----------------
def fetch_trends():
    from pytrends.request import TrendReq

    rows, series = [], {}
    py = TrendReq(hl="en-US", tz=0, retries=2, backoff_factor=0.5)
    terms = sorted({cfg["trend"] for cfg in PRODUCT_MAP.values()})

    # Unofficial API → shared IPs hit repeated 429s. If failures pile up, stop
    # hammering and skip the rest (circuit breaker) — train/dashboard handle a
    # partial cache gracefully.
    consecutive_fail, BREAK_AFTER = 0, 6
    for i, term in enumerate(terms):
        if consecutive_fail >= BREAK_AFTER:
            print(f"  trends [{i+1:>2}/{len(terms)}] {term:<22} SKIPPED (rate-limited)")
            continue
        ok = False
        for attempt in range(2):
            try:
                py.build_payload([term], timeframe="today 12-m")
                df = py.interest_over_time()
                if len(df):
                    vals = df[term].astype(int).tolist()
                    dates = df.index.strftime("%Y-%m-%d").tolist()
                    series[term] = list(zip(dates, vals))
                    for d, v in zip(dates, vals):
                        rows.append({"term": term, "date": d, "interest": v})
                    ok = True
                break
            except Exception:
                time.sleep(3 * (attempt + 1))  # 429 backoff
        consecutive_fail = 0 if ok else consecutive_fail + 1
        print(f"  trends [{i+1:>2}/{len(terms)}] {term:<22} {'ok' if ok else 'FAILED'}")
        time.sleep(12.0)  # Trends is sensitive to bursts — space calls out generously

    _write_csv(os.path.join(EXT, "trends.csv"), ["term", "date", "interest"], rows)
    return series


# ---------------- Stock (yfinance) ----------------
def fetch_stocks():
    import yfinance as yf

    rows, series = [], {}
    tickers = sorted({c["ticker"] for c in PRODUCT_MAP.values() if c["ticker"]})

    for i, tk in enumerate(tickers):
        ok = False
        for attempt in range(3):
            try:
                h = yf.Ticker(tk).history(period="6mo", interval="1wk", auto_adjust=True)
                close = h["Close"].dropna()
                if len(close):
                    dates = close.index.strftime("%Y-%m-%d").tolist()
                    vals = close.round(2).tolist()
                    series[tk] = list(zip(dates, vals))
                    for d, v in zip(dates, vals):
                        rows.append({"ticker": tk, "date": d, "close": v})
                    ok = True
                break
            except Exception:
                time.sleep(3 * (attempt + 1))
        print(f"  stocks [{i+1:>2}/{len(tickers)}] {tk:<6} {'ok' if ok else 'FAILED'}")
        time.sleep(0.8)

    _write_csv(os.path.join(EXT, "stocks.csv"), ["ticker", "date", "close"], rows)
    return series


# ---------------- Summary calcs ----------------
def quarter_change(vals):
    """Latest vs ~13 weeks (= one quarter) ago. Uses whatever's available if short."""
    if len(vals) < 2:
        return 0
    ref = vals[-14] if len(vals) > 14 else vals[0]
    return round((vals[-1] - ref) / ref * 100) if ref else 0


def smoothed_change(vals):
    """For search interest: last-4-week mean vs the 4-week mean 13 weeks ago (less noisy)."""
    if len(vals) < 8:
        return quarter_change(vals)
    recent = sum(vals[-4:]) / 4
    base_end = max(4, len(vals) - 13)
    base = sum(vals[base_end - 4:base_end]) / 4
    return round((recent - base) / base * 100) if base else 0


def build_external_json(trend_series, stock_series):
    products = {}
    for product, cfg in PRODUCT_MAP.items():
        term, ticker = cfg["trend"], cfg["ticker"]
        entry = {"trendTerm": term, "ticker": ticker, "parent": cfg["parent"],
                 "trendSeries": None, "trendChangePct": None,
                 "stockSeries": None, "stockChangePct": None}

        ts = trend_series.get(term)
        if ts:
            vals = [v for _, v in ts][-KEEP:]
            entry["trendSeries"] = vals
            entry["trendChangePct"] = smoothed_change([v for _, v in ts])

        ss = stock_series.get(ticker) if ticker else None
        if ss:
            vals = [v for _, v in ss][-KEEP:]
            entry["stockSeries"] = vals
            entry["stockChangePct"] = quarter_change([v for _, v in ss])

        products[product] = entry
    return {"generatedAt": TODAY, "source": "Google Trends (pytrends) + Yahoo Finance (yfinance)",
            "note": "Independent market context — not part of the churn score.",
            "products": products}


def _write_csv(path, cols, rows):
    with open(path, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        w.writerows(rows)


def main():
    # yfinance is more stable, so fetch it first — even if Trends gets rate-limited,
    # we still secure the stock context.
    print("Fetching stocks...")
    stocks = fetch_stocks()
    print("Fetching Google Trends...")
    trends = fetch_trends()

    data = build_external_json(trends, stocks)
    with open(os.path.join(OUT, "external.json"), "w") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    n_tr = sum(1 for p in data["products"].values() if p["trendSeries"])
    n_st = sum(1 for p in data["products"].values() if p["stockSeries"])
    print(f"\n→ external/trends.csv, external/stocks.csv  (raw cache)")
    print(f"→ output/external.json  ({len(data['products'])} products | trends {n_tr} | stocks {n_st})")


if __name__ == "__main__":
    main()
