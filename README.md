# NetPulse

NetPulse is a FastAPI and SQLite API with a React + TypeScript device-inventory
dashboard. The dashboard supports device registration and backend-driven
search/status/type filtering.

## Backend

From the project root, create and activate a virtual environment, then install dependencies:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Start the API:

```bash
python -m uvicorn app.main:app --reload
```

The API and Swagger UI are available at `http://127.0.0.1:8000/devices` and
`http://127.0.0.1:8000/docs`. SQLite data is stored in `netpulse.db` in the
project root. `POST /devices` accepts a device name, a `router`, `switch`, or
`server` type, an IPv4/IPv6 address, and an optional `online`/`offline` status
(defaults to `online`). The server generates the device ID. Duplicate names or
IP addresses return HTTP 409.

`GET /devices` accepts `search` (name or IP), `status`, and `device_type`
parameters. These filters can be combined; existing `limit`/`offset` parameters
remain available to API clients. The dashboard intentionally has no pagination
controls.

Seed the 15 demo devices safely with:

```bash
python scripts/seed_devices.py
```

The seed can be run repeatedly; existing records matching a demo name or IP
address are skipped. To use another database file, set `NETPULSE_DATABASE_URL`.

## Frontend

In another terminal:

```bash
cd frontend
npm install
npm run build
npm run dev
```

The Vite development server proxies `/devices` to the local FastAPI server.

## Tests

From the project root:

```bash
python -m pytest -q
```
