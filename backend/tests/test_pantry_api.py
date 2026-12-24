import pytest
from fastapi.testclient import TestClient


def pantry_payload(
    *,
    name: str = "Rice",
    expiry_date: str | None = "2030-01-01",
) -> dict[str, object]:
    return {
        "name": name,
        "category": "Grains",
        "quantity": "2.50",
        "unit": "kg",
        "expiry_date": expiry_date,
    }


def test_create_pantry_item_returns_created_batch(client: TestClient) -> None:
    response = client.post("/pantry/items", json=pantry_payload())

    assert response.status_code == 201
    body = response.json()
    assert body["id"] > 0
    assert body["name"] == "Rice"
    assert body["quantity"] == "2.50"
    assert body["expiry_date"] == "2030-01-01"
    assert body["created_at"]
    assert body["updated_at"]


def test_list_allows_separate_batches_with_same_name(client: TestClient) -> None:
    first = client.post("/pantry/items", json=pantry_payload()).json()
    second = client.post(
        "/pantry/items",
        json=pantry_payload(expiry_date="2031-01-01"),
    ).json()

    response = client.get("/pantry/items")

    assert response.status_code == 200
    batches = response.json()
    matching_batches = [batch for batch in batches if batch["name"] == "Rice"]
    assert {batch["id"] for batch in matching_batches} == {first["id"], second["id"]}
    assert [batch["id"] for batch in batches] == sorted(batch["id"] for batch in batches)


def test_list_supports_pagination(client: TestClient) -> None:
    for name in ("Rice", "Beans", "Pasta"):
        client.post("/pantry/items", json=pantry_payload(name=name))

    response = client.get("/pantry/items", params={"skip": 1, "limit": 1})

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["name"] == "Beans"


def test_get_pantry_item_and_missing_item(client: TestClient) -> None:
    created = client.post("/pantry/items", json=pantry_payload()).json()

    response = client.get(f"/pantry/items/{created['id']}")
    missing = client.get("/pantry/items/999999")

    assert response.status_code == 200
    assert response.json()["id"] == created["id"]
    assert missing.status_code == 404


def test_patch_updates_fields_and_clears_expiry_date(client: TestClient) -> None:
    created = client.post("/pantry/items", json=pantry_payload()).json()

    response = client.patch(
        f"/pantry/items/{created['id']}",
        json={"quantity": "3.25", "expiry_date": None},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["quantity"] == "3.25"
    assert body["expiry_date"] is None
    assert body["name"] == "Rice"


def test_patch_missing_item_returns_not_found(client: TestClient) -> None:
    response = client.patch("/pantry/items/999999", json={"name": "Beans"})

    assert response.status_code == 404


@pytest.mark.parametrize("field", ["name", "category", "quantity", "unit"])
def test_patch_rejects_explicit_null_for_required_fields(
    client: TestClient,
    field: str,
) -> None:
    created = client.post("/pantry/items", json=pantry_payload()).json()

    response = client.patch(
        f"/pantry/items/{created['id']}",
        json={field: None},
    )

    assert response.status_code == 422


def test_delete_returns_204_with_empty_body(client: TestClient) -> None:
    created = client.post("/pantry/items", json=pantry_payload()).json()

    response = client.delete(f"/pantry/items/{created['id']}")

    assert response.status_code == 204
    assert response.content == b""
    assert client.get(f"/pantry/items/{created['id']}").status_code == 404


def test_delete_missing_item_returns_not_found(client: TestClient) -> None:
    response = client.delete("/pantry/items/999999")

    assert response.status_code == 404


@pytest.mark.parametrize(
    "payload",
    [
        pantry_payload() | {"quantity": "-1.00"},
        pantry_payload(name="   "),
        pantry_payload() | {"unexpected": "field"},
    ],
    ids=["negative-quantity", "whitespace-name", "unexpected-field"],
)
def test_create_rejects_invalid_payloads(
    client: TestClient,
    payload: dict[str, object],
) -> None:
    assert client.post("/pantry/items", json=payload).status_code == 422


@pytest.mark.parametrize(
    ("path", "params"),
    [
        ("/pantry/items/0", None),
        ("/pantry/items/-1", None),
        ("/pantry/items", {"skip": -1}),
        ("/pantry/items", {"limit": 0}),
        ("/pantry/items", {"limit": 101}),
    ],
    ids=["zero-id", "negative-id", "negative-skip", "zero-limit", "over-limit"],
)
def test_rejects_invalid_ids_and_pagination(
    client: TestClient,
    path: str,
    params: dict[str, int] | None,
) -> None:
    assert client.get(path, params=params).status_code == 422
