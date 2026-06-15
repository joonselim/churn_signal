"""
mappings.py — 제품(브랜드) → 외부 데이터 키 매핑 (fetch_external.py 가 사용)

대시보드의 product 라인은 실제 브랜드라서 외부 데이터의 '조인 키'가 된다.
  trend  : Google Trends 검색어 (브랜드 기준이 노이즈가 적음)
  ticker : 상장 모회사/본사 티커 (없으면 None → 비상장/미상장)
  parent : 주가의 주체(사람이 읽을 이름)

주의: 일부는 모회사 프록시(약한 신호)다. 비상장(Dyson/Fenty/Coin Master)은 ticker=None.
"""

PRODUCT_MAP = {
    # Beauty
    "CeraVe Moisturizer": {"trend": "CeraVe",          "ticker": "LRLCY", "parent": "L'Oréal"},
    "Dior Sauvage":       {"trend": "Dior Sauvage",    "ticker": "LVMUY", "parent": "LVMH"},
    "Fenty Gloss Bomb":   {"trend": "Fenty Beauty",    "ticker": None,    "parent": "Fenty (private / LVMH JV)"},
    "Olaplex No.3":       {"trend": "Olaplex",         "ticker": "OLPX",  "parent": "Olaplex"},
    # Retail
    "Lululemon Align":    {"trend": "Lululemon",       "ticker": "LULU",  "parent": "Lululemon"},
    "Nike Air Force 1":   {"trend": "Nike Air Force 1","ticker": "NKE",   "parent": "Nike"},
    "Dyson V15":          {"trend": "Dyson",           "ticker": None,    "parent": "Dyson (private)"},
    "Ray-Ban Aviator":    {"trend": "Ray-Ban",         "ticker": "ESLOY", "parent": "EssilorLuxottica"},
    # CPG
    "Doritos Nacho":      {"trend": "Doritos",         "ticker": "PEP",   "parent": "PepsiCo"},
    "Coca-Cola Zero":     {"trend": "Coca-Cola Zero",  "ticker": "KO",    "parent": "Coca-Cola"},
    "Tide Pods":          {"trend": "Tide Pods",       "ticker": "PG",    "parent": "Procter & Gamble"},
    "Dove Body Wash":     {"trend": "Dove soap",       "ticker": "UL",    "parent": "Unilever"},
    # Gaming / RMG
    "Candy Crush":        {"trend": "Candy Crush",     "ticker": "MSFT",  "parent": "Microsoft (King)"},
    "Coin Master":        {"trend": "Coin Master",     "ticker": None,    "parent": "Moon Active (private)"},
    "Clash of Clans":     {"trend": "Clash of Clans",  "ticker": "TCEHY", "parent": "Tencent (Supercell)"},
    "DraftKings":         {"trend": "DraftKings",      "ticker": "DKNG",  "parent": "DraftKings"},
    # Entertainment
    "Netflix":            {"trend": "Netflix",         "ticker": "NFLX",  "parent": "Netflix"},
    "Ticketmaster":       {"trend": "Ticketmaster",    "ticker": "LYV",   "parent": "Live Nation"},
    "Spotify Premium":    {"trend": "Spotify",         "ticker": "SPOT",  "parent": "Spotify"},
    "Disney+":            {"trend": "Disney Plus",     "ticker": "DIS",   "parent": "Disney"},
    # Finance
    "Chase Sapphire":     {"trend": "Chase Sapphire",  "ticker": "JPM",   "parent": "JPMorgan Chase"},
    "Robinhood":          {"trend": "Robinhood",       "ticker": "HOOD",  "parent": "Robinhood"},
    "Lemonade":           {"trend": "Lemonade insurance", "ticker": "LMND", "parent": "Lemonade"},
    "SoFi Loans":         {"trend": "SoFi",            "ticker": "SOFI",  "parent": "SoFi"},
}
