"""
fetch_external.py — 외부 실데이터(Google Trends + 주가) 수집 & 캐시

옵션 2: churn 점수와 '독립된' 외부 시장 컨텍스트로 붙인다.
비공식 API(pytrends/yfinance)는 불안정/레이트리밋이 있으니, 이 스크립트로 **미리**
뽑아 캐시해 둔다. 데모/면접에서는 라이브 호출 0 — 캐시된 JSON만 읽는다.

  Google Trends (pytrends) → 브랜드 검색 관심도 (주 단위, 0~100 자기정규화)
  주가 (yfinance)          → 상장 모회사 주봉 종가 (건강도 프록시)

산출물:
  external/trends.csv     product, date, interest      (원천 캐시)
  external/stocks.csv     ticker,  date, close         (원천 캐시)
  output/external.json    product -> {trend/stock 요약 + 미니 시계열}  (대시보드용)

실행 (네 로컬에서 1회):  python3 fetch_external.py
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

KEEP = 26          # JSON 에 남길 최근 주 수 (스파크라인용)
TODAY = datetime.date.today().isoformat()


# ---------------- Google Trends ----------------
def fetch_trends():
    from pytrends.request import TrendReq

    rows, series = [], {}
    py = TrendReq(hl="en-US", tz=0, retries=2, backoff_factor=0.5)
    terms = sorted({cfg["trend"] for cfg in PRODUCT_MAP.values()})

    # 비공식 API라 공용 IP에서 연속 429 가 잘 난다. 연속 실패가 누적되면
    # 무한정 매달리지 않고 나머지는 건너뛴다(circuit breaker) — train/대시보드는
    # 부분 캐시도 graceful 하게 처리한다.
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
                time.sleep(3 * (attempt + 1))  # 429 백오프
        consecutive_fail = 0 if ok else consecutive_fail + 1
        print(f"  trends [{i+1:>2}/{len(terms)}] {term:<22} {'ok' if ok else 'FAILED'}")
        time.sleep(12.0)  # Trends 는 연속 호출(burst)에 민감 — 넉넉히 띄운다

    _write_csv(os.path.join(EXT, "trends.csv"), ["term", "date", "interest"], rows)
    return series


# ---------------- 주가 (yfinance) ----------------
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


# ---------------- 요약 계산 ----------------
def quarter_change(vals):
    """최근값 vs 약 13주(=1분기) 전. 데이터가 짧으면 가능한 만큼."""
    if len(vals) < 2:
        return 0
    ref = vals[-14] if len(vals) > 14 else vals[0]
    return round((vals[-1] - ref) / ref * 100) if ref else 0


def smoothed_change(vals):
    """검색 관심도용: 최근 4주 평균 vs 13주 전 4주 평균 (노이즈 완화)."""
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
    # 주가(yfinance)가 더 안정적이라 먼저 — Trends 가 rate-limit 으로 막혀도
    # 최소한 주가 컨텍스트는 확보된다.
    print("주가 수집...")
    stocks = fetch_stocks()
    print("Google Trends 수집...")
    trends = fetch_trends()

    data = build_external_json(trends, stocks)
    with open(os.path.join(OUT, "external.json"), "w") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    n_tr = sum(1 for p in data["products"].values() if p["trendSeries"])
    n_st = sum(1 for p in data["products"].values() if p["stockSeries"])
    print(f"\n→ external/trends.csv, external/stocks.csv  (원천 캐시)")
    print(f"→ output/external.json  ({len(data['products'])} products | trends {n_tr} | stocks {n_st})")


if __name__ == "__main__":
    main()
