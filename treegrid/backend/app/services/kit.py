"""Plan kit: tree presets, cost estimate, drip planning, intercrops, planting schedule.
All rates are sample defaults; callers can override them. Confirm with KVK / horticulture officer."""
import datetime as dt

MONSOON = [1, 1, 0, 0, 1, 2, 2, 2, 2, 1, 1, 1]   # 2 best, 1 possible, 0 avoid (indicative)
MONSOON2 = [1, 0, 0, 0, 1, 2, 2, 2, 2, 1, 0, 0]
TREES = {  # spacing in row (m), between rows (m), sapling Rs, litres/tree/day, pit m3
    "Coconut": dict(sx=7.5, sy=7.5, sapling=120, lpd=40, pit=1.0, months=MONSOON),
    "Mango": dict(sx=10, sy=10, sapling=150, lpd=20, pit=1.0, months=MONSOON2),
    "Sapota": dict(sx=8, sy=8, sapling=100, lpd=20, pit=1.0, months=MONSOON2),
    "Guava": dict(sx=6, sy=6, sapling=50, lpd=15, pit=0.5, months=MONSOON2),
    "Arecanut": dict(sx=2.7, sy=2.7, sapling=40, lpd=10, pit=0.5, months=MONSOON2),
    "Banana": dict(sx=1.8, sy=1.8, sapling=25, lpd=5, pit=0.2, months=MONSOON),
    "Teak": dict(sx=3, sy=3, sapling=30, lpd=3, pit=0.2, months=MONSOON2),
}
INTERCROPS = {
    "Coconut": ["Banana (years 1-3)", "Turmeric / ginger (years 1-4)", "Elephant foot yam", "Vegetables, legumes, fodder grass", "Pepper on trunks once established"],
    "Mango": ["Cowpea / groundnut / horse gram (years 1-5)", "Vegetables (years 1-4)", "Pineapple"],
    "Arecanut": ["Banana (shade)", "Pepper", "Cocoa in shaded gardens"],
    "Sapota": ["Legumes", "Vegetables"], "Guava": ["Legumes", "Vegetables"],
    "Teak": ["Ragi / legumes / groundnut (years 1-2)"], "Banana": [],
}
TASKS = [(-30, "Dig pits and let them weather"), (-7, "Fill pits with topsoil and compost"),
         (0, "Plant saplings"), (3, "First irrigation, then as needed"), (90, "First manuring"),
         (180, "Weeding and mulching"), (365, "Gap filling: replace dead saplings")]


def preset(tree: str) -> dict:
    return TREES.get(tree, TREES["Coconut"])


def cost_estimate(layout: dict, tree: str, **rates) -> dict:
    p = preset(tree)
    allowed = {"sapling", "pit", "manure", "labour", "drip"}
    r = {"sapling": p["sapling"], "pit": 100 * p["pit"], "manure": 60 * p["pit"],
         "labour": 20, "drip": 150, **{k: v for k, v in rates.items() if k in allowed and v >= 0}}
    n, order = layout["trees"], layout["saplings_to_order"]
    items = {"saplings": order * r["sapling"], "pit_digging": n * r["pit"], "manure": n * r["manure"],
             "planting_labour": n * r["labour"], "drip_system": n * r["drip"]}
    total = sum(items.values())
    return {"rates": r, "items": items, "total": round(total), "per_acre": round(total / layout["area_acres"]),
            "order_sheet": {"tree": tree, "trees_planned": n, "gap_fill": layout["gap_fill"],
                            "order_quantity": order, "pit_size_m3": p["pit"]}}


def drip_plan(layout: dict, tree: str, emitters_per_tree: int = 2, litres_per_tree_day: float | None = None) -> dict:
    lpd = litres_per_tree_day if litres_per_tree_day is not None else preset(tree)["lpd"]
    m3 = layout["trees"] * lpd / 1000
    return {"lateral_m": layout["lateral_m"], "main_line_m": layout["main_line_m"],
            "emitters": layout["trees"] * emitters_per_tree, "water_m3_per_day": round(m3, 1),
            "water_m3_per_acre_day": round(m3 / layout["area_acres"], 2)}


def intercropping(tree: str, row_gap: float, acres: float) -> dict:
    strip = max(0.0, row_gap - 3.0)   # keep 1.5 m clear each side of a row
    return {"free_strip_m": round(strip, 1), "approx_acres": round(acres * strip / row_gap, 1),
            "options": INTERCROPS.get(tree, [])}


def schedule(planting_date: dt.date, today: dt.date | None = None) -> list[dict]:
    today = today or dt.date.today()
    out = []
    for days, task in TASKS:
        d = planting_date + dt.timedelta(days=days)
        out.append({"task": task, "date": d.isoformat(), "days_from_today": (d - today).days})
    return out
