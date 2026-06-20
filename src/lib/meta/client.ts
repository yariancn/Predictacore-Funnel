import { getMetaAccessTokenForClient } from "./connection-store";
import type { MetaClientSlug } from "./clients";

const GRAPH_VERSION = "v25.0";
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;

export class MetaApiError extends Error {
  constructor(
    message: string,
    public readonly code?: number,
    public readonly subcode?: number,
    public readonly userTitle?: string,
    public readonly userMessage?: string,
    public readonly fbtraceId?: string,
  ) {
    super(message);
    this.name = "MetaApiError";
  }
}

type MetaErrorPayload = {
  message?: string;
  code?: number;
  error_subcode?: number;
  error_user_title?: string;
  error_user_msg?: string;
  fbtrace_id?: string;
};

function metaErrorFromPayload(error: MetaErrorPayload): MetaApiError {
  const detail =
    [error.error_user_title, error.error_user_msg, error.message].filter(Boolean).join(" — ") ||
    "Error Meta API";
  const withSubcode = error.error_subcode ? `${detail} (subcode ${error.error_subcode})` : detail;
  return new MetaApiError(
    withSubcode,
    error.code,
    error.error_subcode,
    error.error_user_title,
    error.error_user_msg,
    error.fbtrace_id,
  );
}

export async function metaGraphGet<T>(
  path: string,
  params: Record<string, string> = {},
  clientSlug: MetaClientSlug = "pam-andander",
): Promise<T> {
  const token = await getMetaAccessTokenForClient(clientSlug);
  const url = new URL(`${GRAPH_BASE}${path.startsWith("/") ? path : `/${path}`}`);
  url.searchParams.set("access_token", token);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const response = await fetch(url.toString(), {
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const raw = await response.text();

  let json: { data?: T; error?: MetaErrorPayload };
  try {
    json = JSON.parse(raw) as typeof json;
  } catch {
    throw new MetaApiError(`Respuesta Meta no JSON: ${raw.slice(0, 200)}`);
  }

  if (json.error) {
    throw metaErrorFromPayload(json.error);
  }

  return json as T;
}

export async function metaGraphPost<T>(
  path: string,
  body: Record<string, string>,
  clientSlug: MetaClientSlug = "pam-andander",
): Promise<T> {
  const token = await getMetaAccessTokenForClient(clientSlug);
  const url = new URL(`${GRAPH_BASE}${path.startsWith("/") ? path : `/${path}`}`);
  const form = new URLSearchParams();
  form.set("access_token", token);
  for (const [key, value] of Object.entries(body)) {
    form.set(key, value);
  }

  const response = await fetch(url.toString(), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });

  const raw = await response.text();
  let json: { error?: MetaErrorPayload } & T;
  try {
    json = JSON.parse(raw) as typeof json;
  } catch {
    throw new MetaApiError(`Respuesta Meta no JSON: ${raw.slice(0, 200)}`);
  }

  if (json.error) {
    throw metaErrorFromPayload(json.error);
  }

  return json as T;
}

export async function metaUploadAdImage(
  adAccountId: string,
  imageBytes: Buffer,
  filename = "creative.jpg",
  clientSlug: MetaClientSlug = "pam-andander",
): Promise<string> {
  const token = await getMetaAccessTokenForClient(clientSlug);
  const actId = adAccountId.startsWith("act_") ? adAccountId : `act_${adAccountId}`;
  const url = `${GRAPH_BASE}/${actId}/adimages`;

  const form = new FormData();
  form.set("access_token", token);
  form.append("filename", new Blob([new Uint8Array(imageBytes)]), filename);

  const response = await fetch(url, { method: "POST", body: form, cache: "no-store", signal: AbortSignal.timeout(30_000) });
  const json = (await response.json()) as {
    images?: Record<string, { hash?: string }>;
    error?: MetaErrorPayload;
  };

  if (json.error) {
    throw metaErrorFromPayload(json.error);
  }

  const hash = Object.values(json.images ?? {})[0]?.hash;
  if (!hash) throw new MetaApiError("Meta no devolvió hash de imagen");
  return hash;
}

export async function metaGraphGetPaged<TItem>(
  path: string,
  params: Record<string, string>,
  maxItems = 50,
  clientSlug: MetaClientSlug = "pam-andander",
): Promise<TItem[]> {
  const token = await getMetaAccessTokenForClient(clientSlug);
  const items: TItem[] = [];
  let nextUrl: string | null = null;

  const first = new URL(`${GRAPH_BASE}${path.startsWith("/") ? path : `/${path}`}`);
  first.searchParams.set("access_token", token);
  for (const [key, value] of Object.entries(params)) {
    first.searchParams.set(key, value);
  }
  nextUrl = first.toString();

  while (nextUrl && items.length < maxItems) {
    const response = await fetch(nextUrl, { cache: "no-store" });
    const json = (await response.json()) as {
      data?: TItem[];
      paging?: { next?: string };
      error?: MetaErrorPayload;
    };

    if (json.error) {
      throw metaErrorFromPayload(json.error);
    }

    items.push(...(json.data ?? []));
    nextUrl = json.paging?.next ?? null;
  }

  return items.slice(0, maxItems);
}
