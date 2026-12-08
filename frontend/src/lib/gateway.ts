export const sessionCookie = "reserva_session";
const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const routes: Record<string, RegExp> = {
  GET: new RegExp(
    `^(auth/me|resources|resources/manage|resources/${uuid}/availability|reservations)$`,
    "i",
  ),
  POST: /^(auth\/login|resources|reservations)$/,
  PATCH: new RegExp(`^resources/${uuid}$`, "i"),
  DELETE: new RegExp(`^reservations/${uuid}$`, "i"),
};

export function allowedRoute(method: string, path: string) {
  return routes[method]?.test(path) ?? false;
}

export function backendUrl(path: string) {
  return (
    (process.env.RESERVA_API_URL ?? "http://127.0.0.1:3000").replace(
      /\/+$/,
      "",
    ) +
    "/" +
    path
  );
}

export function pointsToFrontend(target: string, frontendOrigin: string) {
  const upstream = new URL(target);
  const frontend = new URL(frontendOrigin);
  const loopback = new Set(["localhost", "127.0.0.1", "[::1]"]);
  return (
    upstream.protocol === frontend.protocol &&
    upstream.port === frontend.port &&
    (upstream.hostname === frontend.hostname ||
      (loopback.has(upstream.hostname) && loopback.has(frontend.hostname)))
  );
}
