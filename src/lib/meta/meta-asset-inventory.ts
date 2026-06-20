import { metaGraphGetPaged } from "./client";
import { adAccountBelongsToClientBrand } from "./client-brand-accounts";
import { getMetaAccessTokenForClient, getStoredAdAccountIds } from "./connection-store";
import { normalizeAdAccountId, type MetaClientSlug } from "./clients";
import { buildAccountPageLinksFromAdHistory } from "./page-from-ad-history";
import { listPickerPageProfiles, type MetaPageProfile } from "./fetch-page-profile";

export type InventoryAdAccount = {
  adAccountId: string;
  adAccountName?: string;
  accountSuffix: string;
  brandRecommended: boolean;
};

export type InventoryPage = {
  pageId: string;
  name: string;
  username?: string;
  category?: string;
  city?: string;
  brandRecommended: boolean;
};

export type LinkedAccountPagePair = {
  adAccountId: string;
  adAccountName?: string;
  pageId: string;
  pageName?: string;
  source: "ad_history" | "assigned_pages";
  brandRecommended: boolean;
};

export type MetaAssetInventory = {
  clientSlug: MetaClientSlug;
  adAccounts: InventoryAdAccount[];
  pages: InventoryPage[];
  linkedPairs: LinkedAccountPagePair[];
  counts: {
    adAccountsFromToken: number;
    pagesDiscovered: number;
    linkedPairs: number;
    brandRecommendedAccounts: number;
    brandRecommendedPages: number;
  };
};

type GraphAdAccount = { account_id?: string; name?: string };

function accountSuffix(adAccountId: string): string {
  return adAccountId.replace(/^act_/, "").slice(-4);
}

/** Todas las cuentas publicitarias del token OAuth — sin filtro de marca. */
export async function listAllOAuthAdAccounts(
  clientSlug: MetaClientSlug,
): Promise<InventoryAdAccount[]> {
  const token = await getMetaAccessTokenForClient(clientSlug);
  const byId = new Map<string, InventoryAdAccount>();
  let nextUrl: string | null =
    `https://graph.facebook.com/v25.0/me/adaccounts?fields=account_id,name&limit=100&access_token=${encodeURIComponent(token)}`;

  while (nextUrl) {
    const response = await fetch(nextUrl, { cache: "no-store" });
    const json = (await response.json()) as {
      data?: GraphAdAccount[];
      paging?: { next?: string };
      error?: { message?: string };
    };
    if (json.error) {
      throw new Error(json.error.message ?? "No pudimos listar cuentas publicitarias");
    }

    for (const row of json.data ?? []) {
      if (!row.account_id) continue;
      const adAccountId = normalizeAdAccountId(row.account_id);
      byId.set(adAccountId, {
        adAccountId,
        adAccountName: row.name?.trim() || undefined,
        accountSuffix: accountSuffix(adAccountId),
        brandRecommended: adAccountBelongsToClientBrand(clientSlug, row.name?.trim() ?? ""),
      });
    }
    nextUrl = json.paging?.next ?? null;
  }

  return [...byId.values()];
}

function mapInventoryPage(page: MetaPageProfile, clientSlug: MetaClientSlug): InventoryPage {
  return {
    pageId: page.id,
    name: page.name,
    username: page.username,
    category: page.category,
    city: page.location?.city,
    brandRecommended: pageBelongsToClientBrand(clientSlug, page),
  };
}

function pageBelongsToClientBrand(clientSlug: MetaClientSlug, page: MetaPageProfile): boolean {
  const label = [page.name, page.username, page.category].filter(Boolean).join(" ");
  return adAccountBelongsToClientBrand(clientSlug, label);
}

async function probeAssignedPageLinks(
  clientSlug: MetaClientSlug,
  adAccountIds: string[],
  pageNameById: Map<string, string>,
  accountNameById: Map<string, string | undefined>,
): Promise<LinkedAccountPagePair[]> {
  const pairs: LinkedAccountPagePair[] = [];
  const seen = new Set<string>();

  for (const adAccountId of adAccountIds.slice(0, 25)) {
    try {
      const rows = await metaGraphGetPaged<{ id: string; name?: string }>(
        `/${adAccountId}/assigned_pages`,
        { fields: "id,name", limit: "25" },
        25,
        clientSlug,
      );
      for (const row of rows) {
        if (!row.id) continue;
        const key = `${adAccountId}:${row.id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        pairs.push({
          adAccountId,
          adAccountName: accountNameById.get(adAccountId),
          pageId: row.id,
          pageName: row.name ?? pageNameById.get(row.id),
          source: "assigned_pages",
          brandRecommended:
            adAccountBelongsToClientBrand(clientSlug, accountNameById.get(adAccountId) ?? "") &&
            pageBelongsToClientBrand(clientSlug, {
              id: row.id,
              name: row.name ?? pageNameById.get(row.id) ?? row.id,
              username: undefined,
            }),
        });
      }
    } catch {
      // assigned_pages no disponible en esta cuenta
    }
  }

  return pairs;
}

/** Inventario completo del token: cuentas, páginas y pares ya vinculados en la práctica. */
export async function buildMetaAssetInventory(
  clientSlug: MetaClientSlug,
): Promise<MetaAssetInventory> {
  const adAccounts = await listAllOAuthAdAccounts(clientSlug);
  const adAccountIds = adAccounts.map((account) => account.adAccountId);

  const pageProfiles = await listPickerPageProfiles(clientSlug, adAccountIds);
  const pages = pageProfiles.map((page) => mapInventoryPage(page, clientSlug));
  const pageNameById = new Map(pages.map((page) => [page.pageId, page.name]));
  const accountNameById = new Map(
    adAccounts.map((account) => [account.adAccountId, account.adAccountName]),
  );

  const historyLinks = await buildAccountPageLinksFromAdHistory(clientSlug, adAccountIds);
  const linkedPairs: LinkedAccountPagePair[] = [];
  const seen = new Set<string>();

  for (const [adAccountId, pageIds] of historyLinks) {
    for (const pageId of pageIds) {
      const key = `${adAccountId}:${pageId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      linkedPairs.push({
        adAccountId,
        adAccountName: accountNameById.get(adAccountId),
        pageId,
        pageName: pageNameById.get(pageId),
        source: "ad_history",
        brandRecommended:
          adAccountBelongsToClientBrand(clientSlug, accountNameById.get(adAccountId) ?? "") &&
          pageBelongsToClientBrand(clientSlug, {
            id: pageId,
            name: pageNameById.get(pageId) ?? pageId,
            username: undefined,
          }),
      });
    }
  }

  for (const pair of await probeAssignedPageLinks(
    clientSlug,
    adAccountIds,
    pageNameById,
    accountNameById,
  )) {
    const key = `${pair.adAccountId}:${pair.pageId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    linkedPairs.push(pair);
  }

  linkedPairs.sort(
    (a, b) => Number(b.brandRecommended) - Number(a.brandRecommended),
  );

  return {
    clientSlug,
    adAccounts,
    pages,
    linkedPairs,
    counts: {
      adAccountsFromToken: adAccounts.length,
      pagesDiscovered: pages.length,
      linkedPairs: linkedPairs.length,
      brandRecommendedAccounts: adAccounts.filter((account) => account.brandRecommended).length,
      brandRecommendedPages: pages.filter((page) => page.brandRecommended).length,
    },
  };
}

/** IDs almacenados en OAuth + refresh en vivo si hace falta. */
export async function resolveInventoryAdAccountIds(
  clientSlug: MetaClientSlug,
): Promise<string[]> {
  const stored = (await getStoredAdAccountIds(clientSlug)).map(normalizeAdAccountId);
  if (stored.length) return stored;

  const live = await listAllOAuthAdAccounts(clientSlug);
  return live.map((account) => account.adAccountId);
}
