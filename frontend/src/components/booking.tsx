import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "@/lib/client";
import { resourceTypes } from "@/lib/contracts";
import type { Resource } from "@/lib/contracts";
import { toBookingPeriod } from "@/lib/period";
import { Mark, Notice, PageIntro } from "./ui";
import type { ActionError } from "./ui";
import { Calendar } from "./calendar";
import { AvailabilitySlots } from "./availability-slots";

export function Booking({
  resources,
  initialResource,
  initialDay,
  onError,
  onBooked,
}: {
  resources: Resource[];
  initialResource: string;
  initialDay: string;
  onError: ActionError;
  onBooked: () => void;
}) {
  const [selection, setSelection] = useState(initialResource);
  const [day, setDay] = useState(initialDay);
  const [start, setStart] = useState(initialDay ? initialDay + "T09:00" : "");
  const [end, setEnd] = useState(initialDay ? initialDay + "T10:00" : "");
  const [busy, setBusy] = useState(false);
  const [availability, setAvailability] = useState<boolean | null>(null);
  const [error, setError] = useState("");
  const [slotRevision, setSlotRevision] = useState(0);
  const summaryTitle = useRef<HTMLHeadingElement>(null);
  const selected = resources.find((item) => item.id === selection);

  function resetResult() {
    setAvailability(null);
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !selected) return;
    const period = toBookingPeriod(start, end);
    if (!period) {
      setError(
        "Informe um início e um término válidos. O término deve ser posterior ao início.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (availability === true) {
        await api("reservations", {
          method: "POST",
          data: { resourceId: selected.id, ...period },
        });
        onBooked();
      } else {
        const result = await api<{ available: boolean }>(
          "resources/" +
            selected.id +
            "/availability?" +
            new URLSearchParams(period),
        );
        setAvailability(result.available);
      }
    } catch (problem) {
      if (problem instanceof ApiError && problem.status === 409) {
        setSlotRevision((value) => value + 1);
        setAvailability(false);
        setError(
          "O recurso ficou indisponível para este período. Escolha outro horário.",
        );
      } else
        setError(onError(problem, "Não foi possível continuar com a reserva."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageIntro
        title="Planejar reserva"
        description="Escolha o recurso, consulte o dia e confirme o intervalo."
      />
      <div className="planner">
        <section className="planner-schedule" aria-label="Disponibilidade">
          <h2>Disponibilidade</h2>
          <label htmlFor="booking-resource">Recurso</label>
          <select
            id="booking-resource"
            value={selection}
            disabled={busy}
            onChange={(event) => {
              setSelection(event.target.value);
              resetResult();
            }}
          >
            <option value="">Selecione um recurso</option>
            {resources.map((resource) => (
              <option value={resource.id} key={resource.id}>
                {resource.name} · {resourceTypes[resource.type]}
              </option>
            ))}
          </select>
          {!resources.length && (
            <p className="field-note">Não há recursos ativos para reservar.</p>
          )}
          <div className="planner-calendar">
            <Calendar
              selected={day}
              disabled={busy}
              onSelect={(value) => {
                setDay(value);
                setStart(value + "T09:00");
                setEnd(value + "T10:00");
                resetResult();
              }}
            />
          </div>
          {selected && day ? (
            <AvailabilitySlots
              key={slotRevision}
              id={selected.id}
              day={day}
              selected={availability === true ? start : ""}
              busy={busy}
              onSelect={(from, to) => {
                setStart(from);
                setEnd(to);
                setError("");
                setAvailability(true);
                summaryTitle.current?.focus();
              }}
            />
          ) : (
            <p className="field-note">
              Selecione um recurso e um dia para ver os horários disponíveis.
            </p>
          )}
        </section>
        <aside className="booking-summary">
          <div className="summary-heading">
            <span className="icon-tile">
              <Mark name="time" />
            </span>
            <div>
              <h2 ref={summaryTitle} tabIndex={-1}>
                Detalhes da reserva
              </h2>
              <p>{selected?.name ?? "Nenhum recurso selecionado"}</p>
            </div>
          </div>
          <form onSubmit={submit}>
            <label htmlFor="starts-at">Início</label>
            <input
              id="starts-at"
              type="datetime-local"
              required
              disabled={busy}
              value={start}
              onChange={(event) => {
                setStart(event.target.value);
                resetResult();
              }}
            />
            <label htmlFor="ends-at">Término</label>
            <input
              id="ends-at"
              type="datetime-local"
              required
              disabled={busy}
              value={end}
              onChange={(event) => {
                setEnd(event.target.value);
                resetResult();
              }}
            />
            <small className="field-note">
              Horários no fuso do seu dispositivo.
            </small>
            {error && <Notice>{error}</Notice>}
            {!error && availability === true && (
              <Notice tone="success">
                Horário disponível. Confirme para reservar.
              </Notice>
            )}
            {!error && availability === false && (
              <Notice>Horário indisponível. Escolha outro período.</Notice>
            )}
            <button className="button primary" disabled={!selected || busy}>
              {busy
                ? "Aguarde…"
                : availability === true
                  ? "Confirmar reserva"
                  : "Consultar disponibilidade"}
            </button>
          </form>
        </aside>
      </div>
    </>
  );
}
