Reserva-hub


## Visão geral

- **Objetivo:** Gerenciar e reservar recursos compartilhados, evitando conflitos de horários.
- **Usuários:** Funcionários e administradores.
- **Recursos:** Salas de reunião, equipamentos e estações de trabalho.

## Requisitos funcionais

- RF01: Permitir que administradores cadastrem recursos.
- RF02: Permitir que funcionários reservem recursos disponíveis.
- RF03: Permitir que usuários cancelem suas próprias reservas.

## Regras de negócio

- Somente usuários autenticados podem realizar reservas.
- Somente administradores podem gerenciar recursos.
- Não permitir reservas com horários sobrepostos para o mesmo recurso.
- Não permitir reservas em recursos indisponíveis.
- A data de término deve ser posterior à data de início.
- Garantir a consistência em reservas simultâneas.

## Arquitetura

- Frontend: Next.js e TypeScript.
- Backend: NestJS e TypeScript.
- Banco de dados: PostgreSQL.
- ORM: Prisma.
- Infraestrutura local: Docker Compose.
- Comunicação: API REST.
- Autenticação: JWT e controle de acesso por perfil.

## Instalação e execução

1. Use Node.js 24 e Docker Compose. Configure o PostgreSQL, execute as migrações e inicie a API conforme o [guia do backend](backend/README.md).
2. Provisione as contas de acesso pelo comando descrito no guia do backend e inicie a interface conforme o [guia do frontend](frontend/README.md).
3. Use as instruções de validação nos dois guias. Os testes de integração do backend usam um banco PostgreSQL separado.

As skills empregadas, suas fontes e as condições de redistribuição estão no [registro de skills](.agents/SKILLS.md).
