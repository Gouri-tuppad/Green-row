from .conftest import login

Q = dict(district="Mandya", taluk="Malavalli", village="Halli", survey_no="42", hissa_no="1")


def test_extras_drip_and_overrides(client):
    h = login(client, "9555555555")
    p = client.post("/parcels/link", params=Q, headers=h).json()
    assert client.get("/extras/lri", params={"parcel_id": p["id"]}, headers=h).json()["capability"] == "Class II"
    assert client.get("/extras/kisan", params={"parcel_id": p["id"]}, headers=h).json()["mandi"]
    body = {"parcel_id": p["id"], "tree": "Coconut", "include_points": True, "rates": {"sapling": 200}}
    r = client.post("/plans/preview", json=body, headers=h).json()
    assert r["cost"]["rates"]["sapling"] == 200
    assert r["layout"]["drip_lines"] and len(r["layout"]["points"]) == r["layout"]["trees"]
    assert len(client.get("/plans/trees", headers=h).json()["Coconut"]["months"]) == 12
    assert client.get("/extras/lri", params={"parcel_id": 9999}, headers=h).status_code == 404
