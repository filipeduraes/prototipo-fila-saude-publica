import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { differenceInCalendarDays } from "date-fns";
import {
  Armchair,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  HeartPulse,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  Pill,
  Send,
  Stethoscope,
  UserCheck,
  UserX,
  Users,
  AlertTriangle,
  Siren,
  Undo2,
  FlaskConical,
} from "lucide-react";
import { toast } from "sonner";
import { useApp, agendaDoDia } from "@/store/app";
import {
  PRIORIDADE_LABEL,
  SERVICOS_ENCAMINHAMENTO,
  TIPOS_ATENDIMENTO,
  UBS_LIST,
  acsById,
  cuidadoPendente,
  indicadoresCuidado,
  servicoById,
  ubsById,
  ubsDeReferencia,
  type Encaminhamento,
  type Prioridade,
} from "@/data/mock";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Logo, AvisoPrototipo } from "@/components/app/Logo";
import { ConfBadge, EtapaBadge, GrupoBadge, PrioridadeBadge } from "@/components/app/StatusBadge";
import { PrioridadeDialog } from "@/components/app/PrioridadeDialog";
import { RascunhoSalvo, useRascunho } from "@/hooks/use-rascunho";
import { APP } from "@/config";
import { fmtData, fmtRel, mascararNome } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/ubs")({
  head: () => ({
    meta: [
      { title: `Equipe do posto — ${APP.nome}` },
      {
        name: "description",
        content:
          "Agenda do dia por prioridade, retornos dos especialistas, receitas e pedidos da equipe da UBS.",
      },
    ],
  }),
  component: UbsPage,
});

function UbsPage() {
  const hydrated = useApp((s) => s.hydrated);
  const ubsId = useApp((s) => s.ubsAtivaId);
  const setUbs = useApp((s) => s.setUbsAtiva);
  const encs = useApp((s) => s.encaminhamentos);
  const pacientes = useApp((s) => s.pacientes);
  const alertas = useApp((s) => s.alertas);
  const ubs = ubsById(ubsId);
  const doPosto = (e: Encaminhamento) => e.ubsOrigemId === ubsId;
  const retornos = encs.filter((e) => doPosto(e) && e.desfecho && !e.desfecho.lidoPelaUbs);
  const prioridades = encs.filter(
    (e) =>
      doPosto(e) &&
      e.categoria === "consulta_ubs" &&
      e.etapaAtual === "solicitado" &&
      !e.prioridadeConfirmada &&
      !e.cancelado,
  );
  const pendentesEnc = encs.filter(
    (e) => doPosto(e) && !e.cancelado && ["devolvido", "aguardando_exame"].includes(e.etapaAtual),
  );
  const receitas = encs.filter(
    (e) => doPosto(e) && e.categoria === "receita" && e.etapaAtual === "solicitado" && !e.cancelado,
  );
  const meusAlertas = alertas.filter((a) => !a.resolvido && a.nivel === "ubs" && a.ubsId === ubsId);
  if (!hydrated) return <div className="p-6">Carregando…</div>;
  const quem = `Enfermagem — ${ubs.nome}`;

  return (
    <div className="min-h-screen bg-muted/60">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-4">
            <Link to="/" aria-label="Início">
              <Logo />
            </Link>
            <span className="hidden text-sm font-semibold text-muted-foreground sm:inline">
              Equipe do posto
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Select value={ubsId} onValueChange={setUbs}>
              <SelectTrigger className="h-10 w-52" aria-label="Escolher posto">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {UBS_LIST.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button asChild variant="outline" size="sm">
              <Link to="/gestao">
                <LayoutDashboard />
                Secretaria
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-4 px-4 py-5">
        <div>
          <h1 className="text-2xl">{ubs.nome}</h1>
          <p className="text-muted-foreground">
            {ubs.populacao.toLocaleString("pt-BR")} pessoas · acolhimento{" "}
            {ubs.acolhimento.toLowerCase()}
            {ubs.zonaRural ? ` · ${ubs.zonaRural}` : ""}
          </p>
        </div>
        <Tabs defaultValue="agenda">
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
            <TabsTrigger value="agenda">
              <CalendarClock className="mr-1.5 size-4" />
              Agenda do dia
            </TabsTrigger>
            <TabsTrigger value="pedidos">
              <ClipboardCheck className="mr-1.5 size-4" />
              Pedidos ({prioridades.length + pendentesEnc.length})
            </TabsTrigger>
            <TabsTrigger value="retornos">
              <Inbox className="mr-1.5 size-4" />
              Retornos ({retornos.length})
            </TabsTrigger>
            <TabsTrigger value="receitas">
              <Pill className="mr-1.5 size-4" />
              Receitas ({receitas.length})
            </TabsTrigger>
            <TabsTrigger value="encaminhar">
              <Stethoscope className="mr-1.5 size-4" />
              Novo encaminhamento
            </TabsTrigger>
            <TabsTrigger value="ajuda">
              <LifeBuoy className="mr-1.5 size-4" />
              Ajuda e alertas ({meusAlertas.length})
            </TabsTrigger>
            <TabsTrigger value="busca">
              <HeartPulse className="mr-1.5 size-4" />
              Busca ativa
            </TabsTrigger>
          </TabsList>

          <TabsContent value="agenda">
            <Agenda ubsId={ubsId} quem={quem} />
          </TabsContent>
          <TabsContent value="pedidos" className="space-y-4">
            <h2 className="text-lg">Confirmar prioridade sugerida pela triagem</h2>
            {prioridades.length === 0 && <Vazio />}
            {prioridades.map((e) => (
              <ConfirmarPrioridade key={e.id} enc={e} quem={quem} />
            ))}
            <h2 className="pt-2 text-lg">Encaminhamentos que voltaram para o posto</h2>
            {pendentesEnc.length === 0 && <Vazio />}
            {pendentesEnc.map((e) => (
              <Cartao key={e.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <b>{servicoById(e.servicoId).nome}</b>
                  <span className="text-sm text-muted-foreground">
                    {mascararNome(pacientes.find((p) => p.id === e.pacienteId)!.nome)} ·{" "}
                    {e.protocolo}
                  </span>
                  <EtapaBadge etapa={e.etapaAtual} enc={e} />
                </div>
                <p className="mt-1 text-sm">{e.historico.at(-1)?.nota}</p>
                <Button
                  size="sm"
                  className="mt-2"
                  onClick={() => {
                    if (e.etapaAtual === "devolvido") useApp.getState().completarPedido(e.id);
                    else useApp.getState().avancar(e.id);
                    toast.success("Pedido reenviado à regulação");
                  }}
                >
                  {e.etapaAtual === "devolvido" ? <Undo2 /> : <FlaskConical />}
                  {e.etapaAtual === "devolvido"
                    ? "Completar e reenviar"
                    : "Laudo feito, enviar pedido do exame"}
                </Button>
              </Cartao>
            ))}
          </TabsContent>
          <TabsContent value="retornos">
            <Retornos ubsId={ubsId} quem={quem} />
          </TabsContent>
          <TabsContent value="receitas" className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Pedidos de renovação de remédio de uso contínuo. Sem consulta, sem ocupar o
              acolhimento.
            </p>
            {receitas.length === 0 && <Vazio />}
            {receitas.map((e) => {
              const p = pacientes.find((x) => x.id === e.pacienteId)!;
              return (
                <Cartao key={e.id}>
                  <p className="font-bold">{p.nome}</p>
                  <p className="text-sm">{(e.medicamentos ?? []).join(", ")}</p>
                  <p className="text-xs text-muted-foreground">
                    {e.historico[0].responsavel} · {fmtRel(e.criadoEm)}
                    {e.historico[0].nota ? ` · ${e.historico[0].nota}` : ""}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="success"
                      onClick={() => {
                        useApp.getState().decidirReceita(e.id, true, "Dra. da família");
                        toast.success(
                          `Receita renovada. Entrega com ${acsById(p.acsId).nome.split(" ")[0]}.`,
                        );
                      }}
                    >
                      <CheckCircle2 />
                      Renovar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        useApp.getState().decidirReceita(e.id, false, "Dra. da família");
                        toast("Pedido de consulta criado para o ACS encaixar");
                      }}
                    >
                      Precisa de consulta antes
                    </Button>
                  </div>
                </Cartao>
              );
            })}
          </TabsContent>
          <TabsContent value="encaminhar">
            <NovoEncaminhamento ubsId={ubsId} />
          </TabsContent>
          <TabsContent value="ajuda" className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Pedidos de ajuda chegam primeiro ao posto e ao agente de saúde. Se não resolver em 3
              dias, encaminhe à Secretaria.
            </p>
            {meusAlertas.length === 0 && <Vazio />}
            {meusAlertas.map((a) => (
              <Cartao key={a.id} className={a.severidade === "alta" ? "border-destructive/40" : ""}>
                <p className="flex items-center gap-2 font-bold">
                  <AlertTriangle
                    className={cn(
                      "size-4",
                      a.severidade === "alta" ? "text-destructive" : "text-warning-foreground",
                    )}
                  />
                  {a.titulo}
                </p>
                <p className="text-sm">{a.descricao}</p>
                <p className="text-xs text-muted-foreground">{fmtRel(a.data)}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => useApp.getState().resolverAlerta(a.id)}>
                    <CheckCircle2 />
                    Resolvido
                  </Button>
                  {a.tipo === "ajuda" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        useApp.getState().escalarAjuda(a.id);
                        toast("Encaminhado à Secretaria");
                      }}
                    >
                      <Send />
                      Encaminhar à Secretaria
                    </Button>
                  )}
                </div>
              </Cartao>
            ))}
          </TabsContent>
          <TabsContent value="busca">
            <BuscaAtiva ubsId={ubsId} />
          </TabsContent>
        </Tabs>
        <AvisoPrototipo />
      </main>
    </div>
  );
}

function Vazio() {
  return (
    <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
      Nada pendente.
    </p>
  );
}
function Cartao({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <article className={cn("rounded-2xl border bg-card p-4 shadow-soft", className)}>
      {children}
    </article>
  );
}

function Agenda({ ubsId, quem }: { ubsId: string; quem: string }) {
  const encs = useApp((s) => s.encaminhamentos);
  const pacientes = useApp((s) => s.pacientes);
  const ofertas = useApp((s) => s.ofertas);
  const setLimite = useApp((s) => s.setLimiteTurno);
  const checkin = useApp((s) => s.checkin);
  const finalizar = useApp((s) => s.finalizarAtendimento);
  const falta = useApp((s) => s.marcarFalta);
  const ag = agendaDoDia(encs, ubsId);
  const limite =
    ofertas.find((o) => o.ubsId === ubsId && o.servicoId === "clinico")?.limiteTurno ?? 6;
  const [prio, setPrio] = useState<Encaminhamento | null>(null);
  const [acolh, setAcolh] = useState(false);
  const nome = (e: Encaminhamento) => pacientes.find((p) => p.id === e.pacienteId)!.nome;
  const Turno = ({ l, n }: { l: string; n: number }) => (
    <div
      className={cn(
        "rounded-2xl border bg-card p-4 shadow-soft",
        n > limite && "border-destructive/50",
      )}
    >
      <div className="flex items-baseline justify-between">
        <p className="font-semibold">{l}</p>
        <p className={cn("text-lg font-bold", n > limite && "text-destructive")}>
          {n} de {limite}
        </p>
      </div>
      <Progress value={Math.min(100, (n / limite) * 100)} className="mt-2 h-2" />
      {n > limite && (
        <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-destructive">
          <AlertTriangle className="size-3.5" />
          {n - limite} acima do limite: avisar a Secretaria ou remarcar
        </p>
      )}
    </div>
  );
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
        <Turno l="Manhã" n={ag.manha} />
        <Turno l="Tarde" n={ag.tarde} />
        <div className="flex flex-col justify-between gap-2 rounded-2xl border bg-card p-4 shadow-soft">
          <label className="text-sm font-semibold" htmlFor="limite">
            Limite por turno
          </label>
          <Select value={String(limite)} onValueChange={(v) => setLimite(ubsId, Number(v))}>
            <SelectTrigger id="limite" className="h-9 w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[5, 6, 8, 10, 12].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n} consultas
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" variant="warning" onClick={() => setAcolh(true)}>
            <Siren />
            Encaixe do acolhimento
          </Button>
        </div>
      </div>

      <section className="space-y-2">
        <h2 className="flex items-center gap-2 text-lg">
          <Armchair className="size-5 text-info" />
          Na sala de espera · ordem por prioridade
        </h2>
        {ag.naSala.length === 0 && <Vazio />}
        <ol className="space-y-2">
          {ag.naSala.map((e, i) => (
            <li
              key={e.id}
              className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-3 shadow-soft"
            >
              <span className="grid size-9 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                {i + 1}
              </span>
              <div className="min-w-48 flex-1">
                <p className="font-bold">{nome(e)}</p>
                <p className="text-xs text-muted-foreground">
                  {TIPOS_ATENDIMENTO[e.tipoAtendimento ?? "geral"].nome} · marcado{" "}
                  {e.agendamento!.hora} · chegou{" "}
                  {e.agendamento!.chegadaEm ? fmtRel(e.agendamento!.chegadaEm) : "—"}
                  {e.motivo ? ` · “${e.motivo}”` : ""}
                </p>
              </div>
              <PrioridadeBadge p={e.prioridade} />
              <Button size="sm" variant="outline" onClick={() => setPrio(e)}>
                Prioridade
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  finalizar(e.id);
                  toast.success(`${nome(e).split(" ")[0]} atendido(a)`);
                }}
              >
                <UserCheck />
                Atendido
              </Button>
            </li>
          ))}
        </ol>
        <p className="text-xs text-muted-foreground">
          Quem chega antes do horário não passa na frente: a ordem é pela gravidade e, depois, pelo
          horário marcado. O paciente vê no celular quantas pessoas faltam.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg">Ainda não chegaram</h2>
        {ag.aguardando.length === 0 && <Vazio />}
        <div className="overflow-x-auto rounded-2xl border bg-card">
          <table className="w-full min-w-[640px] text-sm">
            <tbody>
              {ag.aguardando.map((e) => (
                <tr key={e.id} className="border-b last:border-0">
                  <td className="p-3 font-bold">{e.agendamento!.hora}</td>
                  <td className="p-3">{nome(e)}</td>
                  <td className="p-3 text-muted-foreground">
                    {TIPOS_ATENDIMENTO[e.tipoAtendimento ?? "geral"].nome}
                  </td>
                  <td className="p-3">
                    <ConfBadge s={e.agendamento!.status} />
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => checkin(e.id)}>
                        <UserCheck />
                        Chegou
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        onClick={() => {
                          falta(e.id);
                          toast("Falta registrada");
                        }}
                      >
                        <UserX />
                        Faltou
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {ag.atendidos.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg">Atendidos e faltas de hoje</h2>
          <ul className="flex flex-wrap gap-2">
            {ag.atendidos.map((e) => (
              <li
                key={e.id}
                className="flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-sm"
              >
                {e.agendamento!.hora} · {mascararNome(nome(e))}{" "}
                <ConfBadge s={e.agendamento!.status} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {prio && (
        <PrioridadeDialog
          key={prio.id}
          enc={prio}
          quem={quem}
          open={!!prio}
          onOpenChange={(v) => !v && setPrio(null)}
        />
      )}
      <EncaixeAcolhimento open={acolh} onOpenChange={setAcolh} ubsId={ubsId} quem={quem} />
    </div>
  );
}

function EncaixeAcolhimento({
  open,
  onOpenChange,
  ubsId,
  quem,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  ubsId: string;
  quem: string;
}) {
  const pacientes = useApp((s) => s.pacientes).filter((p) => ubsDeReferencia(p).id === ubsId);
  const encaixe = useApp((s) => s.encaixeAcolhimento);
  const [pid, setPid] = useState("");
  const [motivo, setMotivo] = useState("");
  const [p, setP] = useState<Prioridade>("amarelo");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Encaixe do acolhimento</DialogTitle>
          <DialogDescription>
            Demanda espontânea das 7h às 8h. A enfermagem classifica a gravidade.
          </DialogDescription>
        </DialogHeader>
        <Select value={pid} onValueChange={setPid}>
          <SelectTrigger>
            <SelectValue placeholder="Paciente" />
          </SelectTrigger>
          <SelectContent>
            {pacientes.map((x) => (
              <SelectItem key={x.id} value={x.id}>
                {x.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Textarea
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder="Queixa (ex.: febre há 2 dias)"
        />
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(PRIORIDADE_LABEL) as Prioridade[]).map((k) => (
            <button
              key={k}
              onClick={() => setP(k)}
              aria-pressed={p === k}
              className={cn(
                "rounded-xl border-2 p-2 text-sm font-semibold",
                p === k ? "border-primary bg-primary-soft" : "bg-card",
              )}
            >
              {PRIORIDADE_LABEL[k]}
            </button>
          ))}
        </div>
        <Button
          disabled={!pid || motivo.trim().length < 3}
          onClick={() => {
            encaixe({ pacienteId: pid, motivo: motivo.trim(), prioridade: p, quem });
            onOpenChange(false);
            setPid("");
            setMotivo("");
            toast.success("Paciente na sala de espera, na ordem da gravidade");
          }}
        >
          Colocar na sala de espera
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function ConfirmarPrioridade({ enc, quem }: { enc: Encaminhamento; quem: string }) {
  const pacientes = useApp((s) => s.pacientes);
  const [open, setOpen] = useState(false);
  const p = pacientes.find((x) => x.id === enc.pacienteId)!;
  return (
    <Cartao>
      <div className="flex flex-wrap items-center gap-2">
        <b>{p.nome}</b>
        {p.grupos.map((g) => (
          <GrupoBadge key={g} g={g} />
        ))}
        <span className="text-sm text-muted-foreground">
          · ACS {acsById(p.acsId).nome.split(" ")[0]}
        </span>
      </div>
      <p className="mt-1 text-sm">
        {TIPOS_ATENDIMENTO[enc.tipoAtendimento ?? "geral"].nome} · “{enc.motivo}”
      </p>
      {enc.triagem && (enc.triagem.sintomas.length > 0 || enc.triagem.sinaisAlerta.length > 0) && (
        <p className="text-xs text-muted-foreground">
          Triagem: {[...enc.triagem.sinaisAlerta, ...enc.triagem.sintomas].join(", ")}
          {enc.triagem.dias ? ` · há ${enc.triagem.dias} dia(s)` : ""}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="text-sm">Sugerida:</span>
        <PrioridadeBadge p={enc.prioridadeSugerida ?? enc.prioridade} />
        <Button size="sm" onClick={() => setOpen(true)}>
          Confirmar ou mudar
        </Button>
      </div>
      {open && (
        <PrioridadeDialog
          enc={enc}
          quem={quem}
          open={open}
          onOpenChange={setOpen}
          titulo="Confirmar prioridade"
        />
      )}
    </Cartao>
  );
}

function Retornos({ ubsId, quem }: { ubsId: string; quem: string }) {
  const encs = useApp((s) => s.encaminhamentos);
  const pacientes = useApp((s) => s.pacientes);
  const lido = useApp((s) => s.marcarRetornoLido);
  const cobrar = useApp((s) => s.cobrar);
  const com = encs
    .filter((e) => e.ubsOrigemId === ubsId && e.desfecho)
    .sort(
      (a, b) =>
        Number(a.desfecho!.lidoPelaUbs) - Number(b.desfecho!.lidoPelaUbs) ||
        b.desfecho!.data.localeCompare(a.desfecho!.data),
    );
  const sem = encs.filter(
    (e) =>
      e.ubsOrigemId === ubsId &&
      e.categoria === "encaminhamento" &&
      e.etapaAtual === "realizado" &&
      !e.cancelado &&
      differenceInCalendarDays(new Date(), new Date(e.historico.at(-1)!.data)) > 15,
  );
  return (
    <div className="space-y-4">
      <p className="rounded-2xl border border-info/30 bg-info-soft p-4 text-sm">
        <b>Contrarreferência:</b> quando o especialista atende, o resultado chega aqui. A equipe lê,
        decide o acompanhamento e o agente de saúde é avisado se precisar de visita.
      </p>
      {sem.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg">Atendidos sem retorno há mais de 15 dias</h2>
          {sem.map((e) => (
            <Cartao key={e.id} className="border-warning/50">
              <p className="text-sm">
                <b>{servicoById(e.servicoId).nome}</b> ·{" "}
                {pacientes.find((p) => p.id === e.pacienteId)!.nome} · atendido em{" "}
                {fmtData(e.historico.at(-1)!.data)}
              </p>
              <Button
                size="sm"
                variant="outline"
                className="mt-2"
                onClick={() => {
                  cobrar(e.id);
                  toast.success("Retorno cobrado do especialista");
                }}
              >
                Cobrar retorno
              </Button>
            </Cartao>
          ))}
        </section>
      )}
      <section className="space-y-2">
        <h2 className="text-lg">Retornos recebidos</h2>
        {com.length === 0 && <Vazio />}
        {com.map((e) => {
          const d = e.desfecho!;
          return (
            <Cartao key={e.id} className={d.lidoPelaUbs ? "opacity-70" : "border-primary/40"}>
              <div className="flex flex-wrap items-center gap-2">
                <b>{servicoById(e.servicoId).nome}</b>
                <span className="text-sm">
                  {pacientes.find((p) => p.id === e.pacienteId)!.nome}
                </span>
                {!d.lidoPelaUbs && (
                  <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
                    Novo
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm">{d.conduta}</p>
              <p className="text-xs text-muted-foreground">
                {d.profissional} · {fmtData(d.data)}
                {d.anexo && (
                  <>
                    {" · "}
                    <span className="inline-flex items-center gap-1 font-semibold text-primary">
                      <FileText className="size-3.5" />
                      {d.anexo}
                    </span>
                  </>
                )}
                {d.lidoEm ? ` · lido ${fmtRel(d.lidoEm)}` : ""}
              </p>
              {!d.lidoPelaUbs && (
                <Button
                  size="sm"
                  className="mt-2"
                  onClick={() => {
                    lido(e.id, quem);
                    toast.success("Retorno lido e registrado");
                  }}
                >
                  <CheckCircle2 />
                  Marcar como lido
                </Button>
              )}
            </Cartao>
          );
        })}
      </section>
    </div>
  );
}

const CHECKLIST = [
  "História clínica",
  "Exame físico",
  "Exames anexados",
  "Hipótese e o que já foi tentado",
];

function NovoEncaminhamento({ ubsId }: { ubsId: string }) {
  const pacientes = useApp((s) => s.pacientes).filter((p) => ubsDeReferencia(p).id === ubsId);
  const cadastrar = useApp((s) => s.cadastrarEncaminhamento);
  const [f, setF, { salvoEm, limpar }] = useRascunho(`encaminhamento-${ubsId}`, {
    pacienteId: "",
    servicoId: "cardio",
    prioridade: "verde" as Prioridade,
    observacao: "",
    itens: [] as string[],
    tele: false,
  });
  const qualidade = f.itens.length;
  return (
    <section className="max-w-2xl space-y-4 rounded-2xl border bg-card p-5 shadow-soft">
      <p className="text-sm text-muted-foreground">
        Pedido para especialista. Na prática ele é registrado no prontuário (Viver/e-SUS) e o
        FilaZero lê de lá; aqui simulamos o registro.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-sm font-semibold">Paciente</p>
          <Select value={f.pacienteId} onValueChange={(v) => setF({ ...f, pacienteId: v })}>
            <SelectTrigger>
              <SelectValue placeholder="Escolha" />
            </SelectTrigger>
            <SelectContent>
              {pacientes.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <p className="mb-1 text-sm font-semibold">Especialidade ou exame</p>
          <Select value={f.servicoId} onValueChange={(v) => setF({ ...f, servicoId: v })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SERVICOS_ENCAMINHAMENTO.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <p className="mb-1 text-sm font-semibold">Prioridade</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(Object.keys(PRIORIDADE_LABEL) as Prioridade[]).map((k) => (
            <button
              key={k}
              onClick={() => setF({ ...f, prioridade: k })}
              aria-pressed={f.prioridade === k}
              className={cn(
                "rounded-xl border-2 p-2 text-xs font-semibold",
                f.prioridade === k ? "border-primary bg-primary-soft" : "bg-card",
              )}
            >
              {PRIORIDADE_LABEL[k]}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-1 text-sm font-semibold">Informações do pedido</p>
        <Textarea
          value={f.observacao}
          onChange={(e) => setF({ ...f, observacao: e.target.value })}
          placeholder="História, exame físico, exames e o que já foi tentado"
          className="min-h-28"
        />
        <div className="mt-2 grid gap-1 sm:grid-cols-2">
          {CHECKLIST.map((c) => (
            <label key={c} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={f.itens.includes(c)}
                onCheckedChange={() =>
                  setF({
                    ...f,
                    itens: f.itens.includes(c) ? f.itens.filter((x) => x !== c) : [...f.itens, c],
                  })
                }
              />
              {c}
            </label>
          ))}
        </div>
        <p
          className={cn(
            "mt-2 text-sm font-semibold",
            qualidade >= 3 ? "text-success" : "text-warning-foreground",
          )}
        >
          Pedido {qualidade >= 3 ? "completo" : "incompleto"} ({qualidade} de 4): quanto mais
          informação, menor a chance de a regulação devolver.
        </p>
      </div>
      <label className="flex items-start gap-3 rounded-xl border p-3">
        <Checkbox
          checked={f.tele}
          onCheckedChange={(v) => setF({ ...f, tele: !!v })}
          className="mt-0.5"
        />
        <span className="text-sm">
          <b>Enviar antes para teleconsultoria.</b> O paciente autorizou. O especialista responde em
          até 5 dias; se resolver, o paciente nem entra na fila.
        </span>
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          disabled={!f.pacienteId || f.observacao.trim().length < 10}
          onClick={() => {
            const e = cadastrar({
              pacienteId: f.pacienteId,
              servicoId: f.servicoId,
              prioridade: f.prioridade,
              observacao: f.observacao.trim(),
              teleconsultoria: f.tele,
            });
            limpar();
            toast.success(
              `Pedido ${e.protocolo} registrado${f.tele ? " e enviado à teleconsultoria" : ""}`,
            );
          }}
        >
          <Send />
          Registrar pedido
        </Button>
        <RascunhoSalvo salvoEm={salvoEm} />
      </div>
    </section>
  );
}

function BuscaAtiva({ ubsId }: { ubsId: string }) {
  const pacientes = useApp((s) => s.pacientes);
  const encs = useApp((s) => s.encaminhamentos);
  const enviar = useApp((s) => s.enviarLembretesCuidado);
  const ind = indicadoresCuidado(pacientes, encs, ubsId);
  const atrasados = pacientes
    .filter((p) => ubsDeReferencia(p).id === ubsId)
    .map((p) => ({ p, c: cuidadoPendente(p, encs) }))
    .filter((x) => x.c);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {(
          [
            ["Gestantes com pré-natal em dia", ind.gestantes],
            ["Crianças com vacina em dia", ind.criancas],
            ["Pressão alta/diabetes com consulta em 6 meses", ind.cronicos],
          ] as const
        ).map(([t, v]) => (
          <div key={t} className="rounded-2xl border bg-card p-4 shadow-soft">
            <p className="text-sm text-muted-foreground">{t}</p>
            <p className="text-3xl font-bold">{v.pct}%</p>
            <p className="text-xs text-muted-foreground">
              {v.emDia} de {v.total}
            </p>
            <Progress value={v.pct} className="mt-2 h-2" />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg">Atrasados no cuidado ({atrasados.length})</h2>
        <Button
          size="sm"
          onClick={() => {
            const n = enviar();
            toast.success(`${n} lembrete(s) de cuidado enviados por WhatsApp/SMS`);
          }}
        >
          <HeartPulse />
          Enviar lembretes de cuidado
        </Button>
      </div>
      <div className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-muted text-left">
            <tr>
              <th className="p-3">Pessoa</th>
              <th className="p-3">Grupo</th>
              <th className="p-3">O que falta</th>
              <th className="p-3">Agente</th>
            </tr>
          </thead>
          <tbody>
            {atrasados.map(({ p, c }) => (
              <tr key={p.id} className="border-t">
                <td className="p-3 font-semibold">{p.nome}</td>
                <td className="p-3">
                  <GrupoBadge g={c!.grupo} />
                </td>
                <td className="p-3">{c!.titulo}</td>
                <td className="p-3">
                  <span className="inline-flex items-center gap-1">
                    <Users className="size-3.5" />
                    {acsById(p.acsId).nome}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        Regras de exemplo (intervalos do pré-natal, calendário de vacinas, 6 meses para crônicos).
        Os prazos reais vêm das normas do Ministério da Saúde e da equipe.
      </p>
    </div>
  );
}
