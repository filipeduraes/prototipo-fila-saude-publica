import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CalendarDays,
  MapPin,
  Clock,
  CalendarPlus,
  ClipboardList,
  Users,
  CheckCircle2,
  XCircle,
  Bell,
  Stethoscope,
  Lock,
  Pill,
  Compass,
  HeartPulse,
  Armchair,
  ThumbsDown,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { useApp, usePacienteAtivo, pessoasAntes } from "@/store/app";
import {
  cuidadoPendente,
  lugarById,
  nomeServicoPublico,
  servicoById,
  TIPOS_ATENDIMENTO,
  ubsDeReferencia,
} from "@/data/mock";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { fmtDataHora, fmtDiaSemana, primeiroNome } from "@/lib/format";
import { ConfBadge } from "@/components/app/StatusBadge";
import { AcsCard, PosicaoExplicada } from "@/components/app/blocos";

export const Route = createFileRoute("/paciente/")({ component: Inicio });

function Inicio() {
  const { ativo, titular, acompanhando } = usePacienteAtivo();
  const encs = useApp((s) => s.encaminhamentos);
  const notifs = useApp((s) => s.notificacoes);
  const regra = useApp((s) => s.config.regraFaltas);
  const confirmar = useApp((s) => s.confirmarPresenca);
  const liberar = useApp((s) => s.liberarVaga);
  const naoPreciso = useApp((s) => s.naoPrecisoMais);
  if (!ativo || !titular) return null;
  const meus = encs.filter((e) => e.pacienteId === ativo.id && !e.cancelado);
  const prox = meus
    .filter(
      (e) =>
        e.etapaAtual === "agendado" &&
        e.agendamento &&
        ["pendente", "confirmada", "sem_resposta", "na_sala"].includes(e.agendamento.status),
    )
    .sort((a, b) =>
      (a.agendamento!.data + a.agendamento!.hora).localeCompare(
        b.agendamento!.data + b.agendamento!.hora,
      ),
    )[0];
  const espera = meus.find((e) => e.posicaoFila);
  const aviso = notifs.find((n) => n.pacienteId === ativo.id && !n.lida);
  const cuidado = cuidadoPendente(ativo, encs);
  const nomeServ = (id: string) => (acompanhando ? nomeServicoPublico(id) : servicoById(id).nome);
  const antes = prox ? pessoasAntes(encs, prox.id) : null;
  const avisoFaltas = regra.ativa && ativo.faltas >= regra.limite;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl">Olá, {primeiroNome(titular.nome)}! 👋</h1>
      {acompanhando && (
        <p className="-mt-3 text-muted-foreground">
          Vendo os atendimentos de {primeiroNome(ativo.nome)}.
        </p>
      )}
      <p className="-mt-3 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Lock className="size-4 shrink-0" />
        Seu posto: <b className="text-foreground">{ubsDeReferencia(ativo).nome}</b> · pelo seu
        endereço
      </p>

      {aviso && (
        <Link
          to="/paciente/avisos"
          className="flex items-center gap-3 rounded-2xl border border-success/30 bg-success-soft p-4 text-success"
        >
          <Bell className="size-6 shrink-0" />
          <span className="font-semibold">
            {aviso.titulo}
            <span className="block text-sm font-normal text-foreground">{aviso.texto}</span>
          </span>
        </Link>
      )}

      {avisoFaltas && (
        <p className="flex items-start gap-3 rounded-2xl border border-warning/50 bg-warning-soft p-4 text-warning-foreground">
          <AlertTriangle className="mt-0.5 size-6 shrink-0" />
          <span className="text-foreground">
            Você faltou {ativo.faltas} vezes sem avisar. O próximo pedido será confirmado com seu
            agente de saúde. Quando não puder ir, avise: a vaga vai para outra pessoa. Urgências
            continuam no acolhimento.
          </span>
        </p>
      )}

      {prox ? (
        <section
          className="overflow-hidden rounded-3xl bg-brand text-primary-foreground shadow-lift"
          aria-label="Meu próximo atendimento"
        >
          <div className="p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold opacity-90">Meu próximo atendimento</p>
              <span className="rounded-full bg-card">
                <ConfBadge s={prox.agendamento!.status} />
              </span>
            </div>
            <p className="mt-1 text-2xl font-bold">
              {prox.categoria === "consulta_ubs"
                ? TIPOS_ATENDIMENTO[prox.tipoAtendimento ?? "geral"].nome
                : nomeServ(prox.servicoId)}
            </p>
            <ul className="mt-3 space-y-1.5">
              <li className="flex items-center gap-2">
                <CalendarDays className="size-5" />
                {fmtDiaSemana(prox.agendamento!.data)}
              </li>
              <li className="flex items-center gap-2">
                <Clock className="size-5" />
                {prox.agendamento!.hora} · chegue 15 min antes
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="size-5" />
                {prox.tipoAtendimento === "visita"
                  ? "Na sua casa (visita)"
                  : lugarById(prox.agendamento!.ubsId).nome}
              </li>
            </ul>
          </div>
          <div className="space-y-2 bg-card p-4 text-foreground">
            {prox.agendamento!.status === "na_sala" ? (
              <p className="flex items-center gap-3 rounded-xl bg-info-soft p-3 text-lg font-bold text-info">
                <Armchair className="size-7 shrink-0" />
                {antes === 0
                  ? "Você é o próximo! Fique atento ao chamado."
                  : `Você está na sala de espera: faltam ${antes} pessoa${antes === 1 ? "" : "s"} antes de você.`}
              </p>
            ) : prox.agendamento!.status === "confirmada" ? (
              <p className="flex items-center justify-center gap-2 py-3 text-lg font-bold text-success">
                <CheckCircle2 className="size-6" />
                Presença confirmada
              </p>
            ) : (
              <>
                {prox.agendamento!.prazoConfirmacao && (
                  <p className="text-center text-sm font-semibold text-warning-foreground">
                    Responda até {fmtDataHora(prox.agendamento!.prazoConfirmacao).split(" às ")[1]}{" "}
                    de hoje
                  </p>
                )}
                <Button
                  size="xl"
                  variant="success"
                  className="w-full"
                  onClick={() => {
                    confirmar(prox.id);
                    toast.success("Presença confirmada! Até lá 💚");
                  }}
                >
                  <CheckCircle2 />
                  Sim, vou
                </Button>
              </>
            )}
            {prox.agendamento!.status !== "na_sala" && (
              <div className="grid grid-cols-2 gap-2">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="lg" variant="outline" className="w-full">
                      <XCircle />
                      Não posso ir
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Liberar sua vaga?</AlertDialogTitle>
                      <AlertDialogDescription>
                        A vaga vai para outra pessoa. Seu agente de saúde pode marcar outro dia.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Voltar</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => {
                          liberar(prox.id);
                          toast.success("Vaga liberada. Obrigado por avisar! 💚");
                        }}
                      >
                        Sim, liberar
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="lg" variant="outline" className="w-full">
                      <ThumbsDown />
                      Não preciso mais
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Não precisa mais da consulta?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Ótimo que melhorou! A vaga vai para quem está esperando. Se voltar a
                        precisar, é só pedir de novo.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Voltar</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => {
                          naoPreciso(prox.id);
                          toast.success("Combinado! A vaga foi para outra pessoa 💚");
                        }}
                      >
                        Não preciso mais
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
          </div>
        </section>
      ) : espera ? (
        <div className="space-y-2">
          <p className="font-semibold">Você está na fila de {nomeServ(espera.servicoId)}</p>
          <PosicaoExplicada enc={espera} encs={encs} />
        </div>
      ) : (
        <section className="rounded-3xl border bg-card p-5 text-center">
          <CalendarDays className="mx-auto size-10 text-muted-foreground" />
          <p className="mt-2 font-semibold">Nenhum atendimento marcado</p>
        </section>
      )}

      {cuidado && (
        <section className="rounded-2xl border-2 border-primary/30 bg-primary-soft p-4">
          <p className="flex items-center gap-2 text-lg font-bold text-primary-deep">
            <HeartPulse className="size-6" />
            {cuidado.titulo}
          </p>
          <p className="mt-1">{cuidado.texto}</p>
          <Button asChild size="lg" className="mt-3 w-full">
            <Link to="/paciente/consulta" search={{ tipo: cuidado.tipo }}>
              <CalendarPlus />
              Pedir consulta
            </Link>
          </Button>
        </section>
      )}

      <Link
        to="/paciente/onde-ir"
        className="flex items-center gap-3 rounded-2xl border-2 border-warning/60 bg-warning-soft p-4"
      >
        <Compass className="size-7 shrink-0 text-warning-foreground" />
        <span>
          <span className="block text-lg font-bold">Precisa de atendimento hoje?</span>
          <span className="text-sm">
            Acolhimento no posto: {ubsDeReferencia(ativo).acolhimento.toLowerCase()}. Veja onde ir.
          </span>
        </span>
      </Link>

      <AcsCard paciente={ativo} />

      <div className="grid grid-cols-2 gap-3">
        {[
          { to: "/paciente/consulta", I: CalendarPlus, t: "Pedir consulta" },
          { to: "/paciente/receita", I: Pill, t: "Renovar receita" },
          { to: "/paciente/encaminhamentos", I: Stethoscope, t: "Especialistas" },
          { to: "/paciente/pedidos", I: ClipboardList, t: "Meus pedidos" },
          { to: "/paciente/familia", I: Users, t: "Família" },
          { to: "/paciente/onde-ir", I: Compass, t: "Onde devo ir?" },
        ].map((a) => (
          <Link
            key={a.to}
            to={a.to}
            className="flex min-h-24 flex-col items-start justify-between gap-2 rounded-2xl border bg-card p-4 text-base font-bold shadow-soft transition-transform hover:-translate-y-0.5"
          >
            <span
              className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary"
              aria-hidden
            >
              <a.I className="size-6" />
            </span>
            {a.t}
          </Link>
        ))}
      </div>
    </div>
  );
}
