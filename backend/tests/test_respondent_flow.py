"""Respondent lifecycle: partial saves, logic-aware submit, uploads, results and CSV."""
import os

from app.db import UPLOAD_DIR

BRANCHING = [
    {"id": "q1", "type": "yes_no", "title": "Like it?", "required": True,
     "logic": {"rules": [{"op": "equals", "value": "no", "goto": "q3"}]}},
    {"id": "q2", "type": "short_text", "title": "Why?", "required": True},
    {"id": "q3", "type": "email", "title": "Email", "required": True},
]


def test_partial_then_submit_follows_logic(client, make_form):
    form_id, public = make_form(BRANCHING)
    rid = client.post(f"{public}/responses").json()["id"]

    assert client.patch(f"{public}/responses/{rid}", json={"answers": {"q1": False}, "last_question_id": "q1"}).status_code == 200
    bad = client.patch(f"{public}/responses/{rid}", json={"answers": {"q3": "nope"}})
    assert bad.status_code == 422 and "q3" in bad.json()["detail"]["errors"]

    # Answering "No" skips q2, so only q3 is required; a stale q2 answer is discarded.
    missing = client.post(f"{public}/responses/{rid}/submit", json={"answers": {"q2": "stale"}})
    assert missing.status_code == 422 and set(missing.json()["detail"]["errors"]) == {"q3"}
    ok = client.post(f"{public}/responses/{rid}/submit", json={"answers": {"q3": "a@b.co"}})
    assert ok.status_code == 200

    stored = client.get(f"/api/forms/{form_id}/responses/{rid}").json()
    assert stored["status"] == "completed" and stored["answers"] == {"q1": False, "q3": "a@b.co"}
    assert client.patch(f"{public}/responses/{rid}", json={"answers": {}}).status_code == 409  # locked after submit


def test_unknown_question_ids_are_ignored(client, make_form, submit):
    form_id, public = make_form(BRANCHING)
    rid, r = submit(public, {"q1": True, "q2": "ok", "q3": "a@b.co", "ghost": "x"})
    assert r.status_code == 200
    assert "ghost" not in client.get(f"/api/forms/{form_id}/responses/{rid}").json()["answers"]


def test_summary_completion_rate_and_dropoff(client, make_form, submit):
    form_id, public = make_form(BRANCHING)
    submit(public, {"q1": True, "q2": "ok", "q3": "a@b.co"})
    rid = client.post(f"{public}/responses").json()["id"]
    client.patch(f"{public}/responses/{rid}", json={"answers": {"q1": True}, "last_question_id": "q2"})
    client.post(f"{public}/responses")  # started, no progress -> counts against the first question

    s = client.get(f"/api/forms/{form_id}/summary").json()
    assert (s["total_responses"], s["completed"], s["partial"]) == (3, 1, 2)
    assert s["completion_rate"] == round(1 / 3, 4)
    drops = {q["id"]: q["dropped_here"] for q in s["questions"]}
    assert drops == {"q1": 1, "q2": 1, "q3": 0}
    yes_no = next(q for q in s["questions"] if q["id"] == "q1")
    assert yes_no["yes"] == 2 and yes_no["no"] == 0

    listing = client.get(f"/api/forms/{form_id}/responses?status=partial").json()
    assert listing["total"] == 2


def test_file_upload_limits_ownership_and_cleanup(client, make_form, submit):
    form_id, public = make_form([
        {"id": "f1", "type": "file_upload", "title": "CV", "required": True,
         "properties": {"max_size_mb": 0.1, "allowed_extensions": ["pdf"]}},
        {"id": "f2", "type": "file_upload", "title": "Other"},
    ])

    def upload(question, name, data):
        return client.post(f"{public}/uploads", data={"question_id": question}, files={"file": (name, data, "application/pdf")})

    assert upload("f1", "big.pdf", b"x" * 200_000).status_code == 413
    assert upload("f1", "evil.exe", b"x").status_code == 415
    assert upload("f1", "empty.pdf", b"").status_code == 400
    assert os.listdir(UPLOAD_DIR) == []  # rejected files leave nothing behind

    good = upload("f1", "../../cv.pdf", b"%PDF hello").json()
    assert good["name"] == "cv.pdf"  # path stripped
    other = upload("f2", "x.pdf", b"1").json()

    _, wrong = submit(public, {"f1": {"id": other["id"]}})  # another question's upload
    assert wrong.status_code == 422
    rid, ok = submit(public, {"f1": {"id": good["id"]}})
    assert ok.status_code == 200

    download = client.get(good["url"])
    assert download.content == b"%PDF hello"
    assert download.headers["content-disposition"].startswith("attachment")
    assert download.headers["x-content-type-options"] == "nosniff"

    assert client.delete(f"/api/forms/{form_id}/responses/{rid}").status_code == 204
    assert client.get(good["url"]).status_code == 404  # file removed with the response


def test_csv_export_escapes_formulas(client, make_form, submit):
    form_id, public = make_form([
        {"id": "a", "type": "short_text", "title": "Name"},
        {"id": "b", "type": "multiple_choice", "title": "Pick", "properties": {"choices": ["x", "y"], "allow_multiple": True}},
        {"id": "c", "type": "yes_no", "title": "Ok"},
    ])
    submit(public, {"a": '=HYPERLINK("http://evil")', "b": ["x", "y"], "c": False})
    r = client.get(f"/api/forms/{form_id}/responses.csv")
    assert r.status_code == 200 and r.headers["content-type"].startswith("text/csv")
    lines = r.content.decode("utf-8-sig").strip().splitlines()
    assert lines[0].endswith("Name,Pick,Ok")
    assert "'=HYPERLINK" in lines[1] and "x; y" in lines[1] and lines[1].endswith(",No")
