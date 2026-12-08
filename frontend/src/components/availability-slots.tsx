import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { toBookingPeriod } from "@/lib/period";

const hours = [8, 9, 10, 11, 13, 14, 15, 16];
const asTime = (hour: number) => String(hour).padStart(2, "0") + ":00";

type Slot = { label: string; start: string; end: string; available: boolean };
type Result = { key: string; retry: number; slots?: Slot[] };

export function AvailabilitySlots({
  id,
  day,
  selected,
  busy,
  onSelect,
}: {
  id: string;
  day: string;
  selected: string;
  busy: boolean;
  onSelect: (start: string, end: string) => void;
}) {
  const key = id + "/" + day;
  const [result, setResult] = useState<Result>();
  const [retry, setRetry] = useState(0);
  const current =
    result?.key === key && result.retry === retry ? result : undefined;

  useEffect(() => {
    const controller = new AbortController();
    Promise.all(
      hours.map(async (hour) => {
        const label = asTime(hour);
        const start = day + "T" + label;
        const end = day + "T" + asTime(hour + 1);
        const period = toBookingPeriod(start, end);
        if (!period) return { label, start, end, available: false };
        const { available } = await api<{ available: boolean }>(
          "resources/" + id + "/availability?" + new URLSearchParams(period),
          { signal: controller.signal },
        );
        return { label, start, end, available };
      }),
    )
      .then((slots) => {
        if (!controller.signal.aborted) setResult({ key, retry, slots });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key, retry });
      });
    return () => controller.abort();
  }, [id, day, key, retry]);

  return (
    <div className="slots">
      <h3>Horários de 1 hora</h3>
      {!current ? (
        <p className="field-note" role="status">
          Consultando disponibilidade…
        </p>
      ) : !current.slots ? (
        <button
          className="small-action"
          type="button"
          onClick={() => setRetry((value) => value + 1)}
        >
          Tentar consultar horários novamente
        </button>
      ) : (
        <div className="slot-grid">
          {current.slots.map(({ label, start, end, available }) => (
            <button
              type="button"
              className="slot"
              key={start}
              disabled={busy || !available}
              aria-label={
                label + (available ? ", disponível" : ", indisponível")
              }
              aria-pressed={selected === start}
              onClick={() => onSelect(start, end)}
            >
              <strong>{label}</strong>
              <small>{available ? "Livre" : "Indisponível"}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
