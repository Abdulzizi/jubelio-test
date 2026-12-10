CREATE TABLE products (
  sku TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  image TEXT NOT NULL,
  price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
  description TEXT NULL,
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE adjustment_transactions (
  id BIGSERIAL PRIMARY KEY,
  sku TEXT NOT NULL REFERENCES products(sku) ON DELETE CASCADE,
  qty INTEGER NOT NULL CHECK (qty <> 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX adjustment_transactions_sku_idx ON adjustment_transactions (sku);
