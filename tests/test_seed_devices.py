from sqlalchemy import select

from app.models import Device
from scripts.seed_devices import DEMO_DEVICES, seed_devices
from tests.conftest import add_devices


def test_seed_is_idempotent_and_preserves_existing_device(client):
    add_devices(client, count=1)
    dependency = client.app.dependency_overrides
    from app.database import get_db

    generator = dependency[get_db]()
    session = next(generator)
    try:
        inserted, skipped = seed_devices(session)
        assert (inserted, skipped) == (len(DEMO_DEVICES), 0)

        inserted_again, skipped_again = seed_devices(session)
        assert (inserted_again, skipped_again) == (0, len(DEMO_DEVICES))
        assert session.scalar(
            select(Device.name).where(Device.device_id == "device-000")
        ) == "Device-0"
        assert session.query(Device).count() == len(DEMO_DEVICES) + 1
    finally:
        generator.close()
