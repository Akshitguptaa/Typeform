"""Test fixtures. Env vars must be set before `app` is imported (db.py reads them at import)."""
import os
import shutil
import tempfile

_TMP = tempfile.mkdtemp(prefix="typeform-tests-")
os.environ["DATA_DIR"] = _TMP
os.environ["SEED_ON_START"] = "0"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.db import UPLOAD_DIR, Base, engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(autouse=True)
def fresh_state():
    """Empty database and upload folder for every test."""
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    for item in UPLOAD_DIR.iterdir():
        item.unlink()
    yield


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c


def pytest_sessionfinish(session, exitstatus):
    shutil.rmtree(_TMP, ignore_errors=True)


@pytest.fixture()
def make_form(client):
    """make_form(questions, publish=True) -> (form_id, public_base_path)."""

    def _make(questions, publish=True, title="Test form"):
        form_id = client.post("/api/forms", json={"title": title}).json()["id"]
        client.put(f"/api/forms/{form_id}/questions", json={"questions": questions})
        slug = None
        if publish:
            slug = client.post(f"/api/forms/{form_id}/publish").json()["slug"]
        return form_id, f"/api/public/forms/{slug}" if slug else None

    return _make


@pytest.fixture()
def submit(client):
    """submit(public_path, answers) -> response object of the submit call (starts a response first)."""

    def _submit(public_path, answers):
        rid = client.post(f"{public_path}/responses").json()["id"]
        return rid, client.post(f"{public_path}/responses/{rid}/submit", json={"answers": answers})

    return _submit
