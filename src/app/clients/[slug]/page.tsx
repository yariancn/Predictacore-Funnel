import Link from "next/link";
import { notFound } from "next/navigation";
import { buildMetaAssetInventory } from "@/lib/meta/meta-asset-inventory";
import {
  currentMetaTokenSourceLabel,
  getMetaTokenSource,
  getStoredConnectionSelection,
  hasClientOAuthConnection,
} from "@/lib/meta/connection-store";
import { saveMetaAssetSnapshot } from "@/lib/meta/asset-snapshots";
import { getClient, isMetaClientSlug, type MetaClientSlug } from "@/lib/meta/clients";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function ClientFunnelPage({ params }: Props) {
  const { slug } = await params;
  if (!isMetaClientSlug(slug)) notFound();

  const clientSlug = slug as MetaClientSlug;
  const client = getClient(clientSlug);
  const connected = await hasClientOAuthConnection(clientSlug);
  const selection = await getStoredConnectionSelection(clientSlug);
  const tokenSource = connected ? await getMetaTokenSource(clientSlug) : null;

  let inventory: Awaited<ReturnType<typeof buildMetaAssetInventory>> | null = null;
  let inventoryError: string | null = null;

  if (connected) {
    try {
      inventory = await buildMetaAssetInventory(clientSlug);
      await saveMetaAssetSnapshot(clientSlug, inventory);
    } catch (error) {
      inventoryError = error instanceof Error ? error.message : "No pudimos cargar inventario Meta";
    }
  }

  const recommendedPair =
    inventory?.linkedPairs.find((pair) => pair.brandRecommended) ?? inventory?.linkedPairs[0];

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-6 py-12">
      <Link href="/" className="text-sm text-pc-muted hover:text-white">
        ← Funnel
      </Link>
      <p className="mt-6 text-sm uppercase tracking-[0.25em] text-pc-funnel">Funnel · {client.displayName}</p>
      <h1 className="mt-3 text-3xl font-bold text-white">{client.displayName}</h1>

      {!connected ? (
        <div className="mt-8 rounded-xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm text-amber-100">
          <p>Sin token Meta para este cliente.</p>
          <p className="mt-2 text-pc-muted">
            Conecta OAuth en{" "}
            <a href="https://predictacore.ai/ads/clients/predictacore" className="text-pc-funnel underline">
              Predictacore Ads
            </a>{" "}
            (modo actual: lee tokens del schema <span className="font-mono">ads</span>).
          </p>
        </div>
      ) : (
        <>
          <p className="mt-4 text-sm text-pc-muted">
            Token desde <span className="font-mono text-pc-funnel">{tokenSource}</span> · schema config{" "}
            <span className="font-mono">{currentMetaTokenSourceLabel()}</span>
          </p>

          {selection.selectionConfirmed ? (
            <div className="mt-6 rounded-xl border border-pc-green/40 bg-pc-green/10 p-4 text-sm">
              <p className="font-medium text-pc-green">Par confirmado (Ads)</p>
              <p className="mt-1 font-mono text-xs text-slate-200">
                {selection.primaryAdAccountId} → {selection.selectedPageId}
              </p>
            </div>
          ) : null}

          {inventoryError ? (
            <p className="mt-6 text-sm text-red-300">{inventoryError}</p>
          ) : inventory ? (
            <div className="mt-8 space-y-6">
              <section className="terminal-box p-5">
                <h2 className="text-lg font-semibold text-white">Inventario Meta</h2>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
                  <div>
                    <dt className="text-pc-muted">Cuentas</dt>
                    <dd className="text-xl font-bold text-white">{inventory.counts.adAccountsFromToken}</dd>
                  </div>
                  <div>
                    <dt className="text-pc-muted">Páginas</dt>
                    <dd className="text-xl font-bold text-white">{inventory.counts.pagesDiscovered}</dd>
                  </div>
                  <div>
                    <dt className="text-pc-muted">Pares vinculados</dt>
                    <dd className="text-xl font-bold text-white">{inventory.counts.linkedPairs}</dd>
                  </div>
                  <div>
                    <dt className="text-pc-muted">Recomendados</dt>
                    <dd className="text-xl font-bold text-pc-green">
                      {inventory.counts.brandRecommendedAccounts}/{inventory.counts.brandRecommendedPages}
                    </dd>
                  </div>
                </dl>
              </section>

              {recommendedPair ? (
                <section className="rounded-xl border border-pc-green/40 bg-pc-green/5 p-5">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-pc-green">
                    Par recomendado para funnel
                  </h2>
                  <p className="mt-2 text-white">
                    {recommendedPair.adAccountName ?? recommendedPair.adAccountId}
                    <span className="mx-2 text-pc-muted">→</span>
                    {recommendedPair.pageName ?? recommendedPair.pageId}
                  </p>
                  <p className="mt-1 font-mono text-xs text-pc-muted">
                    Fuente: {recommendedPair.source}
                  </p>
                </section>
              ) : null}

              <section className="terminal-box p-5">
                <h2 className="text-sm font-semibold text-white">Próximo paso (Funnel v0.2)</h2>
                <ul className="mt-3 list-inside list-disc space-y-2 text-sm text-pc-muted">
                  <li>Etapas: impresión → clic → landing → escaneo Lite / compra</li>
                  <li>Atribución spend Meta vs outcomes Titán (Neon jobs_auditoria)</li>
                  <li>ROI por campaña y por par cuenta↔Page</li>
                </ul>
              </section>

              <a
                href={`/api/meta/asset-inventory?client=${clientSlug}`}
                className="inline-block text-sm text-pc-funnel hover:underline"
              >
                Ver JSON completo →
              </a>
            </div>
          ) : null}
        </>
      )}
    </main>
  );
}
