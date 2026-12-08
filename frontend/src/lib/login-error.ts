export function loginErrorMessage(
  status: number | undefined,
  phase: "credentials" | "session",
) {
  if (status === 429)
    return "Muitas tentativas. Aguarde um minuto e tente novamente.";
  if (status === 403)
    return "Este endereço não tem permissão para iniciar sessão.";
  if (status === 404 || status === 502) {
    return "Rota de autenticação indisponível. Verifique o endereço da API.";
  }
  if (status === undefined || status >= 500) {
    return "Servidor de reservas indisponível. Tente novamente em instantes.";
  }
  if (phase === "session")
    return "Não foi possível iniciar a sessão. Tente entrar novamente.";
  if (status === 401) return "E-mail ou senha incorretos.";
  if (status === 400) return "Confira o formato do e-mail e preencha a senha.";
  return "Não foi possível entrar. Tente novamente.";
}
