import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  CalendarPlus,
  Phone,
  PhoneOff,
  CheckCircle2,
  Home,
  Pill,
  Bell,
  UserPlus,
  Users,
  ClipboardList,
  PhoneCall,
  Unlock,
  HeartPulse,
  Smartphone,
  Siren,
  Inbox,
} from "lucide-react";
import { toast } from "sonner";
import { useApp, cotaDoAcs } from "@/store/app";
import {
  ACS_LIST,
  PRIORIDADE_PESO,
  TIPOS_ATENDIMENTO,
  TIPOS_PEDIDO,
  acsById,
  cuidadoPendente,
  lugarById,
  nomeServicoPublico,
  proximosDias,
  ubsById,
  type Encaminhamento,
  type Grupo,
  type Paciente,
  type TipoAtendimento,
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
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Logo, AvisoPrototipo } from "@/components/app/Logo";
import { GrupoBadge, PrioridadeBadge, ConfBadge } from "@/components/app/StatusBadge";
import { RascunhoSalvo, useRascunho } from "@/hooks/use-rascunho";
import { APP } from "@/config";
import { fmtData, fmtRel, mascararNome, primeiroNome } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/acs")({
  head: () => ({
    meta: [
      { title: `Agente de saúde — ${APP.nome}` },
      {
        name: "description",
        content:
          "Tela do agente comunitário de saúde: pedidos, cota do mês, confirmações e busca ativa.",
      },
    ],
  }),
  component: AcsPage,
});

const FILTROS: { v: "todos" | "atrasados" | Grupo; l: string }[] = [
  { v: "todos", l: "Todos" },
  { v: "atrasados", l: "Cuidado atrasado" },
  { v: "gestante", l: "Gestantes" },
  { v: "crianca", l: "Crianças" },
  { v: "hipertenso", l: "Pressão alta" },
  { v: "acamado", l: "Acamados" },
];

function AcsPage() {
  const hydrated = useApp((s) => s.hydrated);
  const acsId = useApp((s) => s.acsAtivoId);
  const setAcs = useApp((s) => s.setAcsAtivo);
  const pacientes = useApp((s) => s.pacientes);
  const encs = useApp((s) => s.encaminhamentos);
  const acs = acsById(acsId);
  const ubs = ubsById(acs.ubsId);
  const meus = useMemo(() => pacientes.filter((p) => p.acsId === acsId), [pacientes, acsId]);
  const idsMeus = new Set(meus.map((p) => p.id));
  const cota = cotaDoAcs(encs, acsId, acs.cotaMes);
  const [aba, setAba] = useState("pendencias");
  const [pedidoPara, setPedidoPara] = useState<string>("");

  const paraEncaixar = encs
    .filter(
      (e) =>
        e.categoria === "consulta_ubs" &&
        e.etapaAtual === "solicitado" &&
        !e.cancelado &&
        idsMeus.has(e.pacienteId),
    )
    .sort(
      (a, b) =>
        PRIORIDADE_PESO[a.prioridade] - PRIORIDADE_PESO[b.prioridade] ||
        a.criadoEm.localeCompare(b.criadoEm),
    );
  const semResposta = encs.filter(
    (e) =>
      !e.cancelado &&
      e.etapaAtual === "agendado" &&
      e.agendamento?.status === "sem_resposta" &&
      idsMeus.has(e.pacienteId),
  );
  const avisar = encs.filter(
    (e) =>
      !e.cancelado &&
      idsMeus.has(e.pacienteId) &&
      e.categoria === "encaminhamento" &&
      ["agendado", "aguardando_tfd"].includes(e.etapaAtual) &&
      (e.avisoEntregue === false ||
        (pacientes.find((p) => p.id === e.pacienteId)?.semCelular && !e.avisoEntregue)),
  );
  const receitas = encs.filter(
    (e) =>
      e.categoria === "receita" &&
      e.etapaAtual === "realizado" &&
      !e.receitaEntregue &&
      !e.cancelado &&
      idsMeus.has(e.pacienteId),
  );
  const retornos = encs.filter(
    (e) => e.desfecho && !e.desfecho.lidoPelaUbs && idsMeus.has(e.pacienteId),
  );
  const totalPend = paraEncaixar.length + semResposta.length + avisar.length + receitas.length;

  if (!hydrated) return <div className="p-6">Carregando…</div>;

  return (
    <div className="min-h-screen bg-muted/60">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/" aria-label="Início">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Agente:</span>
            <Select value={acsId} onValueChange={setAcs}>
              <SelectTrigger className="h-10 w-60" aria-label="Escolher agente de saúde">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ACS_LIST.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.nome} · {ubsById(a.ubsId).nome.replace("UBS ", "")} · micro {a.microarea}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-4 py-5">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <section className="rounded-2xl border bg-card p-4 shadow-soft">
            <p className="text-sm text-muted-foreground">
              {ubs.nome} · microárea {acs.microarea} · {meus.length} pessoas acompanhadas
            </p>
            <h1 className="text-2xl">Olá, {primeiroNome(acs.nome)}!</h1>
            <div className="mt-3">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-semibold">Minha cota de consultas no mês</span>
                <span>
                  <b>{cota.usadas}</b> de {cota.cota} usadas ·{" "}
                  <b className="text-success">{cota.livres} livres</b>
                </span>
              </div>
              <Progress value={(cota.usadas / cota.cota) * 100} className="mt-1 h-3" />
            </div>
          </section>
          <section className="grid grid-cols-2 gap-2 sm:w-56 sm:grid-cols-1">
            <div className="rounded-2xl border bg-card p-3 text-center shadow-soft">
              <p className="text-3xl font-bold text-primary">{totalPend}</p>
              <p className="text-xs text-muted-foreground">pendências hoje</p>
            </div>
            <div className="rounded-2xl border bg-card p-3 text-center shadow-soft">
              <p className="text-3xl font-bold text-warning-foreground">
                {meus.filter((p) => cuidadoPendente(p, encs)).length}
              </p>
              <p className="text-xs text-muted-foreground">com cuidado atrasado</p>
            </div>
          </section>
        </div>

        <Tabs value={aba} onValueChange={setAba}>
          <TabsList className="grid h-auto w-full grid-cols-3">
            <TabsTrigger value="pendencias" className="py-2">
              <ClipboardList className="mr-1.5 size-4" />
              Pendências
            </TabsTrigger>
            <TabsTrigger value="microarea" className="py-2">
              <Users className="mr-1.5 size-4" />
              Microárea
            </TabsTrigger>
            <TabsTrigger value="novo" className="py-2">
              <UserPlus className="mr-1.5 size-4" />
              Novo pedido
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pendencias" className="space-y-5">
            <Secao
              titulo="Pedidos de consulta para encaixar"
              n={paraEncaixar.length}
              I={CalendarPlus}
            >
              {paraEncaixar.map((e) => (
                <Encaixe
                  key={e.id}
                  enc={e}
                  paciente={meus.find((p) => p.id === e.pacienteId)!}
                  livres={cota.livres}
                  quem={`ACS ${primeiroNome(acs.nome)}`}
                />
              ))}
            </Secao>

            <Secao titulo="Não responderam à confirmação" n={semResposta.length} I={PhoneOff}>
              {semResposta.map((e) => (
                <SemResposta
                  key={e.id}
                  enc={e}
                  paciente={meus.find((p) => p.id === e.pacienteId)!}
                />
              ))}
            </Secao>

            <Secao titulo="Avisar consulta com especialista" n={avisar.length} I={Bell}>
              {avisar.map((e) => {
                const p = meus.find((x) => x.id === e.pacienteId)!;
                return (
                  <Linha key={e.id} p={p}>
                    <p className="text-sm">
                      {nomeServicoPublico(e.servicoId)} ·{" "}
                      {e.tfd
                        ? `embarque ${fmtData(e.tfd.embarqueData)} às ${e.tfd.embarqueHora}`
                        : `${fmtData(e.agendamento!.data)} às ${e.agendamento!.hora}`}{" "}
                      · {lugarById(e.agendamento!.ubsId).nome}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {p.semCelular
                        ? "Sem celular: avise pessoalmente."
                        : "Ainda não confirmou o aviso automático."}
                    </p>
                    <Button
                      size="sm"
                      className="mt-2"
                      onClick={() => {
                        useApp.getState().registrarEntrega(e.id, "aviso");
                        toast.success("Aviso registrado como entregue");
                      }}
                    >
                      <CheckCircle2 />
                      Aviso entregue
                    </Button>
                  </Linha>
                );
              })}
            </Secao>

            <Secao titulo="Receitas para entregar" n={receitas.length} I={Pill}>
              {receitas.map((e) => (
                <Linha key={e.id} p={meus.find((x) => x.id === e.pacienteId)!}>
                  <p className="text-sm">{(e.medicamentos ?? []).join(", ")} · renovada</p>
                  <Button
                    size="sm"
                    className="mt-2"
                    onClick={() => {
                      useApp.getState().registrarEntrega(e.id, "receita");
                      toast.success("Receita entregue");
                    }}
                  >
                    <CheckCircle2 />
                    Receita entregue
                  </Button>
                </Linha>
              ))}
            </Secao>

            {retornos.length > 0 && (
              <p className="flex items-start gap-2 rounded-2xl border border-info/30 bg-info-soft p-4 text-sm">
                <Inbox className="mt-0.5 size-5 shrink-0 text-info" />
                <span>
                  <b>{retornos.length} retorno(s) de especialista</b> chegaram ao posto para pessoas
                  da sua microárea. A equipe lê e avisa se precisar de visita.
                </span>
              </p>
            )}
          </TabsContent>

          <TabsContent value="microarea">
            <Microarea
              pacientes={meus}
              encs={encs}
              onPedido={(id) => {
                setPedidoPara(id);
                setAba("novo");
              }}
              quem={`ACS ${primeiroNome(acs.nome)}`}
            />
          </TabsContent>

          <TabsContent value="novo">
            <NovoPedido key={pedidoPara} pacientes={meus} inicial={pedidoPara} />
          </TabsContent>
        </Tabs>
        <AvisoPrototipo />
      </main>
    </div>
  );
}

function Secao({
  titulo,
  n,
  I,
  children,
}: {
  titulo: string;
  n: number;
  I: typeof Bell;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h2 className="flex items-center gap-2 text-lg">
        <I className="size-5 text-primary" />
        {titulo}
        <span className="rounded-full bg-muted px-2 py-0.5 text-sm">{n}</span>
      </h2>
      {n === 0 ? (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Nada pendente.
        </p>
      ) : (
        <div className="space-y-2">{children}</div>
      )}
    </section>
  );
}

function Linha({ p, children }: { p: Paciente; children: React.ReactNode }) {
  return (
    <article className="rounded-2xl border bg-card p-4 shadow-soft">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-bold">{p.nome}</p>
        <span className="text-sm text-muted-foreground">
          {p.idadeMeses !== undefined ? `${p.idadeMeses} meses` : `${p.idade} anos`}
        </span>
        {p.semCelular && (
          <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-xs font-semibold text-warning-foreground">
            <Smartphone className="size-3.5" />
            Sem celular
          </span>
        )}
        {p.grupos.map((g) => (
          <GrupoBadge key={g} g={g} />
        ))}
      </div>
      <div className="mt-1">{children}</div>
    </article>
  );
}

function Encaixe({
  enc,
  paciente,
  livres,
  quem,
}: {
  enc: Encaminhamento;
  paciente: Paciente;
  livres: number;
  quem: string;
}) {
  const encaixar = useApp((s) => s.encaixar);
  const [open, setOpen] = useState(false);
  const tipo = enc.tipoAtendimento ?? "geral";
  const dias = proximosDias(tipo, 4);
  const [data, setData] = useState(dias[0]);
  const [hora, setHora] = useState(TIPOS_ATENDIMENTO[tipo].horas[0]);
  return (
    <Linha p={paciente}>
      <p className="text-sm">
        <b>{TIPOS_ATENDIMENTO[tipo].nome}</b> · “{enc.motivo}”
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <PrioridadeBadge p={enc.prioridade} simples />
        {!enc.prioridadeConfirmada && <span>sugerida pela triagem · enfermagem confirma</span>}
        <span>· pedido {fmtRel(enc.criadoEm)}</span>
        {enc.origem === "acs" && <span>· feito por você</span>}
        {enc.grupoFamiliar && <span>· pedido em família</span>}
      </div>
      {paciente.faltas >= 2 && (
        <p className="mt-1 text-xs font-semibold text-warning-foreground">
          Faltou {paciente.faltas} vezes: confirme com a pessoa antes de marcar.
        </p>
      )}
      <Button size="sm" className="mt-2" onClick={() => setOpen(true)}>
        <CalendarPlus />
        {tipo === "visita" ? "Marcar visita" : "Encaixar na agenda"}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Encaixar {primeiroNome(paciente.nome)}</DialogTitle>
            <DialogDescription>
              {TIPOS_ATENDIMENTO[tipo].nome} · {TIPOS_ATENDIMENTO[tipo].dias}
            </DialogDescription>
          </DialogHeader>
          {livres === 0 && (
            <p className="rounded-xl bg-warning-soft p-3 text-sm text-warning-foreground">
              Sua cota deste mês acabou. Escolha um dia do mês que vem.
            </p>
          )}
          <p className="text-sm font-semibold">Dia</p>
          <div className="grid grid-cols-2 gap-2">
            {dias.map((d) => (
              <button
                key={d}
                onClick={() => setData(d)}
                aria-pressed={data === d}
                className={cn(
                  "rounded-xl border-2 p-2 text-sm font-semibold",
                  data === d ? "border-primary bg-primary-soft" : "bg-card",
                )}
              >
                {fmtData(d)}
              </button>
            ))}
          </div>
          <p className="text-sm font-semibold">Hora</p>
          <div className="flex flex-wrap gap-2">
            {TIPOS_ATENDIMENTO[tipo].horas.map((h) => (
              <button
                key={h}
                onClick={() => setHora(h)}
                aria-pressed={hora === h}
                className={cn(
                  "rounded-xl border-2 px-3 py-1.5 text-sm font-semibold",
                  hora === h ? "border-primary bg-primary-soft" : "bg-card",
                )}
              >
                {h}
              </button>
            ))}
          </div>
          <Button
            size="lg"
            onClick={() => {
              encaixar(enc.id, data, hora, quem);
              setOpen(false);
              toast.success(
                paciente.semCelular
                  ? `Marcado para ${fmtData(data)} às ${hora}. Avise ${primeiroNome(paciente.nome)} pessoalmente.`
                  : `Marcado para ${fmtData(data)} às ${hora}. ${primeiroNome(paciente.nome)} recebeu o aviso.`,
              );
            }}
          >
            Confirmar encaixe
          </Button>
        </DialogContent>
      </Dialog>
    </Linha>
  );
}

function SemResposta({ enc, paciente }: { enc: Encaminhamento; paciente: Paciente }) {
  const confirmar = useApp((s) => s.confirmarPresenca);
  const liberar = useApp((s) => s.liberarVaga);
  const ag = enc.agendamento!;
  return (
    <Linha p={paciente}>
      <p className="text-sm">
        {enc.categoria === "consulta_ubs" ? "Consulta no posto" : nomeServicoPublico(enc.servicoId)}{" "}
        · {fmtData(ag.data)} às {ag.hora} · {lugarById(ag.ubsId).nome}
      </p>
      <div className="mt-1">
        <ConfBadge s={ag.status} />
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button asChild size="sm" variant="outline">
          <a href={`tel:+55${paciente.telefone.replace(/\D/g, "")}`}>
            <PhoneCall />
            Ligar {paciente.telefone}
          </a>
        </Button>
        <Button
          size="sm"
          variant="success"
          onClick={() => {
            confirmar(enc.id);
            toast.success("Confirmado por telefone");
          }}
        >
          <Phone />
          Confirmou
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            liberar(enc.id);
            toast("Vaga liberada para encaixe");
          }}
        >
          <Unlock />
          Liberar vaga
        </Button>
      </div>
    </Linha>
  );
}

function Microarea({
  pacientes,
  encs,
  onPedido,
  quem,
}: {
  pacientes: Paciente[];
  encs: Encaminhamento[];
  onPedido: (id: string) => void;
  quem: string;
}) {
  const pedir = useApp((s) => s.pedirConsulta);
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]["v"]>("todos");
  const lista = pacientes.filter((p) =>
    filtro === "todos"
      ? true
      : filtro === "atrasados"
        ? !!cuidadoPendente(p, encs)
        : p.grupos.includes(filtro),
  );
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar">
        {FILTROS.map((f) => (
          <button
            key={f.v}
            onClick={() => setFiltro(f.v)}
            aria-pressed={filtro === f.v}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm font-semibold",
              filtro === f.v ? "border-primary bg-primary text-primary-foreground" : "bg-card",
            )}
          >
            {f.l}
          </button>
        ))}
      </div>
      {lista.length === 0 && <p className="text-sm text-muted-foreground">Ninguém neste filtro.</p>}
      {lista.map((p) => {
        const c = cuidadoPendente(p, encs);
        return (
          <Linha key={p.id} p={p}>
            {c && (
              <p className="flex items-center gap-1.5 text-sm font-semibold text-warning-foreground">
                <HeartPulse className="size-4" />
                {c.titulo}: {c.texto}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              {p.endereco}
              {p.faltas > 0 && ` · ${p.faltas} falta(s) sem aviso`}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => onPedido(p.id)}>
                <CalendarPlus />
                Fazer pedido
              </Button>
              {p.grupos.includes("acamado") && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    pedir({
                      pacienteId: p.id,
                      tipo: "visita",
                      motivo: "Avaliação em casa (acamado)",
                      prioridadeSugerida: "amarelo",
                      origem: "acs",
                    });
                    toast.success(
                      `Visita domiciliar pedida para ${mascararNome(p.nome)} (${quem})`,
                    );
                  }}
                >
                  <Home />
                  Pedir visita da médica
                </Button>
              )}
            </div>
          </Linha>
        );
      })}
    </div>
  );
}

function NovoPedido({ pacientes, inicial }: { pacientes: Paciente[]; inicial: string }) {
  const pedir = useApp((s) => s.pedirConsulta);
  const pedirReceita = useApp((s) => s.pedirReceita);
  const [pid, setPid] = useState(inicial || pacientes[0]?.id || "");
  const [tipo, setTipo] = useState<TipoAtendimento | "receita_ren">("cronico");
  const [alerta, setAlerta] = useState(false);
  const [rasc, setRasc, { salvoEm, limpar }] = useRascunho("acs-pedido", { motivo: "" });
  const p = pacientes.find((x) => x.id === pid);
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-soft">
      <p className="text-sm text-muted-foreground">
        Para quem não usa celular ou pediu ajuda. O pedido fica registrado como feito pelo agente de
        saúde.
      </p>
      <div>
        <p className="mb-1 text-sm font-semibold">Pessoa</p>
        <Select value={pid} onValueChange={setPid}>
          <SelectTrigger className="h-12">
            <SelectValue placeholder="Escolha a pessoa" />
          </SelectTrigger>
          <SelectContent>
            {pacientes.map((x) => (
              <SelectItem key={x.id} value={x.id}>
                {x.nome} {x.semCelular ? "· sem celular" : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <p className="mb-1 text-sm font-semibold">Tipo</p>
        <div className="grid grid-cols-2 gap-2">
          {[...TIPOS_PEDIDO, "receita_ren" as const].map((t) => (
            <button
              key={t}
              onClick={() => setTipo(t)}
              aria-pressed={tipo === t}
              className={cn(
                "rounded-xl border-2 p-2 text-left text-sm font-semibold",
                tipo === t ? "border-primary bg-primary-soft" : "bg-card",
              )}
            >
              {t === "receita_ren" ? "Renovar receita" : TIPOS_ATENDIMENTO[t].nome}
            </button>
          ))}
        </div>
      </div>
      {tipo !== "receita_ren" && (
        <>
          <label className="flex items-start gap-3 rounded-xl border-2 border-destructive/30 p-3">
            <Checkbox
              checked={alerta}
              onCheckedChange={(v) => setAlerta(!!v)}
              className="mt-0.5 size-5"
            />
            <span className="text-sm">
              A pessoa tem falta de ar forte, dor no peito, desmaio, sangramento forte ou fraqueza
              de repente?
            </span>
          </label>
          {alerta ? (
            <p className="flex items-start gap-2 rounded-xl bg-destructive-soft p-3 font-semibold text-destructive">
              <Siren className="mt-0.5 size-5 shrink-0" />
              Não é caso de pedido: ligue 192 (SAMU) ou leve à UPA agora.
            </p>
          ) : (
            <div>
              <label htmlFor="motivo-acs" className="mb-1 block text-sm font-semibold">
                Motivo
              </label>
              <Textarea
                id="motivo-acs"
                value={rasc.motivo}
                onChange={(e) => setRasc({ motivo: e.target.value })}
                className="min-h-20"
              />
              <RascunhoSalvo salvoEm={salvoEm} />
            </div>
          )}
        </>
      )}
      {tipo === "receita_ren" && p && (
        <p className="rounded-xl bg-muted p-3 text-sm">
          Remédios: {(p.medicamentos ?? ["nenhum cadastrado"]).join(", ")}
        </p>
      )}
      <Button
        size="lg"
        className="w-full"
        disabled={!p || (tipo !== "receita_ren" && (alerta || !rasc.motivo.trim()))}
        onClick={() => {
          if (!p) return;
          if (tipo === "receita_ren") {
            pedirReceita({
              pacienteId: p.id,
              medicamentos: p.medicamentos ?? ["Remédio de uso contínuo"],
              origem: "acs",
            });
          } else {
            pedir({
              pacienteId: p.id,
              tipo,
              motivo: rasc.motivo.trim(),
              prioridadeSugerida:
                p.idade >= 60 || p.grupos.includes("gestante") || p.grupos.includes("crianca")
                  ? "amarelo"
                  : "verde",
              origem: "acs",
            });
          }
          limpar();
          toast.success(
            `Pedido registrado para ${mascararNome(p.nome)}. Ele aparece em Pendências.`,
          );
        }}
      >
        Registrar pedido
      </Button>
    </section>
  );
}
