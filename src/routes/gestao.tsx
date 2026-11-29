import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BellRing,
  CheckCircle2,
  ClipboardList,
  Clock,
  HeartPulse,
  History,
  Inbox,
  LayoutDashboard,
  ListOrdered,
  MoreHorizontal,
  Plug,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  UserX,
  Users,
  Building2,
  Smartphone,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { useApp, useKpis } from "@/store/app";
import {
  ESPERA_ESPECIALIDADE,
  HISTORICO,
  INTEGRACOES,
  LOGS_ACESSO,
  SEMANAS,
  SERIE_FILA,
  SERVICOS_ENCAMINHAMENTO,
  UBS_LIST,
  diasNaEtapa,
  indicadoresCuidado,
  lugarById,
  proximaEtapa,
  servicoById,
  ubsById,
  type Encaminhamento,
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Logo, AvisoPrototipo } from "@/components/app/Logo";
import { EtapaBadge, PrioridadeBadge } from "@/components/app/StatusBadge";
import { PrioridadeDialog } from "@/components/app/PrioridadeDialog";
import { APP } from "@/config";
import { fmtDataHora, fmtNum, fmtRel, mascararNome } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/gestao")({
  head: () => ({
    meta: [
      { title: `Painel da Secretaria — ${APP.nome}` },
      {
        name: "description",
        content:
          "Fila, faltas, retornos dos especialistas, cuidado dos grupos prioritários e auditoria para a Secretaria Municipal de Saúde.",
      },
      { property: "og:title", content: `Painel da Secretaria — ${APP.nome}` },
      {
        property: "og:description",
        content: "Gestão transparente de vagas e encaminhamentos do SUS.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Gestao,
});

const COR = {
  primaria: "var(--primary)",
  sucesso: "var(--success)",
  alerta: "var(--warning)",
  perigo: "var(--destructive)",
  info: "var(--info)",
  grade: "var(--border)",
};

function Gestao() {
  const hydrated = useApp((s) => s.hydrated);
  const alertas = useApp((s) => s.alertas);
  const abertos = alertas.filter((a) => !a.resolvido && a.nivel !== "ubs").length;
  if (!hydrated) return <div className="p-6">Carregando…</div>;
  return (
    <div className="min-h-screen bg-muted/60">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-4">
            <Link to="/" aria-label="Início">
              <Logo />
            </Link>
            <span className="hidden text-sm font-semibold text-muted-foreground sm:inline">
              {APP.orgao} · {APP.municipio}
            </span>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/ubs">
                <Building2 />
                Equipe do posto
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/acs">
                <Users />
                Agente de saúde
              </Link>
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl space-y-4 px-4 py-5">
        <h1 className="flex items-center gap-2 text-2xl">
          <LayoutDashboard className="size-7 text-primary" />
          Painel da Secretaria
        </h1>
        <Tabs defaultValue="geral">
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
            <TabsTrigger value="geral">
              <Activity className="mr-1.5 size-4" />
              Visão geral
            </TabsTrigger>
            <TabsTrigger value="fila">
              <ListOrdered className="mr-1.5 size-4" />
              Fila
            </TabsTrigger>
            <TabsTrigger value="vagas">
              <SlidersHorizontal className="mr-1.5 size-4" />
              Vagas e regras
            </TabsTrigger>
            <TabsTrigger value="faltas">
              <UserX className="mr-1.5 size-4" />
              Faltas e confirmações
            </TabsTrigger>
            <TabsTrigger value="alertas">
              <AlertTriangle className="mr-1.5 size-4" />
              Alertas ({abertos})
            </TabsTrigger>
            <TabsTrigger value="cuidado">
              <HeartPulse className="mr-1.5 size-4" />
              Cuidado e metas
            </TabsTrigger>
            <TabsTrigger value="auditoria">
              <History className="mr-1.5 size-4" />
              Auditoria
            </TabsTrigger>
            <TabsTrigger value="integracoes">
              <Plug className="mr-1.5 size-4" />
              Integrações e acessos
            </TabsTrigger>
          </TabsList>
          <TabsContent value="geral">
            <VisaoGeral />
          </TabsContent>
          <TabsContent value="fila">
            <Fila />
          </TabsContent>
          <TabsContent value="vagas">
            <VagasRegras />
          </TabsContent>
          <TabsContent value="faltas">
            <Faltas />
          </TabsContent>
          <TabsContent value="alertas">
            <Alertas />
          </TabsContent>
          <TabsContent value="cuidado">
            <Cuidado />
          </TabsContent>
          <TabsContent value="auditoria">
            <Auditoria />
          </TabsContent>
          <TabsContent value="integracoes">
            <Integracoes />
          </TabsContent>
        </Tabs>
        <AvisoPrototipo />
      </main>
    </div>
  );
}

function Kpi({
  t,
  v,
  d,
  I,
  tom,
}: {
  t: string;
  v: string;
  d?: string;
  I: typeof Clock;
  tom?: "alerta" | "perigo" | "sucesso";
}) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-soft">
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <I className="size-4" />
        {t}
      </p>
      <p
        className={cn(
          "mt-1 text-3xl font-bold",
          tom === "alerta" && "text-warning-foreground",
          tom === "perigo" && "text-destructive",
          tom === "sucesso" && "text-success",
        )}
      >
        {v}
      </p>
      {d && <p className="text-xs text-muted-foreground">{d}</p>}
    </div>
  );
}

function Painel({
  t,
  children,
  className,
}: {
  t: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border bg-card p-4 shadow-soft", className)}>
      <h2 className="mb-3 text-base font-bold">{t}</h2>
      {children}
    </section>
  );
}

function VisaoGeral() {
  const k = useKpis();
  const atividades = useApp((s) => s.atividades);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Kpi
          t="Pessoas na fila de especialistas"
          v={fmtNum(k.fila)}
          d={`${fmtNum(HISTORICO.filaAntes)} vindas do sistema antigo + ${k.naFilaDemo} na demonstração`}
          I={ListOrdered}
        />
        <Kpi
          t="Pedidos parados"
          v={String(k.parados)}
          d="acima do prazo da etapa"
          I={Clock}
          tom={k.parados ? "alerta" : undefined}
        />
        <Kpi
          t="Vagas reaproveitadas"
          v={String(k.reaproveitadas)}
          d={`${HISTORICO.reaproveitadasAntes} antes + ${k.redistribuidasDemo} na demonstração`}
          I={RefreshCw}
          tom="sucesso"
        />
        <Kpi
          t="Retornos não lidos pelos postos"
          v={String(k.retornosNaoLidos)}
          d={`${k.semRetorno} atendidos sem retorno há +15 dias`}
          I={Inbox}
          tom={k.semRetorno ? "alerta" : undefined}
        />
        <Kpi t="Faltas registradas" v={String(k.faltas)} d="na demonstração" I={UserX} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Painel t="Fila de espera e pessoas na fila presencial · últimos 6 meses">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={SERIE_FILA} margin={{ left: 0, right: 12, top: 8 }}>
                <CartesianGrid stroke={COR.grade} strokeDasharray="3 3" />
                <XAxis dataKey="mes" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Legend />
                <Line
                  isAnimationActive={false}
                  type="monotone"
                  dataKey="fila"
                  name="Fila (pessoas)"
                  stroke={COR.primaria}
                  strokeWidth={2}
                />
                <Line
                  isAnimationActive={false}
                  type="monotone"
                  dataKey="presencial"
                  name="Fila presencial"
                  stroke={COR.alerta}
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Painel>
        <Painel t="Espera média por especialidade (dias)">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={ESPERA_ESPECIALIDADE}
                layout="vertical"
                margin={{ left: 40, right: 16 }}
              >
                <CartesianGrid stroke={COR.grade} strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" fontSize={12} />
                <YAxis type="category" dataKey="nome" fontSize={12} width={110} />
                <Tooltip />
                <Bar
                  isAnimationActive={false}
                  dataKey="dias"
                  name="Dias"
                  fill={COR.primaria}
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Painel>
      </div>
      <Painel t="O que está acontecendo agora">
        <ul className="divide-y">
          {atividades.slice(0, 10).map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-3 py-2 text-sm">
              <span>{a.texto}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{fmtRel(a.data)}</span>
            </li>
          ))}
        </ul>
      </Painel>
    </div>
  );
}

type Modal =
  | { tipo: "prioridade"; enc: Encaminhamento }
  | { tipo: "devolver"; enc: Encaminhamento }
  | { tipo: "retorno"; enc: Encaminhamento }
  | { tipo: "reencaminhar"; enc: Encaminhamento }
  | null;

function Fila() {
  const encs = useApp((s) => s.encaminhamentos);
  const pacientes = useApp((s) => s.pacientes);
  const [servico, setServico] = useState("todos");
  const [estado, setEstado] = useState("fila");
  const [modal, setModal] = useState<Modal>(null);
  const lista = useMemo(
    () =>
      encs
        .filter((e) => e.categoria === "encaminhamento" && !e.cancelado)
        .filter((e) => servico === "todos" || e.servicoId === servico)
        .filter((e) =>
          estado === "fila"
            ? !!e.posicaoFila
            : estado === "parados"
              ? e.prazoExcedido || e.sumiuDaOrigem
              : estado === "agendados"
                ? ["agendado", "aguardando_tfd"].includes(e.etapaAtual)
                : estado === "atendidos"
                  ? ["realizado", "retorno_ubs", "aguardando_exame"].includes(e.etapaAtual)
                  : true,
        )
        .sort(
          (a, b) =>
            servicoById(a.servicoId).nome.localeCompare(servicoById(b.servicoId).nome) ||
            (a.posicaoFila ?? 999) - (b.posicaoFila ?? 999) ||
            b.criadoEm.localeCompare(a.criadoEm),
        ),
    [encs, servico, estado],
  );
  const s = useApp.getState;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={servico} onValueChange={setServico}>
          <SelectTrigger className="w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todas as especialidades</SelectItem>
            {SERVICOS_ENCAMINHAMENTO.map((x) => (
              <SelectItem key={x.id} value={x.id}>
                {x.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {(
          [
            ["fila", "Na fila"],
            ["parados", "Parados ou sumidos"],
            ["agendados", "Marcados"],
            ["atendidos", "Atendidos"],
            ["todos", "Todos"],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            onClick={() => setEstado(v)}
            aria-pressed={estado === v}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm font-semibold",
              estado === v ? "border-primary bg-primary text-primary-foreground" : "bg-card",
            )}
          >
            {l}
          </button>
        ))}
        <span className="ml-auto text-sm text-muted-foreground">
          Mostrando {Math.min(40, lista.length)} de {lista.length}
        </span>
      </div>
      <div className="overflow-x-auto rounded-2xl border bg-card shadow-soft">
        <table className="w-full min-w-[960px] text-sm">
          <thead className="bg-muted text-left">
            <tr>
              <th className="p-3">Posição</th>
              <th className="p-3">Paciente</th>
              <th className="p-3">Serviço · local</th>
              <th className="p-3">Etapa</th>
              <th className="p-3">Prioridade</th>
              <th className="p-3">Na etapa</th>
              <th className="p-3">Posto</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {lista.slice(0, 40).map((e) => {
              const prox = proximaEtapa(e);
              return (
                <tr
                  key={e.id}
                  className={cn(
                    "border-t",
                    (e.prazoExcedido || e.sumiuDaOrigem) && "bg-warning-soft/40",
                  )}
                >
                  <td className="p-3 font-bold">{e.posicaoFila ?? "—"}</td>
                  <td className="p-3">
                    {mascararNome(pacientes.find((p) => p.id === e.pacienteId)!.nome)}
                    <span className="block text-xs text-muted-foreground">{e.protocolo}</span>
                  </td>
                  <td className="p-3">
                    {servicoById(e.servicoId).nome}
                    <span className="block text-xs text-muted-foreground">
                      {
                        lugarById(
                          e.agendamento?.ubsId ?? servicoById(e.servicoId).localId ?? e.ubsOrigemId,
                        ).nome
                      }
                    </span>
                  </td>
                  <td className="p-3">
                    <EtapaBadge etapa={e.etapaAtual} />
                    {e.sumiuDaOrigem && (
                      <span className="mt-1 block text-xs font-semibold text-destructive">
                        Sumiu do Viver
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    <PrioridadeBadge p={e.prioridade} short />
                  </td>
                  <td className={cn("p-3", e.prazoExcedido && "font-bold text-warning-foreground")}>
                    {diasNaEtapa(e)} d
                  </td>
                  <td className="p-3 text-xs">{ubsById(e.ubsOrigemId).nome.replace("UBS ", "")}</td>
                  <td className="p-3 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="sm" variant="ghost" aria-label="Ações">
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-64">
                        {prox && e.etapaAtual !== "teleconsultoria" && (
                          <DropdownMenuItem
                            onClick={() => {
                              s().avancar(e.id);
                              toast.success("Etapa avançada; paciente, posto e agente avisados");
                            }}
                          >
                            Avançar etapa
                          </DropdownMenuItem>
                        )}
                        {e.etapaAtual === "teleconsultoria" && (
                          <>
                            <DropdownMenuItem
                              onClick={() => {
                                s().responderTeleconsultoria(e.id, true);
                                toast.success("Resolvido no posto, sem fila do especialista");
                              }}
                            >
                              Teleconsultoria resolveu
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => s().responderTeleconsultoria(e.id, false)}
                            >
                              Precisa de consulta presencial
                            </DropdownMenuItem>
                          </>
                        )}
                        <DropdownMenuItem onClick={() => setModal({ tipo: "prioridade", enc: e })}>
                          Mudar prioridade (com motivo)
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            s().cobrar(e.id);
                            toast.success("Andamento cobrado");
                          }}
                        >
                          Cobrar andamento
                        </DropdownMenuItem>
                        {["solicitado", "em_analise"].includes(e.etapaAtual) && (
                          <DropdownMenuItem onClick={() => setModal({ tipo: "devolver", enc: e })}>
                            Devolver ao posto
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        {["agendado", "aguardando_tfd", "realizado"].includes(e.etapaAtual) && (
                          <DropdownMenuItem onClick={() => setModal({ tipo: "retorno", enc: e })}>
                            Registrar retorno do especialista
                          </DropdownMenuItem>
                        )}
                        {e.etapaAtual === "realizado" && (
                          <DropdownMenuItem
                            onClick={() => {
                              s().pedirExame(e.id);
                              toast("Volta ao posto para laudo e pedido do exame");
                            }}
                          >
                            Especialista pediu exame
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          onClick={() => setModal({ tipo: "reencaminhar", enc: e })}
                        >
                          Reencaminhar para outro posto
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {modal?.tipo === "prioridade" && (
        <PrioridadeDialog
          key={modal.enc.id}
          enc={modal.enc}
          quem="regulacao.medico"
          open
          onOpenChange={(v) => !v && setModal(null)}
        />
      )}
      {modal && modal.tipo !== "prioridade" && (
        <AcaoDialog modal={modal} onClose={() => setModal(null)} />
      )}
    </div>
  );
}

function AcaoDialog({ modal, onClose }: { modal: Exclude<Modal, null>; onClose: () => void }) {
  const [texto, setTexto] = useState(
    modal.tipo === "retorno"
      ? "Ajustada a medicação. Seguir acompanhamento no posto; retorno ao especialista em 3 meses."
      : "",
  );
  const [compareceu, setCompareceu] = useState(true);
  const [ubsId, setUbsId] = useState(UBS_LIST[0].id);
  const s = useApp.getState;
  const titulos = {
    devolver: "Devolver ao posto",
    retorno: "Registrar retorno do especialista",
    reencaminhar: "Reencaminhar para outro posto",
  } as const;
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{titulos[modal.tipo as keyof typeof titulos]}</DialogTitle>
          <DialogDescription>
            {modal.enc.protocolo} · {servicoById(modal.enc.servicoId).nome}
          </DialogDescription>
        </DialogHeader>
        {modal.tipo === "retorno" && (
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={compareceu} onCheckedChange={(v) => setCompareceu(!!v)} />
            Paciente compareceu
          </label>
        )}
        {modal.tipo === "reencaminhar" && (
          <Select value={ubsId} onValueChange={setUbsId}>
            <SelectTrigger>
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
        )}
        <Textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder={
            modal.tipo === "devolver"
              ? "O que falta no pedido? (ex.: resultado do último exame)"
              : modal.tipo === "retorno"
                ? "Conduta do especialista"
                : "Motivo do reencaminhamento"
          }
        />
        <Button
          disabled={texto.trim().length < 5}
          onClick={() => {
            if (modal.tipo === "devolver") s().devolver(modal.enc.id, texto.trim());
            if (modal.tipo === "retorno")
              s().registrarDesfecho(modal.enc.id, { compareceu, conduta: texto.trim() });
            if (modal.tipo === "reencaminhar") s().reencaminhar(modal.enc.id, ubsId, texto.trim());
            toast.success("Registrado");
            onClose();
          }}
        >
          Salvar
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function VagasRegras() {
  const ofertas = useApp((s) => s.ofertas);
  const config = useApp((s) => s.config);
  const setConfig = useApp((s) => s.setConfig);
  const setCota = useApp((s) => s.setCota);
  const extras = useApp((s) => s.abrirExtras);
  const especialistas = ofertas.filter((o) => servicoById(o.servicoId).especialidade);
  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <Painel t="Cotas de especialistas por dia">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-left text-muted-foreground">
              <tr>
                <th className="p-2">Serviço</th>
                <th className="p-2">Local</th>
                <th className="p-2">Ocupadas hoje</th>
                <th className="p-2">Cota/dia</th>
                <th className="p-2" />
              </tr>
            </thead>
            <tbody>
              {especialistas.map((o) => (
                <tr key={o.ubsId + o.servicoId} className="border-t">
                  <td className="p-2 font-semibold">{servicoById(o.servicoId).nome}</td>
                  <td className="p-2 text-xs">{lugarById(o.ubsId).nome}</td>
                  <td className="p-2">
                    {o.ocupadasHoje}/{o.cotaDia}
                    <Progress value={(o.ocupadasHoje / o.cotaDia) * 100} className="mt-1 h-1.5" />
                  </td>
                  <td className="p-2">
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setCota(o.ubsId, o.servicoId, Math.max(1, o.cotaDia - 1))}
                        aria-label="Diminuir cota"
                      >
                        −
                      </Button>
                      <span className="w-6 text-center font-bold">{o.cotaDia}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setCota(o.ubsId, o.servicoId, o.cotaDia + 1)}
                        aria-label="Aumentar cota"
                      >
                        +
                      </Button>
                    </div>
                  </td>
                  <td className="p-2 text-right">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        extras(o.ubsId, o.servicoId, 2);
                        toast.success("+2 vagas extras abertas");
                      }}
                    >
                      +2 extras
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Painel>
      <div className="space-y-4">
        <Painel t="Redistribuição de vagas">
          <label className="flex items-center justify-between gap-3">
            <span className="text-sm">
              Oferecer automaticamente as vagas liberadas de especialistas
            </span>
            <Switch
              checked={config.autoRedistribuir}
              onCheckedChange={(v) => setConfig({ autoRedistribuir: v })}
            />
          </label>
          <p className="mt-3 text-sm font-semibold">Prazo para aceitar a vaga</p>
          <Select
            value={String(config.prazoVagaHoras)}
            onValueChange={(v) => setConfig({ prazoVagaHoras: Number(v) })}
          >
            <SelectTrigger className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[1, 2, 4, 24].map((h) => (
                <SelectItem key={h} value={String(h)}>
                  {h} hora{h > 1 ? "s" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="mt-2 text-xs text-muted-foreground">
            Só vagas liberadas por cancelamento ou falta. A vaga vai primeiro para quem tem maior
            prioridade. Nas consultas do posto, a equipe escolhe o encaixe.
          </p>
        </Painel>
        <Painel t="Regra de faltas">
          <label className="flex items-center justify-between gap-3">
            <span className="text-sm">Ativar regra de faltas</span>
            <Switch
              checked={config.regraFaltas.ativa}
              onCheckedChange={(v) =>
                setConfig({ regraFaltas: { ...config.regraFaltas, ativa: v } })
              }
            />
          </label>
          <p className="mt-3 text-sm">
            Depois de{" "}
            <Select
              value={String(config.regraFaltas.limite)}
              onValueChange={(v) =>
                setConfig({ regraFaltas: { ...config.regraFaltas, limite: Number(v) } })
              }
            >
              <SelectTrigger className="inline-flex h-8 w-16 align-middle">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[2, 3, 4].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>{" "}
            faltas sem aviso em 6 meses, o próximo pedido é confirmado com o agente de saúde antes
            de ser marcado.
          </p>
          <p className="mt-2 rounded-xl bg-warning-soft p-2 text-xs text-warning-foreground">
            Nunca bloqueia urgência nem acolhimento. Validar com a Secretaria: punir pode ferir o
            acesso universal do SUS.
          </p>
        </Painel>
      </div>
    </div>
  );
}

function Faltas() {
  const encs = useApp((s) => s.encaminhamentos);
  const lembretes = useApp((s) => s.enviarLembretes);
  const encerrar = useApp((s) => s.encerrarPrazoConfirmacao);
  const semResposta = encs.filter(
    (e) => !e.cancelado && e.agendamento?.status === "sem_resposta",
  ).length;
  const pendentes = encs.filter(
    (e) => !e.cancelado && e.etapaAtual === "agendado" && e.agendamento?.status === "pendente",
  ).length;
  const saidas = encs
    .filter((e) => e.motivoCancelamento)
    .reduce<Record<string, number>>(
      (acc, e) => ({ ...acc, [e.motivoCancelamento!]: (acc[e.motivoCancelamento!] ?? 0) + 1 }),
      {},
    );
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Kpi t="Esperando confirmação" v={String(pendentes)} I={Clock} />
        <Kpi
          t="Não responderam"
          v={String(semResposta)}
          d="lista enviada aos agentes de saúde"
          I={Smartphone}
          tom={semResposta ? "alerta" : undefined}
        />
        <Kpi
          t="Taxa de confirmação (última semana)"
          v={`${SEMANAS.at(-1)!.confirmaram}%`}
          d={`antes: ${SEMANAS[0].confirmaram}%`}
          I={CheckCircle2}
          tom="sucesso"
        />
      </div>
      <Painel t="Confirmação automática">
        <p className="text-sm text-muted-foreground">
          O sistema manda lembrete 48 h e 24 h antes, com “Sim, vou”, “Não posso ir” e “Não preciso
          mais”. Quem não responde até as 18h da véspera vai para a lista do agente de saúde, que
          liga. Antes, o agente fazia isso à mão, à noite.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            onClick={() => {
              const n = lembretes();
              toast.success(`${n} lembrete(s) enviados`);
            }}
          >
            <BellRing />
            Enviar lembretes agora
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              const n = encerrar();
              toast(`${n} sem resposta → lista dos agentes de saúde`);
            }}
          >
            <Clock />
            Encerrar prazo das 18h
          </Button>
        </div>
      </Painel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Painel t="Comparecimento, faltas e vagas reaproveitadas por semana">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={SEMANAS}>
                <CartesianGrid stroke={COR.grade} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="semana" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar
                  isAnimationActive={false}
                  dataKey="faltas"
                  name="Faltas"
                  fill={COR.perigo}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  isAnimationActive={false}
                  dataKey="reaproveitadas"
                  name="Vagas reaproveitadas"
                  fill={COR.sucesso}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Painel>
        <Painel t="Saídas da fila por motivo">
          {Object.keys(saidas).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma saída registrada na demonstração ainda.
            </p>
          ) : (
            <ul className="space-y-2">
              {Object.entries(saidas)
                .sort((a, b) => b[1] - a[1])
                .map(([m, n]) => (
                  <li
                    key={m}
                    className="flex items-center justify-between rounded-xl bg-muted px-3 py-2 text-sm"
                  >
                    {m}
                    <b>{n}</b>
                  </li>
                ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            Quem fez no particular ou melhorou sai da fila com o motivo registrado; a fila fica mais
            limpa e a previsão mais certa.
          </p>
        </Painel>
      </div>
    </div>
  );
}

function Alertas() {
  const alertas = useApp((s) => s.alertas);
  const resolver = useApp((s) => s.resolverAlerta);
  const [todos, setTodos] = useState(false);
  const lista = alertas
    .filter((a) => !a.resolvido)
    .filter((a) => todos || a.nivel !== "ubs")
    .sort(
      (a, b) =>
        ["alta", "media", "baixa"].indexOf(a.severidade) -
        ["alta", "media", "baixa"].indexOf(b.severidade),
    );
  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 text-sm">
        <Switch checked={todos} onCheckedChange={setTodos} />
        Mostrar também os alertas que estão com os postos
      </label>
      {lista.length === 0 && (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Nenhum alerta aberto.
        </p>
      )}
      {lista.map((a) => (
        <article
          key={a.id}
          className={cn(
            "rounded-2xl border bg-card p-4 shadow-soft",
            a.severidade === "alta" && "border-destructive/40",
          )}
        >
          <div className="flex flex-wrap items-center gap-2">
            <AlertTriangle
              className={cn(
                "size-4",
                a.severidade === "alta" ? "text-destructive" : "text-warning-foreground",
              )}
            />
            <b>{a.titulo}</b>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
              {a.nivel === "ubs" ? `com o ${ubsById(a.ubsId ?? "centro").nome}` : "Secretaria"}
            </span>
            <span className="ml-auto text-xs text-muted-foreground">{fmtRel(a.data)}</span>
          </div>
          <p className="mt-1 text-sm">{a.descricao}</p>
          <Button size="sm" className="mt-2" onClick={() => resolver(a.id)}>
            <CheckCircle2 />
            Resolvido
          </Button>
        </article>
      ))}
    </div>
  );
}

function Cuidado() {
  const pacientes = useApp((s) => s.pacientes);
  const encs = useApp((s) => s.encaminhamentos);
  const enviar = useApp((s) => s.enviarLembretesCuidado);
  const total = indicadoresCuidado(pacientes, encs);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Kpi
          t="Gestantes com pré-natal em dia"
          v={`${total.gestantes.pct}%`}
          d={`${total.gestantes.emDia} de ${total.gestantes.total}`}
          I={HeartPulse}
        />
        <Kpi
          t="Crianças com vacina em dia"
          v={`${total.criancas.pct}%`}
          d={`${total.criancas.emDia} de ${total.criancas.total}`}
          I={HeartPulse}
        />
        <Kpi
          t="Crônicos com consulta em 6 meses"
          v={`${total.cronicos.pct}%`}
          d={`${total.cronicos.emDia} de ${total.cronicos.total}`}
          I={HeartPulse}
        />
      </div>
      <Painel t="Por posto">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-left text-muted-foreground">
              <tr>
                <th className="p-2">Posto</th>
                <th className="p-2">Gestantes em dia</th>
                <th className="p-2">Crianças com vacina em dia</th>
                <th className="p-2">Crônicos em dia</th>
              </tr>
            </thead>
            <tbody>
              {UBS_LIST.map((u) => {
                const i = indicadoresCuidado(pacientes, encs, u.id);
                const cel = (v: { pct: number; total: number }) => (
                  <td className="p-2">
                    <span
                      className={cn("font-bold", v.pct < 70 && v.total > 0 && "text-destructive")}
                    >
                      {v.total ? `${v.pct}%` : "—"}
                    </span>
                    {v.total > 0 && <Progress value={v.pct} className="mt-1 h-1.5" />}
                  </td>
                );
                return (
                  <tr key={u.id} className="border-t">
                    <td className="p-2 font-semibold">{u.nome}</td>
                    {cel(i.gestantes)}
                    {cel(i.criancas)}
                    {cel(i.cronicos)}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Painel>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          onClick={() => {
            const n = enviar();
            toast.success(`${n} lembrete(s) de cuidado enviados`);
          }}
        >
          <HeartPulse />
          Enviar lembretes de cuidado aos grupos prioritários
        </Button>
        <p className="text-xs text-muted-foreground">
          Os avisos vão só para gestantes, crianças, idosos e crônicos: não há vaga sobrando para
          avisar a população em geral. Confirmar com a Secretaria quais indicadores federais contam
          hoje.
        </p>
      </div>
    </div>
  );
}

function Auditoria() {
  const auditoria = useApp((s) => s.auditoria);
  const encs = useApp((s) => s.encaminhamentos);
  return (
    <Painel t="Toda mudança na fila, com quem fez e por quê">
      <p className="mb-3 text-sm text-muted-foreground">
        Mudança de prioridade, encaixe, reencaminhamento, devolução e saída da fila exigem motivo. O
        paciente vê só “prioridade revista”, sem dados clínicos.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-muted text-left">
            <tr>
              <th className="p-2">Quando</th>
              <th className="p-2">Quem</th>
              <th className="p-2">O que mudou</th>
              <th className="p-2">Motivo</th>
              <th className="p-2">Pedido</th>
            </tr>
          </thead>
          <tbody>
            {auditoria.map((a) => (
              <tr key={a.id} className="border-t">
                <td className="p-2 text-xs">{fmtDataHora(a.quando)}</td>
                <td className="p-2 font-semibold">{a.quem}</td>
                <td className="p-2">{a.acao}</td>
                <td className="p-2">{a.motivo}</td>
                <td className="p-2 text-xs">
                  {a.encId ? (encs.find((e) => e.id === a.encId)?.protocolo ?? "—") : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Painel>
  );
}

const PERFIS = [
  ["Paciente", "Seus pedidos, etapas, datas, posição na fila e quem acessou seus dados"],
  [
    "Familiar autorizado",
    "Etapas e datas; especialidade sensível aparece como “consulta especializada”",
  ],
  ["Agente de saúde", "Só a própria microárea: pedidos, datas, confirmações; sem diagnóstico"],
  ["Recepção do posto", "Agenda do dia, check-in e faltas"],
  ["Enfermagem e médico", "Triagem, prioridade, retornos dos especialistas e receitas"],
  ["Regulação", "Fila, prioridade e agendamento dos especialistas"],
  ["Secretaria", "Números agregados; nome do paciente só quando precisa agir"],
];

function Integracoes() {
  const integracoes = useApp((s) => s.integracoes);
  const setIntegracao = useApp((s) => s.setIntegracao);
  const encs = useApp((s) => s.encaminhamentos);
  const semAtualizacao = encs
    .filter((e) => e.sumiuDaOrigem || (e.prazoExcedido && e.categoria === "encaminhamento"))
    .slice(0, 8);
  return (
    <div className="space-y-4">
      <p className="flex items-center gap-2 rounded-2xl bg-primary-soft p-4 font-semibold text-primary-deep">
        <ShieldCheck className="size-5" />A equipe não digita nada duas vezes: o FilaZero lê dos
        sistemas que o município já usa.
      </p>
      <Painel t="Sistemas conectados">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="text-left text-muted-foreground">
              <tr>
                <th className="p-2">Sistema</th>
                <th className="p-2">Onde</th>
                <th className="p-2">O FilaZero lê</th>
                <th className="p-2">O FilaZero devolve</th>
                <th className="p-2">Situação</th>
              </tr>
            </thead>
            <tbody>
              {INTEGRACOES.map((i) => {
                const st = integracoes[i.id] ?? "configurar";
                return (
                  <tr key={i.id} className="border-t">
                    <td className="p-2 font-semibold">{i.nome}</td>
                    <td className="p-2">{i.onde}</td>
                    <td className="p-2">{i.le}</td>
                    <td className="p-2">{i.devolve}</td>
                    <td className="p-2">
                      {st === "conectado" ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-success">
                          <CheckCircle2 className="size-4" />
                          Conectado
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setIntegracao(i.id, "conectado");
                            toast.success(`${i.nome} conectado (simulado)`);
                          }}
                        >
                          {st === "disponivel" ? "Ativar" : "Configurar"}
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Painel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Painel t="Encaminhamentos sem atualização">
          <p className="mb-2 text-sm text-muted-foreground">
            O FilaZero guarda o protocolo e o histórico. Se o pedido some do sistema de origem ou
            para, a última informação conhecida fica aqui.
          </p>
          <ul className="space-y-2">
            {semAtualizacao.map((e) => (
              <li key={e.id} className="rounded-xl border p-3 text-sm">
                <b>{e.protocolo}</b> · {servicoById(e.servicoId).nome}{" "}
                {e.sumiuDaOrigem && (
                  <span className="font-semibold text-destructive">· sumiu do Viver</span>
                )}
                <span className="block text-xs text-muted-foreground">
                  Última informação: {e.historico.at(-1)!.responsavel},{" "}
                  {fmtRel(e.historico.at(-1)!.data)}
                </span>
              </li>
            ))}
          </ul>
        </Painel>
        <Painel t="Quem vê o quê (perfis de acesso)">
          <ul className="space-y-2 text-sm">
            {PERFIS.map(([p, d]) => (
              <li key={p} className="rounded-xl bg-muted p-2">
                <b>{p}:</b> {d}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">
            Equipe entra com login individual e segundo fator. Links de compartilhamento expiram em
            7 dias.
          </p>
        </Painel>
      </div>
      <Painel t="Registro de acessos da equipe">
        <table className="w-full text-sm">
          <tbody>
            {LOGS_ACESSO.map((l) => (
              <tr key={l.quando + l.usuario} className="border-t first:border-0">
                <td className="p-2 text-xs text-muted-foreground">{l.quando}</td>
                <td className="p-2 font-semibold">{l.usuario}</td>
                <td className="p-2">{l.acao}</td>
                <td className="p-2 text-xs text-muted-foreground">{l.ip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Painel>
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <ClipboardList className="size-4" />
        Na prática, as integrações dependem de autorização da Secretaria e do fornecedor de cada
        sistema.
      </p>
    </div>
  );
}
