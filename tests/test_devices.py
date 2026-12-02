import pytest

from tests.conftest import add_devices


def test_list_returns_all_matching_devices_sorted_by_id(client):
    add_devices(client)

    response = client.get("/devices")

    assert response.status_code == 200
    devices = response.json()
    assert isinstance(devices, list)
    assert [device["device_id"] for device in devices] == [
        "device-000",
        "device-001",
        "device-002",
    ]


def test_create_device_generates_id_defaults_online_and_persists(client):
    response = client.post(
        "/devices",
        json={
            "name": "Chennai-Edge-Router",
            "device_type": "router",
            "ip_address": "192.168.80.10",
        },
    )

    assert response.status_code == 201
    created = response.json()
    assert created["device_id"]
    assert created["name"] == "Chennai-Edge-Router"
    assert created["device_type"] == "router"
    assert created["ip_address"] == "192.168.80.10"
    assert created["status"] == "online"
    assert client.get("/devices").json() == [created]


@pytest.mark.parametrize(
    ("name", "device_type", "ip_address"),
    [
        (" ", "router", "192.168.80.11"),
        ("Invalid-type", "access-point", "192.168.80.12"),
        ("Invalid-IP", "switch", "not-an-ip"),
    ],
)
def test_create_device_rejects_invalid_fields(client, name, device_type, ip_address):
    response = client.post(
        "/devices",
        json={"name": name, "device_type": device_type, "ip_address": ip_address},
    )

    assert response.status_code == 422


@pytest.mark.parametrize(
    ("name", "ip_address", "expected_detail"),
    [
        ("Device-0", "192.0.2.10", "name"),
        ("New-Device", "192.0.2.1", "IP address"),
    ],
)
def test_create_device_rejects_duplicate_name_or_ip(
    client, name, ip_address, expected_detail
):
    add_devices(client)

    response = client.post(
        "/devices",
        json={"name": name, "device_type": "router", "ip_address": ip_address},
    )

    assert response.status_code == 409
    assert expected_detail in response.json()["detail"]


def test_filters_and_paginates_devices(client):
    add_devices(client, count=6)

    response = client.get(
        "/devices", params={"status": "online", "device_type": "router", "limit": 1, "offset": 1}
    )

    assert response.status_code == 200
    assert [device["device_id"] for device in response.json()] == ["device-002"]


def test_search_matches_device_name(client):
    add_devices(client)

    response = client.get("/devices", params={"search": "Device-1"})

    assert [device["name"] for device in response.json()] == ["Device-1"]


def test_search_and_filters_can_be_combined_and_return_empty_list(client):
    add_devices(client, count=3)

    matching = client.get(
        "/devices",
        params={
            "search": "192.0.2.3",
            "status": "online",
            "device_type": "router",
        },
    )
    missing = client.get("/devices", params={"search": "NoSuchDevice"})

    assert [device["device_id"] for device in matching.json()] == ["device-002"]
    assert missing.status_code == 200
    assert missing.json() == []


def test_offset_without_limit_uses_default_page_size(client):
    add_devices(client, count=25)

    response = client.get("/devices", params={"offset": 1})

    assert response.status_code == 200
    assert len(response.json()) == 20
    assert response.json()[0]["device_id"] == "device-001"


@pytest.mark.parametrize(
    "params",
    [
        {"limit": 0},
        {"limit": 101},
        {"offset": -1},
    ],
)
def test_invalid_pagination_returns_422(client, params):
    assert client.get("/devices", params=params).status_code == 422


def test_request_id_is_preserved_or_generated(client):
    provided = client.get("/devices", headers={"X-Request-ID": "capstone-check"})
    generated = client.get("/devices")

    assert provided.headers["X-Request-ID"] == "capstone-check"
    assert generated.headers["X-Request-ID"]
