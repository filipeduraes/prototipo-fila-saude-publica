import { Link } from "@tanstack/react-router";
import { addMonths, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Bus,
  CalendarClock,
  Inbox,
  MessageCircle,
  Phone,
  TrendingDown,
  TrendingUp,
  UserRound,
  ListOrdered,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  acsById,
  filaDeEspera,
  previsaoDias,
  type Encaminhamento,
  type Paciente,
  type Tfd,
  type UBS,
} from "@/data/mock";
import { fmtData, primeiroNome } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Quem é o agente de saúde do paciente (B3). */
export function AcsCard({ paciente, className }: { paciente: Paciente; className?: string }) {
  const acs = acsById(paciente.acsId);
  return (
    <section
      className={cn(
        "flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-soft",
        className,
      )}
      aria-label="Seu agente de saúde"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
        <UserRound className="size-6" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-muted-foreground">Seu agente de saúde</p>
        <p className="font-bold leading-tight">{acs.nome}</p>
        <p className="text-sm text-muted-foreground">
          Microárea {acs.microarea} · {acs.telefone}
        </p>
      </div>
      <div className="flex flex-col gap-1">
        <Button
          asChild
          size="sm"
          variant="whatsapp"
          aria-label={`Mensagem para ${primeiroNome(acs.nome)}`}
        >
          <Link to="/whatsapp">
            <MessageCircle />
            Mensagem
          </Link>
        </Button>
        <Button
          asChild
          size="sm"
          variant="outline"
          aria-label={`Ligar para ${primeiroNome(acs.nome)}`}
        >
          <a href={`tel:+55${acs.telefone.replace(/\D/g, "")}`}>
            <Phone />
            Ligar
          </a>
        </Button>
      </div>
    </section>
  );
}

/** Quando abre a agenda do mês seguinte (C4). */
export function AgendaMesInfo({ ubs, className }: { ubs: UBS; className?: string }) {
  const hoje = new Date();
  const mes = format(addMonths(hoje, 1), "MMMM", { locale: ptBR });
  const aberta = hoje.getDate() >= ubs.aberturaAgenda;
  const faltam = ubs.aberturaAgenda - hoje.getDate();
  return (
    <p
      className={cn(
        "flex items-start gap-2 rounded-xl bg-info-soft p-3 text-sm text-info",
        className,
      )}
    >
      <CalendarClock className="mt-0.5 size-5 shrink-0" aria-hidden />
      <span className="text-foreground">
        {aberta ? (
          <>
            <b>A agenda de {mes} já está aberta.</b> Seu pedido pode ser marcado ainda este mês ou
            em {mes}.
          </>
        ) : (
          <>
            <b>
              A agenda de {mes} abre dia {ubs.aberturaAgenda}
            </b>{" "}
            (faltam {faltam} dias). Se as vagas deste mês acabaram, seu pedido fica guardado e você
            recebe um aviso quando abrir.
          </>
        )}
      </span>
    </p>
  );
}

/** Posição na fila com explicação e previsão em faixa (D6). */
export function PosicaoExplicada({ enc, encs }: { enc: Encaminhamento; encs: Encaminhamento[] }) {
  if (!enc.posicaoFila) return null;
  const total = filaDeEspera(encs, enc.servicoId).length;
  const variacao = (enc.posicaoSemanaPassada ?? enc.posicaoFila) - enc.posicaoFila;
  const [min, max] = previsaoDias(enc.servicoId, enc.posicaoFila);
  return (
    <section
      className="rounded-2xl border-2 border-primary/30 bg-primary-soft p-4"
      aria-label="Sua posição na fila"
    >
      <p className="flex items-center gap-2 text-lg font-bold">
        <ListOrdered className="size-6 text-primary" aria-hidden />
        Posição {enc.posicaoFila}ª de {total}
      </p>
      {variacao !== 0 && (
        <p
          className={cn(
            "mt-1 flex items-center gap-1.5 text-sm font-semibold",
            variacao > 0 ? "text-success" : "text-warning-foreground",
          )}
        >
          {variacao > 0 ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
          {variacao > 0
            ? `Subiu ${variacao} posiç${variacao > 1 ? "ões" : "ão"} desde a semana passada`
            : `Desceu ${-variacao} posiç${variacao < -1 ? "ões" : "ão"}: entraram casos mais graves`}
        </p>
      )}
      <p className="mt-2 text-sm">
        Casos mais graves passam na frente; por isso a posição pode mudar. Toda mudança fica
        registrada. É a mesma posição do site da prefeitura.
      </p>
      <p className="mt-2 text-sm">
        <b>
          Previsão: de {min} a {max} dias
        </b>{" "}
        <span className="text-muted-foreground">
          (quem estava nesta posição nos últimos meses esperou isso)
        </span>
      </p>
    </section>
  );
}

/** Dados da viagem do Tratamento Fora de Domicílio (D4). */
export function TfdCard({ tfd }: { tfd: Tfd }) {
  return (
    <section
      className="rounded-2xl border-2 border-primary/30 bg-card p-4"
      aria-label="Viagem pelo TFD"
    >
      <p className="flex items-center gap-2 text-lg font-bold">
        <Bus className="size-6 text-primary" aria-hidden />
        Viagem para {tfd.cidade}
      </p>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-muted-foreground">Embarque</dt>
        <dd className="font-semibold">
          {fmtData(tfd.embarqueData)} às {tfd.embarqueHora}
        </dd>
        <dt className="text-muted-foreground">Onde</dt>
        <dd className="font-semibold">{tfd.pontoEmbarque}</dd>
        <dt className="text-muted-foreground">Transporte</dt>
        <dd className="font-semibold">
          {tfd.transporte === "onibus" ? "Ônibus da Prefeitura" : "Ambulância"}
        </dd>
        <dt className="text-muted-foreground">Acompanhante</dt>
        <dd className="font-semibold">
          {tfd.acompanhante ? "Pode levar 1 acompanhante" : "Sem acompanhante"}
        </dd>
        <dt className="text-muted-foreground">Destino</dt>
        <dd className="font-semibold">{tfd.local}</dd>
      </dl>
      <p className="mt-3 text-sm font-semibold">Leve:</p>
      <ul className="mt-1 list-disc pl-5 text-sm">
        {tfd.documentos.map((d) => (
          <li key={d}>{d}</li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-muted-foreground">
        Na véspera você recebe um lembrete com a hora do embarque.
      </p>
    </section>
  );
}

/** O que o paciente vê da contrarreferência: só que o resultado chegou, sem detalhes clínicos (D1/G3). */
export function RetornoPaciente({ enc }: { enc: Encaminhamento }) {
  if (!enc.desfecho) return null;
  return (
    <section className="flex items-start gap-3 rounded-2xl border border-success/30 bg-success-soft p-4 text-success">
      <Inbox className="mt-0.5 size-6 shrink-0" aria-hidden />
      <div className="text-foreground">
        <p className="font-bold text-success">O resultado chegou ao seu posto</p>
        <p className="text-sm">
          Em {fmtData(enc.desfecho.data)}, o especialista enviou o retorno do atendimento. A equipe
          do posto {enc.desfecho.lidoPelaUbs ? "já leu e" : "vai ler e"} acompanhar você. Os
          detalhes ficam só com a equipe de saúde.
        </p>
      </div>
    </section>
  );
}
