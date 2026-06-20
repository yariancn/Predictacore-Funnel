import type { MetaClientSlug } from "./clients";

export type NamedAdAccount = {
  adAccountId: string;
  adAccountName?: string;
};

/** Cuentas de otras marcas que suelen aparecer en el mismo login de Facebook. */
const CROSS_BRAND_NOISE = /pam|predicta|yarian|personal/i;

export function adAccountBelongsToClientBrand(
  clientSlug: MetaClientSlug,
  accountName: string,
): boolean {
  const n = accountName.toLowerCase().trim();
  if (!n) return true;

  switch (clientSlug) {
    case "oxygengdl":
      return /oxy|hyperbaric|gdl|oxygen/i.test(n) && !CROSS_BRAND_NOISE.test(n);
    case "pam-andander":
      return /pam|ander|nursery|garden|baby/i.test(n) && !/oxy|hyperbaric|predicta|yarian/i.test(n);
    case "oxy":
      return (
        /oxy|hyperbaric/i.test(n) &&
        !/pam|predicta|yarian|gdl|oxygengdl/i.test(n)
      );
    case "predictacore":
      return /predicta/i.test(n) && !/pam|ander|oxy|hyperbaric|yarian/i.test(n);
    case "trial":
      return true;
    default:
      return true;
  }
}

export function filterAdAccountsForClientBrand<T extends NamedAdAccount>(
  clientSlug: MetaClientSlug,
  accounts: T[],
): T[] {
  return accounts.filter((account) =>
    adAccountBelongsToClientBrand(clientSlug, account.adAccountName ?? ""),
  );
}

/** Alias usado en UI de onboarding — misma regla que oxygengdl. */
export function isRecommendedOxygengdlAccount(name?: string): boolean {
  return adAccountBelongsToClientBrand("oxygengdl", name ?? "");
}
