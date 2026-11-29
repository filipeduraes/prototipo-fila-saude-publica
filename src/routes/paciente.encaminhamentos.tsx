import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CalendarCheck,
  ChevronRight,
  ClipboardList,
  Clock,
  Info,
  MapPin,
  Stethoscope,
  Bus,
  Inbox,
} from "lucide-react";
import { useApp, usePacienteAtivo } from "@/store/app";
import { lugarById, nomeServicoPublico, servicoById, ubsById, previsaoDias } from "@/data/mock";
import { EtapaBadge, ConfBadge, PrioridadeBadge } from "@/components/app/StatusBadge";
import { fmtData, fmtDiaSemana } from "@/lib/format";

export const Route = createFileRoute("/paciente/encaminhamentos")({ component: Encaminhamentos });

/**
 * Área de acompanhamento: o pedido para especialista é feito pelo médico do posto
 * e marcado pela Secretaria de Saúde. Aqui o paciente só acompanha.
 */
function Encaminhamentos() {
  const { ativo, acompanhando } = usePacienteAtivo();
  const encs = useApp((s) => s.encaminhamentos);
  if (!ativo) return null;
  const meus = encs
    .filter((e) => e.pacienteId === ativo.id && !e.cancelado && e.categoria === "encaminhamento")
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  const nome = (id: string) => (acompanhando ? nomeServicoPublico(id) : servicoById(id).nome);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl">Especialistas e exames</h1>
        <p className="mt-1 text-muted-foreground">
          Pedidos que o médico do seu posto fez para você.
        </p>
      </div>
      <div
        className="flex items-start gap-3 rounded-2xl border border-info/30 bg-info-soft p-4 text-info"
        role="note"
      >
        <Info className="mt-0.5 size-6 shrink-0" aria-hidden />
        <p className="text-sm leading-snug text-foreground">
          <b className="text-info">Como funciona:</b> o médico do posto faz o pedido, a Secretaria
          de Saúde vê a prioridade e marca o dia. Você não precisa marcar nada; avisamos pelo
          WhatsApp quando estiver marcado e quando o resultado voltar ao seu posto.
        </p>
      </div>

      {meus.length === 0 && (
        <div className="rounded-2xl border border-dashed p-8 text-center">
          <Stethoscope className="mx-auto size-12 text-muted-foreground" />
          <p className="mt-2 font-semibold">Nenhum pedido para especialista</p>
          <Link
            to="/paciente/pedidos"
            className="mt-4 inline-flex items-center gap-1 font-semibold text-primary hover:underline"
          >
            <ClipboardList className="size-4" />
            Ver todos os meus pedidos
          </Link>
        </div>
      )}

      {meus.map((e) => {
        const ag = e.agendamento;
        const marcado = (e.etapaAtual === "agendado" || e.etapaAtual === "aguardando_tfd") && ag;
        const [min, max] = e.posicaoFila ? previsaoDias(e.servicoId, e.posicaoFila) : [0, 0];
        return (
          <Link
            key={e.id}
            to="/paciente/pedidos/$id"
            params={{ id: e.id }}
            className="block rounded-2xl border bg-card p-4 shadow-soft transition-transform hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm text-muted-foreground">{e.protocolo}</p>
                <h2 className="text-lg">{nome(e.servicoId)}</h2>
                <p className="text-sm text-muted-foreground">
                  Pedido pelo médico do {ubsById(e.ubsOrigemId).nome}
                </p>
              </div>
              <ChevronRight className="size-6 shrink-0 text-muted-foreground" />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <EtapaBadge etapa={e.etapaAtual} enc={e} />
              <PrioridadeBadge p={e.prioridade} simples />
            </div>
            {marcado ? (
              <div className="mt-3 rounded-xl bg-success-soft p-3">
                <p className="flex items-center gap-2 font-bold text-success">
                  {e.tfd ? <Bus className="size-5" /> : <CalendarCheck className="size-5" />}
                  {e.tfd ? "Viagem marcada" : "Consulta marcada"}
                </p>
                <ul className="mt-1.5 space-y-1 text-sm font-semibold">
                  <li className="flex items-center gap-1.5">
                    <CalendarCheck className="size-4 text-muted-foreground" />
                    {e.tfd
                      ? `Embarque ${fmtData(e.tfd.embarqueData)} às ${e.tfd.embarqueHora}`
                      : `${fmtDiaSemana(ag!.data)} às ${ag!.hora}`}
                  </li>
                  <li className="flex items-center gap-1.5">
                    <MapPin className="size-4 text-muted-foreground" />
                    {e.tfd
                      ? `${e.tfd.cidade} · saída: ${e.tfd.pontoEmbarque}`
                      : `${lugarById(ag!.ubsId).nome} · ${lugarById(ag!.ubsId).endereco}`}
                  </li>
                </ul>
                <div className="mt-2">
                  <ConfBadge s={ag!.status} />
                </div>
              </div>
            ) : e.etapaAtual === "retorno_ubs" ? (
              <p className="mt-3 flex items-center gap-2 rounded-xl bg-success-soft p-3 text-sm font-semibold text-success">
                <Inbox className="size-4 shrink-0" />O resultado chegou ao seu posto.
              </p>
            ) : e.posicaoFila ? (
              <p className="mt-3 flex items-start gap-2 rounded-xl bg-muted p-3 text-sm">
                <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>
                  Posição <b>{e.posicaoFila}ª</b> na fila · previsão de {min} a {max} dias. Casos
                  mais graves passam na frente.
                </span>
              </p>
            ) : (
              <p className="mt-3 flex items-center gap-2 rounded-xl bg-muted p-3 text-sm text-muted-foreground">
                <Clock className="size-4 shrink-0" aria-hidden />
                Atendido. Esperando o retorno do especialista para o seu posto.
              </p>
            )}
          </Link>
        );
      })}
    </div>
  );
}
