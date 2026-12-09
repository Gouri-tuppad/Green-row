from app.services.layout import generate_layout

# about 100 m x 100 m square near Malavalli (WGS84 lon/lat)
SQ = {"type": "Polygon", "coordinates": [[[77.0600, 12.3850], [77.06092, 12.3850],
                                          [77.06092, 12.38410], [77.0600, 12.38410], [77.0600, 12.3850]]]}


def test_square_plot_counts():
    r = generate_layout(SQ, 10, 10, 0)
    assert 60 <= r["trees"] <= 130          # roughly 100 m x 100 m at 10 m spacing
    assert r["rows"] >= 8


def test_margin_reduces_trees():
    assert generate_layout(SQ, 10, 10, 10)["trees"] < generate_layout(SQ, 10, 10, 0)["trees"]


def test_triangular_fits_more_than_square():
    sq = generate_layout(SQ, 7.5, 7.5, 3.75)["trees"]
    tri = generate_layout(SQ, 7.5, 7.5, 3.75, pattern="triangular")["trees"]
    assert tri > sq


def test_huge_margin_gives_zero():
    assert generate_layout(SQ, 10, 10, 80)["trees"] == 0
