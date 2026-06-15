"""
mappings.py — product (brand) → external-data key mapping (used by fetch_external.py)

The dashboard's product lines are real brands, so they serve as the join key for
external data.
  trend  : Google Trends search term (brand-level is less noisy)
  ticker : listed parent/holding-company ticker (None → private/unlisted)
  parent : the stock's subject (human-readable name)

Note: some are parent-company proxies (a weak signal). Private names
(Dyson/Fenty/Coin Master) have ticker=None.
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
