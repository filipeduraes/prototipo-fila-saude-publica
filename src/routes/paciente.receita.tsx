import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Camera, CheckCircle2, Info, Loader2, Pill, Plus } from "lucide-react";
import { toast } from "sonner";
import { useApp, usePacienteAtivo } from "@/store/app";
import { acsById, ubsDeReferencia } from "@/data/mock";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { EtapaBadge } from "@/components/app/StatusBadge";
import { fmtData, primeiroNome } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/paciente/receita")({ component: Receita });

function Receita() {
  const { ativo } = usePacienteAtivo();
  const encs = useApp((s) => s.encaminhamentos);
  const pedir = useApp((s) => s.pedirReceita);
  const [sel, setSel] = useState<string[]>([]);
  const [outro, setOutro] = useState("");
  const [foto, setFoto] = useState(false);
  const [loading, setLoading] = useState(false);
  if (!ativo) return null;
  const meds = ativo.medicamentos ?? [];
  const acs = acsById(ativo.acsId);
  const ubs = ubsDeReferencia(ativo);
  const pedidos = encs
    .filter((e) => e.pacienteId === ativo.id && e.categoria === "receita" && !e.cancelado)
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));

  function enviar() {
    const lista = [...sel, ...(outro.trim() ? [outro.trim()] : [])];
    if (!lista.length) return toast.error("Escolha ou escreva o nome do remédio.");
    setLoading(true);
    setTimeout(() => {
      pedir({ pacienteId: ativo!.id, medicamentos: lista, origem: "paciente", foto });
      setLoading(false);
      setSel([]);
      setOutro("");
      setFoto(false);
      toast.success("Pedido de receita enviado ao posto");
    }, 700);
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl">Renovar receita</h1>
        <p className="mt-1 text-muted-foreground">
          Para remédio que você já usa todo dia. Não precisa ir ao acolhimento nem marcar consulta.
        </p>
      </div>

      <fieldset className="rounded-2xl border bg-card p-4">
        <legend className="px-1 text-lg font-bold">Qual remédio?</legend>
        {meds.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Nenhum remédio de uso contínuo cadastrado.
          </p>
        )}
        {meds.map((m) => (
          <label key={m} className="flex min-h-12 items-center gap-3 text-lg">
            <Checkbox
              checked={sel.includes(m)}
              onCheckedChange={() =>
                setSel((l) => (l.includes(m) ? l.filter((x) => x !== m) : [...l, m]))
              }
              className="size-6"
            />
            <Pill className="size-5 text-primary" aria-hidden />
            {m}
          </label>
        ))}
        <label htmlFor="outro" className="mt-2 block text-sm font-semibold">
          Outro remédio
        </label>
        <Input
          id="outro"
          value={outro}
          onChange={(e) => setOutro(e.target.value)}
          placeholder="Nome e dose, ex.: Sinvastatina 20 mg"
          className="mt-1 h-12 rounded-xl"
        />
      </fieldset>

      <button
        onClick={() => setFoto((f) => !f)}
        aria-pressed={foto}
        className={cn(
          "flex w-full items-center gap-3 rounded-2xl border-2 border-dashed p-4 text-left font-semibold",
          foto ? "border-success bg-success-soft text-success" : "bg-card",
        )}
      >
        {foto ? <CheckCircle2 className="size-6" /> : <Camera className="size-6 text-primary" />}
        {foto ? "Foto da receita antiga anexada" : "Tirar foto da receita antiga (opcional)"}
      </button>

      <p className="flex items-start gap-2 rounded-xl bg-info-soft p-3 text-sm text-foreground">
        <Info className="mt-0.5 size-5 shrink-0 text-info" aria-hidden />O médico do {ubs.nome}{" "}
        decide se renova ou se você precisa de uma consulta antes. A receita costuma ficar pronta na
        sexta; você retira no posto ou com {primeiroNome(acs.nome)}, sua agente de saúde.
      </p>

      <Button size="xl" className="w-full" onClick={enviar} disabled={loading}>
        {loading ? <Loader2 className="animate-spin" /> : <Plus />}
        Pedir renovação
      </Button>

      {pedidos.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg">Meus pedidos de receita</h2>
          {pedidos.map((e) => (
            <Link
              key={e.id}
              to="/paciente/pedidos/$id"
              params={{ id: e.id }}
              className="block rounded-2xl border bg-card p-4 shadow-soft"
            >
              <p className="font-bold">{(e.medicamentos ?? []).join(", ")}</p>
              <p className="text-sm text-muted-foreground">
                Pedido em {fmtData(e.criadoEm)} · {e.protocolo}
              </p>
              <div className="mt-2">
                <EtapaBadge etapa={e.etapaAtual} enc={e} />
              </div>
              {e.etapaAtual === "realizado" && (
                <p className="mt-2 text-sm font-semibold text-success">
                  {e.receitaEntregue
                    ? "Receita entregue pelo agente de saúde"
                    : `Pronta: retire no posto ou com ${primeiroNome(acs.nome)}`}
                </p>
              )}
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
