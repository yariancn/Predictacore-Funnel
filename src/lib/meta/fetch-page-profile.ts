import type { MetaClientSlug } from "./clients";
import { getMetaAccessTokenForClient, getStoredConnectionSelection, getStoredAdAccountIds } from "./connection-store";
import { metaGraphGet, metaGraphGetPaged } from "./client";
import { normalizeAdAccountId } from "./clients";
import { knownOxygengdlPageIds, isOxygengdlBrandPage } from "./oxygengdl-page";
import {
  knownPredictacorePageIds,
  isPredictacoreBrandPage,
  PREDICTACORE_PAGE_USERNAMES,
  syntheticPredictacorePageProfile,
} from "./predictacore-page";
import { pageIdsFromAdHistory, buildAccountPageLinksFromAdHistory } from "./page-from-ad-history";

export type MetaPageLocation = {
  city?: string;
  state?: string;
  country?: string;
  street?: string;
  zip?: string;
  latitude?: number;
  longitude?: number;
};

export type MetaPageProfile = {
  id: string;
  name: string;
  about?: string;
  category?: string;
  categories?: string[];
  website?: string;
  link?: string;
  singleLineAddress?: string;
  location?: MetaPageLocation;
  username?: string;
  phone?: string;
  raw?: Record<string, unknown>;
};

const PAGE_FIELDS = [
  "id",
  "name",
  "about",
  "category",
  "category_list",
  "website",
  "link",
  "single_line_address",
  "location",
  "username",
  "phone",
].join(",");

type GraphPage = {
  id: string;
  name?: string;
  about?: string;
  category?: string;
  category_list?: Array<{ id: string; name: string }>;
  website?: string;
  link?: string;
  single_line_address?: string;
  location?: MetaPageLocation;
  username?: string;
  phone?: string;
};

function mapGraphPage(row: GraphPage): MetaPageProfile {
  return {
    id: row.id,
    name: row.name ?? row.id,
    about: row.about,
    category: row.category,
    categories: row.category_list?.map((c) => c.name).filter(Boolean),
    website: row.website ?? row.link,
    link: row.link,
    singleLineAddress: row.single_line_address,
    location: row.location,
    username: row.username,
    phone: row.phone,
    raw: row as Record<string, unknown>,
  };
}

export async function fetchPageProfile(
  pageId: string,
  clientSlug: MetaClientSlug,
): Promise<MetaPageProfile> {
  const token = await getMetaAccessTokenForClient(clientSlug);
  const url = new URL(`https://graph.facebook.com/v25.0/${pageId}`);
  url.searchParams.set("fields", PAGE_FIELDS);
  url.searchParams.set("access_token", token);

  const response = await fetch(url.toString(), { cache: "no-store" });
  const json = (await response.json()) as GraphPage & { error?: { message?: string } };

  if (json.error || !json.id) {
    if (clientSlug === "predictacore" && knownPredictacorePageIds().includes(pageId)) {
      return syntheticPredictacorePageProfile(pageId);
    }
    throw new Error(json.error?.message ?? "No pudimos leer el perfil de la página en Meta");
  }

  return mapGraphPage(json);
}

export async function listAccessiblePageProfiles(
  clientSlug: MetaClientSlug,
): Promise<MetaPageProfile[]> {
  return listPickerPageProfiles(clientSlug);
}

/** Páginas para el selector: me/accounts + assigned_pages + Business Manager (más completo que solo /me/accounts). */
export async function listPickerPageProfiles(
  clientSlug: MetaClientSlug,
  adAccountIds: string[] = [],
): Promise<MetaPageProfile[]> {
  const byId = new Map<string, MetaPageProfile>();

  const add = (page: MetaPageProfile) => {
    if (!page.id) return;
    const existing = byId.get(page.id);
    if (!existing || (page.category && !existing.category)) {
      byId.set(page.id, page);
    }
  };

  try {
    const rows = await metaGraphGetPaged<GraphPage>(
      "/me/accounts",
      { fields: PAGE_FIELDS, limit: "50" },
      100,
      clientSlug,
    );
    for (const row of rows) add(mapGraphPage(row));
  } catch {
    // Sigue con otras fuentes
  }

  const accountIds = [...new Set(adAccountIds.map((id) => normalizeAdAccountId(id)))];
  const resolvedAccountIds = accountIds.length
    ? accountIds
    : (await getStoredAdAccountIds(clientSlug)).map(normalizeAdAccountId);

  for (const adAccountId of resolvedAccountIds.slice(0, 25)) {
    try {
      const rows = await metaGraphGetPaged<GraphPage>(
        `/${adAccountId}/assigned_pages`,
        { fields: PAGE_FIELDS, limit: "25" },
        25,
        clientSlug,
      );
      for (const row of rows) add(mapGraphPage(row));
    } catch {
      // Cuenta sin páginas asignadas o sin permiso
    }
  }

  try {
    const businesses = await metaGraphGetPaged<{ id: string }>(
      "/me/businesses",
      { fields: "id", limit: "25" },
      25,
      clientSlug,
    );
    for (const biz of businesses) {
      try {
        const rows = await metaGraphGetPaged<GraphPage>(
          `/${biz.id}/owned_pages`,
          { fields: PAGE_FIELDS, limit: "50" },
          50,
          clientSlug,
        );
        for (const row of rows) add(mapGraphPage(row));
      } catch {
        // Portfolio sin páginas legibles
      }
      try {
        const clientRows = await metaGraphGetPaged<GraphPage>(
          `/${biz.id}/client_pages`,
          { fields: PAGE_FIELDS, limit: "50" },
          50,
          clientSlug,
        );
        for (const row of clientRows) add(mapGraphPage(row));
      } catch {
        // Sin client_pages
      }
    }
  } catch {
    // Sin acceso a Business Manager
  }

  const selection = await getStoredConnectionSelection(clientSlug);
  if (selection.selectedPageId && !byId.has(selection.selectedPageId)) {
    try {
      add(await fetchPageProfile(selection.selectedPageId, clientSlug));
    } catch {
      // Página guardada ya no accesible
    }
  }

  if (resolvedAccountIds.length) {
    const historyLinks = await buildAccountPageLinksFromAdHistory(clientSlug, resolvedAccountIds);
    const historyPageIds = new Set<string>();
    for (const pageIds of historyLinks.values()) {
      for (const pageId of pageIds) historyPageIds.add(pageId);
    }
    for (const pageId of historyPageIds) {
      if (byId.has(pageId)) continue;
      try {
        add(await fetchPageProfile(pageId, clientSlug));
      } catch {
        if (clientSlug === "predictacore" && knownPredictacorePageIds().includes(pageId)) {
          add(syntheticPredictacorePageProfile(pageId));
        }
      }
    }
  }

  if (clientSlug === "oxygengdl") {
    for (const pageId of knownOxygengdlPageIds()) {
      if (byId.has(pageId)) continue;
      try {
        add(await fetchPageProfile(pageId, clientSlug));
      } catch {
        // Sin permiso de lectura sobre esa Page ID
      }
    }
    if (![...byId.values()].some((p) => isOxygengdlBrandPage({ pageId: p.id, name: p.name, username: p.username, city: p.location?.city }))) {
      for (const username of ["oxygengdl"]) {
        try {
          const row = await metaGraphGet<GraphPage>(
            `/${username}`,
            { fields: PAGE_FIELDS },
            clientSlug,
          );
          if (row.id) add(mapGraphPage(row));
        } catch {
          // Username no resuelto con este token
        }
      }
    }
  }

  if (clientSlug === "predictacore") {
    const idsToProbe = [
      ...new Set([...knownPredictacorePageIds(), ...(await pageIdsFromAdHistory(clientSlug))]),
    ];
    for (const pageId of idsToProbe) {
      if (byId.has(pageId)) continue;
      try {
        add(await fetchPageProfile(pageId, clientSlug));
      } catch {
        if (knownPredictacorePageIds().includes(pageId)) {
          add(syntheticPredictacorePageProfile(pageId));
        }
      }
    }

    if (![...byId.values()].some((p) => isPredictacoreBrandPage({ id: p.id, name: p.name, username: p.username }))) {
      for (const username of PREDICTACORE_PAGE_USERNAMES) {
        try {
          const row = await metaGraphGet<GraphPage>(
            `/${username}`,
            { fields: PAGE_FIELDS },
            clientSlug,
          );
          if (row.id) add(mapGraphPage(row));
        } catch {
          // Username no resuelto con este token
        }
      }
    }
  }

  if (!byId.size) {
    throw new Error("No pudimos listar páginas de Facebook — reconecta y autoriza las Páginas de tu negocio.");
  }

  return [...byId.values()];
}
