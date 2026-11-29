import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Siren,
  Thermometer,
  CalendarPlus,
  Pill,
  Phone,
  MapPin,
  Clock,
  IdCard,
  Info,
  Trees,
} from "lucide-react";
import { usePacienteAtivo } from "@/store/app";
import { AGENDA_SEMANAL, ubsDeReferencia } from "@/data/mock";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const Route = createFileRoute("/paciente/onde-ir")({ component: OndeIr });

function OndeIr() {
  const { ativo } = usePacienteAtivo();
  if (!ativo) return null;
  const ubs = ubsDeReferencia(ativo);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl">Onde devo ir?</h1>
        <p className="mt-1 text-muted-foreground">Escolha o que mais parece com o seu caso.</p>
      </div>

      <section className="rounded-2xl border-2 border-destructive/40 bg-destructive-soft p-4">
        <p className="flex items-center gap-2 text-lg font-bold text-destructive">
          <Siren className="size-6 shrink-0" aria-hidden />
          Emergência: vá agora
        </p>
        <p className="mt-1">
          Falta de ar forte, dor forte no peito, desmaio, sangramento forte, fraqueza ou boca torta
          de repente.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button asChild size="lg" variant="destructive">
            <a href="tel:192">
              <Phone />
              Ligar 192
            </a>
          </Button>
          <p className="flex items-center rounded-xl bg-card px-3 text-sm font-semibold">
            Ou vá à UPA / pronto-atendimento
          </p>
        </div>
      </section>

      <section className="rounded-2xl border-2 border-warning/60 bg-warning-soft p-4 text-warning-foreground">
        <p className="flex items-center gap-2 text-lg font-bold">
          <Thermometer className="size-6 shrink-0" aria-hidden />
          Começou há poucos dias
        </p>
        <p className="mt-1 text-foreground">
          Febre, dor de garganta, ardência ao urinar, tosse, diarreia.
        </p>
        <p className="mt-2 rounded-xl bg-card p-3 text-foreground">
          <b>Acolhimento no {ubs.nome}:</b> {ubs.acolhimento.toLowerCase()}, sem marcar. Fora desse
          horário a equipe pode não conseguir atender.
        </p>
      </section>

      <section className="rounded-2xl border bg-card p-4">
        <p className="flex items-center gap-2 text-lg font-bold">
          <CalendarPlus className="size-6 shrink-0 text-primary" aria-hidden />
          Acompanhamento, problema antigo ou exames
        </p>
        <p className="mt-1 text-muted-foreground">
          Pressão, diabetes, pré-natal, consulta da criança, resultado de exame. O acolhimento não é
          para esses casos.
        </p>
        <Button asChild size="lg" className="mt-3 w-full">
          <Link to="/paciente/consulta">Pedir consulta</Link>
        </Button>
      </section>

      <section className="rounded-2xl border bg-card p-4">
        <p className="flex items-center gap-2 text-lg font-bold">
          <Pill className="size-6 shrink-0 text-primary" aria-hidden />
          Receita, atestado ou papelada
        </p>
        <p className="mt-1 text-muted-foreground">
          Remédio de uso contínuo pode ser renovado sem consulta. A equipe faz as tarefas
          administrativas na sexta.
        </p>
        <Button asChild size="lg" variant="outline" className="mt-3 w-full">
          <Link to="/paciente/receita">Renovar receita</Link>
        </Button>
      </section>

      <section className="space-y-2 rounded-2xl bg-secondary p-4 text-secondary-foreground">
        <p className="text-lg font-bold">{ubs.nome}</p>
        <p className="flex items-center gap-2">
          <Clock className="size-5 shrink-0" aria-hidden />
          {ubs.horario}
        </p>
        <p className="flex items-center gap-2">
          <MapPin className="size-5 shrink-0" aria-hidden />
          {ubs.bairro} · {ubs.telefone}
        </p>
        {ubs.zonaRural && (
          <p className="flex items-center gap-2">
            <Trees className="size-5 shrink-0" aria-hidden />
            {ubs.zonaRural}
          </p>
        )}
        <Accordion type="single" collapsible className="rounded-xl bg-card px-3 text-foreground">
          <AccordionItem value="semana" className="border-none">
            <AccordionTrigger className="text-base font-bold">Agenda da semana</AccordionTrigger>
            <AccordionContent>
              <ul className="space-y-2">
                {AGENDA_SEMANAL.map((d) => (
                  <li key={d.dia}>
                    <b>{d.dia}:</b> manhã — {d.manha}; tarde — {d.tarde}.
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </section>

      <section className="rounded-2xl border bg-card p-4">
        <p className="flex items-center gap-2 font-bold">
          <IdCard className="size-5 text-primary" aria-hidden />O que levar
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-6">
          <li>Cartão do SUS e documento com foto</li>
          <li>Receitas e remédios que você usa</li>
          <li>Exames recentes</li>
          <li>Caderneta da gestante ou da criança, se tiver</li>
        </ul>
      </section>

      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        Orientação geral revisada pela equipe de saúde. Não é diagnóstico. Na dúvida, procure o
        posto.
      </p>
    </div>
  );
}
