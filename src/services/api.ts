export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
  options?: { idempotencyKey?: string },
): Promise<T> {
  let result: Response;
  try {
    result = await fetch(`/api/v1/${path}`, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        ...(method !== "GET"
          ? { "Idempotency-Key": options?.idempotencyKey ?? crypto.randomUUID() }
          : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new ApiError(
      "Sem conexão com o servidor. Seus dados não enviados foram preservados nesta tela.",
      0,
      "NETWORK_ERROR",
    );
  }
  let data;
  try {
    data = await result.json();
  } catch {
    throw new ApiError(
      "Resposta incompleta do servidor. Tente reenviar a mesma operação.",
      0,
      "INVALID_RESPONSE",
    );
  }
  if (!result.ok)
    throw new ApiError(
      data.error?.message ?? "Não foi possível concluir.",
      result.status,
      data.error?.code ?? "UNKNOWN",
      data.error?.fields,
    );
  return data as T;
}
