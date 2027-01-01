import os
import tempfile

# Must be set before the app is imported. Values here win over .env.
folder = tempfile.mkdtemp(prefix="smarthome-test-")
os.environ["DATABASE_URL"] = f"sqlite:///{folder}/test.db"
os.environ["SECRET_KEY"] = "test-secret-" * 4

import pytest
from fastapi.testclient import TestClient

from app.config.database import Base, engine
from app.main import app

USER = {"username": "tester", "email": "tester@example.com", "password": "password123"}


@pytest.fixture
def client():
    """Without a login, on an empty database."""
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    return TestClient(app)


@pytest.fixture
def user(client):
    assert client.post("/api/auth/register", json=USER).status_code == 201
    token = client.post("/api/auth/login", data={
        "username": USER["email"], "password": USER["password"]
    }).json()["access_token"]
    return TestClient(app, headers={"Authorization": f"Bearer {token}"})
