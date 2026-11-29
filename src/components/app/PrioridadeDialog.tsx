import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/store/app";
import { PRIORIDADE_LABEL, type Encaminhamento, type Prioridade } from "@/data/mock";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const MOTIVOS = [
  "Triagem da enfermagem",
  "Piora clínica relatada",
  "Novo exame ou laudo",
  "Correção de erro de registro",
];

/**
 * Mudar ou confirmar a prioridade SEMPRE pede motivo e fica no registro de auditoria (A4).
 */
export function PrioridadeDialog({
  enc,
  quem,
  open,
  onOpenChange,
  titulo = "Mudar prioridade",
}: {
  enc: Encaminhamento;
  quem: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  titulo?: string;
}) {
  const mudar = useApp((s) => s.mudarPrioridade);
  const [p, setP] = useState<Prioridade>(enc.prioridade);
  const [motivo, setMotivo] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>
            {enc.protocolo}. Toda mudança fica registrada com quem fez e por quê.
          </DialogDescription>
        </DialogHeader>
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
        <p className="text-sm font-semibold">Motivo (obrigatório)</p>
        <div className="flex flex-wrap gap-2">
          {MOTIVOS.map((m) => (
            <button
              key={m}
              onClick={() => setMotivo(m)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold",
                motivo === m ? "border-primary bg-primary text-primary-foreground" : "bg-card",
              )}
            >
              {m}
            </button>
          ))}
        </div>
        <Textarea
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder="Descreva o motivo"
        />
        <Button
          disabled={motivo.trim().length < 5}
          onClick={() => {
            mudar(enc.id, p, motivo.trim(), quem);
            onOpenChange(false);
            setMotivo("");
            toast.success("Prioridade registrada na auditoria");
          }}
        >
          Salvar com motivo
        </Button>
      </DialogContent>
    </Dialog>
  );
}
