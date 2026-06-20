import Link from "next/link";
import { META_CLIENT_SLUGS, getClient } from "@/lib/meta/clients";
import { currentMetaTokenSourceLabel } from "@/lib/meta/connection-store";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const tokenSource = currentMetaTokenSourceLabel();

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-6 py-12">
      <p className="text-sm uppercase tracking-[0.25em] text-pc-funnel">Predictacore Funnel</p>
      <h1 className="mt-3 text-3xl font-extrabold text-white md:text-4xl">
        Meta → landing → conversión
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-pc-muted">
        Proyecto independiente de Predictacore Ads y Titán. Usa la misma extracción de activos Meta
        (cuentas, páginas, pares vinculados) para medir y optimizar funnels por cliente.
      </p>
      <p className="mt-3 rounded-lg border border-pc-funnel/30 bg-pc-funnel/5 px-4 py-3 text-xs text-slate-200">
        Token Meta: schema <span className="font-mono text-pc-funnel">{tokenSource}</span>{" "}
        (variable <span className="font-mono">FUNNEL_META_TOKEN_SOURCE</span>)
      </p>

      <section className="mt-10">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-pc-muted">Clientes</h2>
        <ul className="mt-4 space-y-3">
          {META_CLIENT_SLUGS.filter((slug) => slug !== "trial").map((slug) => {
            const client = getClient(slug);
            return (
              <li key={slug}>
                <Link
                  href={`/clients/${slug}`}
                  className="block rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-4 hover:border-pc-funnel/50"
                >
                  <span className="font-semibold text-white">{client.displayName}</span>
                  <span className="mt-1 block text-xs text-pc-muted">/{slug}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-10 terminal-box p-5 text-sm">
        <h2 className="font-semibold text-white">API de inventario</h2>
        <p className="mt-2 text-pc-muted">
          Misma lógica que Ads — todas las cuentas y páginas del token, más pares cuenta↔Page
          detectados en ads activos.
        </p>
        <code className="mt-3 block rounded bg-black/40 px-3 py-2 text-xs text-pc-funnel">
          GET /funnel/api/meta/asset-inventory?client=predictacore
        </code>
      </section>
    </main>
  );
}
