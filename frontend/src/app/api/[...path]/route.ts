import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  allowedRoute,
  backendUrl,
  pointsToFrontend,
  sessionCookie,
} from "@/lib/gateway";

const noCache = { "Cache-Control": "private, no-store" };
const sessionOptions = { httpOnly: true, sameSite: "lax" as const, path: "/" };

function failure(status: number, message: string) {
  return NextResponse.json({ message }, { status, headers: noCache });
}

async function handle(
  request: NextRequest,
  context: RouteContext<"/api/[...path]">,
) {
  const method = request.method;
  const { path: segments } = await context.params;
  const path = segments.join("/");
  const login = method === "POST" && path === "auth/login";
  const logout = method === "POST" && path === "auth/logout";
  if (!logout && !allowedRoute(method, path))
    return failure(404, "Rota inexistente.");

  if (method !== "GET") {
    const origin = request.headers.get("origin");
    const expectedOrigin =
      process.env.RESERVA_WEB_ORIGIN ?? request.nextUrl.origin;
    if (origin !== expectedOrigin)
      return failure(403, "Origem da requisição não permitida.");
  }

  const jar = await cookies();
  const secure = (
    process.env.RESERVA_WEB_ORIGIN ?? request.nextUrl.origin
  ).startsWith("https:");
  if (logout) {
    jar.set(sessionCookie, "", { ...sessionOptions, secure, maxAge: 0 });
    return new Response(null, { status: 204, headers: noCache });
  }

  const token = jar.get(sessionCookie)?.value;
  if (!login && !token) return failure(401, "Entre para continuar.");

  const headers = new Headers();
  if (!login && token) headers.set("Authorization", "Bearer " + token);
  let body: string | undefined;
  if (method === "POST" || method === "PATCH") {
    if (
      !request.headers
        .get("content-type")
        ?.toLowerCase()
        .includes("application/json")
    ) {
      return failure(415, "Envie um corpo JSON.");
    }
    body = await request.text();
    if (body.length > 8192)
      return failure(413, "O corpo da requisição é grande demais.");
    headers.set("Content-Type", "application/json");
  }

  let upstream: Response;
  try {
    const target = backendUrl(path) + request.nextUrl.search;
    if (pointsToFrontend(target, request.nextUrl.origin)) {
      return failure(
        502,
        "Configure RESERVA_API_URL com o endereço do backend.",
      );
    }
    upstream = await fetch(target, {
      method,
      headers,
      body,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return failure(503, "Não foi possível acessar o servidor de reservas.");
  }

  if ((login || path === "auth/me") && upstream.status === 404) {
    return failure(
      502,
      "A API configurada não oferece a rota de autenticação.",
    );
  }
  if (login && upstream.ok) {
    const data = await upstream.json().catch(() => null);
    if (typeof data?.accessToken !== "string" || !data.accessToken)
      return failure(502, "Resposta de autenticação inválida.");
    jar.set(sessionCookie, data.accessToken, {
      ...sessionOptions,
      secure,
      maxAge: 15 * 60,
    });
    return new Response(null, { status: 204, headers: noCache });
  }

  if (!login && upstream.status === 401) {
    jar.set(sessionCookie, "", { ...sessionOptions, secure, maxAge: 0 });
  }
  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      ...noCache,
      "Content-Type":
        upstream.headers.get("Content-Type") ?? "application/json",
    },
  });
}

export { handle as GET, handle as POST, handle as PATCH, handle as DELETE };
