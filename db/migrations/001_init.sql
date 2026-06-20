-- Predictacore Funnel — schema aislado en el mismo Neon que Ads/Titan
CREATE SCHEMA IF NOT EXISTS funnel;

-- Conexiones Meta propias del funnel (cuando FUNNEL_META_TOKEN_SOURCE=funnel)
CREATE TABLE IF NOT EXISTS funnel.meta_connections (
  client_slug TEXT PRIMARY KEY,
  access_token TEXT NOT NULL,
  token_expires_at TIMESTAMPTZ,
  ad_account_ids JSONB NOT NULL DEFAULT '[]',
  primary_ad_account_id TEXT,
  selected_page_id TEXT,
  selection_confirmed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Snapshot de inventario Meta (cache para funnels y atribución)
CREATE TABLE IF NOT EXISTS funnel.meta_asset_snapshots (
  id BIGSERIAL PRIMARY KEY,
  client_slug TEXT NOT NULL,
  inventory JSONB NOT NULL,
  source_schema TEXT NOT NULL DEFAULT 'ads',
  captured_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS funnel_meta_asset_snapshots_client_idx
  ON funnel.meta_asset_snapshots (client_slug, captured_at DESC);

-- Definición de funnel por cliente (etapas, landing, pixel — evoluciona en siguientes iteraciones)
CREATE TABLE IF NOT EXISTS funnel.funnel_definitions (
  client_slug TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  primary_ad_account_id TEXT,
  page_id TEXT,
  pixel_id TEXT,
  landing_base_url TEXT,
  stages JSONB NOT NULL DEFAULT '[]',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
