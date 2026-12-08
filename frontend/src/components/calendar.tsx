import { useState } from "react";
import { localDay, monthDays } from "@/lib/calendar";

const weekdays = [
  ["Seg", "Segunda-feira"],
  ["Ter", "Terça-feira"],
  ["Qua", "Quarta-feira"],
  ["Qui", "Quinta-feira"],
  ["Sex", "Sexta-feira"],
  ["Sáb", "Sábado"],
  ["Dom", "Domingo"],
];
const monthFormat = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
});
const dayFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "full" });

export function Calendar({
  selected,
  onSelect,
  marked,
  disabled,
}: {
  selected: string;
  onSelect: (day: string) => void;
  marked?: (day: string) => boolean;
  disabled?: boolean;
}) {
  const [today] = useState(() => localDay(new Date()));
  const [month, setMonth] = useState(
    () => new Date((selected || today) + "T12:00"),
  );

  function move(delta: number) {
    setMonth(
      (value) => new Date(value.getFullYear(), value.getMonth() + delta, 1),
    );
  }

  return (
    <div className="calendar">
      <div className="calendar-heading">
        <strong aria-live="polite">{monthFormat.format(month)}</strong>
        <div className="calendar-nav">
          <button
            type="button"
            aria-label="Mês anterior"
            onClick={() => move(-1)}
            disabled={disabled}
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Próximo mês"
            onClick={() => move(1)}
            disabled={disabled}
          >
            ›
          </button>
        </div>
      </div>
      <div className="calendar-grid">
        {weekdays.map(([short, full]) => (
          <abbr key={short} title={full}>
            {short}
          </abbr>
        ))}
        {monthDays(month).map((date, index) => {
          if (!date) return <span aria-hidden="true" key={"empty-" + index} />;
          const day = localDay(date);
          const hasReservation = marked?.(day);
          return (
            <button
              key={day}
              type="button"
              aria-label={
                dayFormat.format(date) + (hasReservation ? ", com reserva" : "")
              }
              aria-current={today === day ? "date" : undefined}
              aria-pressed={selected === day}
              className={hasReservation ? "marked-day" : undefined}
              disabled={disabled}
              onClick={() => onSelect(day)}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
