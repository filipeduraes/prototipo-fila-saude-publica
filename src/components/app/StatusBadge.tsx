import {
  CheckCircle2,
  Clock,
  Search,
  CalendarCheck,
  Send,
  AlertTriangle,
  CircleDot,
  XCircle,
  HelpCircle,
  RefreshCw,
  UserCheck,
  UserX,
  Unlock,
  Video,
  Undo2,
  Bus,
  FlaskConical,
  Inbox,
  Armchair,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ETAPA_LABEL,
  GRUPO_LABEL,
  PRIORIDADE_LABEL,
  PRIORIDADE_SIMPLES,
  etapaLabel,
  type Encaminhamento,
  type Etapa,
  type Grupo,
  type Prioridade,
  type StatusConf,
} from "@/data/mock";
import { semaforo } from "./semaforo";

const base =
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold border";

const ETAPA_STYLE: Record<Etapa, { cls: string; Icon: typeof Clock }> = {
  solicitado: { cls: "bg-muted text-foreground border-border", Icon: Send },
  teleconsultoria: { cls: "bg-info-soft text-info border-info/30", Icon: Video },
  em_analise: { cls: "bg-info-soft text-info border-info/30", Icon: Search },
  devolvido: {
    cls: "bg-warning-soft text-warning-foreground border-warning/50",
    Icon: Undo2,
  },
  autorizado: { cls: "bg-success-soft text-success border-success/30", Icon: CheckCircle2 },
  agendado: { cls: "bg-primary-soft text-primary-deep border-primary/30", Icon: CalendarCheck },
  aguardando_tfd: { cls: "bg-primary-soft text-primary-deep border-primary/30", Icon: Bus },
  realizado: {
    cls: "bg-secondary text-secondary-foreground border-success/20",
    Icon: CheckCircle2,
  },
  aguardando_exame: {
    cls: "bg-warning-soft text-warning-foreground border-warning/50",
    Icon: FlaskConical,
  },
  retorno_ubs: { cls: "bg-success-soft text-success border-success/30", Icon: Inbox },
};

export function EtapaBadge({
  etapa,
  enc,
  className,
}: {
  etapa: Etapa;
  enc?: Pick<Encaminhamento, "categoria">;
  className?: string;
}) {
  const { cls, Icon } = ETAPA_STYLE[etapa];
  return (
    <span className={cn(base, cls, className)}>
      <Icon className="size-3.5" aria-hidden />
      {enc ? etapaLabel(enc, etapa) : ETAPA_LABEL[etapa]}
    </span>
  );
}

const PRI: Record<Prioridade, string> = {
  vermelho: "bg-destructive-soft text-destructive border-destructive/30",
  amarelo: "bg-warning-soft text-warning-foreground border-warning/50",
  verde: "bg-success-soft text-success border-success/30",
  azul: "bg-info-soft text-info border-info/30",
};
export function PrioridadeBadge({
  p,
  short,
  simples,
}: {
  p: Prioridade;
  short?: boolean;
  /** Texto do paciente: "Pouco urgente" em vez de "Verde · pouco urgente". */
  simples?: boolean;
}) {
  return (
    <span className={cn(base, PRI[p])}>
      <CircleDot className="size-3.5" aria-hidden />
      {simples
        ? PRIORIDADE_SIMPLES[p]
        : short
          ? PRIORIDADE_LABEL[p].split(" · ")[0]
          : PRIORIDADE_LABEL[p]}
    </span>
  );
}

export function GrupoBadge({ g }: { g: Grupo }) {
  return (
    <span className={cn(base, "border-primary/20 bg-primary-soft text-primary-deep")}>
      {GRUPO_LABEL[g]}
    </span>
  );
}

export function SemaforoBadge({ livres, big }: { livres: number; big?: boolean }) {
  const s = semaforo(livres);
  const map = {
    verde: {
      cls: "bg-success-soft text-success border-success/30",
      Icon: CheckCircle2,
      t: `${livres} vagas`,
    },
    amarelo: {
      cls: "bg-warning-soft text-warning-foreground border-warning/50",
      Icon: AlertTriangle,
      t: `Poucas: ${livres}`,
    },
    vermelho: {
      cls: "bg-destructive-soft text-destructive border-destructive/30",
      Icon: XCircle,
      t: "Esgotado",
    },
  }[s];
  return (
    <span className={cn(base, map.cls, big && "px-3 py-1.5 text-sm")}>
      <map.Icon className={big ? "size-4" : "size-3.5"} aria-hidden />
      {map.t}
    </span>
  );
}

const CONF: Record<StatusConf, { cls: string; Icon: typeof Clock; t: string }> = {
  confirmada: {
    cls: "bg-success-soft text-success border-success/30",
    Icon: CheckCircle2,
    t: "Confirmada",
  },
  pendente: {
    cls: "bg-warning-soft text-warning-foreground border-warning/50",
    Icon: Clock,
    t: "Falta confirmar",
  },
  cancelada: {
    cls: "bg-destructive-soft text-destructive border-destructive/30",
    Icon: XCircle,
    t: "Cancelada",
  },
  sem_resposta: {
    cls: "bg-muted text-muted-foreground border-border",
    Icon: HelpCircle,
    t: "Não respondeu",
  },
  liberada: { cls: "bg-info-soft text-info border-info/30", Icon: Unlock, t: "Liberada" },
  redistribuida: {
    cls: "bg-primary-soft text-primary-deep border-primary/30",
    Icon: RefreshCw,
    t: "Redistribuída",
  },
  na_sala: {
    cls: "bg-info-soft text-info border-info/30",
    Icon: Armchair,
    t: "Na sala de espera",
  },
  compareceu: {
    cls: "bg-success-soft text-success border-success/30",
    Icon: UserCheck,
    t: "Compareceu",
  },
  falta: {
    cls: "bg-destructive-soft text-destructive border-destructive/30",
    Icon: UserX,
    t: "Faltou",
  },
};
export function ConfBadge({ s }: { s: StatusConf }) {
  const c = CONF[s];
  return (
    <span className={cn(base, c.cls)}>
      <c.Icon className="size-3.5" aria-hidden />
      {c.t}
    </span>
  );
}
