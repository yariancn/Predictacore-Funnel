# Arquitectura — Predictacore Funnel

## Principio

Tres productos, tres deploys, un contrato de datos Meta por `client_slug`.

```
                    Meta Graph API
                          │
          ┌───────────────┼───────────────┐
          ▼               ▼               ▼
     predictacore-ads  predictacore-funnel  PredictaCore-V5
     (OAuth owner)     (atribución ROI)    (escaneos/outcomes)
          │               │
          │  ads.meta_connections
          └──────────────►│  FUNNEL_META_TOKEN_SOURCE=ads
                          │
                    funnel.meta_asset_snapshots
                    funnel.funnel_definitions
```

## Contrato compartido (MetaAssetInventory)

Mismo JSON que `/ads/api/meta/asset-inventory`:

- `adAccounts[]` — todas las cuentas del token
- `pages[]` — todas las páginas descubiertas
- `linkedPairs[]` — pares cuenta↔Page detectados en ads
- `counts` — resumen

## Funnel v0.1 (este repo)

- [x] Scaffold Next.js `/funnel`
- [x] Copia módulos extracción Meta desde Ads
- [x] Lectura tokens desde schema `ads`
- [x] API + UI inventario por cliente
- [x] Snapshots en `funnel.meta_asset_snapshots`

## Funnel v0.2 (siguiente)

- [ ] Etapas funnel configurables
- [ ] Pull spend/CTR desde Meta (misma cuenta confirmada)
- [ ] Pull outcomes Titán (`jobs_auditoria` en Neon V5)
- [ ] Dashboard ROI: costo por escaneo / por lead

## Unificación comercial (futuro)

Cuando un cliente compra Ads + Funnel:

1. Mismo `client_slug`
2. Ads sigue siendo dueño OAuth
3. Funnel suscribe a webhooks o poll de snapshots
4. UI unificada opcional — repos siguen separados

No duplicar OAuth salvo que el cliente compre solo Funnel.
