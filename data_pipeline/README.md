# Churn Radar — 데이터 파이프라인

대시보드(`../index.html`)가 화면에 쓰는 리스크 지표의 **원천 데이터 + 학습 코드**.
지금 대시보드는 `js/data.js`의 시드 난수로 데이터를 즉석에서 만들지만, 여기서는
실제 운영처럼 **CSV(엑셀) → pandas 피처 엔지니어링 → 모델 학습 → JSON 출력** 으로
같은 모양의 데이터를 만들어 낸다.

```
raw CSV (data/)  ──►  pandas 피처 엔지니어링  ──►  로지스틱 회귀 학습  ──►  output/agencies.json
weekly_metrics            7개 리스크 지표              가중치 = 학습된 계수         (대시보드가 먹는 형태)
agencies / product_lines  (recent 4주 vs prior 4주)    점수 = 정규화 × 가중합
```

## 실행

```bash
cd data_pipeline
pip install -r requirements.txt
python3 generate_data.py     # data/*.csv 더미 원천 데이터 생성
python3 train.py             # 학습 → output/agencies.json
python3 fetch_external.py    # (선택) 외부 실데이터 캐시 → output/external.json
```

## 파일

| 파일 | 설명 |
|------|------|
| `generate_data.py` | 원천 더미 데이터 생성기 (시드 고정 → 재현 가능) |
| `train.py` | 피처 엔지니어링 + 모델 학습 + 스코어링 + JSON 출력 |
| `fetch_external.py` | **외부 실데이터** 수집·캐시 (Google Trends + 주가) |
| `mappings.py` | 제품(브랜드) → 검색어 / 모회사 티커 매핑 |
| `data/agencies.csv` | 에이전시 마스터 — 메타 + 이벤트 날짜 + 학습용 `churned` 라벨 |
| `data/weekly_metrics.csv` | 주 단위 원천 로그 (16주 × 에이전시): 예산/집행액/캠페인수/매출/티켓 |
| `data/product_lines.csv` | 품목 단위 최근/직전 스냅샷 (라이브 코호트) |
| `external/trends.csv`, `external/stocks.csv` | 외부 API 원천 캐시 |
| `output/agencies.json` | 대시보드가 그대로 쓸 수 있는 점수화 결과 |
| `output/external.json` | 제품별 외부 시장 컨텍스트 (대시보드 패널에서 사용) |
| `output/model_weights.json` | 학습된 지표 가중치 + ROC AUC |
| `output/scored_agencies.csv` | 점검용 평면 결과표 |

## 외부 실데이터 (Google Trends + 주가)

> "외부 데이터를 끌어와 붙일 수 있다"를 보여주는 부분. churn 점수와는 **독립된**
> 외부 시장 컨텍스트로만 표시한다 (옵션 2 — 정직한 프레이밍).

- **조인 키 = 실제 제품명.** 에이전시는 가상이라 조회 불가 → 제품(브랜드) 레벨로 붙인다.
- **Google Trends (pytrends)** — 브랜드 검색 관심도 (주 단위, 0~100 자기정규화).
- **주가 (yfinance)** — 상장 모회사 주봉 종가. 주가↓ = 마케팅 예산 삭감 선행 가능성.
  비상장(Dyson/Fenty/Coin Master)은 `ticker=None` 으로 graceful 처리.
- **비공식 API라 미리 캐시.** `fetch_external.py` 를 **로컬에서 1회** 돌려 캐시를 만들고,
  데모/면접에서는 라이브 호출 0 — 대시보드는 `output/external.json` 만 읽는다.
- 대시보드: 상세 패널의 "External market context" 섹션에서 제품별 검색 트렌드 +
  모회사 주가 스파크라인으로 렌더 (`js/events.js: loadExternal`, `js/render.js`).

## 코호트(cohort)

- `train` — 과거에 이탈 여부(`churned`)가 확정된 400곳 → **모델 학습용**
- `live` — 지금 대시보드에 떠야 하는 24곳 (라벨 없음) → **점수 예측 대상**

## 7개 리스크 지표가 원천에서 만들어지는 방식

대시보드 화면의 `signals`는 전부 주 단위 원천 로그에서 **최근 4주 vs 직전 4주**를
비교해 만든 가공값이다 (`train.py: build_features`).

| 지표 (signal) | 원천 컬럼 | 계산 |
|---|---|---|
| `pacingDelta` | `actual_spend / planned_budget` | 페이싱 비율의 최근4주 평균 vs 직전4주 평균 변화율 |
| `spendTrendMoM` | `actual_spend` | 최근4주 합 vs 직전4주 합 변화율 |
| `campaignCountDelta` | `active_campaigns` | 최근4주 평균 vs 직전4주 평균 변화율 |
| `roasDelta` | `revenue / actual_spend` | ROAS 최근4주 평균 vs 직전4주 평균 변화율 |
| `daysSinceOptimization` | `last_optimization_date` | 기준일(2026-06-15)과의 경과일 |
| `daysSinceContact` | `last_contact_date` | 기준일과의 경과일 |
| `openTickets` | `open_tickets` | 최신 주 스냅샷 |

## 점수(score)는 어떻게 "학습"되나

1. `train` 코호트의 7개 지표로 **로지스틱 회귀**를 학습해 이탈 확률을 예측한다
   (`StandardScaler → LogisticRegression`, 5-fold ROC AUC ≈ 0.77).
2. 표준화 공간의 계수 절대값을 정규화 → **지표별 가중치**로 쓴다.
   (대시보드 `scoring.js`의 수기 가중치 `W`를 이 학습된 값으로 대체)
3. 점수는 대시보드와 **똑같은 공식**으로 낸다: 각 지표를 0~100 위험도로 정규화
   (`normSignals`, 방향/부호는 도메인 지식으로 고정) → 학습된 가중치로 가중합.
   → 0~100 점수가 자연스럽게 티어 밴드(30/55/75)에 퍼진다.
4. 모델의 원확률은 `churnProb`로 함께 남겨 검증/참고용으로 쓴다.

## 대시보드에 연결하려면 (선택)

`output/agencies.json`은 `js/data.js`의 `buildAgencies()` 반환값과 같은 스키마다
(`signals`, `prevSignals`, `history`, `products` + 학습된 `score`/`tier`/`churnProb`).
연결하는 가장 간단한 방법:

```js
// events.js 의 init() 을 비동기로 바꿔 JSON 을 불러오기
async init() {
  const res = await fetch('data_pipeline/output/agencies.json');
  this.state.agencies = await res.json();   // buildAgencies() 대신
  this.render();
}
```

> 주의: 현재 `view.js`는 `signals`로 점수를 **다시 계산**한다. 학습된 점수를 그대로
> 쓰려면 `derive()`가 JSON의 `score`/`tier`를 쓰도록 바꾸거나, `scoring.js`의 `W`를
> `output/model_weights.json`의 가중치로 교체하면 된다. (원하면 이 연결까지 해줄 수 있음)
