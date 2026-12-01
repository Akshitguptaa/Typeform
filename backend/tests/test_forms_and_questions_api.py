"""API tests for form management and the builder's bulk question save."""

TWO_QUESTIONS = [
    {"id": "a", "type": "short_text", "title": "Name", "required": True,
     "logic": {"rules": [{"op": "equals", "value": "x", "goto": "b"}]}},
    {"id": "b", "type": "email", "title": "Email"},
]


def test_crud_and_list_counts(client):
    form = client.post("/api/forms", json={"title": "Hello"}).json()
    assert form["status"] == "draft" and form["slug"] is None
    patched = client.patch(f"/api/forms/{form['id']}", json={"title": "Renamed", "theme": {"font": "Lora"}}).json()
    assert patched["title"] == "Renamed"
    assert patched["theme"]["font"] == "Lora" and patched["theme"]["answer_color"]  # merged over defaults
    listing = client.get("/api/forms").json()
    assert listing[0]["response_count"] == 0 and listing[0]["question_count"] == 0
    assert listing[0]["theme"]["font"] == "Lora"  # list items carry the theme for thumbnails
    assert client.delete(f"/api/forms/{form['id']}").status_code == 204
    assert client.get(f"/api/forms/{form['id']}").status_code == 404


def test_publish_requires_questions_and_keeps_slug(client, make_form):
    empty = client.post("/api/forms", json={}).json()["id"]
    assert client.post(f"/api/forms/{empty}/publish").status_code == 400

    form_id, public = make_form(TWO_QUESTIONS)
    slug = client.get(f"/api/forms/{form_id}").json()["slug"]
    assert client.get(public).status_code == 200
    client.post(f"/api/forms/{form_id}/unpublish")
    assert client.get(public).status_code == 404  # link stops working
    assert client.post(f"/api/forms/{form_id}/publish").json()["slug"] == slug  # but is stable


def test_duplicate_remaps_logic_targets(client, make_form):
    form_id, _ = make_form(TWO_QUESTIONS, publish=False)
    clone = client.post(f"/api/forms/{form_id}/duplicate").json()
    assert clone["status"] == "draft" and clone["title"].endswith("(copy)")
    first, second = clone["questions"]
    assert first["id"] != "a" and second["id"] != "b"
    assert first["logic"]["rules"][0]["goto"] == second["id"]


def test_bulk_save_orders_updates_and_deletes(client, make_form):
    form_id, _ = make_form(TWO_QUESTIONS, publish=False)
    new = [{"type": "number", "title": "Age", "properties": {"min": "1", "max": 10}}, {"id": "b", "type": "email", "title": "Email 2"}]
    saved = client.put(f"/api/forms/{form_id}/questions", json={"questions": new}).json()["questions"]
    assert [q["position"] for q in saved] == [0, 1]
    assert saved[0]["id"] and saved[0]["properties"] == {"placeholder": "", "min": 1, "max": 10}
    assert saved[1]["id"] == "b" and saved[1]["title"] == "Email 2"  # updated in place, 'a' deleted


def test_invalid_logic_is_pruned_not_rejected(client, make_form):
    form_id, _ = make_form(TWO_QUESTIONS, publish=False)
    # Swap order: a's jump to b is now backward, so it is dropped. Unknown targets too.
    reordered = [TWO_QUESTIONS[1], {**TWO_QUESTIONS[0], "logic": {"rules": [
        {"op": "equals", "value": "x", "goto": "b"}, {"op": "equals", "value": "y", "goto": "ghost"}]}}]
    saved = client.put(f"/api/forms/{form_id}/questions", json={"questions": reordered}).json()["questions"]
    assert saved[1]["logic"] == {}


def test_question_id_of_another_form_is_rejected(client, make_form):
    make_form(TWO_QUESTIONS, publish=False)
    other = client.post("/api/forms", json={}).json()["id"]
    r = client.put(f"/api/forms/{other}/questions", json={"questions": [{"id": "a", "type": "email", "title": "x"}]})
    assert r.status_code == 409
