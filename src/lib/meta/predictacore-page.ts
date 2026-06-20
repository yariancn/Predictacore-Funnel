/** Page ID from live Predictacore ad (Graph) — fallback if env unset. */
export const PREDICTACORE_PAGE_ID = "917886688085674";

/** Usernames públicos de la Page PredictaCore en Facebook. */
export const PREDICTACORE_PAGE_USERNAMES = ["predictacore.ai", "predictacore"] as const;

export function knownPredictacorePageIds(): string[] {
  const fromEnv = process.env.META_PREDICTACORE_PAGE_ID?.trim();
  return [...new Set([fromEnv, PREDICTACORE_PAGE_ID].filter(Boolean) as string[])];
}

export type PredictacorePageLike = {
  pageId?: string;
  id?: string;
  name: string;
  username?: string;
};

export function isPredictacoreBrandPage(page: PredictacorePageLike): boolean {
  const id = page.pageId ?? page.id ?? "";
  if (knownPredictacorePageIds().includes(id)) return true;

  const name = page.name.trim();
  const username = (page.username ?? "").replace(/^@/, "").toLowerCase();

  if (/^predictacore(\.ai)?$/i.test(name)) return true;
  if (username === "predictacore.ai" || username === "predictacore") return true;
  if (/predictacore/i.test(name) && !/pam|ander|oxy|hyperbaric|hiperbaric/i.test(name)) {
    return true;
  }
  return false;
}

/** Páginas de otras marcas que suelen aparecer en el mismo login — no usar para PredictaCore. */
export function isWrongPageForPredictacore(page: PredictacorePageLike): boolean {
  if (isPredictacoreBrandPage(page)) return false;

  const name = page.name.toLowerCase();
  const username = (page.username ?? "").replace(/^@/, "").toLowerCase();

  return (
    /oxy|hyperbaric|hiperbaric|pam|ander|nursery|gdl/i.test(name) ||
    /oxy|hyperbaric|pam|ander/i.test(username)
  );
}

export function predictacorePagePickerLabel(page: PredictacorePageLike): string | undefined {
  if (isPredictacoreBrandPage(page)) return "PredictaCore";
  if (isWrongPageForPredictacore(page)) return undefined;
  return undefined;
}

/** Perfil mínimo cuando la Page existe en BM/ads pero el token OAuth no puede leerla vía Graph. */
export function syntheticPredictacorePageProfile(pageId: string): {
  id: string;
  name: string;
  username: string;
  link: string;
  website: string;
} {
  return {
    id: pageId,
    name: "PredictaCore",
    username: "predictacore.ai",
    link: "https://www.facebook.com/predictacore.ai",
    website: "https://predictacore.ai",
  };
}
