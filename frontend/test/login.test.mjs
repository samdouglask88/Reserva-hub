import assert from "node:assert/strict";
import { test } from "node:test";
import { loginErrorMessage } from "../src/lib/login-error.ts";
import { pointsToFrontend } from "../src/lib/gateway.ts";

test("recognizes the local frontend across localhost aliases", () => {
  assert.equal(
    pointsToFrontend(
      "http://127.0.0.1:3000/auth/login",
      "http://localhost:3000",
    ),
    true,
  );
  assert.equal(
    pointsToFrontend(
      "http://127.0.0.1:3001/auth/login",
      "http://localhost:3000",
    ),
    false,
  );
});

test("distinguishes rejected credentials, missing routes and session errors", () => {
  assert.match(
    loginErrorMessage(401, "credentials"),
    /E-mail ou senha incorretos/,
  );
  assert.match(loginErrorMessage(401, "session"), /iniciar a sessão/);
  assert.match(loginErrorMessage(404, "credentials"), /Rota de autenticação/);
  assert.match(
    loginErrorMessage(503, "session"),
    /Servidor de reservas indisponível/,
  );
});
