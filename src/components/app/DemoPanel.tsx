import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Clapperboard,
  X,
  CalendarPlus,
  RefreshCw,
  LifeBuoy,
  RotateCcw,
  Users,
  Smartphone,
  LayoutDashboard,
  Home,
  Inbox,
  Armchair,
  BellRing,
  Building2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/store/app";
import { dia, proximosDias } from "@/data/mock";
import { Button } from "@/components/ui/button";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function DemoPanel() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  async function cenarioPedido() {
    setOpen(false);
    const s = useApp.getState();
    s.login("p1");
    s.setAcsAtivo("acs-centro-1");
    navigate({ to: "/paciente/consulta" });
    toast.info("Maria pede consulta para acompanhar a pressão…");
    await wait(1500);
    const [e] = useApp.getState().pedirConsulta({
      pacienteId: "p1",
      tipo: "cronico",
      motivo: "Acompanhar a pressão",
      prioridadeSugerida: "verde",
      origem: "paciente",
    });
    toast.success(`Pedido ${e.protocolo} enviado para Joana, a agente de saúde`);
    await wait(1800);
    navigate({ to: "/acs" });
    toast("Joana vê o pedido em Pendências e encaixa na agenda 📅");
    await wait(2200);
    const d = proximosDias("cronico", 1)[0];
    useApp.getState().encaixar(e.id, d, "09:30", "ACS Joana");
    toast.success("Encaixado: Maria recebe dia e hora pelo WhatsApp");
  }

  async function cenarioRetorno() {
    setOpen(false);
    const s = useApp.getState();
    s.setUbsAtiva("centro");
    const e = s.encaminhamentos.find(
      (x) => x.pacienteId === "p1" && x.servicoId === "cardio" && !x.cancelado,
    );
    if (!e) return toast.error("Restaure os dados para este cenário.");
    if (e.etapaAtual === "autorizado") s.avancar(e.id);
    await wait(600);
    useApp.getState().registrarDesfecho(e.id, {
      compareceu: true,
      conduta: "Trocada a medicação da pressão. Seguir no posto; voltar à Cardiologia em 6 meses.",
    });
    navigate({ to: "/ubs" });
    toast.success(
      "Contrarreferência: o retorno da Cardiologia chegou à UBS Centro. Abra a aba Retornos.",
    );
  }

  async function cenarioRedistribuir() {
    setOpen(false);
    const s = useApp.getState();
    const alvo = s.encaminhamentos.find(
      (e) =>
        e.categoria === "encaminhamento" &&
        e.agendamento &&
        ["confirmada", "pendente"].includes(e.agendamento.status) &&
        e.pacienteId !== "p1" &&
        e.etapaAtual === "agendado",
    );
    if (!alvo) return toast.error("Nenhuma consulta disponível para o cenário. Restaure os dados.");
    navigate({ to: "/gestao" });
    const auto = s.config.autoRedistribuir;
    if (auto) s.setConfig({ autoRedistribuir: false });
    await wait(800);
    useApp.getState().liberarVaga(alvo.id);
    toast.warning("Paciente respondeu “Não posso ir” → vaga LIBERADA");
    await wait(2000);
    const r = useApp.getState().redistribuir(alvo.id);
    if (auto) useApp.getState().setConfig({ autoRedistribuir: true });
    if (r) toast.success(`Vaga oferecida a ${r.nome}, o próximo da fila por prioridade`);
  }

  async function cenarioAjuda() {
    setOpen(false);
    const s = useApp.getState();
    s.login("p2");
    s.acompanhar("p3");
    navigate({ to: "/paciente/pedidos" });
    toast.warning("Carlos vê que o pedido de Dona Aparecida está parado…");
    await wait(1800);
    const e = useApp
      .getState()
      .encaminhamentos.find((x) => x.pacienteId === "p3" && x.servicoId === "oftalmo");
    if (e) useApp.getState().pedirAjuda(e.id);
    toast.success("Pedido de ajuda enviado ao posto e à agente de saúde");
    await wait(1800);
    useApp.getState().setUbsAtiva("bomjesus");
    navigate({ to: "/ubs" });
    toast("O posto vê o pedido na aba Ajuda e alertas; se não resolver, encaminha à Secretaria");
  }

  async function cenarioSala() {
    setOpen(false);
    const hoje = dia(new Date());
    useApp.setState((st) => ({
      encaminhamentos: st.encaminhamentos.map((x) =>
        x.id === "e3" && x.agendamento
          ? {
              ...x,
              agendamento: { ...x.agendamento, data: hoje, hora: "09:00", status: "confirmada" },
            }
          : x,
      ),
    }));
    useApp.getState().checkin("e3");
    useApp.getState().login("p1");
    navigate({ to: "/paciente" });
    toast.success("Maria fez check-in: no celular ela vê quantas pessoas faltam antes dela");
  }

  async function cenarioLembretes() {
    setOpen(false);
    const n = useApp.getState().enviarLembretes();
    toast.info(`${n} lembrete(s) enviados com “Sim, vou / Não posso / Não preciso mais”`);
    await wait(1800);
    const m = useApp.getState().encerrarPrazoConfirmacao();
    useApp.getState().setAcsAtivo("acs-centro-1");
    navigate({ to: "/acs" });
    toast.warning(
      `${m} pessoa(s) não responderam até as 18h → vão para a lista do agente de saúde`,
    );
  }

  const go = (to: "/" | "/paciente" | "/whatsapp" | "/gestao" | "/acs" | "/ubs") => {
    setOpen(false);
    navigate({ to });
  };

  return (
    <div className="fixed bottom-24 right-4 z-50 md:bottom-6">
      {open && (
        <div
          role="dialog"
          aria-label="Modo demonstração"
          className="mb-3 max-h-[75dvh] w-80 overflow-y-auto rounded-2xl border bg-card p-4 shadow-lift animate-in fade-in slide-in-from-bottom-2"
        >
          <div className="mb-3 flex items-center justify-between">
            <p className="font-bold">🎬 Modo demonstração</p>
            <button
              onClick={() => setOpen(false)}
              aria-label="Fechar"
              className="rounded-lg p-1 hover:bg-muted"
            >
              <X className="size-4" />
            </button>
          </div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Cenários
          </p>
          <div className="space-y-2">
            {[
              {
                f: cenarioPedido,
                I: CalendarPlus,
                t: "Maria pede consulta → agente de saúde encaixa",
              },
              { f: cenarioRetorno, I: Inbox, t: "Retorno do especialista chega ao posto" },
              {
                f: cenarioLembretes,
                I: BellRing,
                t: "Lembretes na véspera → quem não respondeu vai para o ACS",
              },
              { f: cenarioSala, I: Armchair, t: "Dia da consulta: Maria vê a sua vez" },
              {
                f: cenarioRedistribuir,
                I: RefreshCw,
                t: "Paciente cancela → vaga oferecida ao próximo",
              },
              { f: cenarioAjuda, I: LifeBuoy, t: "Pedido parado: ajuda vai primeiro ao posto" },
            ].map((c) => (
              <Button
                key={c.t}
                variant="outline"
                className="h-auto w-full justify-start whitespace-normal py-2 text-left"
                onClick={c.f}
              >
                <c.I />
                {c.t}
              </Button>
            ))}
            <Button
              variant="ghost"
              className="w-full justify-start text-destructive"
              onClick={() => {
                useApp.getState().reset();
                toast.success("Dados de demonstração restaurados");
              }}
            >
              <RotateCcw />
              Resetar dados
            </Button>
          </div>
          <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Trocar perfil
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button size="sm" variant="secondary" onClick={() => go("/")}>
              <Home />
              Início
            </Button>
            <Button size="sm" variant="secondary" onClick={() => go("/paciente")}>
              <Users />
              Paciente
            </Button>
            <Button size="sm" variant="secondary" onClick={() => go("/whatsapp")}>
              <Smartphone />
              WhatsApp
            </Button>
            <Button size="sm" variant="secondary" onClick={() => go("/acs")}>
              <UserRound />
              Agente
            </Button>
            <Button size="sm" variant="secondary" onClick={() => go("/ubs")}>
              <Building2 />
              Posto
            </Button>
            <Button size="sm" variant="secondary" onClick={() => go("/gestao")}>
              <LayoutDashboard />
              Secretaria
            </Button>
          </div>
        </div>
      )}
      <div className="flex justify-end">
        <Button
          variant="hero"
          size="lg"
          className="rounded-full"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
        >
          <Clapperboard />
          Demo
        </Button>
      </div>
    </div>
  );
}
