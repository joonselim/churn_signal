"""
generate_data.py — Churn Radar 원천(raw) 더미 데이터 생성기

대시보드(Churn Radar)가 화면에 쓰는 7개 리스크 지표는 사실 "가공된" 값이다.
실제 운영이라면 광고 플랫폼 / CRM / 지원 시스템에서 주(week) 단위 로그로
쌓였을 데이터다. 이 스크립트는 그 원천 로그를 흉내 내 CSV로 떨군다.

산출물 (data/):
  agencies.csv        에이전시 마스터 — 메타 + 이벤트 날짜 + 학습용 churn 라벨
  weekly_metrics.csv  주 단위 원천 로그 — 16주 × 에이전시
  product_lines.csv   품목(product) 단위 최근/직전 스냅샷 — 라이브 코호트 전용

코호트(cohort):
  train  과거에 이미 결과(이탈 여부)가 확정된 에이전시 → 모델 학습용
  live   지금 대시보드에 떠야 하는 에이전시 → 점수 예측 대상 (라벨 없음)
"""
import csv
import math
import os
import random
import datetime

SEED = 20260614
rng = random.Random(SEED)

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(ROOT, "data")
os.makedirs(DATA, exist_ok=True)

REPORT_DATE = datetime.date(2026, 6, 15)   # "오늘" — 모든 경과일 계산 기준
N_WEEKS = 16
TRAIN_N = 400                              # 과거(라벨 보유) 코호트 크기
LIVE_N = 24                               # 현재 대시보드 코호트 크기

VERTICALS = ['CPG', 'Gaming/RMG', 'Entertainment', 'Retail', 'Finance', 'Beauty']
REGIONS = ['US-West', 'US-East', 'US-Central']
OWNERS = ['Natalia Reyes', 'Diego Marin', 'Priya Anand', 'Marcus Cole', 'Sofia Lindqvist', 'Tomás Vidal']
PRODUCT_POOLS = {
    'Beauty': ['CeraVe Moisturizer', 'Dior Sauvage', 'Fenty Gloss Bomb', 'Olaplex No.3'],
    'Retail': ['Lululemon Align', 'Nike Air Force 1', 'Dyson V15', 'Ray-Ban Aviator'],
    'CPG': ['Doritos Nacho', 'Coca-Cola Zero', 'Tide Pods', 'Dove Body Wash'],
    'Gaming/RMG': ['Candy Crush', 'Coin Master', 'Clash of Clans', 'DraftKings'],
    'Entertainment': ['Netflix', 'Ticketmaster', 'Spotify Premium', 'Disney+'],
    'Finance': ['Chase Sapphire', 'Robinhood', 'Lemonade', 'SoFi Loans'],
}
NAME_A = ['Cedar Vale', 'Vantage', 'Halcyon', 'Pinnacle', 'Meridian', 'Kestrel', 'Solstice',
          'Ironwood', 'Bluewater', 'Coastal', 'Summit Row', 'Lantern', 'Granite', 'Harbor Point',
          'Vertex', 'Lumen', 'Atlas', 'Foundry', 'Crestline', 'Junction', 'Wildfire', 'Brightwave',
          'Northgate', 'Maplewood', 'Redpine', 'Saltbox', 'Aspen', 'Marlow', 'Cobalt', 'Verde']
NAME_B = ['Media', 'Digital', 'Partners', 'Labs', 'Group', 'Studios', 'Collective']

sigmoid = lambda x: 1 / (1 + math.exp(-x))


# 이탈(churn) 라벨이 각 지표에 실제로 의존하도록, 지표별 잠재 가중치(beta).
# 부호는 모두 양수 — "심각도(severity)가 높을수록 이탈 확률 ↑". 이렇게 두면
# 학습된 로지스틱 계수의 부호가 직관과 맞게 나온다.
CHURN_BETA = {"pacing": 1.3, "spend": 1.1, "camp": 1.5, "roas": 0.9,
              "opt": 0.6, "contact": 1.4, "tickets": 0.7}


def make_agency(idx, cohort):
    """에이전시 한 곳의 정적 메타데이터. 7개 지표 각각에 '부분적으로 독립적인'
    심각도(_sev, 0~1)를 부여한다 — 공통 위험(base) 절반 + 독립 잡음 절반."""
    vertical = rng.choice(VERTICALS)
    seasonal = rng.random() < 0.14
    base = rng.random() ** 1.6
    sev = {k: min(1.0, max(0.0, 0.55 * base + 0.45 * rng.random())) for k in CHURN_BETA}

    monthly_budget = round((200_000 + rng.random() * 2_200_000) / 10_000) * 10_000
    advertisers = 4 + int(rng.random() * 18)
    days_since_opt = int(3 + rng.random() * 8 + sev["opt"] * 38)
    days_since_contact = int(3 + rng.random() * 8 + sev["contact"] * 50)

    return {
        "agency_id": f"{cohort[0].upper()}{idx:04d}",
        "name": f"{rng.choice(NAME_A)} {rng.choice(NAME_B)}",
        "vertical": vertical,
        "region": rng.choice(REGIONS),
        "owner": rng.choice(OWNERS),
        "advertisers": advertisers,
        "monthly_budget": monthly_budget,
        "seasonal": int(seasonal),
        "seasonal_dip": (18 + round(rng.random() * 10)) if seasonal else 0,
        "seasonal_spend_dip": (16 + round(rng.random() * 8)) if seasonal else 0,
        "last_optimization_date": (REPORT_DATE - datetime.timedelta(days=days_since_opt)).isoformat(),
        "last_contact_date": (REPORT_DATE - datetime.timedelta(days=days_since_contact)).isoformat(),
        "cohort": cohort,
        # 학습 라벨: 지표별 심각도의 가중합으로 이탈 확률 결정. 계절 업종은
        # "가짜 하락"이라 실제 이탈로는 덜 이어지게 살짝 깎는다.
        "churned": _draw_churn(sev, seasonal) if cohort == "train" else "",
        # 아래 _ 필드는 주 단위 로그 생성에만 쓰고 CSV에는 내보내지 않는다.
        "_sev": sev,
        "_seasonal": seasonal,
        "_base_roas": 2 + rng.random() * 2.4,
    }


def _draw_churn(sev, seasonal):
    latent = -1.9 + sum(CHURN_BETA[k] * (sev[k] - 0.5) for k in CHURN_BETA)
    latent += (rng.random() - 0.5) * 0.6
    if seasonal:
        latent -= 0.8
    return int(rng.random() < sigmoid(latent))


def weekly_rows(a):
    """16주 원천 로그. 후반부(ramp)로 갈수록 각 지표가 자기 심각도만큼 꺾인다.
    계절 업종은 최근에 일시적 딥이 끼지만 본질적 이탈은 아니다."""
    sev = a["_sev"]
    wk_budget = a["monthly_budget"] / 4
    base_camp = 16 + a["advertisers"] * 3
    base_roas = a["_base_roas"]
    rows = []
    for i in range(N_WEEKS):
        t = i / (N_WEEKS - 1)
        ramp = 0.0 if t < 0.5 else (t - 0.5) / 0.5
        seasonal_dip = (-0.22 * ramp) if a["_seasonal"] else 0.0

        spend_factor = 1 + (-0.50 * sev["spend"] + 0.05) * ramp + seasonal_dip + (rng.random() - 0.5) * 0.05
        camp_factor = 1 + (-0.45 * sev["camp"]) * ramp + (rng.random() - 0.5) * 0.04
        roas_factor = 1 + (-0.35 * sev["roas"] + 0.04) * ramp + (rng.random() - 0.5) * 0.05
        pacing = max(0.40, 1 + (-0.50 * sev["pacing"]) * ramp + seasonal_dip * 0.8 + (rng.random() - 0.5) * 0.05)

        actual = max(1000, wk_budget * spend_factor)
        planned = actual / pacing
        camp = max(1, round(base_camp * camp_factor))
        roas = max(0.5, base_roas * roas_factor)
        revenue = actual * roas
        tickets = 0 if rng.random() < 0.60 - 0.35 * sev["tickets"] else rng.randint(1, 2 + int(4 * sev["tickets"]))

        week = REPORT_DATE - datetime.timedelta(weeks=(N_WEEKS - 1 - i))
        rows.append({
            "agency_id": a["agency_id"],
            "week_start": week.isoformat(),
            "planned_budget": round(planned),
            "actual_spend": round(actual),
            "active_campaigns": camp,
            "revenue": round(revenue),
            "open_tickets": tickets,
        })
    return rows


def product_rows(a):
    """라이브 코호트의 품목 단위 최근/직전(=한 달 전) 스냅샷.
    하락분은 매출 비중이 가장 큰 라인에 몰아준다 (대시보드 'Where it's slipping')."""
    risk = a["_sev"]["spend"]
    pool = PRODUCT_POOLS.get(a["vertical"], ["Line A", "Line B", "Line C", "Line D"])[:]
    rng.shuffle(pool)
    chosen = pool[: 3 + (0 if rng.random() < 0.5 else 1)]

    shares = [0.5 + rng.random() for _ in chosen]
    ssum = sum(shares)
    shares = [s / ssum for s in shares]
    drag = shares.index(max(shares))

    base_roas = a["_base_roas"]
    monthly = a["monthly_budget"]
    rows = []
    for i, name in enumerate(chosen):
        dev = (rng.random() * 2 - 1) * 0.16
        if i == drag and risk > 0.45:
            dev -= 0.16 + rng.random() * 0.14
        spend_recent = monthly * shares[i]
        spend_prior = spend_recent / (1 + dev) if (1 + dev) else spend_recent
        roas_recent = max(0.5, base_roas * (1 + dev * 0.5))
        roas_prior = max(0.5, base_roas)
        rows.append({
            "agency_id": a["agency_id"],
            "product": name,
            "spend_recent_mo": round(spend_recent),
            "spend_prior_mo": round(spend_prior),
            "roas_recent": round(roas_recent, 2),
            "roas_prior": round(roas_prior, 2),
        })
    return rows


def main():
    agencies, weekly, products = [], [], []

    for i in range(TRAIN_N):
        a = make_agency(i, "train")
        agencies.append(a)
        weekly.extend(weekly_rows(a))

    for i in range(LIVE_N):
        a = make_agency(i, "live")
        agencies.append(a)
        weekly.extend(weekly_rows(a))
        products.extend(product_rows(a))

    agency_cols = ["agency_id", "name", "vertical", "region", "owner", "advertisers",
                   "monthly_budget", "seasonal", "seasonal_dip", "seasonal_spend_dip",
                   "last_optimization_date", "last_contact_date", "cohort", "churned"]
    _write(os.path.join(DATA, "agencies.csv"), agency_cols, agencies)
    _write(os.path.join(DATA, "weekly_metrics.csv"),
           ["agency_id", "week_start", "planned_budget", "actual_spend",
            "active_campaigns", "revenue", "open_tickets"], weekly)
    _write(os.path.join(DATA, "product_lines.csv"),
           ["agency_id", "product", "spend_recent_mo", "spend_prior_mo",
            "roas_recent", "roas_prior"], products)

    print(f"agencies.csv       {len(agencies):>6} rows  (train {TRAIN_N} + live {LIVE_N})")
    print(f"weekly_metrics.csv {len(weekly):>6} rows  ({N_WEEKS} weeks each)")
    print(f"product_lines.csv  {len(products):>6} rows  (live cohort only)")


def _write(path, cols, rows):
    with open(path, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows)


if __name__ == "__main__":
    main()
