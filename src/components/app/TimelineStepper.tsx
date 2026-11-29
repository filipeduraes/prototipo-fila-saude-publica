import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  etapaFrase,
  etapaLabel,
  fluxo,
  proximaEtapa,
  type Encaminhamento,
  type Etapa,
} from "@/data/mock";
import { fmtDataHora } from "@/lib/format";

/** Etapas que ainda vão acontecer, seguindo o caminho a partir da etapa atual. */
function futuras(e: Encaminhamento): Etapa[] {
  const out: Etapa[] = [];
  let cur = proximaEtapa(e);
  let guard = 0;
  while (cur && guard++ < 10) {
    out.push(cur);
    cur = proximaEtapa({ ...e, etapaAtual: cur });
  }
  return out;
}

const OPCIONAIS: Etapa[] = ["teleconsultoria", "devolvido", "aguardando_exame", "aguardando_tfd"];

/**
 * Linha do tempo do pedido (D2): mostra o caminho real (com teleconsultoria, devolução,
 * TFD e retorno ao posto quando acontecem) e, apagadas, as etapas que ainda faltam.
 */
export function TimelineStepper({ enc, simple }: { enc: Encaminhamento; simple?: boolean }) {
  const final = fluxo(enc).at(-1) === enc.etapaAtual;
  const passados = enc.historico.map((h, i) => ({
    etapa: h.etapa,
    h,
    estado: i < enc.historico.length - 1 || final ? ("feito" as const) : ("atual" as const),
  }));
  const proximas = final
    ? []
    : futuras(enc).map((etapa) => ({ etapa, h: undefined, estado: "futuro" as const }));
  const passos = [...passados, ...proximas];

  return (
    <ol className="relative space-y-0" aria-label="Etapas do pedido">
      {passos.map((p, i) => {
        const feito = p.estado === "feito";
        const atual = p.estado === "atual";
        const atrasado = atual && enc.prazoExcedido;
        return (
          <li
            key={`${p.etapa}-${i}`}
            className="relative flex gap-4 pb-6 last:pb-0"
            aria-current={atual ? "step" : undefined}
          >
            {i < passos.length - 1 && (
              <span
                className={cn(
                  "absolute left-[17px] top-9 h-[calc(100%-2rem)] w-0.5",
                  feito ? "bg-success" : "bg-border",
                )}
                aria-hidden
              />
            )}
            <span
              className={cn(
                "relative z-10 grid size-9 shrink-0 place-items-center rounded-full border-2 text-sm font-bold transition-all",
                feito && "border-success bg-success text-success-foreground",
                atual &&
                  !atrasado &&
                  "border-primary bg-primary text-primary-foreground ring-4 ring-primary/20",
                atrasado &&
                  "border-warning bg-warning text-warning-foreground ring-4 ring-warning/30",
                p.estado === "futuro" && "border-border bg-card text-muted-foreground",
                OPCIONAIS.includes(p.etapa) && !feito && !atual && "border-dashed",
              )}
            >
              {feito ? <Check className="size-5" aria-hidden /> : i + 1}
            </span>
            <div className={cn("min-w-0 flex-1 pt-1", p.estado === "futuro" && "opacity-60")}>
              <p className={cn("font-bold leading-tight", atual && "text-primary-deep")}>
                {etapaLabel(enc, p.etapa)}{" "}
                {atual && (
                  <span className="ml-1 rounded-full bg-primary-soft px-2 py-0.5 text-xs font-semibold text-primary-deep">
                    Etapa atual
                  </span>
                )}
              </p>
              {p.h && (
                <p className="text-sm text-muted-foreground">
                  {fmtDataHora(p.h.data)} · {p.h.responsavel}
                </p>
              )}
              {p.h?.nota && <p className="mt-1 text-sm italic text-muted-foreground">{p.h.nota}</p>}
              {(atual || (final && i === passos.length - 1)) && !simple && (
                <p className="mt-2 rounded-xl bg-muted p-3 text-[0.95em]">
                  {etapaFrase(enc, p.etapa)}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
