# Predictacore Funnel

Atribución y optimización de funnels: **Meta ads → landing → conversión**.

Proyecto **independiente** de [predictacore-ads](https://github.com/yariancn/predictacore-ads) y PredictaCore-V5 (Titán). Comparte la misma lógica de extracción de activos Meta, no el mismo deploy.

## Ecosistema

| Producto | Ruta | Rol |
|---|---|---|
| **Titán (V5)** | `predictacore.ai/` | Escaneos Lite/Titán, landing |
| **Ads** | `predictacore.ai/ads` | Campañas Meta, Radar, OAuth |
| **Funnel** | `predictacore.ai/funnel` | ROI funnel, atribución, etapas |

## Repo canónico

```bash
cd ~/Documents/GitHub/predictacore-funnel
git pull origin main
cp .env.example .env.local
npm install
npm run dev
```

Local: `http://localhost:3001/funnel`

## Tokens Meta (v0.1)

Por defecto **`FUNNEL_META_TOKEN_SOURCE=ads`**: Funnel lee `ads.meta_connections` del mismo Neon — no necesitas reconectar OAuth si Ads ya está conectado.

Cuando un cliente compre solo Funnel, cambia a `FUNNEL_META_TOKEN_SOURCE=funnel` y conecta OAuth propio (misma app Meta, schema `funnel.meta_connections`).

## API

```
GET /funnel/api/health
GET /funnel/api/meta/asset-inventory?client=predictacore
```

Devuelve cuentas, páginas y pares cuenta↔Page (misma lógica que Ads).

## Base de datos

Ejecutar en Neon:

```bash
# SQL Editor
db/migrations/001_init.sql
```

Schema: `funnel` (aislado de `ads`).

## Deploy

Ver `DEPLOY.md`.

## Unificación futura

Si un cliente compra Ads + Funnel, un registro `client_slug` compartido + APIs cruzadas — no mezclar deploys ni repos.
