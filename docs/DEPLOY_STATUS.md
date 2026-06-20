# Estado del deploy — Predictacore Funnel

## Qué SÍ existe

| Item | Estado |
|---|---|
| Repo local | `~/Documents/GitHub/predictacore-funnel` |
| Commit inicial | `e700197` — Meta asset inventory |
| Build Next.js | Pasa (`basePath: /funnel`) |
| Schema Neon | `db/migrations/001_init.sql` (ejecutar manualmente) |

## Qué NO se completó automáticamente

| Item | Estado | Acción |
|---|---|---|
| GitHub remoto | **Pendiente** | Crear repo + `git push` |
| Railway servicio | **Pendiente** | New project desde GitHub |
| Proxy V5 `/funnel` | **Pendiente** | `FUNNEL_ORIGIN` en Titan (ver DEPLOY.md) |
| UI producto Funnel | En **predictacore-ads** `/ads/funnel` | Otra ventana Cursor |

## Meta OAuth

Funnel lee tokens de **`ads.meta_connections`** cuando `FUNNEL_META_TOKEN_SOURCE=ads` (default).
No re-OAuth si Ads ya conectó Predictacore.

## Titán

Landing: `https://predictacore.ai/#terminal-section`  
Outcomes (escaneos completados): Neon V5 `jobs_auditoria` — **pendiente** integrar en Funnel v0.2.
