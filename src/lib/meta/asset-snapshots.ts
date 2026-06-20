import { dbQuery, isDbConfigured } from "@/lib/db";
import type { MetaAssetInventory } from "./meta-asset-inventory";
import { currentMetaTokenSourceLabel } from "./connection-store";
import type { MetaClientSlug } from "./clients";

export async function saveMetaAssetSnapshot(
  clientSlug: MetaClientSlug,
  inventory: MetaAssetInventory,
): Promise<void> {
  if (!isDbConfigured()) return;
  await dbQuery(
    `INSERT INTO funnel.meta_asset_snapshots (client_slug, inventory, source_schema)
     VALUES ($1, $2::jsonb, $3)`,
    [clientSlug, JSON.stringify(inventory), currentMetaTokenSourceLabel()],
  );
}

export async function loadLatestMetaAssetSnapshot(
  clientSlug: MetaClientSlug,
): Promise<MetaAssetInventory | null> {
  if (!isDbConfigured()) return null;
  const rows = await dbQuery<{ inventory: MetaAssetInventory }>(
    `SELECT inventory FROM funnel.meta_asset_snapshots
     WHERE client_slug = $1
     ORDER BY captured_at DESC
     LIMIT 1`,
    [clientSlug],
  );
  return rows[0]?.inventory ?? null;
}
