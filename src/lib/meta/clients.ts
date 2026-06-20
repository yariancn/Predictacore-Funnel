export type MetaClientSlug = "pam-andander" | "oxy" | "oxygengdl" | "predictacore" | "trial";

export const META_CLIENT_SLUGS: MetaClientSlug[] = [
  "pam-andander",
  "oxy",
  "oxygengdl",
  "predictacore",
  "trial",
];

export function isMetaClientSlug(value: string): value is MetaClientSlug {
  return (META_CLIENT_SLUGS as string[]).includes(value);
}

/** Clínicas locales con citas — marcas distintas, misma lógica de outcome. */
export function isAppointmentClinicSlug(slug: MetaClientSlug): boolean {
  return slug === "oxy" || slug === "oxygengdl";
}

export type MetaClientConfig = {
  slug: MetaClientSlug;
  displayName: string;
  adAccountIds: string[];
  /** Cuenta donde se publica por defecto (si el cliente tiene varias). */
  defaultAdAccountId?: string;
  /** Enlace público genérico — no aparece en nav ni listados de marcas. */
  hideFromNav?: boolean;
};

/** Slug interno para /connect — cualquier negocio, cualquier ubicación. */
export const EXTERNAL_CONNECT_SLUG: MetaClientSlug = "trial";

export function isExternalConnectSlug(slug: MetaClientSlug): boolean {
  return slug === EXTERNAL_CONNECT_SLUG;
}

/** Ruta del panel tras OAuth (trial vuelve a /connect, sin slug en URL). */
export function clientOnboardingReturnPath(slug: MetaClientSlug): string {
  if (isExternalConnectSlug(slug)) return "/connect";
  return `/clients/${slug}?onboarding=1`;
}

const PAM_ACCOUNT_IDS = ["694658342422303", "142257687840282"];
const OXY_ACCOUNT_IDS = ["1332719724919510", "1816103339027646"];

export function normalizeAdAccountId(id: string): string {
  const trimmed = id.trim();
  return trimmed.startsWith("act_") ? trimmed : `act_${trimmed}`;
}

function idsFromEnv(envKey: string, fallback: string[]): string[] {
  const fromEnv = process.env[envKey]?.split(",").map((s) => s.trim()).filter(Boolean);
  const raw = fromEnv?.length ? fromEnv : fallback;
  return raw.map(normalizeAdAccountId);
}

/** Marcas internas Predictacore Ads — cada una es un cliente Meta independiente. */
export function getAllClients(): MetaClientConfig[] {
  const predictacoreAccounts = idsFromEnv("META_PREDICTACORE_AD_ACCOUNT_IDS", []);
  const predictacoreDefault =
    process.env.META_PREDICTACORE_PRIMARY_AD_ACCOUNT?.trim() ||
    predictacoreAccounts[0];

  return [
    {
      slug: "predictacore" as const,
      displayName: "PredictaCore",
      adAccountIds: predictacoreAccounts,
      defaultAdAccountId: predictacoreDefault || undefined,
    },
    {
      slug: "pam-andander" as const,
      displayName: "Pam & Ander",
      adAccountIds: idsFromEnv("META_PAM_AD_ACCOUNT_IDS", PAM_ACCOUNT_IDS.map((id) => `act_${id}`)),
      defaultAdAccountId: "act_694658342422303",
    },
    {
      slug: "oxy" as const,
      displayName: "Oxy Hyperbaric",
      adAccountIds: idsFromEnv("META_OXY_AD_ACCOUNT_IDS", OXY_ACCOUNT_IDS.map((id) => `act_${id}`)),
    },
    {
      slug: "oxygengdl" as const,
      displayName: "Oxygengdl",
      adAccountIds: idsFromEnv("META_OXYGENGDL_AD_ACCOUNT_IDS", []),
    },
    {
      slug: "trial" as const,
      displayName: "Your business",
      adAccountIds: [],
      hideFromNav: true,
    },
  ].filter((c) => c.slug !== "predictacore" || c.adAccountIds.length > 0 || oauthPredictacoreEnabled());
}

/** Marcas visibles en nav y listados — excluye enlace público /connect. */
export function getNavClients(): MetaClientConfig[] {
  return getAllClients().filter((c) => !c.hideFromNav);
}

/** PredictaCore aparece en nav/OAuth aunque aún no haya ad account en env (post-OAuth discovery). */
function oauthPredictacoreEnabled(): boolean {
  return process.env.META_PREDICTACORE_OAUTH_ENABLED?.trim() === "true";
}

export function getClient(slug: MetaClientSlug): MetaClientConfig {
  const client = getAllClients().find((c) => c.slug === slug);
  if (!client) throw new Error(`Cliente Meta no configurado: ${slug}`);
  return client;
}

export function getActiveClient(): MetaClientConfig {
  return getAllClients()[0];
}

export function resolveClientAdAccountIds(
  requested?: string[],
  clientSlug?: MetaClientSlug,
): string[] {
  /** Solo cuentas en env — preferir resolveClientAdAccountIdsForClient() en rutas async. */
  if (requested?.length) return requested.map(normalizeAdAccountId);
  if (clientSlug) return getClient(clientSlug).adAccountIds;
  return getAllClients().flatMap((c) => c.adAccountIds);
}

export function clientForAdAccount(adAccountId: string): MetaClientConfig | undefined {
  const actId = normalizeAdAccountId(adAccountId);
  return getAllClients().find((c) => c.adAccountIds.includes(actId));
}
