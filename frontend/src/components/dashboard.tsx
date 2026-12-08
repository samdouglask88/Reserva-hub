import { useState } from "react";
import { dayOverlaps } from "@/lib/calendar";
import type { Reservation, Resource } from "@/lib/contracts";
import { Calendar } from "./calendar";
import {
  dateRange,
  Empty,
  Mark,
  PageIntro,
  ReservationLabel,
  shortDate,
} from "./ui";

export function Dashboard({
  resources,
  upcoming,
  onBook,
}: {
  resources: Resource[];
  upcoming: Reservation[];
  onBook: (id?: string, day?: string) => void;
}) {
  const [day, setDay] = useState("");
  const next = upcoming[0];
  const includes = (item: Reservation, date: string) =>
    dayOverlaps(date, item.startsAt, item.endsAt);
  const visible = day
    ? upcoming.filter((item) => includes(item, day))
    : upcoming.slice(0, 5);

  return (
    <>
      <PageIntro
        title="Visão geral"
        description="Sua agenda e os recursos compartilhados da equipe."
        action={
          <button
            className="button primary"
            onClick={() => onBook(undefined, day)}
          >
            Nova reserva <span aria-hidden="true">↗</span>
          </button>
        }
      />
      <section className="dashboard-brief" aria-label="Resumo da agenda">
        <div className="brief-next">
          <div className="brief-icon">
            <Mark name="calendar" />
          </div>
          <div>
            <p>Próxima reserva</p>
            <h2>{next ? next.resource.name : "Nenhum horário agendado"}</h2>
            {next && <p className="brief-detail">{dateRange(next)}</p>}
          </div>
        </div>
        <dl className="brief-metrics">
          <div>
            <dt>Recursos ativos</dt>
            <dd>{resources.length}</dd>
          </div>
          <div>
            <dt>Reservas em aberto</dt>
            <dd>{upcoming.length}</dd>
          </div>
        </dl>
      </section>
      <div className="dashboard-grid">
        <section className="dashboard-agenda">
          <div className="section-title">
            <h2>
              {day
                ? "Reservas de " + shortDate(day + "T12:00")
                : "Próximas reservas"}
            </h2>
            {day ? (
              <button className="small-action" onClick={() => setDay("")}>
                Limpar filtro
              </button>
            ) : (
              <a href="#minhas-reservas">Ver agenda ↗</a>
            )}
          </div>
          {visible.length ? (
            <ul className="data-list agenda-list">
              {visible.map((item) => (
                <li key={item.id}>
                  <ReservationLabel item={item} />
                  <span className="status active">Confirmada</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty
              title={
                day
                  ? "Nenhuma reserva neste dia"
                  : "Você ainda não tem próximas reservas"
              }
              text={
                day
                  ? "Selecione outro dia ou veja os horários disponíveis."
                  : "Escolha um recurso no catálogo para começar."
              }
              mark="calendar"
            />
          )}
          <a className="catalog-link" href="#catalogo">
            <span>
              <strong>Explorar catálogo</strong>
              <small>Salas, equipamentos e estações de trabalho</small>
            </span>
            <span className="catalog-link-arrow" aria-hidden="true">
              ↗
            </span>
          </a>
        </section>
        <section className="dashboard-calendar">
          <h2>Calendário pessoal</h2>
          <Calendar
            selected={day}
            onSelect={(value) => setDay(value === day ? "" : value)}
            marked={(value) => upcoming.some((item) => includes(item, value))}
          />
          <div className="calendar-footer">
            <span>
              <i aria-hidden="true" /> Com reserva
            </span>
            <button
              type="button"
              className="small-action"
              onClick={() => onBook(undefined, day)}
            >
              Consultar horários ↗
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
