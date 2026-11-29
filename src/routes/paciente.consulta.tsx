import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Phone,
  Siren,
  Thermometer,
  Sparkles,
  Info,
  MessageCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useApp, usePacienteAtivo } from "@/store/app";
import {
  SINAIS_EMERGENCIA,
  SINTOMAS_AGUDOS,
  TIPOS_ATENDIMENTO,
  TIPOS_PEDIDO,
  acsById,
  triar,
  ubsDeReferencia,
  type DestinoTriagem,
  type Encaminhamento,
  type Paciente,
  type Prioridade,
  type TipoAtendimento,
} from "@/data/mock";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { PrioridadeBadge } from "@/components/app/StatusBadge";
import { AgendaMesInfo } from "@/components/app/blocos";
import { RascunhoSalvo, useRascunho } from "@/hooks/use-rascunho";
import { cn } from "@/lib/utils";
import { primeiroNome } from "@/lib/format";

export const Route = createFileRoute("/paciente/consulta")({
  validateSearch: (s: Record<string, unknown>): { tipo?: TipoAtendimento } => ({
    tipo:
      typeof s.tipo === "string" && s.tipo in TIPOS_ATENDIMENTO
        ? (s.tipo as TipoAtendimento)
        : undefined,
  }),
  component: PedirConsulta,
});

type Passo = "para" | "tipo" | "triagem" | "resultado" | "motivo" | "ok";

const SUGESTOES: Partial<Record<TipoAtendimento, string[]>> = {
  cronico: ["Acompanhar a pressão", "Controle do diabetes", "Mostrar exames de rotina"],
  prenatal: ["Consulta de pré-natal", "Resultado de exame da gravidez"],
  puericultura: ["Consulta de rotina da criança", "Vacina atrasada"],
  mulher: ["Preventivo", "Menopausa", "Sangramento fora do normal"],
  mental: ["Ansiedade", "Tristeza", "Problemas para dormir"],
  geral: ["Mostrar resultado de exame", "Dor antiga que não passa"],
  visita: ["Pessoa acamada precisa de avaliação", "Curativo em casa"],
  rural: ["Consulta na comunidade"],
};

function sugerido(p: Paciente, t: TipoAtendimento) {
  if (t === "prenatal") return p.grupos.includes("gestante");
  if (t === "puericultura") return p.grupos.includes("crianca");
  if (t === "cronico") return p.grupos.includes("hipertenso") || p.grupos.includes("diabetico");
  if (t === "visita") return p.grupos.includes("acamado");
  return false;
}

function PedirConsulta() {
  const search = Route.useSearch();
  const { titular, ativo } = usePacienteAtivo();
  const pacientes = useApp((s) => s.pacientes);
  const pedir = useApp((s) => s.pedirConsulta);
  const familia = titular
    ? [titular, ...pacientes.filter((p) => titular.cuidadorDeIds?.includes(p.id))]
    : [];
  const [passo, setPasso] = useState<Passo>(
    search.tipo ? "triagem" : familia.length > 1 ? "para" : "tipo",
  );
  const [para, setPara] = useState<string>(ativo?.id ?? titular?.id ?? "");
  const [junto, setJunto] = useState<string[]>([]);
  const [tipo, setTipo] = useState<TipoAtendimento | null>(search.tipo ?? null);
  const [sinais, setSinais] = useState<string[]>([]);
  const [sintomas, setSintomas] = useState<string[]>([]);
  const [dias, setDias] = useState<number | null>(null);
  const [resultado, setResultado] = useState<{
    destino: DestinoTriagem;
    prioridade: Prioridade;
  } | null>(null);
  const [rasc, setRasc, { salvoEm, limpar }] = useRascunho("pedido-consulta", { motivo: "" });
  const [loading, setLoading] = useState(false);
  const [criados, setCriados] = useState<Encaminhamento[] | null>(null);
  if (!titular || !ativo) return null;
  const pac = pacientes.find((p) => p.id === para) ?? ativo;
  const ubs = ubsDeReferencia(pac);
  const acs = acsById(pac.acsId);
  const nomeDe = (p: Paciente) =>
    p.id === titular.id ? "Para mim" : `${primeiroNome(p.nome)} (${p.parentesco ?? "familiar"})`;
  const toggle = (l: string[], v: string) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);
  const tipos = TIPOS_PEDIDO.filter((t) => t !== "rural" || ubs.zonaRural);
  const passos: Passo[] = ["tipo", "triagem", "motivo"];
  const nPasso = Math.max(0, passos.indexOf(passo === "resultado" ? "triagem" : passo)) + 1;

  function avaliar() {
    const r = triar({
      sinaisAlerta: sinais,
      sintomasAgudos: tipo === "agudo" ? sintomas : [],
      dias: dias ?? undefined,
      tipo: tipo ?? "geral",
      paciente: pac,
    });
    setResultado(r);
    setPasso(r.destino === "pedido" ? "motivo" : "resultado");
  }

  function enviar() {
    if (!rasc.motivo.trim()) return toast.error("Conte em poucas palavras o motivo do pedido.");
    setLoading(true);
    setTimeout(() => {
      const t: TipoAtendimento = tipo === "agudo" || !tipo ? "geral" : tipo;
      const r = pedir({
        pacienteId: pac.id,
        tipo: t,
        motivo: rasc.motivo.trim(),
        prioridadeSugerida: resultado?.prioridade ?? "verde",
        origem: "paciente",
        triagem: { sintomas, dias: dias ?? undefined, sinaisAlerta: sinais },
        familiaresIds: junto.filter((id) => id !== pac.id),
      });
      setLoading(false);
      setCriados(r);
      limpar();
      setPasso("ok");
      toast.success(`Pedido enviado para ${primeiroNome(acs.nome)}, sua agente de saúde`);
    }, 700);
  }

  if (passo === "ok" && criados) {
    return (
      <div className="flex flex-col items-center text-center">
        <span className="mt-4 grid size-24 animate-pop place-items-center rounded-full bg-success text-success-foreground shadow-lift">
          <CheckCircle2 className="size-14" />
        </span>
        <h1 className="mt-5 text-2xl">Pedido enviado!</h1>
        <div className="mt-5 w-full space-y-2 rounded-2xl border bg-card p-5 text-left">
          <p className="text-sm text-muted-foreground">Protocolo</p>
          <p className="text-2xl font-bold tracking-wide">{criados[0].protocolo}</p>
          <p>
            <b>{TIPOS_ATENDIMENTO[criados[0].tipoAtendimento ?? "geral"].nome}</b> · {ubs.nome}
          </p>
          {criados.length > 1 && (
            <p className="text-sm">
              +{criados.length - 1} pedido(s) da família para o mesmo horário, se a equipe aceitar.
            </p>
          )}
        </div>
        <ol className="mt-4 w-full space-y-2 rounded-2xl bg-secondary p-4 text-left text-secondary-foreground">
          <li>
            <b>1.</b> {primeiroNome(acs.nome)}, sua agente de saúde, recebe o pedido.
          </li>
          <li>
            <b>2.</b> A enfermagem confirma a prioridade e {primeiroNome(acs.nome)} marca o dia (
            {TIPOS_ATENDIMENTO[criados[0].tipoAtendimento ?? "geral"].dias.toLowerCase()}).
          </li>
          <li>
            <b>3.</b> Você recebe o dia e a hora pelo WhatsApp e confirma na véspera.
          </li>
        </ol>
        <div className="mt-5 grid w-full gap-3">
          <Button asChild size="xl">
            <Link to="/paciente/pedidos">Ver meus pedidos</Link>
          </Button>
          <Button asChild size="xl" variant="outline">
            <Link to="/paciente">Voltar ao início</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl">Pedir consulta</h1>
        <p className="mt-1 text-muted-foreground">
          No seu posto, com o(a) médico(a) da família. Quem marca o dia é {primeiroNome(acs.nome)},
          sua agente de saúde.
        </p>
        {passo !== "para" && (
          <p className="mt-2 text-sm font-semibold text-primary-deep">Passo {nPasso} de 3</p>
        )}
      </div>

      {passo === "para" && (
        <section className="space-y-4">
          <fieldset>
            <legend className="mb-2 font-semibold">Para quem é?</legend>
            <div className="grid grid-cols-2 gap-2">
              {familia.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setPara(p.id);
                    setJunto((j) => j.filter((x) => x !== p.id));
                  }}
                  aria-pressed={para === p.id}
                  className={cn(
                    "min-h-14 rounded-xl border-2 px-3 font-semibold",
                    para === p.id ? "border-primary bg-primary-soft text-primary-deep" : "bg-card",
                  )}
                >
                  {nomeDe(p)}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="rounded-2xl border bg-card p-4">
            <legend className="px-1 font-semibold">Mais alguém da família precisa?</legend>
            <p className="mb-2 text-sm text-muted-foreground">
              Pedimos para o mesmo horário. A equipe decide se dá para atender junto.
            </p>
            {familia
              .filter((p) => p.id !== para)
              .map((p) => (
                <label key={p.id} className="flex min-h-11 items-center gap-3">
                  <Checkbox
                    checked={junto.includes(p.id)}
                    onCheckedChange={() => setJunto((j) => toggle(j, p.id))}
                    className="size-5"
                  />
                  {p.id === titular.id ? "Eu também" : nomeDe(p)}
                </label>
              ))}
          </fieldset>
          <Button size="xl" className="w-full" onClick={() => setPasso("tipo")}>
            Continuar
          </Button>
        </section>
      )}

      {passo === "tipo" && (
        <section className="space-y-3">
          <h2 className="text-lg">
            Do que {pac.id === titular.id ? "você precisa" : `${primeiroNome(pac.nome)} precisa`}?
          </h2>
          <button
            onClick={() => {
              setTipo("agudo");
              setPasso("triagem");
            }}
            className="flex w-full items-start gap-3 rounded-2xl border-2 border-warning/60 bg-warning-soft p-4 text-left"
          >
            <Thermometer className="mt-0.5 size-6 shrink-0 text-warning-foreground" aria-hidden />
            <span>
              <span className="block text-lg font-bold">{TIPOS_ATENDIMENTO.agudo.nome}</span>
              <span className="text-sm">{TIPOS_ATENDIMENTO.agudo.exemplo}</span>
            </span>
          </button>
          {tipos.map((t) => (
            <button
              key={t}
              onClick={() => {
                setTipo(t);
                setPasso("triagem");
              }}
              aria-pressed={tipo === t}
              className={cn(
                "w-full rounded-2xl border bg-card p-4 text-left shadow-soft transition-transform hover:-translate-y-0.5",
                tipo === t && "border-primary",
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-lg font-bold">{TIPOS_ATENDIMENTO[t].nome}</span>
                {sugerido(pac, t) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-xs font-semibold text-primary-deep">
                    <Sparkles className="size-3.5" />
                    Para você
                  </span>
                )}
              </span>
              <span className="block text-sm text-muted-foreground">
                {TIPOS_ATENDIMENTO[t].exemplo}
              </span>
              <span className="mt-1 block text-sm font-semibold text-primary-deep">
                {TIPOS_ATENDIMENTO[t].dias}
              </span>
            </button>
          ))}
          {familia.length > 1 && (
            <Button variant="ghost" onClick={() => setPasso("para")}>
              <ArrowLeft />
              Voltar
            </Button>
          )}
        </section>
      )}

      {passo === "triagem" && (
        <section className="space-y-4">
          <fieldset className="rounded-2xl border-2 border-destructive/30 bg-card p-4">
            <legend className="px-1 text-lg font-bold">
              Está sentindo alguma destas coisas agora?
            </legend>
            <div className="mt-1 grid gap-1">
              {SINAIS_EMERGENCIA.map((s) => (
                <label key={s} className="flex min-h-11 items-center gap-3">
                  <Checkbox
                    checked={sinais.includes(s)}
                    onCheckedChange={() => setSinais((l) => toggle(l, s))}
                    className="size-5"
                  />
                  {s}
                </label>
              ))}
            </div>
          </fieldset>
          {tipo === "agudo" && (
            <>
              <fieldset className="rounded-2xl border bg-card p-4">
                <legend className="px-1 font-bold">O que está sentindo?</legend>
                <div className="mt-1 grid gap-1">
                  {SINTOMAS_AGUDOS.map((s) => (
                    <label key={s} className="flex min-h-11 items-center gap-3">
                      <Checkbox
                        checked={sintomas.includes(s)}
                        onCheckedChange={() => setSintomas((l) => toggle(l, s))}
                        className="size-5"
                      />
                      {s}
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 font-bold">Há quantos dias?</legend>
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      [1, "Hoje"],
                      [3, "1 a 3"],
                      [7, "4 a 7"],
                      [15, "Mais de 7"],
                    ] as const
                  ).map(([v, l]) => (
                    <button
                      key={v}
                      onClick={() => setDias(v)}
                      aria-pressed={dias === v}
                      className={cn(
                        "min-h-12 rounded-xl border-2 font-semibold",
                        dias === v ? "border-primary bg-primary-soft" : "bg-card",
                      )}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}
          <Button
            size="xl"
            className="w-full"
            onClick={avaliar}
            disabled={tipo === "agudo" && dias === null && sinais.length === 0}
          >
            {sinais.length ? "Continuar" : "Nenhuma destas, continuar"}
          </Button>
          <Button variant="ghost" onClick={() => setPasso("tipo")}>
            <ArrowLeft />
            Voltar
          </Button>
          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" />
            Estas perguntas ajudam a equipe a ver quem precisa antes. Não substituem a avaliação da
            equipe de saúde.
          </p>
        </section>
      )}

      {passo === "resultado" && resultado?.destino === "emergencia" && (
        <section
          className="space-y-3 rounded-2xl border-2 border-destructive bg-destructive-soft p-5"
          role="alert"
        >
          <p className="flex items-center gap-2 text-xl font-bold text-destructive">
            <Siren className="size-7" />
            Procure atendimento agora
          </p>
          <p className="text-lg">
            Pelo que você marcou, não espere consulta: ligue para o SAMU ou vá à UPA.
          </p>
          <Button asChild size="xl" variant="destructive" className="w-full">
            <a href="tel:192">
              <Phone />
              Ligar 192 (SAMU)
            </a>
          </Button>
          <Button variant="ghost" onClick={() => setPasso("triagem")}>
            <ArrowLeft />
            Marquei errado, voltar
          </Button>
        </section>
      )}

      {passo === "resultado" && resultado?.destino === "acolhimento" && (
        <section className="space-y-3 rounded-2xl border-2 border-warning bg-warning-soft p-5 text-warning-foreground">
          <p className="flex items-center gap-2 text-xl font-bold">
            <Thermometer className="size-7" />
            Venha ao acolhimento
          </p>
          <p className="text-lg text-foreground">
            Casos que começaram há poucos dias são atendidos no acolhimento do {ubs.nome}:{" "}
            <b>{ubs.acolhimento.toLowerCase()}</b>, sem precisar marcar.
          </p>
          <Button asChild size="xl" className="w-full">
            <Link to="/paciente">Entendi</Link>
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="w-full text-foreground"
            onClick={() => {
              setTipo("geral");
              setPasso("motivo");
            }}
          >
            Não consigo ir nesse horário, fazer um pedido
          </Button>
        </section>
      )}

      {passo === "motivo" && resultado && (
        <section className="space-y-4">
          <div>
            <label htmlFor="motivo" className="text-lg font-bold">
              Conte em poucas palavras o motivo
            </label>
            <Textarea
              id="motivo"
              value={rasc.motivo}
              onChange={(e) => setRasc({ motivo: e.target.value })}
              placeholder="Ex.: acompanhar a pressão"
              className="mt-2 min-h-24 rounded-xl text-lg"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {(SUGESTOES[tipo ?? "geral"] ?? SUGESTOES.geral!).map((s) => (
                <button
                  key={s}
                  onClick={() => setRasc({ motivo: s })}
                  className="rounded-full border bg-card px-3 py-1.5 text-sm font-semibold"
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="mt-1">
              <RascunhoSalvo salvoEm={salvoEm} />
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
              <MessageCircle className="size-4" />
              No WhatsApp você também pode mandar um áudio.
            </p>
          </div>
          <dl className="space-y-2 rounded-2xl border bg-card p-4">
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Para</dt>
              <dd className="text-right font-semibold">
                {primeiroNome(pac.nome)}
                {junto.length > 0 &&
                  ` + ${junto.map((id) => primeiroNome(pacientes.find((p) => p.id === id)!.nome)).join(", ")}`}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Tipo</dt>
              <dd className="text-right font-semibold">
                {TIPOS_ATENDIMENTO[tipo === "agudo" || !tipo ? "geral" : tipo].nome}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Dias</dt>
              <dd className="text-right font-semibold">
                {TIPOS_ATENDIMENTO[tipo === "agudo" || !tipo ? "geral" : tipo].dias}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Prioridade sugerida</dt>
              <dd>
                <PrioridadeBadge p={resultado.prioridade} simples />
              </dd>
            </div>
            <p className="text-xs text-muted-foreground">
              A enfermagem confirma a prioridade. Quem marca o dia é {acs.nome} (microárea{" "}
              {acs.microarea}).
            </p>
          </dl>
          <AgendaMesInfo ubs={ubs} />
          <Button size="xl" className="w-full" onClick={enviar} disabled={loading}>
            {loading && <Loader2 className="animate-spin" />}
            Enviar pedido
          </Button>
          <Button variant="ghost" onClick={() => setPasso("triagem")}>
            <ArrowLeft />
            Voltar
          </Button>
        </section>
      )}
    </div>
  );
}
