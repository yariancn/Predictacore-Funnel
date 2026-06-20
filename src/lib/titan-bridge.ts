import type { MetaClientSlug } from "./clients";

export type TitanBridge = {
  siteUrl: string;
  scanEntryUrl: string;
  landingForAds: string;
  product: "lite_scan" | "titan_report";
};

const PREDICTACORE_SCAN = "https://predictacore.ai/#terminal-section";

/** Puente Funnel → PredictaCore Titán (V5). Solo lectura de URLs — escaneos viven en V5/Neon. */
export function resolveTitanBridge(clientSlug: MetaClientSlug): TitanBridge {
  if (clientSlug === "predictacore") {
    return {
      siteUrl: "https://predictacore.ai",
      scanEntryUrl: PREDICTACORE_SCAN,
      landingForAds: PREDICTACORE_SCAN,
      product: "lite_scan",
    };
  }

  return {
    siteUrl: "https://predictacore.ai",
    scanEntryUrl: "https://predictacore.ai",
    landingForAds: "https://predictacore.ai",
    product: "lite_scan",
  };
}
