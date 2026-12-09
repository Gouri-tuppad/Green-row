from .conftest import login

Q = dict(district="Mandya", taluk="Malavalli", village="Halli", survey_no="42", hissa_no="1")


def test_health(client):
    assert client.get("/health").json() == {"status": "ok"}


def test_requires_login(client):
    assert client.get("/parcels/mine").status_code in (401, 403)


def test_farmer_flow(client):
    h = login(client, "9111111111")
    assert client.get("/parcels/lookup", params=Q, headers=h).status_code == 404   # not linked yet
    p = client.post("/parcels/link", params=Q, headers=h).json()
    assert p["extent"]["remaining"] == {"acres": 11, "guntas": 10, "cents": 1125.0}
    assert p["revenue"]["total"] == 556.88
    assert client.get("/parcels/lookup", params=Q, headers=h).status_code == 200
    plan = client.post("/plans/preview", json={"parcel_id": p["id"], "tree": "Coconut"}, headers=h).json()
    assert 700 <= plan["layout"]["trees"] <= 900
    assert plan["cost"]["total"] > 0 and plan["drip"]["emitters"] > 0
    saved = client.post("/plans", json={"parcel_id": p["id"], "tree": "Mango"}, headers=h)
    assert saved.status_code == 201
    crop = client.post("/crops", json={"parcel_id": p["id"], "season": "Kharif 2026", "crop": "Ragi"}, headers=h)
    assert crop.status_code == 201
    assert len(client.get("/crops", params={"parcel_id": p["id"]}, headers=h).json()) == 1
    assert client.get(f"/parcels/{p['id']}/rtc", params={"name": "Owner A"}, headers=h).json()[0]["name"] == "Sample Owner A"


def test_other_farmer_cannot_see(client):
    h1, h2 = login(client, "9222222222"), login(client, "9333333333")
    p = client.post("/parcels/link", params=Q, headers=h1).json()
    assert client.get(f"/parcels/{p['id']}", headers=h2).status_code == 404


def test_ingest_requires_officer_and_validates(client):
    farmer = login(client, "9444444444")
    assert client.post("/ingest/parcels", json=[], headers=farmer).status_code == 403
    officer = login(client, "9000000001")
    r = client.post("/ingest/parcels", json=[{"district": "Mandya"}], headers=officer).json()
    assert r["rejected"] == 1 and r["created"] == 0
