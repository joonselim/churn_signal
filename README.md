# Churn Radar

광고 에이전시 **이탈 조기경보(early-warning)** 대시보드 — 예산이 공식적으로 빠지기 *전에* 위험을 잡아낸다.
7개 선행 신호를 가중 블렌딩해 리스크 점수/티어를 내고, "왜 지금 중요한지"를 결론부터 보여준다.

## 구성

| 경로 | 설명 |
|------|------|
| `index.html`, `css/`, `js/` | 바닐라 JS 대시보드 (state → data → scoring → view → render) |
| `data_pipeline/` | 원천 CSV → pandas 학습 → 대시보드 JSON 파이프라인 |
| `data_pipeline/churn_pipeline.ipynb` | 파이프라인 전 과정 Jupyter 노트북 |

## 실행

```bash
# 대시보드 (정적 서버)
python3 -m http.server 8765
# → http://localhost:8765

# 데이터 파이프라인
cd data_pipeline
pip install -r requirements.txt
python3 generate_data.py     # 원천 더미 데이터 (CSV)
python3 train.py             # 학습 → output/agencies.json
python3 fetch_external.py    # (선택) 외부 실데이터 캐시 → output/external.json
```

## 특징

- **리스크 점수 = 학습된 모델.** 로지스틱 회귀로 7개 지표의 가중치를 학습 (`data_pipeline/`).
- **외부 실데이터.** Google Trends(pytrends) + 주가(yfinance)를 제품(브랜드)명으로 조인,
  churn 점수와 **독립된** 시장 컨텍스트로 상세 패널에 표시. 비공식 API라 사전 캐시.
- **Data pipeline 뷰어.** 대시보드 우상단 버튼 → 파이썬 코드/노트북 바로 열람.

자세한 내용은 [`data_pipeline/README.md`](data_pipeline/README.md) 참고.
