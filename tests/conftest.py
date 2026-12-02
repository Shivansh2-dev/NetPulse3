import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

import app.main as main_module
from app.database import Base, get_db


@pytest.fixture
def client(tmp_path, monkeypatch):
    database_path = tmp_path / "test.db"
    test_engine = create_engine(
        f"sqlite:///{database_path}", connect_args={"check_same_thread": False}
    )
    testing_sessions = sessionmaker(
        bind=test_engine, autoflush=False, expire_on_commit=False
    )
    Base.metadata.create_all(bind=test_engine)
    monkeypatch.setattr(main_module, "engine", test_engine)

    def override_get_db():
        with testing_sessions() as session:
            yield session

    main_module.app.dependency_overrides[get_db] = override_get_db
    with TestClient(main_module.app) as test_client:
        yield test_client

    main_module.app.dependency_overrides.clear()
    test_engine.dispose()


def add_devices(client, count=3):
    from app.database import get_db
    from app.models import Device

    dependency = client.app.dependency_overrides[get_db]
    generator = dependency()
    session = next(generator)
    try:
        for index in range(count):
            session.add(
                Device(
                    device_id=f"device-{index:03d}",
                    name=f"Device-{index}",
                    device_type="router" if index % 2 == 0 else "switch",
                    ip_address=f"192.0.2.{index + 1}",
                    status="online" if index % 2 == 0 else "offline",
                )
            )
        session.commit()
    finally:
        generator.close()
