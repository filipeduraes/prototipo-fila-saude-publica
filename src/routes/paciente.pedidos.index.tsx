import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, ClipboardList, AlertTriangle } from "lucide-react";
import { useApp, usePacienteAtivo } from "@/store/app";
import {
  nomeServicoPublico,
  servicoById,
  TIPOS_ATENDIMENTO,
  ubsById,
  type Encaminhamento,
} from "@/data/mock";
import { Button } from "@/components/ui/button";
import { EtapaBadge } from "@/components/app/StatusBadge";

export const Route = createFileRoute("/paciente/pedidos/")({ component: Pedidos });

const CATEGORIA: Record<Encaminhamento["categoria"], string> = {
  consulta_ubs: "Consulta no posto",
  receita: "Receita",
  encaminhamento: "Especialista / exame",
};

function Pedidos() {
  const { ativo, acompanhando } = usePacienteAtivo();
  const encs = useApp((s) => s.encaminhamentos);
  if (!ativo) return null;
  const meus = encs
    .filter((e) => e.pacienteId === ativo.id && !e.cancelado)
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  const titulo = (e: Encaminhamento) =>
    e.categoria === "consulta_ubs"
      ? TIPOS_ATENDIMENTO[e.tipoAtendimento ?? "geral"].nome
      : e.categoria === "receita"
        ? (e.medicamentos ?? []).join(", ")
        : acompanhando
          ? nomeServicoPublico(e.servicoId)
          : servicoById(e.servicoId).nome;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl">Meus pedidos</h1>
        <Link
          to="/paciente/encaminhamentos"
          className="shrink-0 text-sm font-semibold text-primary hover:underline"
        >
          Especialistas →
        </Link>
      </div>
      {meus.length === 0 && (
        <div className="rounded-2xl border border-dashed p-8 text-center">
          <ClipboardList className="mx-auto size-12 text-muted-foreground" />
          <p className="mt-2 font-semibold">Nenhum pedido ainda</p>
          <Button asChild className="mt-4" size="lg">
            <Link to="/paciente/consulta">Pedir consulta</Link>
          </Button>
        </div>
      )}
      {meus.map((e) => (
        <Link
          key={e.id}
          to="/paciente/pedidos/$id"
          params={{ id: e.id }}
          className="block rounded-2xl border bg-card p-4 shadow-soft transition-transform hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">{CATEGORIA[e.categoria]}</p>
              <h2 className="text-lg">{titulo(e)}</h2>
              <p className="text-sm text-muted-foreground">
                {ubsById(e.ubsOrigemId).nome} · {e.protocolo}
              </p>
            </div>
            <ChevronRight className="size-6 shrink-0 text-muted-foreground" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <EtapaBadge etapa={e.etapaAtual} enc={e} />
            {e.prazoExcedido && (
              <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2.5 py-1 text-xs font-semibold text-warning-foreground">
                <AlertTriangle className="size-3.5" />
                Demorando
              </span>
            )}
          </div>
        </Link>
      ))}
    </div>
  );
}
