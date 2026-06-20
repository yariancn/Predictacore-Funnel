import { ZodError } from "zod";

export function formatApiError(error: unknown): { status: number; message: string } {
  if (error instanceof ZodError) {
    const message = error.issues.map((issue) => issue.message).join(". ");
    return { status: 400, message: message || "Datos inválidos" };
  }

  const message = error instanceof Error ? error.message : "Error inesperado";
  const isDbError = /database|NeonDb|fetch failed|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|getaddrinfo|railway\.internal/i.test(
    message,
  );

  if (isDbError) {
    return { status: 503, message: "Base de datos no disponible — intenta de nuevo en un momento." };
  }

  return { status: 400, message };
}
