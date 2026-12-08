import { useRef, useState } from "react";
import { api } from "@/lib/client";
import type { Reservation } from "@/lib/contracts";
import {
  dateRange,
  Empty,
  isUpcoming,
  Notice,
  PageIntro,
  ReservationLabel,
  shortDate,
} from "./ui";
import type { ActionError } from "./ui";

export function Reservations({
  reservations,
  now,
  onBook,
  onError,
  onCancelled,
}: {
  reservations: Reservation[];
  now: number;
  onBook: () => void;
  onError: ActionError;
  onCancelled: () => void;
}) {
  const [target, setTarget] = useState<Reservation>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [filter, setFilter] = useState<"upcoming" | "history">("upcoming");
  const filtered = reservations.filter(
    (item) => isUpcoming(item, now) === (filter === "upcoming"),
  );
  const upcomingCount = reservations.filter((item) =>
    isUpcoming(item, now),
  ).length;
  if (filter === "history") filtered.reverse();

  function ask(item: Reservation, button: HTMLButtonElement) {
    setError("");
    setTarget(item);
    trigger.current = button;
    dialog.current?.showModal();
  }

  async function cancel() {
    if (!target || busy) return;
    setError("");
    setBusy(true);
    try {
      await api("reservations/" + target.id, { method: "DELETE" });
      dialog.current?.close();
      onCancelled();
    } catch (problem) {
      setError(onError(problem, "Não foi possível cancelar a reserva."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageIntro
        title="Minhas reservas"
        description="Acompanhe seus horários e consulte o histórico."
        action={
          <button className="button primary" onClick={onBook}>
            Nova reserva ↗
          </button>
        }
      />
      <section className="reservation-register">
        <div className="register-toolbar">
          <div className="filters" aria-label="Visualização de reservas">
            <button
              aria-pressed={filter === "upcoming"}
              onClick={() => setFilter("upcoming")}
            >
              Próximas
              <span className="tab-count" aria-hidden="true">
                {upcomingCount}
              </span>
            </button>
            <button
              aria-pressed={filter === "history"}
              onClick={() => setFilter("history")}
            >
              Histórico
              <span className="tab-count" aria-hidden="true">
                {reservations.length - upcomingCount}
              </span>
            </button>
          </div>
          <span className="register-count" role="status">
            {filtered.length} {filtered.length === 1 ? "reserva" : "reservas"}
          </span>
        </div>
        {filtered.length ? (
          <ul className="data-list reservation-list">
            {filtered.map((item) => (
              <li key={item.id}>
                <span className="reservation-date">
                  {shortDate(item.startsAt)}
                </span>
                <ReservationLabel item={item} />
                {filter === "upcoming" ? (
                  <button
                    className="small-action danger-text"
                    onClick={(event) => ask(item, event.currentTarget)}
                  >
                    Cancelar reserva
                  </button>
                ) : (
                  <span className="status">
                    {item.cancelledAt ? "Cancelada" : "Encerrada"}
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Empty
            title={
              filter === "upcoming"
                ? "Sem próximas reservas"
                : "Histórico vazio"
            }
            text={
              filter === "upcoming"
                ? "Escolha um recurso e um horário para fazer uma reserva."
                : "Reservas encerradas e canceladas aparecem aqui."
            }
            mark="calendar"
          />
        )}
      </section>
      <dialog
        className="cancel-dialog"
        ref={dialog}
        aria-labelledby="cancel-heading"
        onClose={() => trigger.current?.focus()}
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <h2 id="cancel-heading">Cancelar reserva?</h2>
        {target && (
          <p>
            {target.resource.name} · {dateRange(target)}. O horário será
            liberado para a equipe.
          </p>
        )}
        {error && <Notice>{error}</Notice>}
        <div className="dialog-actions">
          <button
            className="button secondary"
            disabled={busy}
            onClick={() => dialog.current?.close()}
          >
            Manter reserva
          </button>
          <button className="button danger" disabled={busy} onClick={cancel}>
            {busy ? "Cancelando…" : "Confirmar cancelamento"}
          </button>
        </div>
      </dialog>
    </>
  );
}
