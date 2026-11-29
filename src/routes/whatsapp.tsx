import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCheck,
  Phone,
  Video,
  Send,
  Smile,
  Mic,
  BellRing,
  Sparkles,
  CalendarCheck,
  RotateCcw,
  Smartphone,
  Users,
  Wifi,
  Volume2,
  HeartPulse,
  Inbox,
  CalendarClock,
  PhoneCall,
  MessageSquare,
} from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/store/app";
import { waSend, waSimular, waAudio, falar, useWaTyping } from "@/lib/whatsapp";
import { lugarById } from "@/data/mock";
import { Button } from "@/components/ui/button";
import { Logo, AvisoPrototipo } from "@/components/app/Logo";
import { APP } from "@/config";
import { cn } from "@/lib/utils";
import { fmtData } from "@/lib/format";

export const Route = createFileRoute("/whatsapp")({
  head: () => ({
    meta: [
      { title: `Simulador de WhatsApp e SMS — ${APP.nome}` },
      {
        name: "description",
        content:
          "Veja como o paciente pede consulta, acompanha pedidos e confirma presença pelo WhatsApp, por SMS ou por ligação, sem baixar app.",
      },
      { property: "og:title", content: `Simulador de WhatsApp — ${APP.nome}` },
      {
        property: "og:description",
        content: "O posto de saúde no WhatsApp: pedidos, lembretes e avisos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WhatsApp,
});

function fmt(t: string) {
  return t
    .split(/(\*[^*]+\*)/g)
    .map((p, i) => (p.startsWith("*") ? <b key={i}>{p.slice(1, -1)}</b> : p));
}

const CENARIOS = [
  { t: "lembrete", l: "Lembrete na véspera", I: BellRing },
  { t: "agendado", l: "Especialista marcado", I: CalendarCheck },
  { t: "vaga", l: "Vaga liberada", I: Sparkles },
  { t: "cuidado", l: "Lembrete de cuidado", I: HeartPulse },
  { t: "retorno", l: "Retorno chegou ao posto", I: Inbox },
  { t: "agenda", l: "Agenda do mês abriu", I: CalendarClock },
] as const;

function Ligacao() {
  const encs = useApp((s) => s.encaminhamentos);
  const confirmar = useApp((s) => s.confirmarPresenca);
  const liberar = useApp((s) => s.liberarVaga);
  const e = encs.find(
    (x) =>
      x.pacienteId === "p1" &&
      x.etapaAtual === "agendado" &&
      x.agendamento &&
      ["pendente", "sem_resposta"].includes(x.agendamento.status),
  );
  const fala = e
    ? `Olá. Aqui é a Saúde de Diamantina. Sua consulta é dia ${fmtData(e.agendamento!.data)}, às ${e.agendamento!.hora}, no ${lugarById(e.agendamento!.ubsId).nome}. Aperte 1 para confirmar. Aperte 2 se não puder ir.`
    : "Olá. Aqui é a Saúde de Diamantina. Você não tem consultas para confirmar.";
  return (
    <div className="space-y-2 rounded-2xl border bg-card p-4 shadow-soft">
      <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">
        <PhoneCall className="size-4" />
        Ligação automática (sem celular com internet)
      </p>
      <p className="rounded-xl bg-muted p-3 text-sm italic">“{fala}”</p>
      <div className="grid grid-cols-3 gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => falar(fala) || toast.info("Seu navegador não tem voz disponível")}
        >
          <Volume2 />
          Ouvir
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!e}
          onClick={() => {
            confirmar(e!.id);
            toast.success("Tecla 1: presença confirmada");
          }}
        >
          Tecla 1
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!e}
          onClick={() => {
            liberar(e!.id);
            toast.success("Tecla 2: vaga liberada");
          }}
        >
          Tecla 2
        </Button>
      </div>
    </div>
  );
}

function WhatsApp() {
  const hydrated = useApp((s) => s.hydrated);
  const wa = useApp((s) => s.wa);
  const waReset = useApp((s) => s.waReset);
  const modo = useApp((s) => s.waModo);
  const setModo = useApp((s) => s.setWaModo);
  const typing = useWaTyping((s) => s.typing);
  const [txt, setTxt] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [wa.length, typing]);
  const lastBot = [...wa].reverse().find((m) => m.from === "bot");
  const sms = modo === "sms";

  return (
    <div className="min-h-screen bg-hero">
      <div className="mx-auto flex max-w-6xl items-start justify-center gap-10 md:px-4 md:py-8">
        <aside className="hidden max-w-sm flex-1 space-y-5 pt-6 lg:block">
          <Link to="/">
            <Logo />
          </Link>
          <div>
            <h1 className="text-3xl">Sem baixar app</h1>
            <p className="mt-2 text-muted-foreground">
              O paciente pede consulta, renova receita e confirma presença por mensagem. Quem não
              usa WhatsApp recebe SMS ou ligação; quem não tem celular é atendido pelo agente de
              saúde.
            </p>
          </div>
          <ul className="space-y-2">
            {[
              [Smartphone, "Botões simples, poucas palavras"],
              [Volume2, "Ouvir a mensagem e responder por áudio"],
              [MessageSquare, "SMS com resposta por número"],
              [Wifi, "Funciona com internet fraca, até na zona rural"],
              [Users, "O agente de saúde pode pedir por quem não usa celular"],
            ].map(([I, t]) => {
              const Icon = I as typeof Smartphone;
              return (
                <li
                  key={t as string}
                  className="flex items-center gap-3 rounded-xl border bg-card p-3 shadow-soft"
                >
                  <Icon className="size-5 text-primary" />
                  {t as string}
                </li>
              );
            })}
          </ul>
          <div className="space-y-2 rounded-2xl border bg-card p-4 shadow-soft">
            <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
              Avisos automáticos
            </p>
            {CENARIOS.map((c) => (
              <Button
                key={c.t}
                variant="outline"
                className="w-full justify-start"
                onClick={() => waSimular(c.t)}
              >
                <c.I />
                {c.l}
              </Button>
            ))}
            <Button variant="ghost" className="w-full justify-start" onClick={waReset}>
              <RotateCcw />
              Reiniciar conversa
            </Button>
          </div>
          <Ligacao />
          <AvisoPrototipo className="text-left" />
        </aside>

        <div className="flex w-full flex-col items-center gap-3 md:w-auto">
          <div
            className="flex rounded-full border bg-card p-1 shadow-soft"
            role="tablist"
            aria-label="Canal"
          >
            {(
              [
                ["whatsapp", "WhatsApp"],
                ["sms", "SMS"],
              ] as const
            ).map(([v, l]) => (
              <button
                key={v}
                role="tab"
                aria-selected={modo === v}
                onClick={() => setModo(v)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-sm font-semibold",
                  modo === v ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                {l}
              </button>
            ))}
          </div>
          <div
            className={cn(
              "flex h-[calc(100dvh-3.5rem)] w-full flex-col overflow-hidden md:h-[780px] md:w-[400px] md:rounded-[3rem] md:border-[10px] md:border-foreground/90 md:shadow-lift",
              sms ? "bg-background" : "bg-wa-bg",
            )}
          >
            <header
              className={cn(
                "flex items-center gap-3 px-3 py-3",
                sms ? "border-b bg-card text-foreground" : "bg-wa-header text-wa-header-foreground",
              )}
            >
              <Link to="/" aria-label="Voltar">
                <ArrowLeft className="size-5" />
              </Link>
              <span
                className="grid size-10 place-items-center rounded-full bg-card text-lg font-bold text-primary"
                aria-hidden
              >
                +
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 truncate font-semibold">
                  {sms ? "SAUDE DTNA (SMS)" : "FilaZero • Saúde Diamantina"}{" "}
                  {!sms && <BadgeCheck className="size-4 shrink-0" aria-label="Conta verificada" />}
                </p>
                <p className="text-xs opacity-80">
                  {typing ? "digitando…" : sms ? "mensagem de texto" : "online"}
                </p>
              </div>
              {!sms && <Video className="size-5 opacity-90" aria-hidden />}
              <Phone className="size-5 opacity-90" aria-hidden />
            </header>
            <div className="flex-1 space-y-2 overflow-y-auto px-3 py-4" aria-live="polite">
              <p className="mx-auto w-fit rounded-lg bg-card/80 px-3 py-1 text-xs text-muted-foreground">
                {sms
                  ? "Responda com o número da opção"
                  : "🔒 Mensagens protegidas · Dados fictícios"}
              </p>
              {hydrated &&
                wa.map((m) => (
                  <div
                    key={m.id}
                    className={m.from === "user" ? "flex justify-end" : "flex justify-start"}
                  >
                    <div className="max-w-[85%] animate-in fade-in slide-in-from-bottom-1 duration-200">
                      <div
                        className={cn(
                          "whitespace-pre-line rounded-xl px-3 py-2 text-[15px] shadow-sm",
                          m.from === "user"
                            ? sms
                              ? "rounded-tr-none bg-primary text-primary-foreground"
                              : "rounded-tr-none bg-wa-out"
                            : sms
                              ? "rounded-tl-none bg-muted"
                              : "rounded-tl-none bg-wa-in",
                          m.audio && "italic",
                        )}
                      >
                        {fmt(m.text)}
                        {sms && m.from === "bot" && m.options && (
                          <span className="mt-2 block">
                            {m.options.map((o, i) => (
                              <span key={o.value} className="block">
                                {i + 1} - {o.label.replace(/^\S+\s/, "")}
                              </span>
                            ))}
                          </span>
                        )}
                        <span className="ml-2 inline-flex translate-y-1 items-center gap-0.5 text-[11px] opacity-70">
                          {m.time}
                          {m.from === "user" && !sms && (
                            <CheckCheck className="size-4 text-wa-tick" />
                          )}
                        </span>
                      </div>
                      {m.from === "bot" && (
                        <button
                          onClick={() =>
                            falar(m.text) || toast.info("Seu navegador não tem voz disponível")
                          }
                          className="mt-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold text-muted-foreground hover:bg-card"
                          aria-label="Ouvir esta mensagem"
                        >
                          <Volume2 className="size-3.5" />
                          Ouvir
                        </button>
                      )}
                      {!sms && m.options && m === lastBot && !typing && (
                        <div className="mt-1 grid gap-1">
                          {m.options.map((o) => (
                            <button
                              key={o.value}
                              onClick={() => waSend(o.label, o.value)}
                              className="rounded-xl bg-wa-in px-3 py-2.5 text-center text-[15px] font-semibold text-wa-header shadow-sm hover:bg-muted"
                            >
                              {o.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              {typing && (
                <div
                  className={cn(
                    "w-fit rounded-xl rounded-tl-none px-4 py-3 shadow-sm",
                    sms ? "bg-muted" : "bg-wa-in",
                  )}
                >
                  <span className="flex gap-1">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="size-2 animate-bounce rounded-full bg-muted-foreground"
                        style={{ animationDelay: `${i * 120}ms` }}
                      />
                    ))}
                  </span>
                </div>
              )}
              <div ref={end} />
            </div>
            <div className="flex gap-1 overflow-x-auto px-2 pb-1 lg:hidden">
              {CENARIOS.map((c) => (
                <Button key={c.t} size="sm" variant="outline" onClick={() => waSimular(c.t)}>
                  {c.l}
                </Button>
              ))}
            </div>
            <form
              className="flex items-center gap-2 px-2 pb-3 pt-1"
              onSubmit={(e) => {
                e.preventDefault();
                if (txt.trim()) {
                  waSend(txt.trim());
                  setTxt("");
                }
              }}
            >
              <div
                className={cn(
                  "flex flex-1 items-center gap-2 rounded-full px-4 py-2.5 shadow-sm",
                  sms ? "border bg-card" : "bg-wa-in",
                )}
              >
                {!sms && <Smile className="size-5 text-muted-foreground" aria-hidden />}
                <input
                  value={txt}
                  onChange={(e) => setTxt(e.target.value)}
                  placeholder={sms ? "Digite o número" : "Mensagem"}
                  inputMode={sms ? "numeric" : "text"}
                  aria-label="Digite uma mensagem"
                  className="flex-1 bg-transparent text-[15px] outline-none"
                />
              </div>
              {txt.trim() || sms ? (
                <button
                  type="submit"
                  aria-label="Enviar"
                  className={cn(
                    "grid size-11 place-items-center rounded-full",
                    sms
                      ? "bg-primary text-primary-foreground"
                      : "bg-wa-header text-wa-header-foreground",
                  )}
                >
                  <Send className="size-5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={waAudio}
                  aria-label="Mandar áudio"
                  className="grid size-11 place-items-center rounded-full bg-wa-header text-wa-header-foreground"
                >
                  <Mic className="size-5" />
                </button>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
