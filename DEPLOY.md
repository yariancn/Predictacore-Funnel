# Deploy Predictacore Funnel

## 1. GitHub

Repo: `yariancn/predictacore-funnel`

## 2. Neon

1. Mismo proyecto Neon que Ads/Titan.
2. SQL Editor → ejecutar `db/migrations/001_init.sql` (schema `funnel`).
3. Copiar `DATABASE_URL` (misma URL que Ads).

## 3. Railway (servicio nuevo)

1. New Project → Deploy from GitHub → `predictacore-funnel`.
2. Variables mínimas:

| Variable | Valor |
|---|---|
| `DATABASE_URL` | Neon (mismo que Ads) |
| `APP_ORIGIN` | `https://predictacore.ai` |
| `NEXT_PUBLIC_BASE_PATH` | `/funnel` |
| `FUNNEL_META_TOKEN_SOURCE` | `ads` (lee tokens de Ads) |

3. Generate Domain → `https://predictacore-funnel-production.up.railway.app`
4. Healthcheck: `/funnel/api/health`

## 4. Proxy en Titan (PredictaCore-V5)

Agregar en `server.js` (cuando toque producción):

```javascript
const FUNNEL_ORIGIN = process.env.FUNNEL_ORIGIN?.replace(/\/$/, '');
// proxy /funnel/* → FUNNEL_ORIGIN
```

Variable Railway Titan:

```
FUNNEL_ORIGIN=https://predictacore-funnel-production.up.railway.app
```

## 5. Verificación

- `https://predictacore.ai/funnel` → home Funnel
- `https://predictacore.ai/funnel/clients/predictacore` → inventario Meta
- `https://predictacore.ai/funnel/api/meta/asset-inventory?client=predictacore` → JSON

## 6. Relación con Ads

- **No modificar** predictacore-ads para desarrollo de Funnel.
- Tokens: `FUNNEL_META_TOKEN_SOURCE=ads` reutiliza OAuth de Ads.
- Snapshots: Funnel guarda en `funnel.meta_asset_snapshots` para historial propio.
