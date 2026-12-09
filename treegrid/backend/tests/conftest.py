import os

os.environ["DATABASE_URL"] = "sqlite:///./test_treegrid.db"
os.environ["DEMO_MODE"] = "true"
os.environ["ENV"] = "dev"

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c
    if os.path.exists("test_treegrid.db"):
        os.remove("test_treegrid.db")


def login(client, phone):
    r = client.post("/auth/verify-otp", json={"phone": phone, "otp": "123456"})
    assert r.status_code == 200
    return {"Authorization": "Bearer " + r.json()["access_token"]}
