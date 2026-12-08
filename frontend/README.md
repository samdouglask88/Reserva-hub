# Frontend do Reserva Hub

Aplicação Next.js para consultar e reservar recursos compartilhados. Administradores também podem cadastrar, editar, desativar e reativar recursos. A agenda usa os dados do titular retornados pela API. O navegador envia as chamadas ao Next.js na mesma origem. O JWT permanece em um cookie HttpOnly e o servidor NestJS aplica as permissões.

## Execução local

Com o PostgreSQL migrado e o backend em execução na porta 3000, provisione as contas conforme o [guia do backend](../backend/README.md).

```powershell
cd frontend
npm ci
npm run dev -- --port 3001
```

Abra `http://localhost:3001`. Se a API usar outro endereço, copie `frontend/.env.example` para `frontend/.env.local` e ajuste as variáveis abaixo. Elas também podem ser definidas no ambiente do servidor Next.js.

| Variável | Finalidade |
| --- | --- |
| `RESERVA_API_URL` | Endereço da API que o Next.js pode acessar. O padrão é `http://127.0.0.1:3000`. |
| `RESERVA_WEB_ORIGIN` | Origem pública, sem barra final. Configure-a se houver um proxy reverso ou terminação TLS. Quando ausente, usa a origem recebida pelo Next.js. Com HTTPS, o cookie recebe o atributo `Secure`. |

A API não precisa ser exposta ao navegador. No fluxo com o proxy do Next.js, o limitador de login do NestJS recebe as conexões do proxy e pode contabilizá-las sob o mesmo IP.

Se o Next.js estiver na porta 3000, execute o NestJS em outra porta e configure `RESERVA_API_URL` com o endereço dele. A chamada do navegador deve ser `POST /api/auth/login`. O proxy encaminha a requisição para `POST /auth/login` no NestJS. Antes do login, `GET /api/auth/me` retorna `401` enquanto não houver sessão.

## Validação

```powershell
npm test
npm run lint
npm run build
```
