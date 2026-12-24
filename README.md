# SmartPantry

A cloud-native three-tier web application for managing grocery shopping, pantry inventory and household expenses.

## Project Objective

Build and deploy a full-stack application on AWS while implementing practical cloud infrastructure, containerisation, CI/CD, infrastructure as code and security practices.

## Technology Stack

- **Frontend:** React, TypeScript, Tailwind CSS
- **Backend:** Python, FastAPI, SQLAlchemy
- **Database:** PostgreSQL
- **Cloud (planned):** AWS EC2, S3, CloudFront, RDS, ECR, VPC, CloudWatch
- **DevOps (planned):** Terraform, Jenkins, Nginx
- **Containerisation:** Docker, Docker Compose

## Current Progress

- [x] Project initialisation
- [x] FastAPI backend setup
- [x] PostgreSQL container setup
- [x] Database connectivity
- [x] Application and database health endpoints
- [x] PantryItem database model and Alembic migration
- [x] Pantry inventory REST API
- [x] Automated PantryItem API integration tests
- [ ] Authentication
- [ ] React frontend
- [ ] Application containerisation
- [ ] AWS infrastructure and deployment
- [ ] Infrastructure as code
- [ ] CI/CD pipeline
- [ ] Monitoring and security

## Project Status

Under active development.

## Backend setup

### Prerequisites

- Python with the project virtual environment available at `backend/.venv`.
- Docker Desktop for the local PostgreSQL service.

Install the pinned backend dependencies from the repository root:

```powershell
cd backend
& .venv\Scripts\python.exe -m pip install -r requirements.txt
```

Create a local `backend/.env` file with a `DATABASE_URL` for the development
database. Keep the file local; it is excluded from Git and must never contain
credentials committed to the repository.

Start PostgreSQL from the repository root:

```powershell
docker compose up -d postgres
```

### Database migrations

Run Alembic from the `backend` directory so the existing top-level module
imports resolve correctly:

```powershell
cd backend
& .venv\Scripts\alembic.exe upgrade head
& .venv\Scripts\alembic.exe check
```

The initial PantryItem migration creates the `pantry_items` table. Review
generated migrations before applying them. Do not run destructive database
operations without approval.

### Start the API

From `backend/`, start the synchronous FastAPI application with:

```powershell
& .venv\Scripts\python.exe -m uvicorn main:app --reload
```

The API exposes `/`, `/health`, `/health/db`, and the PantryItem endpoints
under `/pantry/items`. Interactive API documentation is available at
`http://127.0.0.1:8000/docs` while the server is running.

### Run tests

Tests require a separate local PostgreSQL database named exactly
`smartpantry_test`; never point the test URL at the development database.
Set the URL in the current shell without committing it:

```powershell
$env:SMARTPANTRY_TEST_DATABASE_URL = "<local PostgreSQL URL ending in /smartpantry_test>"
cd backend
& .venv\Scripts\python.exe -m pytest -q tests
```

The test fixture uses FastAPI dependency overrides and recreates tables only
in the isolated test database. It refuses non-local PostgreSQL targets and
database names other than `smartpantry_test`.
