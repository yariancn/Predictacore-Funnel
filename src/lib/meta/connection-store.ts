import { dbQuery, isDbConfigured } from "@/lib/db";
import type { MetaClientSlug } from "./clients";

export type MetaTokenSource = "funnel" | "ads" | "env" | "none";

export type StoredMetaConnection = {
  client_slug: string;
  access_token: string;
  token_expires_at: string | null;
  ad_account_ids: string[];
  primary_ad_account_id: string | null;
  selected_page_id: string | null;
  selection_confirmed_at: string | null;
};

function metaTokenSourceMode(): "funnel" | "ads" {
  const mode = process.env.FUNNEL_META_TOKEN_SOURCE?.trim().toLowerCase();
  return mode === "funnel" ? "funnel" : "ads";
}

function metaConnectionsSchema(): "funnel" | "ads" {
  return metaTokenSourceMode();
}

function agencyFallbackEnabled(): boolean {
  return process.env.META_ALLOW_AGENCY_TOKEN_FALLBACK?.trim() === "true";
}

export async function resolveMetaTokenForClient(
  clientSlug: MetaClientSlug,
): Promise<{ token: string; source: MetaTokenSource }> {
  const schema = metaConnectionsSchema();

  if (isDbConfigured()) {
    const rows = await dbQuery<{ access_token: string }>(
      `SELECT access_token FROM ${schema}.meta_connections
       WHERE client_slug = $1 AND access_token IS NOT NULL AND trim(access_token) <> ''
       ORDER BY updated_at DESC LIMIT 1`,
      [clientSlug],
    );
    const dbToken = rows[0]?.access_token?.trim();
    if (dbToken) return { token: dbToken, source: schema };
  }

  if (agencyFallbackEnabled()) {
    const envToken = process.env.META_ACCESS_TOKEN?.trim();
    if (envToken) return { token: envToken, source: "env" };
  }

  throw new Error(
    `Sin token Meta para ${clientSlug}. Conecta OAuth en Predictacore Ads o cambia FUNNEL_META_TOKEN_SOURCE=funnel y conecta aquí.`,
  );
}

export async function getMetaAccessTokenForClient(clientSlug: MetaClientSlug): Promise<string> {
  const { token } = await resolveMetaTokenForClient(clientSlug);
  return token;
}

export async function getMetaTokenSource(clientSlug: MetaClientSlug): Promise<MetaTokenSource> {
  const { source } = await resolveMetaTokenForClient(clientSlug);
  return source;
}

export async function getStoredAdAccountIds(clientSlug: MetaClientSlug): Promise<string[]> {
  if (!isDbConfigured()) return [];
  const schema = metaConnectionsSchema();
  const rows = await dbQuery<{ ad_account_ids: string[] | null }>(
    `SELECT ad_account_ids FROM ${schema}.meta_connections
     WHERE client_slug = $1
     ORDER BY updated_at DESC LIMIT 1`,
    [clientSlug],
  );
  const raw = rows[0]?.ad_account_ids;
  if (!Array.isArray(raw)) return [];
  return raw.map((id) => String(id).trim()).filter(Boolean);
}

export async function getStoredConnectionSelection(
  clientSlug: MetaClientSlug,
): Promise<{
  primaryAdAccountId?: string;
  selectedPageId?: string;
  selectionConfirmed: boolean;
}> {
  if (!isDbConfigured()) return { selectionConfirmed: false };

  const schema = metaConnectionsSchema();
  const rows = await dbQuery<{
    primary_ad_account_id: string | null;
    selected_page_id: string | null;
    selection_confirmed_at: string | null;
  }>(
    `SELECT primary_ad_account_id, selected_page_id, selection_confirmed_at
     FROM ${schema}.meta_connections WHERE client_slug = $1 LIMIT 1`,
    [clientSlug],
  );
  const row = rows[0];
  if (!row) return { selectionConfirmed: false };
  return {
    primaryAdAccountId: row.primary_ad_account_id?.trim() || undefined,
    selectedPageId: row.selected_page_id?.trim() || undefined,
    selectionConfirmed: Boolean(row.selection_confirmed_at),
  };
}

export async function hasClientOAuthConnection(clientSlug: MetaClientSlug): Promise<boolean> {
  if (!isDbConfigured()) return false;
  const schema = metaConnectionsSchema();
  const rows = await dbQuery<{ access_token: string }>(
    `SELECT access_token FROM ${schema}.meta_connections
     WHERE client_slug = $1 AND access_token IS NOT NULL AND trim(access_token) <> ''
     LIMIT 1`,
    [clientSlug],
  );
  return Boolean(rows[0]?.access_token?.trim());
}

export function currentMetaTokenSourceLabel(): string {
  return metaTokenSourceMode();
}
