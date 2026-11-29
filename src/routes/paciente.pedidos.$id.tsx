import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { addDays } from "date-fns";
import {
  ArrowLeft,
  AlertTriangle,
  LifeBuoy,
  Share2,
  Trash2,
  CheckCircle2,
  Copy,
  MapPin,
  CalendarCheck,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useApp, usePacienteAtivo } from "@/store/app";
import {
  acsById,
  lugarById,
  nomeServicoPublico,
  servicoById,
  TIPOS_ATENDIMENTO,
  ubsById,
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { EtapaBadge, ConfBadge } from "@/components/app/StatusBadge";
import { TimelineStepper } from "@/components/app/TimelineStepper";
import { PosicaoExplicada, RetornoPaciente, TfdCard } from "@/components/app/blocos";
import { fmtData, fmtDiaSemana, primeiroNome } from "@/lib/format";

export const Route = createFileRoute("/paciente/pedidos/$id")({ component: Detalhe });

const MOTIVOS_SAIDA = [
  "Melhorei, não preciso mais",
  "Fiz no particular",
  "Mudei de cidade",
  "Outro motivo",
];

function FakeQR({ seed }: { seed: string }) {
  const cells = Array.from({ length: 21 * 21 }, (_, i) => {
    const x = i % 21,
      y = Math.floor(i / 21);
    const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
    if (finder) {
      const fx = (x % 14) % 7,
        fy = (y % 14) % 7;
      return (
        fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4)
      );
    }
    return ((x * 31 + y * 17 + seed.charCodeAt(i % seed.length)) * 2654435761) % 7 < 3;
  });
  return (
    <div
      className="mx-auto grid w-48 grid-cols-[repeat(21,1fr)] rounded-lg bg-card p-2"
      aria-label="QR code simulado"
    >
      {cells.map((c, i) => (
        <span key={i} className={c ? "aspect-square bg-foreground" : "aspect-square"} />
      ))}
    </div>
  );
}

function Detalhe() {
  const { id } = Route.useParams();
  const { acompanhando } = usePacienteAtivo();
  const encs = useApp((s) => s.encaminhamentos);
  const enc = encs.find((e) => e.id === id);
  const pacientes = useApp((s) => s.pacientes);
  const pedirAjuda = useApp((s) => s.pedirAjuda);
  const cancelar = useApp((s) => s.cancelarPedido);
  const navigate = useNavigate();
  const [share, setShare] = useState(false);
  const [motivo, setMotivo] = useState(MOTIVOS_SAIDA[0]);
  if (!enc)
    return (
      <div className="text-center">
        <p className="font-semibold">Pedido não encontrado.</p>
        <Button asChild className="mt-4">
          <Link to="/paciente/pedidos">Voltar</Link>
        </Button>
      </div>
    );
  const pac = pacientes.find((p) => p.id === enc.pacienteId)!;
  const acs = acsById(pac.acsId);
  const titulo =
    enc.categoria === "consulta_ubs"
      ? TIPOS_ATENDIMENTO[enc.tipoAtendimento ?? "geral"].nome
      : enc.categoria === "receita"
        ? `Receita: ${(enc.medicamentos ?? []).join(", ")}`
        : acompanhando
          ? nomeServicoPublico(enc.servicoId)
          : servicoById(enc.servicoId).nome;
  const ag = enc.agendamento;
  const validade = addDays(new Date(), 7).toISOString();
  const link = `https://filazero.app/p/${enc.protocolo.toLowerCase()}?v=7d`;
  const podeCancelar = !["realizado", "retorno_ubs"].includes(enc.etapaAtual);

  return (
    <div className="space-y-5">
      <Link
        to="/paciente/pedidos"
        className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary"
      >
        <ArrowLeft className="size-5" />
        Meus pedidos
      </Link>
      <div>
        <h1 className="text-2xl">{titulo}</h1>
        <p className="text-muted-foreground">
          {enc.protocolo} · {ubsById(enc.ubsOrigemId).nome}
        </p>
        <div className="mt-2">
          <EtapaBadge etapa={enc.etapaAtual} enc={enc} />
        </div>
        {enc.categoria === "encaminhamento" && (
          <p className="mt-2 rounded-xl bg-info-soft p-3 text-sm font-semibold text-info">
            Quem marca é a Secretaria de Saúde. Você só acompanha por aqui.
          </p>
        )}
        {enc.categoria === "consulta_ubs" && enc.etapaAtual === "solicitado" && (
          <p className="mt-2 rounded-xl bg-info-soft p-3 text-sm font-semibold text-info">
            {primeiroNome(acs.nome)}, sua agente de saúde, vai marcar o dia.
          </p>
        )}
      </div>

      {enc.prazoExcedido && (
        <div
          className="rounded-2xl border-2 border-warning bg-warning-soft p-4 text-warning-foreground"
          role="alert"
        >
          <p className="flex items-start gap-2 font-bold">
            <AlertTriangle className="mt-0.5 size-6 shrink-0" />
            Seu pedido está demorando mais que o normal.
          </p>
          {enc.ajudaPedida ? (
            <p className="mt-3 flex items-center gap-2 font-semibold">
              <CheckCircle2 className="size-5" />
              Pedido de ajuda enviado para {primeiroNome(acs.nome)} e o posto. Se não resolver em 3
              dias, vai para a Secretaria.
            </p>
          ) : (
            <Button
              size="xl"
              variant="warning"
              className="mt-3 w-full"
              onClick={() => {
                pedirAjuda(enc.id);
                toast.success(`Pedido de ajuda enviado para ${primeiroNome(acs.nome)} e o posto`);
              }}
            >
              <LifeBuoy />
              Pedir ajuda ao posto
            </Button>
          )}
        </div>
      )}

      <PosicaoExplicada enc={enc} encs={encs} />

      {ag && ["agendado", "aguardando_tfd"].includes(enc.etapaAtual) && !enc.tfd && (
        <section className="rounded-2xl border bg-card p-4">
          <p className="flex items-center gap-2 font-bold">
            <CalendarCheck className="size-5 text-primary" />
            {fmtDiaSemana(ag.data)} às {ag.hora}
          </p>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="size-4" />
            {enc.tipoAtendimento === "visita"
              ? "Na sua casa (visita)"
              : `${lugarById(ag.ubsId).nome} · ${lugarById(ag.ubsId).endereco}`}
          </p>
          <div className="mt-2">
            <ConfBadge s={ag.status} />
          </div>
        </section>
      )}
      {enc.tfd && ["agendado", "aguardando_tfd"].includes(enc.etapaAtual) && (
        <TfdCard tfd={enc.tfd} />
      )}

      <RetornoPaciente enc={enc} />

      <section className="rounded-2xl border bg-card p-5">
        <TimelineStepper enc={enc} />
      </section>

      <div className="grid gap-3">
        <Button size="xl" variant="outline" onClick={() => setShare(true)}>
          <Share2 />
          Compartilhar com familiar
        </Button>
        {podeCancelar && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="xl" variant="ghost" className="text-destructive">
                <Trash2 />
                Sair da fila
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Por que você vai sair da fila?</AlertDialogTitle>
                <AlertDialogDescription>
                  {enc.categoria === "encaminhamento"
                    ? "Este pedido foi feito pelo seu médico. Se puder, converse com o posto antes. O posto e a Secretaria serão avisados."
                    : "O posto será avisado e a vaga vai para outra pessoa."}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <RadioGroup value={motivo} onValueChange={setMotivo} className="gap-2">
                {MOTIVOS_SAIDA.map((m) => (
                  <Label
                    key={m}
                    className="flex min-h-11 items-center gap-3 rounded-xl border p-3 font-normal"
                  >
                    <RadioGroupItem value={m} />
                    {m}
                  </Label>
                ))}
              </RadioGroup>
              <AlertDialogFooter>
                <AlertDialogCancel>Voltar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    cancelar(enc.id, motivo);
                    toast("Você saiu da fila. O posto foi avisado.");
                    navigate({ to: "/paciente/pedidos" });
                  }}
                >
                  Sair da fila
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      <Dialog open={share} onOpenChange={setShare}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Compartilhar pedido</DialogTitle>
            <DialogDescription>
              O familiar vê só as etapas e as datas, sem dados de saúde.
            </DialogDescription>
          </DialogHeader>
          <FakeQR seed={enc.protocolo} />
          <div className="flex items-center gap-2 rounded-xl bg-muted p-3 text-sm">
            <span className="flex-1 truncate">{link}</span>
            <Button
              size="sm"
              onClick={() => {
                navigator.clipboard?.writeText(link);
                toast.success("Link copiado");
              }}
            >
              <Copy />
              Copiar
            </Button>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="size-4" />
            Link válido até {fmtData(validade)}. Depois disso, deixa de funcionar.
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
