"use client";
import { useEffect, useRef, useState } from "react";
import { api, ApiError, errorText } from "@/lib/client";
import { loginErrorMessage } from "@/lib/login-error";
import type { Profile, Reservation, Resource } from "@/lib/contracts";
import { Booking } from "@/components/booking";
import { Catalogue } from "@/components/catalogue";
import { Dashboard } from "@/components/dashboard";
import { Inventory } from "@/components/inventory";
import { Login } from "@/components/login";
import { Reservations } from "@/components/reservations";
import {
  Brand,
  isUpcoming,
  LoadingWorkspace,
  Mark,
  Notice,
} from "@/components/ui";

const views = [
  { id: "visao-geral", title: "Visão geral", mark: "grid" },
  { id: "catalogo", title: "Catálogo", mark: "box" },
  { id: "reservar", title: "Reservar", mark: "calendar" },
  { id: "minhas-reservas", title: "Minhas reservas", mark: "time" },
  { id: "recursos", title: "Administração", mark: "manage" },
] as const;
type View = (typeof views)[number]["id"];

function fromHash(): View {
  const hash = window.location.hash.slice(1);
  return views.find(({ id }) => id === hash)?.id ?? "visao-geral";
}

type Data = {
  resources: Resource[];
  reservations: Reservation[];
  inventory: Resource[];
};

export default function ReservaHub() {
  const [profile, setProfile] = useState<Profile | null | undefined>();
  const [sessionError, setSessionError] = useState("");
  const [expired, setExpired] = useState(false);
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const [view, setView] = useState<View>("visao-geral");
  const [data, setData] = useState<Data>();
  const [dataError, setDataError] = useState("");
  const [initialResource, setInitialResource] = useState("");
  const [initialDay, setInitialDay] = useState("");
  const [flash, setFlash] = useState("");
  const [now, setNow] = useState(0);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    function sync() {
      if (window.location.hash === "#conteudo") return;
      const next = fromHash();
      setView(next);
      if (next !== "minhas-reservas") setFlash("");
      main.current?.focus();
    }
    window.addEventListener("hashchange", sync);
    if (window.location.hash) sync();
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    function tick() {
      setNow(Date.now());
    }
    const initial = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 15_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    api<Profile>("auth/me", { signal: controller.signal })
      .then((user) => {
        if (!controller.signal.aborted) setProfile(user);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) {
          setData(undefined);
          setProfile(null);
        } else {
          setSessionError(
            loginErrorMessage(
              error instanceof ApiError ? error.status : undefined,
              "session",
            ),
          );
          setProfile((current) => (current === undefined ? null : current));
        }
      });
    return () => controller.abort();
  }, [sessionAttempt]);

  useEffect(() => {
    if (!profile) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([
      api<Resource[]>("resources", options),
      api<Reservation[]>("reservations", options),
      profile.role === "ADMIN"
        ? api<Resource[]>("resources/manage", options)
        : Promise.resolve([]),
    ])
      .then(([resources, reservations, inventory]) => {
        if (controller.signal.aborted) return;
        setData({ resources, reservations, inventory });
        setDataError("");
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) {
          setExpired(true);
          setProfile(null);
          setData(undefined);
        } else if (error instanceof ApiError && error.status === 403) {
          setData(undefined);
          setDataError(
            "Seu perfil pode ter mudado. Atualize a sessão para continuar.",
          );
        } else
          setDataError(errorText(error, "Não foi possível carregar os dados."));
      });
    return () => controller.abort();
  }, [profile]);

  function actionError(error: unknown, fallback: string) {
    if (error instanceof ApiError && error.status === 401) {
      setExpired(true);
      setData(undefined);
      setProfile(null);
    } else if (error instanceof ApiError && error.status === 403) {
      setSessionAttempt((attempt) => attempt + 1);
    }
    return errorText(error, fallback);
  }

  function navigate(next: View) {
    if (window.location.hash !== "#" + next) window.location.hash = next;
    setView(next);
  }

  function startBooking(id = "", day = "") {
    setInitialResource(id);
    setInitialDay(day);
    navigate("reservar");
  }

  async function logout() {
    setSessionError("");
    try {
      await api("auth/logout", { method: "POST" });
      setProfile(null);
      setData(undefined);
      setExpired(false);
      setDataError("");
      navigate("visao-geral");
    } catch (error) {
      setSessionError(
        errorText(error, "Não foi possível sair. Tente novamente."),
      );
    }
  }

  function refresh() {
    setDataError("");
    setSessionAttempt((value) => value + 1);
  }

  if (profile === undefined) {
    return (
      <main className="loading-shell" id="conteudo">
        <Brand />
        <p role="status">Verificando sua sessão…</p>
      </main>
    );
  }
  if (!profile)
    return (
      <Login
        expired={expired}
        sessionError={sessionError}
        onLogin={(user) => {
          setData(undefined);
          setProfile(user);
          setExpired(false);
          setSessionError("");
        }}
      />
    );

  const isAdmin = profile.role === "ADMIN";
  const currentView = view === "recursos" && !isAdmin ? "visao-geral" : view;
  const upcoming =
    data?.reservations.filter((reservation) => isUpcoming(reservation, now)) ??
    [];
  const initials = profile.email.slice(0, 2).toUpperCase();
  const today = now
    ? new Intl.DateTimeFormat("pt-BR", {
        weekday: "long",
        day: "numeric",
        month: "long",
      }).format(now)
    : "";

  return (
    <div className="workspace">
      <a className="skip" href="#conteudo">
        Ir para o conteúdo
      </a>
      <header className="app-header">
        <div className="header-inner">
          <a
            className="home-link"
            href="#visao-geral"
            aria-label="Reserva Hub · início"
          >
            <Brand />
          </a>
          <nav aria-label="Menu principal">
            {views
              .filter(({ id }) => id !== "recursos" || isAdmin)
              .map((item) => (
                <a
                  key={item.id}
                  href={"#" + item.id}
                  aria-current={currentView === item.id ? "page" : undefined}
                >
                  <Mark name={item.mark} />
                  {item.id === "visao-geral"
                    ? "Início"
                    : item.id === "minhas-reservas"
                      ? "Reservas"
                      : item.id === "recursos"
                        ? "Gestão"
                        : item.title}
                </a>
              ))}
          </nav>
          <details className="account-menu">
            <summary aria-label="Menu da conta">
              <span className="avatar" aria-hidden="true">
                {initials}
              </span>
              <span className="account-role">
                {isAdmin ? "Administrador" : "Funcionário"}
              </span>
              <span aria-hidden="true">⌄</span>
            </summary>
            <div className="account-popover">
              <small>Conta atual</small>
              <strong>{profile.email}</strong>
              <button
                type="button"
                className="secondary button"
                onClick={logout}
              >
                Sair da conta
              </button>
            </div>
          </details>
        </div>
      </header>
      <div className="workspace-body">
        <div className="workspace-date">
          <Mark name="calendar" />
          <time>{today}</time>
        </div>
        <main id="conteudo" className="workspace-main" tabIndex={-1} ref={main}>
          {sessionError && <Notice>{sessionError}</Notice>}
          {flash && currentView === "minhas-reservas" && (
            <Notice tone="success">{flash}</Notice>
          )}
          {dataError && (
            <div className="retry">
              <Notice>{dataError}</Notice>
              <button className="button secondary" onClick={refresh}>
                Tentar novamente
              </button>
            </div>
          )}
          {!data && !dataError && <LoadingWorkspace />}
          {data && currentView === "visao-geral" && (
            <Dashboard
              resources={data.resources}
              upcoming={upcoming}
              onBook={startBooking}
            />
          )}
          {data && currentView === "catalogo" && (
            <Catalogue resources={data.resources} onBook={startBooking} />
          )}
          {data && currentView === "reservar" && (
            <Booking
              resources={data.resources}
              initialResource={initialResource}
              initialDay={initialDay}
              onError={actionError}
              onBooked={() => {
                refresh();
                setFlash("Reserva confirmada.");
                navigate("minhas-reservas");
              }}
            />
          )}
          {data && currentView === "minhas-reservas" && (
            <Reservations
              now={now}
              reservations={data.reservations}
              onBook={() => startBooking()}
              onError={actionError}
              onCancelled={() => {
                refresh();
                setFlash("Reserva cancelada. O horário foi liberado.");
              }}
            />
          )}
          {data && currentView === "recursos" && isAdmin && (
            <Inventory
              resources={data.inventory}
              onError={actionError}
              onChange={refresh}
            />
          )}
        </main>
      </div>
    </div>
  );
}
