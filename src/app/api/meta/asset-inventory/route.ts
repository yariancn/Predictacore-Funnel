import { NextResponse } from "next/server";
import { formatApiError } from "@/lib/api-error";
import { isMetaClientSlug } from "@/lib/meta/clients";
import { hasClientOAuthConnection } from "@/lib/meta/connection-store";
import { buildMetaAssetInventory } from "@/lib/meta/meta-asset-inventory";
import { saveMetaAssetSnapshot } from "@/lib/meta/asset-snapshots";

export const maxDuration = 60;

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const client = url.searchParams.get("client") ?? "predictacore";

    if (!isMetaClientSlug(client)) {
      return NextResponse.json({ error: "Cliente no válido" }, { status: 400 });
    }

    const connected = await hasClientOAuthConnection(client);
    if (!connected) {
      return NextResponse.json(
        {
          error:
            "Sin token Meta. Conecta el cliente en Predictacore Ads primero (FUNNEL_META_TOKEN_SOURCE=ads).",
        },
        { status: 400 },
      );
    }

    const inventory = await buildMetaAssetInventory(client);
    await saveMetaAssetSnapshot(client, inventory);
    return NextResponse.json(inventory);
  } catch (error) {
    const { status, message } = formatApiError(error);
    return NextResponse.json({ error: message }, { status });
  }
}
