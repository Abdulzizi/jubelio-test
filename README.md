# Stock Manager

Imports products from [DummyJSON](https://dummyjson.com/docs) into PostgreSQL and manages product stock through adjustment transactions.

- **Backend:** Node.js, Fastify 5, pg-promise, raw SQL (no ORM), TypeScript, plain SQL migrations, Vitest
- **Frontend:** Next.js 16 (App Router), Zustand, TypeScript, plain CSS

```
backend/    Fastify API, migrations, tests
frontend/   Next.js app
docker-compose.yml   PostgreSQL 16 for local development
```

## Requirements

- Node.js 20.12 or newer (developed on Node 26)
- Docker, or an existing PostgreSQL 14+ server

## Run locally

### 1. Start PostgreSQL

```bash
docker compose up -d --wait
```

This starts PostgreSQL on **port 5433** (to avoid clashing with a local server on 5432) and creates two databases: `jubelio` and `jubelio_test`.

If you prefer your own PostgreSQL server, create those two databases and change `DATABASE_URL` / `TEST_DATABASE_URL` in `backend/.env`.

### 2. Backend (http://localhost:4000)

```bash
cd backend
cp .env.example .env
npm install
npm run migrate
npm run dev
```

### 3. Frontend (http://localhost:3000)

In a second terminal:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000 and click **Import from DummyJSON** to load the 194 products.

### Tests

```bash
cd backend
npm test
```

The tests run against `TEST_DATABASE_URL` (the `jubelio_test` database), apply migrations automatically and truncate tables between tests. They include real concurrency tests that send parallel requests through the connection pool.

### End-to-end tests (Playwright)

```bash
cd frontend
npx playwright install chromium
npm run test:e2e
```

Playwright starts its own backend on port 4100, using the `jubelio_e2e` database, and a production build of the frontend on port 3100 (built into `.next-e2e`). Your dev servers and data are not touched. To use a different database, set `E2E_DATABASE_URL`.

The suite runs every UI flow twice: once at desktop size and once at a 375px phone width. It covers:

- **Products page:** infinite scroll, the detail modal, add, edit and delete, and the DummyJSON import.
- **Adjustments page:** add, edit and delete, API errors shown in the UI, and pagination.
- **Concurrency:** parallel stock-outs against the API.
- **Phone layout:** no horizontal page scroll.

`npm run test:e2e:ui` opens the interactive runner. After a run, `npx playwright show-report` opens the HTML report.

### Production build

```bash
cd backend && npm run build && npm start
cd frontend && npm run build && npm start
```

## Data model

`migrations/001_init.sql`:

| Table | Column | Notes |
|---|---|---|
| `products` | `sku` | `TEXT PRIMARY KEY` — unique, cannot be changed through the API |
| | `title`, `image`, `price` | required, `price >= 0` |
| | `description` | nullable |
| | `stock` | `INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0)` — always equals `SUM(qty)` of the product's adjustments |
| `adjustment_transactions` | `id` | `BIGSERIAL` |
| | `sku` | `REFERENCES products(sku) ON DELETE CASCADE` |
| | `qty` | `INTEGER`, non-zero; positive = stock in, negative = stock out |
| | `amount` | not stored; computed as `ROUND(price * qty, 2)` in the query |

Migrations are plain `.sql` files in `backend/migrations`, applied in name order by `npm run migrate`. Applied names are recorded in a `schema_migrations` table, and each file runs in its own transaction.

## Stock rules and concurrency

### Why `stock` is a stored column

The spec defines stock as the sum of a product's adjustment quantities. Computing `SUM(qty)` on every read would give nothing to lock. Two transactions can each read the sum, each insert a new row, and neither sees the other's insert. Row locks do not cover rows that do not exist yet.

So `products.stock` is a cached sum. It is written **only** inside the same transaction that inserts, updates or deletes an adjustment, so it always equals `SUM(qty)`. The product row is now one row per SKU that every stock change must lock.

### How a stock change runs

Every adjustment write runs in a single `db.tx(...)`:

```sql
BEGIN;
SELECT sku, stock FROM products WHERE sku IN (...) ORDER BY sku FOR UPDATE;
-- compute the new stock in code; if it would be < 0, throw -> ROLLBACK, HTTP 422
INSERT / UPDATE / DELETE adjustment_transactions ...;
UPDATE products SET stock = <new stock> WHERE sku = ...;
COMMIT;
```

`SELECT ... FOR UPDATE` takes a row lock on the product. Any other transaction that wants to change the same product's stock blocks on that lock until the first one commits or rolls back. It then reads the **committed** stock value. The check and the write are therefore never interleaved.

Example from the spec, with stock 5 and two `-5` requests at the same time:

1. Request A locks the product row and reads 5. 5 − 5 = 0 is allowed. It inserts the adjustment, sets stock to 0 and commits.
2. Request B was waiting on the lock. It now reads 0. 0 − 5 = −5 is rejected with `422 INSUFFICIENT_STOCK` and its transaction rolls back.

Tests cover this case and a heavier one: 20 parallel `-1` requests against stock 10 must give exactly 10 successes, stock 0, and `SUM(qty) = stock`.

### The three operations

| Operation | New stock | Notes |
|---|---|---|
| Create | `stock + qty` | unknown SKU → 404 |
| Update | `stock - oldQty + newQty` | if the SKU changes: the old product gets `stock - oldQty`, the new product gets `stock + newQty`, and both must stay ≥ 0 |
| Delete | `stock - qty` | deleting a stock-in that was already consumed would make stock negative → 422 |

Details:

- **Deadlocks.** When an update moves an adjustment to another SKU, both product rows are locked in one statement, `ORDER BY sku`. Every transaction takes locks in the same order, so two moves in opposite directions cannot deadlock.
- **Concurrent edits of the same adjustment.** Update and delete read the adjustment, lock the product row(s), then re-read the adjustment with `FOR UPDATE`. If another transaction changed its SKU or qty in between, the request returns `409 CONFLICT` instead of applying a stale change.
- **Database backstop.** `CHECK (stock >= 0)` on `products` means PostgreSQL itself refuses a negative stock, even if a future code path skips the application check. The error handler maps that violation (`23514`) to `422`.
- **Why not SERIALIZABLE or a single conditional `UPDATE`?** `SERIALIZABLE` isolation would also prevent the race, but every conflict aborts and the client must retry. A single statement such as `UPDATE products SET stock = stock + $1 WHERE sku = $2 AND stock + $1 >= 0` also works for create. It gets awkward for updates across two SKUs and does not give a clear error message on its own. Explicit row locks are predictable and match what the task asks for.

### Cascade delete

`adjustment_transactions.sku` has `ON DELETE CASCADE`, so deleting a product deletes its adjustments in the same statement.

## DummyJSON import

`POST /products/import`:

- Pages through `https://dummyjson.com/products?limit=50&skip=N` until `skip >= total`.
- Each page is written in one transaction with `INSERT ... ON CONFLICT (sku) DO NOTHING RETURNING sku`. The primary key guarantees no duplicate SKUs, even if two imports run at the same time. Running the import again inserts 0 rows.
- For each **newly inserted** product with DummyJSON `stock > 0`, the import also creates an opening adjustment with that quantity. That keeps `stock = SUM(qty)` true from the start, instead of writing a stock number that no adjustment explains.
- The response is `{ fetched, inserted, skipped }`. If DummyJSON fails, the response is `502 UPSTREAM_ERROR`.

## API

Base URL `http://localhost:4000`.

| Method | Path | Body | Success |
|---|---|---|---|
| GET | `/products?page=1&limit=8` | | `200 { data, page, limit, total }` |
| GET | `/products/:sku` | | `200 Product` |
| POST | `/products` | `{ sku, title, image, price, description? }` | `201 Product` |
| PUT | `/products/:sku` | `{ title?, image?, price?, description? }` | `200 Product` |
| DELETE | `/products/:sku` | | `204` |
| POST | `/products/import` | | `200 { fetched, inserted, skipped }` |
| GET | `/adjustments?page=1&limit=10` | | `200 { data, page, limit, total }` |
| GET | `/adjustments/:id` | | `200 Adjustment` |
| POST | `/adjustments` | `{ sku, qty }` | `201 Adjustment` |
| PUT | `/adjustments/:id` | `{ sku?, qty? }` | `200 Adjustment` |
| DELETE | `/adjustments/:id` | | `204` |

`Product = { sku, title, image, price, description, stock, created_at }`

`Adjustment = { id, sku, qty, amount, product_title, created_at }`

Input is validated with Fastify JSON schemas. Unknown fields are rejected, not silently stripped, so sending `sku` to `PUT /products/:sku` returns 400. Every error has the same shape:

```json
{ "error": { "code": "INSUFFICIENT_STOCK", "message": "Insufficient stock for SKU T-1: current stock 0, change -5 would result in -5" } }
```

| Status | Code |
|---|---|
| 400 | `VALIDATION_ERROR` |
| 404 | `NOT_FOUND` |
| 409 | `CONFLICT` (duplicate SKU, concurrent edit) |
| 422 | `INSUFFICIENT_STOCK` |
| 502 | `UPSTREAM_ERROR` |
| 500 | `INTERNAL_ERROR` |

### Backend structure

Each resource has the same four layers:

- `routes.ts` — HTTP and schemas
- `service.ts` — rules and transactions
- `repository.ts` — raw SQL
- `schemas.ts` — JSON schemas and types

`adjustments/stock.ts` holds the pure `nextStock` rule, which is unit tested.

## Frontend

- **Products (`/`):**
  - Responsive card grid, loaded 8 at a time with infinite scroll (an `IntersectionObserver` on a sentinel element).
  - Detail modal with edit and delete.
  - Add-product form and the import button.
- **Adjustments (`/adjustments`):**
  - Table, 10 per page, with numbered pagination.
  - Add form (SKU + qty), inline row edit, and delete.
  - API error messages are shown next to the form or row that caused them.
- **State:**
  - One Zustand store per page (`store/products.ts`, `store/adjustments.ts`) holds items, paging, loading and error state.
  - Stale responses are ignored after a reset or a newer request.
