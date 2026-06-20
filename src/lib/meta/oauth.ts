import { absoluteAppUrl } from "@/lib/constants";
import { normalizeAdAccountId, type MetaClientSlug } from "./clients";

const SCOPES = [
  "ads_read",
  "ads_management",
  "business_management",
  "pages_show_list",
  "pages_read_engagement",
].join(",");

export function metaAppId(): string {
  const id = process.env.META_APP_ID?.trim();
  if (!id) throw new Error("META_APP_ID no configurado");
  return id;
}

export function metaAppSecret(): string {
  const secret = process.env.META_APP_SECRET?.trim();
  if (!secret) throw new Error("META_APP_SECRET no configurado");
  return secret;
}

export function metaRedirectUri(): string {
  const fromEnv = process.env.META_OAUTH_REDIRECT_URI?.trim();
  if (fromEnv) return fromEnv;
  return absoluteAppUrl("/api/auth/meta/callback");
}

export function resolveLoginConfigId(clientSlug?: MetaClientSlug): string | undefined {
  if (clientSlug === "pam-andander") {
    return (
      process.env.META_PAM_LOGIN_CONFIG_ID?.trim() || process.env.META_LOGIN_CONFIG_ID?.trim()
    );
  }
  if (clientSlug === "oxy") {
    return (
      process.env.META_OXY_LOGIN_CONFIG_ID?.trim() || process.env.META_LOGIN_CONFIG_ID?.trim()
    );
  }
  if (clientSlug === "oxygengdl") {
    return (
      process.env.META_OXYGENGDL_LOGIN_CONFIG_ID?.trim() ||
      process.env.META_LOGIN_CONFIG_ID?.trim()
    );
  }
  if (clientSlug === "predictacore") {
    return (
      process.env.META_PREDICTACORE_LOGIN_CONFIG_ID?.trim() ||
      process.env.META_LOGIN_CONFIG_ID?.trim()
    );
  }
  if (clientSlug === "trial") {
    return process.env.META_LOGIN_CONFIG_ID?.trim();
  }
  return process.env.META_LOGIN_CONFIG_ID?.trim();
}

export function partnerBusinessId(): string | undefined {
  return process.env.META_PARTNER_BUSINESS_ID?.trim();
}

export function buildMetaOAuthUrl(
  state: string,
  clientSlug?: MetaClientSlug,
  options?: { rerequest?: boolean },
): string {
  const params = new URLSearchParams({
    client_id: metaAppId(),
    redirect_uri: metaRedirectUri(),
    state,
    scope: SCOPES,
    response_type: "code",
  });

  if (options?.rerequest) {
    params.set("auth_type", "rerequest");
  }

  const configId = resolveLoginConfigId(clientSlug);
  if (configId) {
    params.set("config_id", configId);
    params.set("override_default_response_type", "true");
  }

  return `https://www.facebook.com/v25.0/dialog/oauth?${params.toString()}`;
}

export async function listAllAccessibleAdAccountIds(
  accessToken: string,
): Promise<Array<{ adAccountId: string; name?: string }>> {
  const accessible = new Map<string, string>();
  let nextUrl: string | null =
    `https://graph.facebook.com/v25.0/me/adaccounts?fields=account_id,name&limit=100&access_token=${encodeURIComponent(accessToken)}`;

  while (nextUrl) {
    const response = await fetch(nextUrl, { cache: "no-store" });
    const json = (await response.json()) as {
      data?: Array<{ account_id?: string; name?: string }>;
      paging?: { next?: string };
      error?: { message?: string };
    };
    if (json.error) break;

    for (const row of json.data ?? []) {
      if (row.account_id) {
        accessible.set(
          normalizeAdAccountId(row.account_id),
          row.name?.trim() ?? "",
        );
      }
    }
    nextUrl = json.paging?.next ?? null;
  }

  return [...accessible.entries()].map(([adAccountId, name]) => ({
    adAccountId,
    name: name || undefined,
  }));
}

/** Guarda en DB todas las cuentas que el token puede leer — sin filtrar por marca. */
export async function discoverAccessibleAdAccountIds(
  accessToken: string,
  _clientSlug: MetaClientSlug,
): Promise<string[]> {
  const rows = await listAllAccessibleAdAccountIds(accessToken);
  return rows.map((row) => row.adAccountId);
}

export async function exchangeCodeForToken(code: string): Promise<{
  accessToken: string;
  expiresIn?: number;
}> {
  const params = new URLSearchParams({
    client_id: metaAppId(),
    client_secret: metaAppSecret(),
    redirect_uri: metaRedirectUri(),
    code,
  });

  const response = await fetch(`https://graph.facebook.com/v25.0/oauth/access_token?${params.toString()}`);
  const json = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
    error?: { message?: string };
  };

  if (!json.access_token) {
    throw new Error(json.error?.message ?? "No se pudo intercambiar código OAuth");
  }

  return { accessToken: json.access_token, expiresIn: json.expires_in };
}

export async function exchangeForLongLivedToken(shortToken: string): Promise<{
  accessToken: string;
  expiresIn?: number;
}> {
  const params = new URLSearchParams({
    grant_type: "fb_exchange_token",
    client_id: metaAppId(),
    client_secret: metaAppSecret(),
    fb_exchange_token: shortToken,
  });

  const response = await fetch(`https://graph.facebook.com/v25.0/oauth/access_token?${params.toString()}`);
  const json = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
    error?: { message?: string };
  };

  if (!json.access_token) {
    throw new Error(json.error?.message ?? "No se pudo ampliar token OAuth");
  }

  return { accessToken: json.access_token, expiresIn: json.expires_in };
}

export function oauthConfigured(): boolean {
  return Boolean(process.env.META_APP_ID?.trim() && process.env.META_APP_SECRET?.trim());
}
