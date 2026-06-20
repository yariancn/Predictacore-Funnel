import { getStoredAdAccountIds, getStoredConnectionSelection } from "@/lib/meta/connection-store";
import { getClient, normalizeAdAccountId, type MetaClientSlug } from "@/lib/meta/clients";

function primaryAccountEnvKey(clientSlug: MetaClientSlug): string | undefined {
  if (clientSlug === "pam-andander") return "META_PAM_PRIMARY_AD_ACCOUNT";
  if (clientSlug === "oxy") return "META_OXY_PRIMARY_AD_ACCOUNT";
  if (clientSlug === "oxygengdl") return "META_OXYGENGDL_PRIMARY_AD_ACCOUNT";
  if (clientSlug === "predictacore") return "META_PREDICTACORE_PRIMARY_AD_ACCOUNT";
  return undefined;
}

/** Cuenta preferida: selección OAuth → env → config → primera descubierta. */
export async function resolveDefaultAdAccountIdForClient(
  clientSlug: MetaClientSlug,
  storedAccountIds?: string[],
): Promise<string | undefined> {
  const selection = await getStoredConnectionSelection(clientSlug);
  if (selection.primaryAdAccountId) {
    return normalizeAdAccountId(selection.primaryAdAccountId);
  }

  const client = getClient(clientSlug);
  const envKey = primaryAccountEnvKey(clientSlug);
  const fromEnv = envKey ? process.env[envKey]?.trim() : undefined;
  if (fromEnv) return normalizeAdAccountId(fromEnv);
  if (client.defaultAdAccountId) return normalizeAdAccountId(client.defaultAdAccountId);

  const ids = storedAccountIds ?? (await getStoredAdAccountIds(clientSlug));
  const first = ids[0];
  return first ? normalizeAdAccountId(first) : undefined;
}
