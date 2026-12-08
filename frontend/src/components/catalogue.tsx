import { useState } from "react";
import {
  resourceTypes,
  type Resource,
  type ResourceType,
} from "@/lib/contracts";
import { Empty, Mark, PageIntro } from "./ui";

const icons = { ROOM: "room", EQUIPMENT: "screen", WORKSTATION: "desk" };

export function Catalogue({
  resources,
  onBook,
}: {
  resources: Resource[];
  onBook: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<ResourceType | "">("");
  const visible = resources.filter(
    (item) =>
      (!type || type === item.type) &&
      item.name
        .toLocaleLowerCase("pt-BR")
        .includes(query.trim().toLocaleLowerCase("pt-BR")),
  );
  return (
    <>
      <PageIntro
        title="Catálogo de recursos"
        description="Encontre o recurso certo para o seu próximo compromisso."
      />
      <div className="catalog-tools catalogue-toolbar">
        <label className="search">
          Buscar por nome
          <input
            type="search"
            placeholder="Ex.: sala, projetor…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div className="filters" aria-label="Tipo de recurso">
          <button aria-pressed={!type} onClick={() => setType("")}>
            Todos
          </button>
          {(Object.keys(resourceTypes) as ResourceType[]).map((key) => (
            <button
              key={key}
              aria-pressed={type === key}
              onClick={() => setType(key)}
            >
              {resourceTypes[key]}
            </button>
          ))}
        </div>
      </div>
      <p className="result-count" role="status">
        {visible.length} {visible.length === 1 ? "recurso" : "recursos"}
      </p>
      {visible.length ? (
        <ul className="catalog-grid">
          {visible.map((resource) => (
            <li
              key={resource.id}
              className={"catalog-item type-" + resource.type.toLowerCase()}
            >
              <div className="catalog-visual" aria-hidden="true">
                <Mark name={icons[resource.type]} />
              </div>
              <div className="catalog-copy">
                <p>{resourceTypes[resource.type]}</p>
                <h2>{resource.name}</h2>
              </div>
              <div className="catalog-action">
                <button
                  className="small-action"
                  aria-label={"Consultar " + resource.name}
                  onClick={() => onBook(resource.id)}
                >
                  Consultar horários <span aria-hidden="true">↗</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty
          title={
            resources.length
              ? "Nenhum recurso encontrado"
              : "O catálogo está vazio"
          }
          text={
            resources.length
              ? "Tente outro nome ou tipo de recurso."
              : "Os recursos ativos aparecem aqui após o cadastro."
          }
        />
      )}
    </>
  );
}
