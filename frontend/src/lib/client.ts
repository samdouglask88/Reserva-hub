export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(
  path: string,
  options: { method?: string; data?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method: options.method,
    signal: options.signal,
    headers:
      options.data === undefined
        ? undefined
        : { "Content-Type": "application/json" },
    body: options.data === undefined ? undefined : JSON.stringify(options.data),
    cache: "no-store",
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => null);
    const message = Array.isArray(detail?.message)
      ? detail.message.join(" ")
      : detail?.message;
    throw new ApiError(
      response.status,
      message ?? "Falha ao acessar o servidor.",
    );
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

export function errorText(error: unknown, fallback: string) {
  if (!(error instanceof ApiError)) return fallback;
  if (error.status >= 500)
    return "Servidor indisponível. Tente novamente em instantes.";
  if (error.status === 401) return "Sua sessão terminou. Entre novamente.";
  if (error.status === 403) return "Seu perfil não tem acesso a esta operação.";
  if (error.status === 404)
    return "Este item já não está disponível. Atualize a página.";
  if (error.status === 400) return "Revise os campos e tente novamente.";
  return fallback;
}
