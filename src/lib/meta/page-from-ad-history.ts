import { metaGraphGetPaged } from "./client";
import { resolveDefaultAdAccountIdForClient } from "./client-ad-accounts";
import { normalizeAdAccountId, type MetaClientSlug } from "./clients";

type AdRow = {
  creative?: {
    object_story_spec?: string | { page_id?: string };
  };
};

export function pageIdFromCreative(creative?: AdRow["creative"]): string | null {
  if (!creative?.object_story_spec) return null;
  const spec = creative.object_story_spec;
  if (typeof spec === "string") {
    try {
      const parsed = JSON.parse(spec) as { page_id?: string };
      return parsed.page_id ?? null;
    } catch {
      return null;
    }
  }
  return spec.page_id ?? null;
}

async function pageIdsFromAccountAds(
  clientSlug: MetaClientSlug,
  adAccountId: string,
): Promise<string[]> {
  try {
    const ads = await metaGraphGetPaged<AdRow>(
      `/${normalizeAdAccountId(adAccountId)}/ads`,
      { fields: "creative{object_story_spec}", limit: "25" },
      25,
      clientSlug,
    );
    const ids = new Set<string>();
    for (const ad of ads) {
      const pageId = pageIdFromCreative(ad.creative);
      if (pageId) ids.add(pageId);
    }
    return [...ids];
  } catch {
    return [];
  }
}

/** Page IDs usados en ads publicados — útil cuando /me/accounts no lista la Page correcta. */
export async function pageIdsFromAdHistory(clientSlug: MetaClientSlug): Promise<string[]> {
  const adAccountId = await resolveDefaultAdAccountIdForClient(clientSlug);
  if (!adAccountId) return [];
  return pageIdsFromAccountAds(clientSlug, adAccountId);
}

/** Por cada cuenta, qué Pages ya publicaron anuncios — detecta vínculos reales cuenta↔Page. */
export async function buildAccountPageLinksFromAdHistory(
  clientSlug: MetaClientSlug,
  adAccountIds: string[],
): Promise<Map<string, string[]>> {
  const links = new Map<string, string[]>();
  const uniqueIds = [...new Set(adAccountIds.map((id) => normalizeAdAccountId(id)))];

  await Promise.all(
    uniqueIds.map(async (adAccountId) => {
      const pageIds = await pageIdsFromAccountAds(clientSlug, adAccountId);
      if (pageIds.length) links.set(adAccountId, pageIds);
    }),
  );

  return links;
}

export async function pageIdFromAdHistory(clientSlug: MetaClientSlug): Promise<string | null> {
  const ids = await pageIdsFromAdHistory(clientSlug);
  return ids[0] ?? null;
}
