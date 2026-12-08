import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { flushSync } from "react-dom";
import { api } from "@/lib/client";
import {
  resourceTypes,
  type Resource,
  type ResourceType,
} from "@/lib/contracts";
import {
  Empty,
  Notice,
  PageIntro,
  ResourceLabel,
  type ActionError,
} from "./ui";

export function Inventory({
  resources,
  onError,
  onChange,
}: {
  resources: Resource[];
  onError: ActionError;
  onChange: () => void;
}) {
  const [editing, setEditing] = useState<Resource>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [formVersion, setFormVersion] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const visible = resources.filter(
    (item) =>
      item.name
        .toLocaleLowerCase("pt-BR")
        .includes(query.trim().toLocaleLowerCase("pt-BR")) &&
      (filter === "all" || item.active === (filter === "active")),
  );

  function open(button: HTMLButtonElement, resource?: Resource) {
    trigger.current = button;
    flushSync(() => {
      setEditing(resource);
      setFormVersion((value) => value + 1);
      setError("");
      setSuccess("");
    });
    dialog.current?.showModal();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get("name") ?? "").trim();
    if (!name) {
      setError("Informe o nome do recurso.");
      return;
    }
    const type = fields.get("type") as ResourceType;
    setBusy(true);
    setError("");
    try {
      if (editing)
        await api("resources/" + editing.id, {
          method: "PATCH",
          data: { name, type, active: fields.has("active") },
        });
      else await api("resources", { method: "POST", data: { name, type } });
      dialog.current?.close();
      setSuccess(editing ? "Recurso atualizado." : "Recurso cadastrado.");
      onChange();
    } catch (problem) {
      setError(onError(problem, "Não foi possível salvar o recurso."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageIntro
        title="Gerenciar recursos"
        description="Organize o inventário e controle o que a equipe pode reservar."
        action={
          <button
            className="button primary"
            onClick={(event) => open(event.currentTarget)}
          >
            Cadastrar recurso
          </button>
        }
      />
      {success && <Notice tone="success">{success}</Notice>}
      <section className="inventory-panel" aria-label="Inventário de recursos">
        <div className="catalog-tools inventory-toolbar">
          <label className="search">
            Buscar por nome
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <label>
            Situação
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="all">Todos</option>
              <option value="active">Ativos</option>
              <option value="inactive">Inativos</option>
            </select>
          </label>
        </div>
        <p className="result-count inventory-count" role="status">
          Exibindo {visible.length} de {resources.length}{" "}
          {resources.length === 1 ? "recurso" : "recursos"}
        </p>
        {visible.length ? (
          <table className="inventory-table">
            <thead>
              <tr>
                <th scope="col">Recurso</th>
                <th scope="col">Situação</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr key={item.id}>
                  <td>
                    <ResourceLabel resource={item} />
                  </td>
                  <td>
                    <span className={"status " + (item.active ? "active" : "")}>
                      {item.active ? "Ativo" : "Inativo"}
                    </span>
                  </td>
                  <td>
                    <button
                      className="small-action"
                      aria-label={"Editar " + item.name}
                      onClick={(event) => open(event.currentTarget, item)}
                    >
                      Editar ↗
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty
            title={resources.length ? "Nenhum resultado" : "Inventário vazio"}
            text={
              resources.length
                ? "Altere a busca ou o filtro de situação."
                : "Cadastre o primeiro recurso compartilhado da equipe."
            }
          />
        )}
      </section>
      <dialog
        ref={dialog}
        aria-labelledby="resource-dialog-title"
        onClose={() => trigger.current?.focus()}
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <h2 id="resource-dialog-title">
          {editing ? "Editar recurso" : "Cadastrar recurso"}
        </h2>
        <form key={formVersion} onSubmit={submit} className="dialog-form">
          <label htmlFor="resource-name">Nome do recurso</label>
          <input
            id="resource-name"
            name="name"
            maxLength={120}
            defaultValue={editing?.name}
            required
            disabled={busy}
          />
          <label htmlFor="resource-type">Tipo</label>
          <select
            id="resource-type"
            name="type"
            defaultValue={editing?.type ?? "ROOM"}
            disabled={busy}
          >
            {Object.entries(resourceTypes).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {editing && (
            <label className="checkbox-label">
              <input
                type="checkbox"
                name="active"
                defaultChecked={editing.active}
                disabled={busy}
              />
              Recurso ativo
            </label>
          )}
          {error && <Notice>{error}</Notice>}
          <div className="dialog-actions">
            <button
              type="button"
              className="button secondary"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              Voltar
            </button>
            <button className="button primary" disabled={busy}>
              {busy ? "Salvando…" : "Salvar recurso"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
