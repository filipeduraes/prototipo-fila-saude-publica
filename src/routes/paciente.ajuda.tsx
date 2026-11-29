import { createFileRoute, Link } from "@tanstack/react-router";
import {
  MessageCircle,
  Phone,
  Smartphone,
  Type,
  Contrast,
  MessageSquare,
  PhoneCall,
  Compass,
  ShieldCheck,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import { useApp, usePacienteAtivo } from "@/store/app";
import { acsById, ubsDeReferencia } from "@/data/mock";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { fmtRel, primeiroNome } from "@/lib/format";
import type { Canal } from "@/data/mock";

export const Route = createFileRoute("/paciente/ajuda")({ component: Ajuda });

const FAQ = [
  [
    "Como peço uma consulta no posto?",
    'Toque em "Pedir consulta", diga o que precisa e envie. Seu agente de saúde recebe o pedido e marca o dia. Você também pode pedir pelo WhatsApp ou direto com o agente.',
  ],
  [
    "Estou com febre ou dor de garganta. Preciso marcar?",
    "Não. Problemas que começaram há poucos dias são atendidos no acolhimento do posto, de segunda a sexta, das 7h às 8h, sem marcar.",
  ],
  [
    "Como consigo consulta com especialista?",
    'Quem pede é o médico do seu posto. A Secretaria de Saúde vê a prioridade e marca o dia. Você acompanha tudo em "Especialistas" e recebe aviso quando for marcado.',
  ],
  [
    "Por que minha posição na fila mudou?",
    "Casos mais graves passam na frente. Toda mudança na fila fica registrada, com o motivo.",
  ],
  [
    "E se eu não tiver internet ou não souber ler?",
    "Você pode receber avisos por SMS ou por ligação automática. Seu agente de saúde também pode fazer o pedido por você.",
  ],
  [
    "Não vou poder ir. O que faço?",
    'Toque em "Não posso ir" ou responda no WhatsApp. A vaga vai para outra pessoa e seu agente marca outro dia.',
  ],
  [
    "Meus dados estão seguros?",
    "Seus dados de saúde só são usados para os seus atendimentos. Familiar e agente de saúde veem etapas e datas, não o diagnóstico. Todo acesso fica registrado e você pode ver abaixo.",
  ],
];

function Ajuda() {
  const { ativo } = usePacienteAtivo();
  const prefs = useApp((s) => s.prefs);
  const setPrefs = useApp((s) => s.setPrefs);
  const acessos = useApp((s) => s.acessos);
  const ref = ativo ? ubsDeReferencia(ativo) : null;
  const acs = ativo ? acsById(ativo.acsId) : null;
  const meus = ativo ? acessos.filter((a) => a.pacienteId === ativo.id).slice(0, 6) : [];
  const canais: { v: Canal; l: string; I: typeof Phone }[] = [
    { v: "whatsapp", l: "WhatsApp", I: MessageCircle },
    { v: "sms", l: "SMS", I: MessageSquare },
    { v: "ligacao", l: "Ligação", I: PhoneCall },
    { v: "app", l: "Só no app", I: Smartphone },
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl">Ajuda</h1>
      <div className="grid gap-3">
        <Button
          asChild
          size="xl"
          variant="outline"
          className="w-full border-warning/60 bg-warning-soft"
        >
          <Link to="/paciente/onde-ir">
            <Compass />
            Onde devo ir?
          </Link>
        </Button>
        <Button asChild size="xl" variant="whatsapp" className="w-full">
          <Link to="/whatsapp">
            <MessageCircle />
            Falar pelo WhatsApp
          </Link>
        </Button>
        {acs && (
          <Button asChild size="xl" variant="outline" className="w-full">
            <a href={`tel:+55${acs.telefone.replace(/\D/g, "")}`}>
              <Phone />
              <span>
                Ligar para {primeiroNome(acs.nome)} (agente de saúde)
                <br />
                <span className="text-sm font-medium text-muted-foreground">{acs.telefone}</span>
              </span>
            </a>
          </Button>
        )}
        {ref && (
          <Button asChild size="xl" variant="outline" className="w-full">
            <a href={`tel:+55${ref.telefone.replace(/\D/g, "")}`}>
              <Phone />
              <span>
                Ligar para o {ref.nome}
                <br />
                <span className="text-sm font-medium text-muted-foreground">{ref.telefone}</span>
              </span>
            </a>
          </Button>
        )}
      </div>

      <section>
        <h2 className="mb-2 text-lg">Perguntas frequentes</h2>
        <Accordion type="single" collapsible className="rounded-2xl border bg-card px-4">
          {FAQ.map(([q, a]) => (
            <AccordionItem key={q} value={q}>
              <AccordionTrigger className="text-left text-base font-bold">{q}</AccordionTrigger>
              <AccordionContent className="text-base">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg">Como quer receber avisos?</h2>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Canal de aviso">
          {canais.map((c) => (
            <button
              key={c.v}
              role="radio"
              aria-checked={prefs.canal === c.v}
              onClick={() => {
                setPrefs({ canal: c.v });
                toast.success(`Avisos por ${c.l}`);
              }}
              className={cn(
                "flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl border-2 font-semibold",
                prefs.canal === c.v
                  ? "border-primary bg-primary-soft text-primary-deep"
                  : "bg-card",
              )}
            >
              <c.I className="size-6" />
              {c.l}
            </button>
          ))}
        </div>
        {prefs.canal === "ligacao" && (
          <p className="rounded-xl bg-muted p-3 text-sm">
            Você recebe uma ligação com uma voz gravada: “Sua consulta é amanhã às 14 horas no
            posto. Aperte 1 para confirmar ou 2 se não puder ir.”
          </p>
        )}
        {prefs.canal === "sms" && (
          <p className="rounded-xl bg-muted p-3 text-sm">
            Os avisos chegam por SMS e você responde com um número: 1 para sim, 2 para não.
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg">
          <ShieldCheck className="size-5 text-primary" />
          Quem viu meus dados
        </h2>
        <ul className="divide-y rounded-2xl border bg-card">
          {meus.length === 0 && (
            <li className="p-4 text-sm text-muted-foreground">Nenhum acesso registrado.</li>
          )}
          {meus.map((a) => (
            <li key={a.id} className="flex items-start gap-3 p-3">
              <Eye className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="text-sm">
                <b>{a.quem}</b> — {a.acao}
                <span className="block text-muted-foreground">{fmtRel(a.quando)}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">
          Para tirar o acesso de um familiar, vá em{" "}
          <Link to="/paciente/familia" className="font-semibold text-primary underline">
            Família
          </Link>
          . Você pode pedir a exclusão dos seus dados no posto.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg">Preferências</h2>
        <label className="flex min-h-16 items-center justify-between rounded-2xl border bg-card p-4 font-semibold">
          <span className="flex items-center gap-3">
            <Type className="size-6" />
            Letra grande
          </span>
          <Switch
            checked={prefs.letraGrande}
            onCheckedChange={(v) => setPrefs({ letraGrande: v })}
          />
        </label>
        <label className="flex min-h-16 items-center justify-between rounded-2xl border bg-card p-4 font-semibold">
          <span className="flex items-center gap-3">
            <Contrast className="size-6" />
            Alto contraste
          </span>
          <Switch
            checked={prefs.altoContraste}
            onCheckedChange={(v) => setPrefs({ altoContraste: v })}
          />
        </label>
      </section>
    </div>
  );
}
