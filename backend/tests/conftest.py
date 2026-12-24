import os
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session, sessionmaker

from config import settings as production_settings
from database import Base, get_db
from main import app


TEST_DATABASE_ENVIRONMENT_VARIABLE = "SMARTPANTRY_TEST_DATABASE_URL"


def _test_database_url() -> str:
    database_url = os.getenv(TEST_DATABASE_ENVIRONMENT_VARIABLE)
    if not database_url:
        pytest.exit(
            f"Set {TEST_DATABASE_ENVIRONMENT_VARIABLE} to a separate PostgreSQL test database.",
            returncode=2,
        )

    parsed_url = make_url(database_url)
    development_url = make_url(production_settings.database_url)
    local_hosts = {"127.0.0.1", "localhost", "::1"}

    if parsed_url.get_backend_name() != "postgresql":
        pytest.exit(
            f"{TEST_DATABASE_ENVIRONMENT_VARIABLE} must use a PostgreSQL URL.",
            returncode=2,
        )
    if parsed_url.host not in local_hosts:
        pytest.exit(
            f"{TEST_DATABASE_ENVIRONMENT_VARIABLE} must target a local PostgreSQL host.",
            returncode=2,
        )
    if parsed_url.database != "smartpantry_test":
        pytest.exit(
            f"{TEST_DATABASE_ENVIRONMENT_VARIABLE} must target exactly smartpantry_test.",
            returncode=2,
        )
    if parsed_url.database == development_url.database or parsed_url.render_as_string(
        hide_password=True
    ) == development_url.render_as_string(hide_password=True):
        pytest.exit(
            f"{TEST_DATABASE_ENVIRONMENT_VARIABLE} must differ from the development database.",
            returncode=2,
        )
    return database_url


@pytest.fixture(scope="session")
def test_engine():
    engine = create_engine(_test_database_url(), pool_pre_ping=True)
    try:
        with engine.connect() as connection:
            connection.exec_driver_sql("SELECT 1")
        yield engine
    finally:
        engine.dispose()


@pytest.fixture()
def db_session(test_engine) -> Generator[Session, None, None]:
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    testing_session_local = sessionmaker(
        bind=test_engine,
        autoflush=False,
        expire_on_commit=False,
    )
    db = testing_session_local()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=test_engine)


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient, None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        yield db_session

    previous_overrides = app.dependency_overrides.copy()
    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()
        app.dependency_overrides.update(previous_overrides)
