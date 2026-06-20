export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "/funnel";

export const APP_NAME = "Predictacore Funnel";
export const SUITE_NAME = "Predictacore";

export function absoluteAppUrl(pathAndQuery: string): string {
  const origin = (process.env.APP_ORIGIN ?? "https://predictacore.ai").replace(/\/$/, "");
  const base = BASE_PATH.replace(/\/$/, "") || "";
  const suffix = pathAndQuery.startsWith("/") ? pathAndQuery : `/${pathAndQuery}`;
  if (base && suffix.startsWith(base)) return `${origin}${suffix}`;
  return `${origin}${base}${suffix}`;
}
