import type { ReactNode } from "react";
import { resourceTypes } from "@/lib/contracts";
import type { Reservation, Resource, ResourceType } from "@/lib/contracts";

const resourceMarks: Record<ResourceType, string> = {
  ROOM: "room",
  EQUIPMENT: "screen",
  WORKSTATION: "desk",
};

export function Mark({ name }: { name: string }) {
  return <span aria-hidden="true" className={"mark mark-" + name} />;
}

export function Brand() {
  return (
    <div className="brand">
      <span aria-hidden="true" className="brand-symbol" />
      <span>
        Reserva <span className="brand-hub">Hub</span>
      </span>
    </div>
  );
}

export function PageIntro({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-intro">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </header>
  );
}

export function LoadingWorkspace() {
  return (
    <section
      className="loading-workspace"
      role="status"
      aria-label="Carregando sua área de trabalho"
    >
      <p>Carregando sua área de trabalho…</p>
      <div aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </section>
  );
}

export function Notice({
  children,
  tone = "warning",
}: {
  children: ReactNode;
  tone?: "warning" | "success";
}) {
  return (
    <p
      className={"notice " + tone}
      role={tone === "warning" ? "alert" : "status"}
    >
      {children}
    </p>
  );
}

export function ResourceLabel({ resource }: { resource: Resource }) {
  return (
    <div className="row-label">
      <span className="icon-tile">
        <Mark name={resourceMarks[resource.type]} />
      </span>
      <span>
        <strong>{resource.name}</strong>
        <small>{resourceTypes[resource.type]}</small>
      </span>
    </div>
  );
}

export function Empty({
  title,
  text,
  mark = "box",
}: {
  title: string;
  text: string;
  mark?: string;
}) {
  return (
    <div className="empty">
      <span className="icon-tile">
        <Mark name={mark} />
      </span>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}

const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
});
const timeFormat = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
});
export function shortDate(value: string) {
  return dateFormat.format(new Date(value)).replace(".", "");
}
export function dateRange(item: Reservation) {
  const start = new Date(item.startsAt);
  const end = new Date(item.endsAt);
  const to =
    start.toDateString() === end.toDateString()
      ? ""
      : shortDate(item.endsAt) + ", ";
  return (
    shortDate(item.startsAt) +
    ", " +
    timeFormat.format(start) +
    " – " +
    to +
    timeFormat.format(end)
  );
}

export function ReservationLabel({ item }: { item: Reservation }) {
  return (
    <div className="row-label">
      <span className="icon-tile">
        <Mark name="calendar" />
      </span>
      <span>
        <strong>{item.resource.name}</strong>
        <small>{dateRange(item)}</small>
      </span>
    </div>
  );
}

export function isUpcoming(reservation: Reservation, now: number) {
  return !reservation.cancelledAt && Date.parse(reservation.endsAt) > now;
}

export type ActionError = (error: unknown, fallback: string) => string;
