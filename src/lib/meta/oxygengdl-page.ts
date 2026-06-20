/** Page ID vía @oxygengdl (Graph API con token OAuth). */
export const OXYGENGDL_PAGE_ID = "108199112099175";

/** ID legacy en docs/Ad Library — puede no coincidir con la Page activa. */
export const OXYGENGDL_LEGACY_PAGE_ID = "100087652262630";

/** Página distinta — Hiperbaricgdl no es Oxygengdl. */
export const HIPERBARICGDL_PAGE_ID = "107017295551063";

export function knownOxygengdlPageIds(): string[] {
  const fromEnv = process.env.META_OXYGENGDL_PAGE_ID?.trim();
  return [...new Set([fromEnv, OXYGENGDL_PAGE_ID, OXYGENGDL_LEGACY_PAGE_ID].filter(Boolean) as string[])];
}

export type OxygengdlPageLike = {
  pageId?: string;
  id?: string;
  name: string;
  username?: string;
  city?: string;
};

export function isHiperbaricgdlPage(page: OxygengdlPageLike): boolean {
  const id = page.pageId ?? page.id ?? "";
  if (id === HIPERBARICGDL_PAGE_ID) return true;
  return /hiperbaricgdl/i.test(page.name.trim());
}

/** Solo la Página Oxygengdl (@oxygengdl) — no Hiperbaricgdl ni otras marcas GDL. */
export function isOxygengdlBrandPage(page: OxygengdlPageLike): boolean {
  if (isHiperbaricgdlPage(page)) return false;

  const id = page.pageId ?? page.id ?? "";
  if (knownOxygengdlPageIds().includes(id)) return true;

  const name = page.name.trim();
  const username = (page.username ?? "").replace(/^@/, "").toLowerCase();

  if (/^oxygengdl$/i.test(name)) return true;
  if (username === "oxygengdl") return true;
  return false;
}

export function oxygengdlPagePickerLabel(page: OxygengdlPageLike): string | undefined {
  if (/^oxygengdl$/i.test(page.name.trim())) return undefined;
  if (isOxygengdlBrandPage(page)) return "Oxygengdl";
  return undefined;
}
