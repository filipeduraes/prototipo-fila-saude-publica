import { beforeEach, describe, expect, it } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";

import { routeTree } from "@/routeTree.gen";
import { useApp, agendaDoDia, cotaDoAcs } from "@/store/app";
import { cuidadoPendente, proximosDias, triar } from "@/data/mock";

const st = () => useApp.getState();

beforeEach(() => {
  st().reset();
});

describe("Triagem simples (C2)", () => {
  const adulto = { idade: 40, grupos: [] };
  it("manda sinal de alerta para a emergência", () => {
    const r = triar({
      sinaisAlerta: ["Dor forte no peito"],
      sintomasAgudos: [],
      tipo: "geral",
      paciente: adulto,
    });
    expect(r.destino).toBe("emergencia");
    expect(r.prioridade).toBe("vermelho");
  });
  it("manda caso agudo recente para o acolhimento", () => {
    const r = triar({
      sinaisAlerta: [],
      sintomasAgudos: ["Febre"],
      dias: 3,
      tipo: "agudo",
      paciente: adulto,
    });
    expect(r.destino).toBe("acolhimento");
  });
  it("sugere prioridade maior para gestante", () => {
    const r = triar({
      sinaisAlerta: [],
      sintomasAgudos: [],
      tipo: "prenatal",
      paciente: { idade: 27, grupos: ["gestante"] },
    });
    expect(r).toEqual({ destino: "pedido", prioridade: "amarelo" });
  });
});

describe("Pedido de consulta passa pelo agente de saúde (C1/B1)", () => {
  it("cria o pedido sem data e o ACS encaixa na agenda", () => {
    const [e] = st().pedirConsulta({
      pacienteId: "p1",
      tipo: "cronico",
      motivo: "Acompanhar a pressão",
      prioridadeSugerida: "verde",
      origem: "paciente",
    });
    expect(e.categoria).toBe("consulta_ubs");
    expect(e.etapaAtual).toBe("solicitado");
    expect(e.agendamento).toBeUndefined();
    expect(e.acsId).toBe("acs-centro-1");
    expect(e.prioridadeConfirmada).toBe(false);

    const antes = cotaDoAcs(st().encaminhamentos, "acs-centro-1", 18).usadas;
    const data = proximosDias("cronico", 1)[0];
    st().encaixar(e.id, data, "09:30", "ACS Joana");
    const depois = st().encaminhamentos.find((x) => x.id === e.id)!;
    expect(depois.etapaAtual).toBe("agendado");
    expect(depois.agendamento).toMatchObject({ data, hora: "09:30", status: "pendente" });
    expect(st().notificacoes[0].titulo).toContain("Consulta marcada");
    // a cota só conta se o encaixe cair no mês atual
    expect(cotaDoAcs(st().encaminhamentos, "acs-centro-1", 18).usadas).toBeGreaterThanOrEqual(
      antes,
    );
  });

  it("pedido em família cria um pedido para cada pessoa", () => {
    const criados = st().pedirConsulta({
      pacienteId: "p4",
      tipo: "prenatal",
      motivo: "Pré-natal",
      prioridadeSugerida: "amarelo",
      origem: "paciente",
      familiaresIds: ["p5"],
    });
    expect(criados).toHaveLength(2);
    expect(criados[0].grupoFamiliar).toBeDefined();
    expect(criados[0].grupoFamiliar).toBe(criados[1].grupoFamiliar);
  });
});

describe("Contrarreferência (D1)", () => {
  it("o retorno do especialista chega ao posto e é marcado como lido", () => {
    st().avancar("e1");
    expect(st().encaminhamentos.find((x) => x.id === "e1")!.etapaAtual).toBe("agendado");
    st().registrarDesfecho("e1", { compareceu: true, conduta: "Trocada a medicação." });
    let e = st().encaminhamentos.find((x) => x.id === "e1")!;
    expect(e.etapaAtual).toBe("retorno_ubs");
    expect(e.desfecho?.lidoPelaUbs).toBe(false);
    st().marcarRetornoLido("e1", "Enfermagem — UBS Centro");
    e = st().encaminhamentos.find((x) => x.id === "e1")!;
    expect(e.desfecho?.lidoPelaUbs).toBe(true);
  });

  it("especialista em outra cidade gera dados de viagem (TFD)", () => {
    const e = st().cadastrarEncaminhamento({
      pacienteId: "p1",
      servicoId: "neuro",
      prioridade: "verde",
      observacao: "Cefaleia crônica",
      teleconsultoria: false,
    });
    st().avancar(e.id); // em análise
    st().avancar(e.id); // aprovado
    st().avancar(e.id); // marcado
    const x = st().encaminhamentos.find((y) => y.id === e.id)!;
    expect(x.etapaAtual).toBe("agendado");
    expect(x.tfd?.cidade).toBe("Belo Horizonte");
  });
});

describe("Confirmação automática na véspera (E3)", () => {
  it("quem não responde até o prazo vai para a lista do ACS", () => {
    const n = st().enviarLembretes();
    expect(n).toBeGreaterThan(0);
    expect(
      st().encaminhamentos.find((x) => x.id === "e3")!.agendamento!.prazoConfirmacao,
    ).toBeDefined();
    st().encerrarPrazoConfirmacao();
    expect(st().encaminhamentos.find((x) => x.id === "e3")!.agendamento!.status).toBe(
      "sem_resposta",
    );
  });
});

describe("Registro de mudanças na fila (A4)", () => {
  it("mudar prioridade grava quem, o quê e o motivo", () => {
    st().mudarPrioridade("e2", "amarelo", "Piora clínica relatada", "regulacao.medico");
    const a = st().auditoria[0];
    expect(a).toMatchObject({
      quem: "regulacao.medico",
      motivo: "Piora clínica relatada",
      encId: "e2",
    });
    expect(st().encaminhamentos.find((x) => x.id === "e2")!.prioridade).toBe("amarelo");
  });
});

describe("Agenda do dia (A2/C7)", () => {
  it("quem chegou é atendido por gravidade, não por ordem de chegada", () => {
    const { naSala } = agendaDoDia(st().encaminhamentos, "centro");
    const pesos = naSala.map((e) => ["vermelho", "amarelo", "verde", "azul"].indexOf(e.prioridade));
    expect([...pesos].sort((a, b) => a - b)).toEqual(pesos);
  });
});

describe("Cuidado programado (E1)", () => {
  it("criança com vacina atrasada aparece como cuidado pendente", () => {
    const enzo = st().pacientes.find((p) => p.id === "p5")!;
    expect(cuidadoPendente(enzo, st().encaminhamentos)?.titulo).toBe("Vacina atrasada");
  });
});

describe("Dados de exemplo coerentes", () => {
  it("o tipo de consulta combina com a pessoa", () => {
    const { pacientes, encaminhamentos } = st();
    for (const e of encaminhamentos.filter((x) => x.categoria === "consulta_ubs")) {
      const p = pacientes.find((x) => x.id === e.pacienteId)!;
      if (p.grupos.includes("crianca")) {
        expect(["puericultura", "agudo", "visita"]).toContain(e.tipoAtendimento);
      }
      if (e.tipoAtendimento === "cronico") {
        expect(p.grupos.some((g) => g === "hipertenso" || g === "diabetico")).toBe(true);
      }
    }
  });
});

describe("Rotas novas", () => {
  const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
  it.each(["/acs", "/ubs", "/paciente/consulta", "/paciente/receita", "/paciente/onde-ir"])(
    "%s tem página",
    (path) => {
      expect(router.matchRoutes(path).at(-1)?.routeId).not.toBe(rootRouteId);
    },
  );
});
