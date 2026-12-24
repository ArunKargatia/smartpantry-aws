# SmartPantry Agent Instructions

## Project purpose

SmartPantry is a grocery inventory, pantry management, shopping, and household-expense application. It is intended to become a three-tier application with a React frontend, a FastAPI backend, and a PostgreSQL database, with eventual deployment on AWS. The project is also a learning project for backend development, cloud architecture, and cloud security.

The developer has prior Java and Spring Boot experience and is relatively new to Python backend development. Explain important implementation decisions in beginner-friendly language and use Spring Boot comparisons when they clarify a Python or FastAPI concept.

## Current repository state

- `backend/` contains the FastAPI application, settings, database session setup, persistence model, schemas, CRUD operations, routers, and tests.
- `backend/database.py` defines the SQLAlchemy engine, `SessionLocal`, `Base(DeclarativeBase)`, and the FastAPI `get_db` dependency.
- `backend/config.py` uses `pydantic-settings` and loads a `DATABASE_URL` value from `.env`.
- `backend/main.py` exposes `/`, `/health`, `/health/db`, and registers the PantryItem router.
- `backend/models.py` defines the SQLAlchemy 2.x `PantryItem` model for the `pantry_items` table.
- `backend/schemas.py` defines Pydantic 2 request, update, and response schemas.
- `backend/crud.py` defines synchronous PantryItem CRUD operations with transaction rollback handling.
- `backend/routers/pantry.py` defines the PantryItem REST API under `/pantry/items`.
- `frontend/`, `docs/`, and `scripts/` do not currently contain implementation files. `infrastructure/terraform/` exists but has no Terraform implementation yet.
- `docker-compose.yml` currently provisions only PostgreSQL and maps it to `127.0.0.1:5433`.
- `backend/alembic.ini` and `backend/alembic/env.py` configure Alembic using the application settings and `Base.metadata`.
- `backend/alembic/versions/7b54f6787b8a_create_pantry_items_table.py` creates the initial PantryItem schema.
- `backend/tests/` contains API integration tests using an isolated PostgreSQL database named `smartpantry_test`.

Treat this state as the source of truth. Do not assume that planned README items have already been implemented.

## General development rules

- Implement only the explicitly requested feature or change.
- Prefer clean, modular, maintainable code with the smallest design that solves the problem.
- Preserve existing working behavior and avoid unrelated refactors.
- Avoid unnecessary abstractions, speculative features, and overengineering.
- Never hardcode, commit, log, or expose credentials, tokens, connection strings, or other secrets.
- Use environment variables and the existing settings mechanism for sensitive configuration.
- Do not commit, push, release, or deploy unless explicitly asked.
- Ask for confirmation before introducing a new dependency, making a major architectural change, or performing a destructive database operation.

## Backend conventions

- Use modern SQLAlchemy 2.x APIs and typing conventions. Keep the existing `DeclarativeBase` pattern in `backend/database.py` unless a requested change requires otherwise.
- Use Pydantic 2 and `pydantic-settings` conventions for request/response schemas and configuration.
- Keep FastAPI routers, dependencies, schemas, persistence models, and CRUD/service logic separated when those concerns grow; do not create layers solely for their own sake.
- Use the existing database dependency pattern for request-scoped sessions and ensure sessions are closed on every path.
- Keep database access parameterized and explicit. Do not build SQL by interpolating user input.
- Use Alembic for schema changes once migrations are set up. Do not modify a live or shared schema manually as a substitute for a migration.
- Treat database drops, truncations, destructive migrations, and data rewrites as confirmation-required operations.
- Keep imports and run instructions consistent with the project’s current module layout. The current backend files use top-level imports and are expected to be run from `backend/` unless the layout is intentionally changed.

## Frontend and infrastructure conventions

- Follow the existing React/TypeScript conventions once frontend code is introduced; do not add a frontend framework or state-management library without an explicit need and approval.
- Keep API contracts explicit between React and FastAPI.
- Treat AWS, Terraform, container, CI/CD, networking, IAM, and security changes as planned work unless explicitly requested.
- For AWS work, follow least privilege, keep secrets out of source and Terraform state where possible, and explain security trade-offs.

## Validation and reporting

- Validate every code change with the most relevant available checks and report the actual commands and results. Do not claim tests passed without running them.
- Add focused tests with new behavior when a test framework and appropriate test location exist. At present, no tracked test suite exists, so first establish the smallest appropriate test structure if tests are explicitly requested.
- For backend changes, at minimum check imports/startup and exercise affected endpoints or tests when the local PostgreSQL service and environment are available.
- If validation cannot run, state the exact blocker and distinguish it from a test failure.
- Before finishing, inspect the diff and confirm that only files relevant to the request changed.

## Dependency and migration policy

- Ask before adding or upgrading dependencies. Keep dependency changes minimal and pinned consistently with the existing `backend/requirements.txt` approach.
- Ask before creating a migration that changes or removes existing data, and describe the upgrade and rollback implications.
- Do not run `git commit`, `git push`, deployment commands, or destructive database commands without explicit approval.

## Configuration and secrets

- `.env` files are ignored by Git and must remain local. Never copy their values into source, documentation, tests, logs, or chat output.
- Use safe example files such as `.env.example` with placeholder values when examples are needed.
- Avoid printing complete environment files during inspection or diagnostics; report variable names and redact values.
