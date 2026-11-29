import { create } from "zustand";
import { persist } from "zustand/middleware";
import { addDays, addHours, isSameMonth, parseISO, differenceInCalendarDays } from "date-fns";
import {
  gerarDados,
  recalcPosicoes,
  filaDeEspera,
  calcPrazoExcedido,
  cuidadoPendente,
  servicoById,
  ubsById,
  acsById,
  lugarById,
  lugarDoServico,
  ubsDeReferencia,
  proximaEtapa,
  emAberto,
  iso,
  dia,
  HISTORICO,
  PRIORIDADE_PESO,
  PRIORIDADE_SIMPLES,
  TIPOS_ATENDIMENTO,
  ETAPAS_NA_FILA,
  type DadosDemo,
  type Encaminhamento,
  type Prioridade,
  type Canal,
  type Etapa,
  type Paciente,
  type Notificacao,
  type TipoAtendimento,
  type Triagem,
  type Origem,
  type Alerta,
} from "@/data/mock";
import { mascararNome, primeiroNome } from "@/lib/format";

export interface WaMsg {
  id: string;
  from: "bot" | "user";
  text: string;
  time: string;
  audio?: boolean;
  options?: { label: string; value: string }[];
}

interface Prefs {
  letraGrande: boolean;
  altoContraste: boolean;
  canal: Canal;
}

export interface Config {
  autoRedistribuir: boolean;
  /** Prazo para aceitar uma vaga liberada (E5). */
  prazoVagaHoras: number;
  /** Regra de faltas definida pela Secretaria (E4). */
  regraFaltas: { ativa: boolean; limite: number };
}

type Status = "conectado" | "disponivel" | "configurar";

interface State extends DadosDemo {
  hydrated: boolean;
  sessao: { pacienteId: string | null; acompanhandoId: string | null };
  prefs: Prefs;
  config: Config;
  wa: WaMsg[];
  waModo: "whatsapp" | "sms";
  integracoes: Record<string, Status>;
  acsAtivoId: string;
  ubsAtivaId: string;
  // sessão
  login: (id: string) => void;
  logout: () => void;
  acompanhar: (id: string | null) => void;
  setPrefs: (p: Partial<Prefs>) => void;
  setConfig: (c: Partial<Config>) => void;
  setAcsAtivo: (id: string) => void;
  setUbsAtiva: (id: string) => void;
  // pedidos do paciente
  pedirConsulta: (a: {
    pacienteId: string;
    tipo: TipoAtendimento;
    motivo: string;
    prioridadeSugerida: Prioridade;
    origem: Origem;
    triagem?: Triagem;
    familiaresIds?: string[];
  }) => Encaminhamento[];
  pedirReceita: (a: {
    pacienteId: string;
    medicamentos: string[];
    origem: Origem;
    foto?: boolean;
  }) => Encaminhamento;
  aceitarOferta: (encId: string) => Encaminhamento;
  confirmarPresenca: (encId: string) => void;
  liberarVaga: (encId: string) => void;
  naoPrecisoMais: (encId: string) => void;
  redistribuir: (encId: string) => { nome: string } | null;
  pedirAjuda: (encId: string) => void;
  cancelarPedido: (encId: string, motivo: string) => void;
  // ACS e equipe do posto
  encaixar: (encId: string, data: string, hora: string, quem: string) => void;
  mudarPrioridade: (encId: string, p: Prioridade, motivo: string, quem: string) => void;
  decidirReceita: (encId: string, aprovar: boolean, quem: string) => void;
  registrarEntrega: (encId: string, tipo: "aviso" | "receita") => void;
  checkin: (encId: string) => void;
  finalizarAtendimento: (encId: string) => void;
  marcarFalta: (encId: string) => void;
  encaixeAcolhimento: (a: {
    pacienteId: string;
    motivo: string;
    prioridade: Prioridade;
    quem: string;
  }) => void;
  cadastrarEncaminhamento: (a: {
    pacienteId: string;
    servicoId: string;
    prioridade: Prioridade;
    observacao: string;
    teleconsultoria: boolean;
  }) => Encaminhamento;
  marcarRetornoLido: (encId: string, quem: string) => void;
  completarPedido: (encId: string) => void;
  escalarAjuda: (alertaId: string) => void;
  // regulação e Secretaria
  cobrar: (encId: string) => void;
  avancar: (encId: string) => void;
  responderTeleconsultoria: (encId: string, resolveu: boolean) => void;
  devolver: (encId: string, motivo: string) => void;
  registrarDesfecho: (encId: string, d: { compareceu: boolean; conduta: string }) => void;
  pedirExame: (encId: string) => void;
  reencaminhar: (encId: string, ubsId: string, motivo: string) => void;
  setCota: (ubsId: string, servicoId: string, cota: number) => void;
  abrirExtras: (ubsId: string, servicoId: string, n: number) => void;
  setLimiteTurno: (ubsId: string, n: number) => void;
  // avisos automáticos
  enviarLembretes: () => number;
  encerrarPrazoConfirmacao: () => number;
  enviarLembretesCuidado: () => number;
  abrirAgendaMes: () => number;
  marcarLida: (id: string) => void;
  marcarTodasLidas: (pacienteId: string) => void;
  // família e privacidade
  addFamiliar: (
    cuidadorId: string,
    f: { nome: string; parentesco: string; cns: string; idade: number },
  ) => void;
  removerFamiliar: (cuidadorId: string, familiarId: string) => void;
  registrarAcesso: (pacienteId: string, quem: string, acao: string) => void;
  // alertas, integrações, WhatsApp
  resolverAlerta: (id: string) => void;
  addAlerta: (a: Omit<Alerta, "id" | "data" | "resolvido">) => void;
  setIntegracao: (k: string, v: Status) => void;
  waPush: (m: Omit<WaMsg, "id" | "time">) => void;
  waReset: () => void;
  setWaModo: (m: "whatsapp" | "sms") => void;
  reset: () => void;
}

const uid = () => Math.random().toString(36).slice(2, 9);
const nowIso = () => new Date().toISOString();
const hhmm = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const br = (d: string) => d.split("-").reverse().join("/");

export const MENU = [
  { label: "1️⃣ Pedir consulta", value: "consulta" },
  { label: "2️⃣ Meus pedidos", value: "pedido" },
  { label: "3️⃣ Confirmar presença", value: "presenca" },
  { label: "4️⃣ Renovar receita", value: "receita" },
  { label: "5️⃣ Onde devo ir?", value: "ondeir" },
  { label: "6️⃣ Falar com meu agente de saúde", value: "acs" },
];

export const WA_INICIAL = (): WaMsg[] => [
  {
    id: "w0",
    from: "bot",
    time: hhmm(),
    text: "Olá, Maria! 👋 Eu sou o assistente da Saúde de Diamantina. O que você precisa?",
    options: MENU,
  },
];

const INTEGRACOES_INI: Record<string, Status> = {
  viver: "conectado",
  pec: "conectado",
  territorio: "conectado",
  regulacao: "conectado",
  site: "conectado",
  telessaude: "disponivel",
  privado: "configurar",
  whatsapp: "conectado",
  sms: "conectado",
  ligacao: "disponivel",
};
const CONFIG_INI: Config = {
  autoRedistribuir: true,
  prazoVagaHoras: 2,
  regraFaltas: { ativa: false, limite: 2 },
};

let seqProt = 4900;

function recalc(encs: Encaminhamento[]) {
  recalcPosicoes(encs);
  encs.forEach((e) => (e.prazoExcedido = calcPrazoExcedido(e)));
  return encs;
}
function mapEnc(s: State, id: string, fn: (e: Encaminhamento) => Encaminhamento) {
  return recalc(s.encaminhamentos.map((e) => (e.id === id ? fn({ ...e }) : e)));
}
function notif(
  pacienteId: string,
  tipo: Notificacao["tipo"],
  titulo: string,
  texto: string,
): Notificacao {
  return { id: uid(), pacienteId, tipo, titulo, texto, data: nowIso(), lida: false };
}
const atv = (texto: string) => ({ id: uid(), texto, data: nowIso() });
const audit = (quem: string, acao: string, motivo: string, encId?: string) => ({
  id: uid(),
  quando: nowIso(),
  quem,
  acao,
  motivo,
  encId,
});
const hist = (etapa: Etapa, responsavel: string, nota?: string) => ({
  etapa,
  data: nowIso(),
  responsavel,
  nota,
});

const pacienteDe = (s: State, e: Encaminhamento) => s.pacientes.find((p) => p.id === e.pacienteId)!;
const nomeCurto = (p: Paciente) => mascararNome(p.nome);

export const useApp = create<State>()(
  persist(
    (set, get) => ({
      ...gerarDados(),
      hydrated: false,
      sessao: { pacienteId: null, acompanhandoId: null },
      prefs: { letraGrande: false, altoContraste: false, canal: "whatsapp" },
      config: { ...CONFIG_INI },
      wa: WA_INICIAL(),
      waModo: "whatsapp",
      integracoes: { ...INTEGRACOES_INI },
      acsAtivoId: "acs-centro-1",
      ubsAtivaId: "centro",

      login: (id) => set({ sessao: { pacienteId: id, acompanhandoId: null } }),
      logout: () => set({ sessao: { pacienteId: null, acompanhandoId: null } }),
      acompanhar: (id) => {
        set((s) => ({ sessao: { ...s.sessao, acompanhandoId: id } }));
        const s = get();
        const titular = s.pacientes.find((p) => p.id === s.sessao.pacienteId);
        if (id && titular)
          get().registrarAcesso(
            id,
            `${primeiroNome(titular.nome)} (familiar autorizado)`,
            "Viu os pedidos",
          );
      },
      setPrefs: (p) => set((s) => ({ prefs: { ...s.prefs, ...p } })),
      setConfig: (c) => set((s) => ({ config: { ...s.config, ...c } })),
      setAcsAtivo: (id) => set({ acsAtivoId: id }),
      setUbsAtiva: (id) => set({ ubsAtivaId: id }),

      /* ------------------------- pedidos do paciente ------------------------- */

      pedirConsulta: ({
        pacienteId,
        tipo,
        motivo,
        prioridadeSugerida,
        origem,
        triagem,
        familiaresIds,
      }) => {
        const s = get();
        const grupo = familiaresIds?.length ? uid() : undefined;
        const ids = [pacienteId, ...(familiaresIds ?? [])];
        const novos: Encaminhamento[] = ids.map((pid, i) => {
          const p = s.pacientes.find((x) => x.id === pid)!;
          const ubs = ubsDeReferencia(p);
          const acs = acsById(p.acsId);
          const resp =
            origem === "acs"
              ? `Pedido feito pelo agente de saúde ${primeiroNome(acs.nome)}`
              : origem === "ubs"
                ? `${ubs.nome} — Recepção`
                : "Pedido pelo paciente (app/WhatsApp)";
          return {
            id: `e${uid()}`,
            protocolo: `FZ-2026-00${seqProt++}`,
            pacienteId: pid,
            servicoId: "clinico",
            categoria: "consulta_ubs",
            tipoAtendimento: i === 0 ? tipo : "geral",
            ubsOrigemId: ubs.id,
            acsId: p.acsId,
            origem,
            etapaAtual: "solicitado",
            prioridade: i === 0 ? prioridadeSugerida : "verde",
            prioridadeSugerida: i === 0 ? prioridadeSugerida : "verde",
            prioridadeConfirmada: false,
            criadoEm: nowIso(),
            historico: [
              hist(
                "solicitado",
                resp,
                grupo ? "Pedido em família: mesmo horário, se a equipe aceitar" : undefined,
              ),
            ],
            prazoExcedido: false,
            motivo:
              i === 0
                ? motivo
                : `Junto com ${primeiroNome(s.pacientes.find((x) => x.id === pacienteId)!.nome)}`,
            triagem: i === 0 ? triagem : undefined,
            grupoFamiliar: grupo,
          } satisfies Encaminhamento;
        });
        const p0 = s.pacientes.find((x) => x.id === pacienteId)!;
        const acs = acsById(p0.acsId);
        set({
          encaminhamentos: recalc([...s.encaminhamentos, ...novos]),
          notificacoes: [
            notif(
              pacienteId,
              "info",
              "Pedido de consulta enviado 📋",
              `${TIPOS_ATENDIMENTO[tipo].nome}: ${primeiroNome(acs.nome)}, sua agente de saúde, vai marcar o dia (${TIPOS_ATENDIMENTO[tipo].dias.toLowerCase()}).`,
            ),
            ...s.notificacoes,
          ],
          atividades: [
            atv(
              `${nomeCurto(p0)} pediu consulta (${TIPOS_ATENDIMENTO[tipo].nome}) — vai para a agente ${primeiroNome(acs.nome)}${novos.length > 1 ? ` · +${novos.length - 1} da família` : ""}`,
            ),
            ...s.atividades,
          ],
        });
        return novos;
      },

      pedirReceita: ({ pacienteId, medicamentos, origem, foto }) => {
        const s = get();
        const p = s.pacientes.find((x) => x.id === pacienteId)!;
        const ubs = ubsDeReferencia(p);
        const enc: Encaminhamento = {
          id: `e${uid()}`,
          protocolo: `FZ-2026-00${seqProt++}`,
          pacienteId,
          servicoId: "receita",
          categoria: "receita",
          tipoAtendimento: "receita",
          ubsOrigemId: ubs.id,
          acsId: p.acsId,
          origem,
          etapaAtual: "solicitado",
          prioridade: "azul",
          prioridadeConfirmada: true,
          criadoEm: nowIso(),
          historico: [
            hist(
              "solicitado",
              origem === "acs"
                ? `Pedido feito pelo agente ${primeiroNome(acsById(p.acsId).nome)}`
                : "Pedido pelo paciente (app/WhatsApp)",
              foto ? "Foto da receita antiga anexada" : undefined,
            ),
          ],
          prazoExcedido: false,
          motivo: "Renovar receita de uso contínuo",
          medicamentos,
        };
        set({
          encaminhamentos: recalc([...s.encaminhamentos, enc]),
          notificacoes: [
            notif(
              pacienteId,
              "receita",
              "Pedido de receita enviado 💊",
              `${medicamentos.join(", ")}. O médico do posto vai avaliar; costuma ficar pronta na sexta.`,
            ),
            ...s.notificacoes,
          ],
          atividades: [
            atv(`${nomeCurto(p)} pediu renovação de receita (${ubs.nome})`),
            ...s.atividades,
          ],
        });
        return enc;
      },

      aceitarOferta: (encId) => {
        const s = get();
        const e = s.encaminhamentos.find((x) => x.id === encId)!;
        const sv = servicoById(e.servicoId);
        const ubsId = lugarDoServico(e.servicoId, e.ubsOrigemId);
        const data = dia(addDays(new Date(), 1));
        const hora = "09:00";
        set({
          encaminhamentos: mapEnc(s, encId, (x) => ({
            ...x,
            etapaAtual: "agendado",
            historico: [
              ...x.historico,
              hist("agendado", "Central de Agendamento", "Vaga oferecida e aceita pelo paciente"),
            ],
            agendamento: { data, hora, ubsId, status: "confirmada" },
          })),
          notificacoes: [
            notif(
              e.pacienteId,
              "agendado",
              "Consulta marcada 🗓️",
              `${sv.nome} em ${br(data)} às ${hora}, ${lugarById(ubsId).nome}.`,
            ),
            ...s.notificacoes,
          ],
          atividades: [
            atv(`${nomeCurto(pacienteDe(s, e))} aceitou a vaga oferecida (${sv.nome})`),
            ...s.atividades,
          ],
        });
        return get().encaminhamentos.find((x) => x.id === encId)!;
      },

      confirmarPresenca: (encId) =>
        set((s) => {
          const e = s.encaminhamentos.find((x) => x.id === encId)!;
          return {
            encaminhamentos: mapEnc(s, encId, (x) => ({
              ...x,
              agendamento: x.agendamento && { ...x.agendamento, status: "confirmada" },
            })),
            atividades: [
              atv(
                `${nomeCurto(pacienteDe(s, e))} confirmou presença em ${servicoById(e.servicoId).nome}`,
              ),
              ...s.atividades,
            ],
          };
        }),

      liberarVaga: (encId) => {
        const s = get();
        const e = s.encaminhamentos.find((x) => x.id === encId)!;
        const p = pacienteDe(s, e);
        set({
          encaminhamentos: mapEnc(s, encId, (x) => ({
            ...x,
            agendamento: x.agendamento && { ...x.agendamento, status: "liberada" },
          })),
          atividades: [
            atv(
              `${nomeCurto(p)} liberou a vaga de ${servicoById(e.servicoId).nome} — ${e.categoria === "encaminhamento" ? "vaga vai para a próxima pessoa da fila" : "vaga livre para encaixe no posto"}`,
            ),
            ...s.atividades,
          ],
          notificacoes: [
            notif(
              p.id,
              "info",
              "Vaga liberada",
              `Você liberou sua vaga de ${servicoById(e.servicoId).nome}. Obrigado por avisar!`,
            ),
            ...s.notificacoes,
          ],
        });
        if (e.categoria === "encaminhamento" && get().config.autoRedistribuir)
          setTimeout(() => get().redistribuir(encId), 2500);
      },

      naoPrecisoMais: (encId) => {
        get().liberarVaga(encId);
        set((s) => ({
          encaminhamentos: mapEnc(s, encId, (x) => ({
            ...x,
            cancelado: true,
            motivoCancelamento: "Não precisa mais (respondeu no lembrete)",
          })),
          auditoria: [
            audit(
              "paciente",
              "Saiu da fila",
              "Não precisa mais da consulta (retriagem na véspera)",
              encId,
            ),
            ...s.auditoria,
          ],
        }));
      },

      redistribuir: (encId) => {
        const s = get();
        const e = s.encaminhamentos.find((x) => x.id === encId);
        if (
          !e?.agendamento ||
          !["liberada", "cancelada", "sem_resposta", "falta"].includes(e.agendamento.status)
        )
          return null;
        // E5: só vagas liberadas; oferece primeiro a quem tem maior prioridade.
        const prox = filaDeEspera(s.encaminhamentos, e.servicoId).find(
          (x) => x.pacienteId !== e.pacienteId,
        );
        if (!prox) return null;
        const pac = s.pacientes.find((p) => p.id === prox.pacienteId)!;
        const ag = e.agendamento;
        const prazo = s.config.prazoVagaHoras;
        let encaminhamentos = mapEnc(s, encId, (x) => ({
          ...x,
          agendamento: { ...ag, status: "redistribuida", redistribuidaPara: nomeCurto(pac) },
        }));
        encaminhamentos = mapEnc({ ...s, encaminhamentos }, prox.id, (x) => ({
          ...x,
          etapaAtual: "agendado",
          historico: [
            ...x.historico,
            hist(
              "agendado",
              "Redistribuição de vaga",
              `Vaga liberada por outro paciente · prioridade ${PRIORIDADE_SIMPLES[x.prioridade].toLowerCase()}`,
            ),
          ],
          agendamento: {
            data: ag.data,
            hora: ag.hora,
            ubsId: ag.ubsId,
            status: "pendente",
            prazoConfirmacao: iso(addHours(new Date(), prazo)),
          },
        }));
        set({
          encaminhamentos,
          notificacoes: [
            notif(
              pac.id,
              "vaga",
              "🎉 Abriu uma vaga para você",
              `${servicoById(e.servicoId).nome} em ${br(ag.data)} às ${ag.hora}, ${lugarById(ag.ubsId).nome}. Confirme em até ${prazo} h${pac.semCelular ? " (o agente de saúde vai ligar)" : ""}.`,
            ),
            ...s.notificacoes,
          ],
          atividades: [
            atv(
              `Vaga de ${servicoById(e.servicoId).nome} (${lugarById(ag.ubsId).nome}) oferecida a ${nomeCurto(pac)} — prazo de ${prazo} h`,
            ),
            ...s.atividades,
          ],
        });
        return { nome: nomeCurto(pac) };
      },

      pedirAjuda: (encId) =>
        set((s) => {
          const e = s.encaminhamentos.find((x) => x.id === encId)!;
          const p = pacienteDe(s, e);
          return {
            encaminhamentos: mapEnc(s, encId, (x) => ({ ...x, ajudaPedida: true })),
            alertas: [
              {
                id: uid(),
                tipo: "ajuda",
                severidade: "alta",
                titulo: `Pedido de ajuda — ${servicoById(e.servicoId).nome}`,
                descricao: `${nomeCurto(p)} pediu ajuda sobre o pedido ${e.protocolo}. Agente: ${acsById(p.acsId).nome}. Se não resolver em 3 dias, vai para a Secretaria.`,
                data: nowIso(),
                resolvido: false,
                encId,
                ubsId: e.ubsOrigemId,
                nivel: "ubs",
              },
              ...s.alertas,
            ],
          };
        }),

      cancelarPedido: (encId, motivo) =>
        set((s) => {
          const e = s.encaminhamentos.find((x) => x.id === encId)!;
          const p = pacienteDe(s, e);
          return {
            encaminhamentos: mapEnc(s, encId, (x) => ({
              ...x,
              cancelado: true,
              motivoCancelamento: motivo,
              agendamento: x.agendamento && { ...x.agendamento, status: "cancelada" },
            })),
            alertas: [
              {
                id: uid(),
                tipo: "cancelamento",
                severidade: "baixa",
                titulo: `Paciente saiu da fila — ${servicoById(e.servicoId).nome}`,
                descricao: `${nomeCurto(p)} cancelou o pedido ${e.protocolo}. Motivo: ${motivo}.`,
                data: nowIso(),
                resolvido: false,
                encId,
                ubsId: e.ubsOrigemId,
                nivel: "ubs",
              },
              ...s.alertas,
            ],
            auditoria: [audit("paciente", "Saiu da fila", motivo, encId), ...s.auditoria],
          };
        }),

      /* ------------------------- ACS e equipe do posto ------------------------- */

      encaixar: (encId, data, hora, quem) => {
        const s = get();
        const e = s.encaminhamentos.find((x) => x.id === encId)!;
        const p = pacienteDe(s, e);
        const lugar =
          e.tipoAtendimento === "visita" ? `Na sua casa (visita)` : ubsById(e.ubsOrigemId).nome;
        set({
          encaminhamentos: mapEnc(s, encId, (x) => ({
            ...x,
            etapaAtual: "agendado",
            prioridadeConfirmada: true,
            historico: [
              ...x.historico,
              ...(x.historico.some((h) => h.etapa === "em_analise")
                ? []
                : [hist("em_analise", `${ubsById(x.ubsOrigemId).nome} — equipe`)]),
              hist("agendado", `Encaixado por ${quem}`),
            ],
            agendamento: { data, hora, ubsId: x.ubsOrigemId, status: "pendente" },
          })),
          notificacoes: [
            notif(
              p.id,
              "agendado",
              "Consulta marcada 🗓️",
              `${TIPOS_ATENDIMENTO[e.tipoAtendimento ?? "geral"].nome}: ${br(data)} às ${hora}, ${lugar}. Chegue 15 min antes; chegar mais cedo não adianta a sua vez.`,
            ),
            ...s.notificacoes,
          ],
          atividades: [
            atv(
              `${quem} encaixou ${nomeCurto(p)} em ${br(data)} às ${hora}${p.semCelular ? " — vai avisar pessoalmente (sem celular)" : ""}`,
            ),
            ...s.atividades,
          ],
          auditoria: [
            audit(quem, `Encaixe em ${br(data)} ${hora}`, "Cota do mês do agente de saúde", encId),
            ...s.auditoria,
          ],
        });
      },

      mudarPrioridade: (encId, prio, motivo, quem) =>
        set((s) => {
          const e = s.encaminhamentos.find((x) => x.id === encId)!;
          const antes = PRIORIDADE_SIMPLES[e.prioridade];
          const depois = PRIORIDADE_SIMPLES[prio];
          const acao =
            e.prioridade === prio
              ? `Prioridade confirmada (${depois}) — ${servicoById(e.servicoId).nome}`
              : `Prioridade de ${servicoById(e.servicoId).nome} mudou de ${antes} para ${depois}`;
          return {
            encaminhamentos: mapEnc(s, encId, (x) => ({
              ...x,
              prioridade: prio,
              prioridadeConfirmada: true,
              historico:
                e.prioridade === prio
                  ? x.historico
                  : x.historico.map((h, i) =>
                      i === x.historico.length - 1
                        ? { ...h, nota: "Prioridade revista pela equipe/regulação" }
                        : h,
                    ),
            })),
            auditoria: [audit(quem, acao, motivo, encId), ...s.auditoria],
          };
        }),

      decidirReceita: (encId, aprovar, quem) => {
        const s = get();
        const e = s.encaminhamentos.find((x) => x.id === encId)!;
        const p = pacienteDe(s, e);
        if (aprovar) {
          set({
            encaminhamentos: mapEnc(s, encId, (x) => ({
              ...x,
              etapaAtual: "realizado",
              historico: [
                ...x.historico,
                ...(x.historico.some((h) => h.etapa === "em_analise")
                  ? []
                  : [hist("em_analise", quem)]),
                hist("realizado", `Receita renovada por ${quem}`),
              ],
            })),
            notificacoes: [
              notif(
                p.id,
                "receita",
                "Receita pronta 💊",
                `Retire no ${ubsById(e.ubsOrigemId).nome} ou com ${primeiroNome(acsById(p.acsId).nome)}, sua agente de saúde.`,
              ),
              ...s.notificacoes,
            ],
            atividades: [
              atv(
                `${quem} renovou a receita de ${nomeCurto(p)} — entrega com a agente ${primeiroNome(acsById(p.acsId).nome)}`,
              ),
              ...s.atividades,
            ],
          });
        } else {
          set({
            encaminhamentos: mapEnc(s, encId, (x) => ({
              ...x,
              cancelado: true,
              motivoCancelamento: "Médico pediu consulta antes de renovar",
            })),
          });
          get().pedirConsulta({
            pacienteId: p.id,
            tipo: "cronico",
            motivo: `Consulta antes de renovar: ${(e.medicamentos ?? []).join(", ")}`,
            prioridadeSugerida: "verde",
            origem: "ubs",
          });
        }
      },

      registrarEntrega: (encId, tipo) =>
        set((s) => {
          const e = s.encaminhamentos.find((x) => x.id === encId)!;
          return {
            encaminhamentos: mapEnc(s, encId, (x) => ({
              ...x,
              ...(tipo === "aviso" ? { avisoEntregue: true } : { receitaEntregue: true }),
              historico: x.historico.map((h, i) =>
                i === x.historico.length - 1
                  ? {
                      ...h,
                      nota: `${tipo === "aviso" ? "Aviso" : "Receita"} entregue pelo agente de saúde em ${new Date().toLocaleDateString("pt-BR")}`,
                    }
                  : h,
              ),
            })),
            atividades: [
              atv(
                `${tipo === "aviso" ? "Aviso" : "Receita"} entregue a ${nomeCurto(pacienteDe(s, e))} pelo agente de saúde`,
              ),
              ...s.atividades,
            ],
          };
        }),

      checkin: (encId) =>
        set((s) => ({
          encaminhamentos: mapEnc(s, encId, (x) => ({
            ...x,
            agendamento: x.agendamento && {
              ...x.agendamento,
              status: "na_sala",
              chegadaEm: nowIso(),
            },
          })),
        })),

      finalizarAtendimento: (encId) =>
        set((s) => {
          const e = s.encaminhamentos.find((x) => x.id === encId)!;
          return {
            encaminhamentos: mapEnc(s, encId, (x) => ({
              ...x,
              etapaAtual: "realizado",
              historico: [
                ...x.historico,
                hist("realizado", `Atendido no ${ubsById(x.ubsOrigemId).nome}`),
              ],
              agendamento: x.agendamento && { ...x.agendamento, status: "compareceu" },
            })),
            pacientes: s.pacientes.map((p) =>
              p.id === e.pacienteId ? { ...p, ultimaConsulta: nowIso() } : p,
            ),
          };
        }),

      marcarFalta: (encId) => {
        const s = get();
        const e = s.encaminhamentos.find((x) => x.id === encId)!;
        const p = pacienteDe(s, e);
        const faltas = p.faltas + 1;
        const regra = s.config.regraFaltas;
        const atingiu = regra.ativa && faltas >= regra.limite;
        set({
          encaminhamentos: mapEnc(s, encId, (x) => ({
            ...x,
            agendamento: x.agendamento && { ...x.agendamento, status: "falta" },
          })),
          pacientes: s.pacientes.map((x) => (x.id === p.id ? { ...x, faltas } : x)),
          notificacoes: [
            notif(
              p.id,
              "falta",
              "Sentimos sua falta",
              atingiu
                ? `Você faltou ${faltas} vezes sem avisar. O próximo pedido será confirmado com ${primeiroNome(acsById(p.acsId).nome)}, sua agente de saúde. Urgências continuam no acolhimento.`
                : "Você não veio à consulta. Quando não puder ir, avise: a vaga vai para outra pessoa.",
            ),
            ...s.notificacoes,
          ],
        });
        if (e.categoria === "encaminhamento" && get().config.autoRedistribuir)
          get().redistribuir(encId);
      },

      encaixeAcolhimento: ({ pacienteId, motivo, prioridade, quem }) => {
        const s = get();
        const p = s.pacientes.find((x) => x.id === pacienteId)!;
        const agora = new Date();
        const enc: Encaminhamento = {
          id: `e${uid()}`,
          protocolo: `FZ-2026-00${seqProt++}`,
          pacienteId,
          servicoId: "clinico",
          categoria: "consulta_ubs",
          tipoAtendimento: "agudo",
          ubsOrigemId: ubsDeReferencia(p).id,
          acsId: p.acsId,
          origem: "ubs",
          etapaAtual: "agendado",
          prioridade,
          prioridadeConfirmada: true,
          criadoEm: nowIso(),
          historico: [
            hist("solicitado", `${ubsDeReferencia(p).nome} — acolhimento`),
            hist("agendado", `Classificado por ${quem}`),
          ],
          prazoExcedido: false,
          motivo,
          agendamento: {
            data: dia(agora),
            hora: agora.toTimeString().slice(0, 5),
            ubsId: ubsDeReferencia(p).id,
            status: "na_sala",
            chegadaEm: nowIso(),
          },
        };
        set({
          encaminhamentos: recalc([...s.encaminhamentos, enc]),
          auditoria: [
            audit(
              quem,
              `Encaixe de demanda espontânea (${PRIORIDADE_SIMPLES[prioridade]})`,
              `Acolhimento: ${motivo}`,
              enc.id,
            ),
            ...s.auditoria,
          ],
        });
      },

      cadastrarEncaminhamento: ({
        pacienteId,
        servicoId,
        prioridade,
        observacao,
        teleconsultoria,
      }) => {
        const s = get();
        const p = s.pacientes.find((x) => x.id === pacienteId)!;
        const ubs = ubsDeReferencia(p);
        const historico = [hist("solicitado", `${ubs.nome} — médico(a) da família`)];
        if (teleconsultoria)
          historico.push(
            hist(
              "teleconsultoria",
              "Teleconsultoria — especialista a distância",
              "Paciente autorizou o envio",
            ),
          );
        const enc: Encaminhamento = {
          id: `e${uid()}`,
          protocolo: `FZ-2026-00${seqProt++}`,
          pacienteId,
          servicoId,
          categoria: "encaminhamento",
          ubsOrigemId: ubs.id,
          acsId: p.acsId,
          origem: "ubs",
          etapaAtual: teleconsultoria ? "teleconsultoria" : "solicitado",
          prioridade,
          prioridadeConfirmada: true,
          criadoEm: nowIso(),
          historico,
          prazoExcedido: false,
          observacao,
        };
        set({
          encaminhamentos: recalc([...s.encaminhamentos, enc]),
          notificacoes: [
            notif(
              pacienteId,
              "info",
              "Novo pedido para especialista 📋",
              teleconsultoria
                ? `Seu médico pediu a opinião de um especialista de ${servicoById(servicoId).nome} a distância. Resposta em até 5 dias.`
                : `O ${ubs.nome} registrou seu pedido de ${servicoById(servicoId).nome}. Protocolo ${enc.protocolo}.`,
            ),
            ...s.notificacoes,
          ],
          atividades: [
            atv(
              `${ubs.nome} registrou pedido de ${servicoById(servicoId).nome} para ${nomeCurto(p)}`,
            ),
            ...s.atividades,
          ],
        });
        return get().encaminhamentos.find((e) => e.id === enc.id)!;
      },

      marcarRetornoLido: (encId, quem) =>
        set((s) => {
          const e = s.encaminhamentos.find((x) => x.id === encId)!;
          return {
            encaminhamentos: mapEnc(s, encId, (x) => ({
              ...x,
              desfecho: x.desfecho && { ...x.desfecho, lidoPelaUbs: true, lidoEm: nowIso() },
            })),
            acessos: [
              {
                id: uid(),
                pacienteId: e.pacienteId,
                quando: nowIso(),
                quem,
                acao: `Leu o retorno de ${servicoById(e.servicoId).nome}`,
              },
              ...s.acessos,
            ],
          };
        }),

      completarPedido: (encId) =>
        set((s) => ({
          encaminhamentos: mapEnc(s, encId, (x) => ({
            ...x,
            etapaAtual: "em_analise",
            historico: [
              ...x.historico,
              hist(
                "em_analise",
                "Regulação — Secretaria de Saúde",
                "Posto completou as informações e reenviou",
              ),
            ],
          })),
          alertas: s.alertas.map((a) =>
            a.encId === encId && a.tipo === "parado" ? { ...a, resolvido: true } : a,
          ),
        })),

      escalarAjuda: (id) =>
        set((s) => ({
          alertas: s.alertas.map((a) =>
            a.id === id
              ? {
                  ...a,
                  nivel: "secretaria",
                  descricao: `${a.descricao} Encaminhado à Secretaria pelo posto.`,
                }
              : a,
          ),
        })),

      /* ------------------------- regulação e Secretaria ------------------------- */

      cobrar: (encId) =>
        set((s) => {
          const e = s.encaminhamentos.find((x) => x.id === encId)!;
          return {
            encaminhamentos: mapEnc(s, encId, (x) => ({
              ...x,
              historico: x.historico.map((h, i) =>
                i === x.historico.length - 1
                  ? {
                      ...h,
                      nota: `Andamento cobrado pela Secretaria em ${new Date().toLocaleDateString("pt-BR")}`,
                    }
                  : h,
              ),
            })),
            atividades: [
              atv(`Secretaria cobrou andamento do pedido ${e.protocolo}`),
              ...s.atividades,
            ],
          };
        }),

      avancar: (encId) => {
        const s = get();
        const e = s.encaminhamentos.find((x) => x.id === encId)!;
        const prox = proximaEtapa(e);
        if (!prox) return;
        if (prox === "retorno_ubs")
          return get().registrarDesfecho(encId, {
            compareceu: true,
            conduta:
              "Manter tratamento e acompanhamento no posto. Retorno ao especialista em 6 meses.",
          });
        const p = pacienteDe(s, e);
        const sv = servicoById(e.servicoId);
        const lugarId = lugarDoServico(e.servicoId, e.ubsOrigemId);
        const lugar = lugarById(lugarId);
        const data = dia(addDays(new Date(), lugar.tfd ? 9 : 3));
        const responsaveis: Partial<Record<Etapa, string>> = {
          em_analise: "Regulação — Secretaria de Saúde",
          autorizado: "Regulação — Secretaria de Saúde",
          agendado: "Central de Agendamento",
          aguardando_tfd: "Setor de TFD — Secretaria de Saúde",
          realizado: `Atendido em ${lugar.nome}`,
        };
        const titulo: Partial<Record<Etapa, string>> = {
          em_analise: "Pedido em análise",
          autorizado: "Pedido aprovado ✅",
          agendado: lugar.tfd ? "Viagem marcada (TFD) 🚌" : "Consulta marcada 🗓️",
          aguardando_tfd: "Viagem confirmada 🚌",
          realizado: "Atendimento feito",
        };
        const textos: Partial<Record<Etapa, string>> = {
          agendado: lugar.tfd
            ? `${sv.nome} em ${lugar.endereco}. Embarque ${br(data)} às 04:30 na Praça da Rodoviária. Pode levar acompanhante.`
            : `${sv.nome} em ${br(data)} às 10:00, ${lugar.nome} (${lugar.endereco}).`,
        };
        set({
          encaminhamentos: mapEnc(s, encId, (x) => ({
            ...x,
            etapaAtual: prox,
            historico: [...x.historico, hist(prox, responsaveis[prox] ?? "Secretaria de Saúde")],
            agendamento:
              prox === "agendado"
                ? { data, hora: "10:00", ubsId: lugarId, status: "pendente" }
                : prox === "realizado" && x.agendamento
                  ? { ...x.agendamento, status: "compareceu" }
                  : x.agendamento,
            tfd:
              prox === "agendado" && lugar.tfd
                ? {
                    cidade: "Belo Horizonte",
                    local: "Hospital de referência (endereço enviado na véspera)",
                    embarqueData: data,
                    embarqueHora: "04:30",
                    pontoEmbarque: "Praça da Rodoviária de Diamantina",
                    transporte: "onibus",
                    acompanhante: true,
                    documentos: [
                      "Cartão do SUS",
                      "Documento com foto",
                      "Encaminhamento",
                      "Exames anteriores",
                    ],
                  }
                : x.tfd,
            avisoEntregue: prox === "agendado" ? false : x.avisoEntregue,
          })),
          notificacoes: [
            notif(
              e.pacienteId,
              prox === "autorizado" ? "autorizado" : prox === "agendado" ? "agendado" : "info",
              titulo[prox] ?? "Seu pedido avançou",
              textos[prox] ?? `Seu pedido de ${sv.nome} avançou: ${titulo[prox] ?? prox}.`,
            ),
            ...s.notificacoes,
          ],
          atividades:
            prox === "agendado"
              ? [
                  atv(
                    `${sv.nome} de ${nomeCurto(p)} marcado — aviso enviado ao paciente, ao ${ubsById(e.ubsOrigemId).nome} e à agente ${primeiroNome(acsById(p.acsId).nome)} (sem e-mail)`,
                  ),
                  ...s.atividades,
                ]
              : s.atividades,
        });
      },

      responderTeleconsultoria: (encId, resolveu) => {
        const s = get();
        const e = s.encaminhamentos.find((x) => x.id === encId)!;
        const sv = servicoById(e.servicoId);
        if (resolveu) {
          set({
            encaminhamentos: mapEnc(s, encId, (x) => ({
              ...x,
              etapaAtual: "retorno_ubs",
              historico: [
                ...x.historico,
                hist(
                  "retorno_ubs",
                  "Teleconsultoria — especialista a distância",
                  "Resolvido no posto, sem fila do especialista",
                ),
              ],
              desfecho: {
                data: nowIso(),
                compareceu: true,
                conduta: `Teleconsultoria de ${sv.nome} respondeu: ajustar o tratamento no posto, sem precisar do especialista.`,
                profissional: `Especialista de ${sv.nome} (teleconsultoria)`,
                lidoPelaUbs: false,
              },
            })),
            notificacoes: [
              notif(
                e.pacienteId,
                "retorno",
                "Resolvido no seu posto ✅",
                `O especialista de ${sv.nome} respondeu ao seu médico a distância. Seu tratamento continua no posto, sem fila.`,
              ),
              ...s.notificacoes,
            ],
          });
        } else {
          set({
            encaminhamentos: mapEnc(s, encId, (x) => ({
              ...x,
              etapaAtual: "em_analise",
              historico: [
                ...x.historico,
                hist(
                  "em_analise",
                  "Regulação — Secretaria de Saúde",
                  "Teleconsultoria recomendou consulta presencial",
                ),
              ],
            })),
          });
        }
      },

      devolver: (encId, motivo) =>
        set((s) => {
          const e = s.encaminhamentos.find((x) => x.id === encId)!;
          return {
            encaminhamentos: mapEnc(s, encId, (x) => ({
              ...x,
              etapaAtual: "devolvido",
              historico: [
                ...x.historico,
                hist("devolvido", "Regulação — Secretaria de Saúde", motivo),
              ],
            })),
            alertas: [
              {
                id: uid(),
                tipo: "parado",
                severidade: "media",
                titulo: `Pedido devolvido — ${servicoById(e.servicoId).nome}`,
                descricao: `Regulação pediu: ${motivo}. Protocolo ${e.protocolo}.`,
                data: nowIso(),
                resolvido: false,
                encId,
                ubsId: e.ubsOrigemId,
                nivel: "ubs",
              },
              ...s.alertas,
            ],
            auditoria: [
              audit("regulacao.medico", "Pedido devolvido ao posto", motivo, encId),
              ...s.auditoria,
            ],
          };
        }),

      registrarDesfecho: (encId, d) => {
        const s = get();
        const e = s.encaminhamentos.find((x) => x.id === encId)!;
        const sv = servicoById(e.servicoId);
        const lugar = lugarById(e.agendamento?.ubsId ?? lugarDoServico(e.servicoId, e.ubsOrigemId));
        const p = pacienteDe(s, e);
        if (!d.compareceu) {
          get().marcarFalta(encId);
          return;
        }
        set({
          encaminhamentos: mapEnc(s, encId, (x) => ({
            ...x,
            etapaAtual: "retorno_ubs",
            historico: [
              ...x.historico,
              ...(x.etapaAtual === "realizado"
                ? []
                : [hist("realizado", `Atendido em ${lugar.nome}`)]),
              hist("retorno_ubs", `Retorno enviado por ${lugar.nome}`),
            ],
            agendamento: x.agendamento && { ...x.agendamento, status: "compareceu" },
            desfecho: {
              data: nowIso(),
              compareceu: true,
              conduta: d.conduta,
              profissional: `Especialista de ${sv.nome}`,
              anexo: `contrarreferencia-${sv.id}.pdf`,
              lidoPelaUbs: false,
            },
          })),
          notificacoes: [
            notif(
              p.id,
              "retorno",
              `Resultado de ${sv.nome} chegou ao posto`,
              "O especialista enviou o retorno da sua consulta. A equipe do posto vai acompanhar você.",
            ),
            ...s.notificacoes,
          ],
          atividades: [
            atv(
              `${lugar.nome} enviou o retorno de ${sv.nome} de ${nomeCurto(p)} ao ${ubsById(e.ubsOrigemId).nome}`,
            ),
            ...s.atividades,
          ],
        });
      },

      pedirExame: (encId) =>
        set((s) => ({
          encaminhamentos: mapEnc(s, encId, (x) => ({
            ...x,
            etapaAtual: "aguardando_exame",
            historico: [
              ...x.historico,
              ...(x.etapaAtual === "realizado"
                ? []
                : [
                    hist(
                      "realizado",
                      `Atendido em ${lugarById(x.agendamento?.ubsId ?? "centro").nome}`,
                    ),
                  ]),
              hist(
                "aguardando_exame",
                "Especialista",
                "Pediu tomografia; o posto faz o laudo e o pedido de TFD/alto custo",
              ),
            ],
          })),
        })),

      reencaminhar: (encId, ubsId, motivo) =>
        set((s) => ({
          encaminhamentos: mapEnc(s, encId, (x) => ({
            ...x,
            ubsOrigemId: ubsId,
            historico: x.historico.map((h, i) =>
              i === x.historico.length - 1
                ? { ...h, nota: `Reencaminhado para ${ubsById(ubsId).nome}` }
                : h,
            ),
          })),
          auditoria: [
            audit("secretaria.saude", `Reencaminhado para ${ubsById(ubsId).nome}`, motivo, encId),
            ...s.auditoria,
          ],
        })),

      setCota: (ubsId, servicoId, cota) =>
        set((s) => ({
          ofertas: s.ofertas.map((o) =>
            o.ubsId === ubsId && o.servicoId === servicoId
              ? { ...o, cotaDia: cota, cotaSemana: Math.max(o.ocupadasSemana, cota * 5) }
              : o,
          ),
          auditoria: [
            audit(
              "secretaria.saude",
              `Cota diária de ${servicoById(servicoId).nome} (${lugarById(ubsId).nome}) = ${cota}`,
              "Ajuste de oferta",
              undefined,
            ),
            ...s.auditoria,
          ],
        })),
      abrirExtras: (ubsId, servicoId, n) =>
        set((s) => ({
          ofertas: s.ofertas.map((o) =>
            o.ubsId === ubsId && o.servicoId === servicoId
              ? { ...o, cotaDia: o.cotaDia + n, cotaSemana: o.cotaSemana + n }
              : o,
          ),
          atividades: [
            atv(
              `${lugarById(ubsId).nome} abriu ${n} vagas extras de ${servicoById(servicoId).nome}`,
            ),
            ...s.atividades,
          ],
          auditoria: [
            audit(
              "secretaria.saude",
              `+${n} vagas extras de ${servicoById(servicoId).nome}`,
              "Demanda reprimida",
              undefined,
            ),
            ...s.auditoria,
          ],
        })),
      setLimiteTurno: (ubsId, n) =>
        set((s) => ({
          ofertas: s.ofertas.map((o) =>
            o.ubsId === ubsId && o.servicoId === "clinico" ? { ...o, limiteTurno: n } : o,
          ),
        })),

      /* ------------------------- avisos automáticos ------------------------- */

      enviarLembretes: () => {
        const s = get();
        const hoje = new Date();
        const alvo = s.encaminhamentos.filter(
          (e) =>
            !e.cancelado &&
            e.etapaAtual === "agendado" &&
            e.agendamento?.status === "pendente" &&
            differenceInCalendarDays(parseISO(e.agendamento.data), hoje) >= 0 &&
            differenceInCalendarDays(parseISO(e.agendamento.data), hoje) <= 2,
        );
        const prazo = new Date();
        prazo.setHours(18, 0, 0, 0);
        set({
          encaminhamentos: recalc(
            s.encaminhamentos.map((e) =>
              alvo.includes(e)
                ? { ...e, agendamento: { ...e.agendamento!, prazoConfirmacao: iso(prazo) } }
                : e,
            ),
          ),
          notificacoes: [
            ...alvo.map((e) =>
              notif(
                e.pacienteId,
                "confirmacao",
                "Confirme sua presença",
                `${servicoById(e.servicoId).nome} em ${br(e.agendamento!.data)} às ${e.agendamento!.hora}, ${lugarById(e.agendamento!.ubsId).nome}. Responda até as 18h: Sim, vou · Não posso ir · Não preciso mais.`,
              ),
            ),
            ...s.notificacoes,
          ],
          atividades: [
            atv(`Lembretes automáticos enviados para ${alvo.length} consultas (48 h e 24 h antes)`),
            ...s.atividades,
          ],
        });
        return alvo.length;
      },

      encerrarPrazoConfirmacao: () => {
        const s = get();
        const alvo = s.encaminhamentos.filter(
          (e) =>
            !e.cancelado &&
            e.etapaAtual === "agendado" &&
            e.agendamento?.status === "pendente" &&
            e.agendamento.prazoConfirmacao,
        );
        set({
          encaminhamentos: recalc(
            s.encaminhamentos.map((e) =>
              alvo.includes(e)
                ? { ...e, agendamento: { ...e.agendamento!, status: "sem_resposta" } }
                : e,
            ),
          ),
          atividades: [
            atv(
              `${alvo.length} pacientes não responderam — lista enviada aos agentes de saúde para ligar`,
            ),
            ...s.atividades,
          ],
        });
        return alvo.length;
      },

      enviarLembretesCuidado: () => {
        const s = get();
        const ja = new Set(
          s.notificacoes.filter((n) => n.tipo === "cuidado" && !n.lida).map((n) => n.pacienteId),
        );
        const novos = s.pacientes
          .map((p) => ({ p, c: cuidadoPendente(p, s.encaminhamentos) }))
          .filter((x) => x.c && !ja.has(x.p.id));
        set({
          notificacoes: [
            ...novos.map(({ p, c }) =>
              notif(
                p.id,
                "cuidado",
                c!.titulo,
                `${c!.texto} Faça um pedido ou fale com ${primeiroNome(acsById(p.acsId).nome)}, sua agente de saúde.`,
              ),
            ),
            ...s.notificacoes,
          ],
          atividades: [
            atv(
              `Lembretes de cuidado enviados para ${novos.length} pessoas de grupos prioritários`,
            ),
            ...s.atividades,
          ],
        });
        return novos.length;
      },

      abrirAgendaMes: () => {
        const s = get();
        const prox = new Date();
        prox.setMonth(prox.getMonth() + 1);
        const mes = prox.toLocaleDateString("pt-BR", { month: "long" });
        const pendentes = s.encaminhamentos.filter(
          (e) => e.categoria === "consulta_ubs" && e.etapaAtual === "solicitado" && !e.cancelado,
        );
        const pacs = [...new Set(pendentes.map((e) => e.pacienteId))];
        set({
          notificacoes: [
            ...pacs.map((pid) => {
              const p = s.pacientes.find((x) => x.id === pid)!;
              return notif(
                pid,
                "agenda",
                `A agenda de ${mes} abriu 📅`,
                `Seu pedido de consulta está com ${primeiroNome(acsById(p.acsId).nome)}, sua agente de saúde, que vai marcar o dia.`,
              );
            }),
            ...s.notificacoes,
          ],
          atividades: [
            atv(`Agenda de ${mes} aberta — ${pacs.length} pacientes com pedido avisados`),
            ...s.atividades,
          ],
        });
        return pacs.length;
      },

      marcarLida: (id) =>
        set((s) => ({
          notificacoes: s.notificacoes.map((n) => (n.id === id ? { ...n, lida: true } : n)),
        })),
      marcarTodasLidas: (pid) =>
        set((s) => ({
          notificacoes: s.notificacoes.map((n) =>
            n.pacienteId === pid ? { ...n, lida: true } : n,
          ),
        })),

      /* ------------------------- família e privacidade ------------------------- */

      addFamiliar: (cuidadorId, f) =>
        set((s) => {
          const titular = s.pacientes.find((p) => p.id === cuidadorId)!;
          const novo: Paciente = {
            id: `p${uid()}`,
            nome: f.nome,
            idade: f.idade,
            cns: f.cns,
            telefone: titular.telefone,
            bairro: titular.bairro,
            cep: titular.cep,
            endereco: titular.endereco,
            canal: "whatsapp",
            parentesco: f.parentesco,
            acsId: titular.acsId,
            grupos: f.idade >= 60 ? ["idoso"] : f.idade < 3 ? ["crianca"] : [],
            faltas: 0,
          };
          return {
            pacientes: [
              ...s.pacientes.map((p) =>
                p.id === cuidadorId
                  ? { ...p, cuidadorDeIds: [...(p.cuidadorDeIds ?? []), novo.id] }
                  : p,
              ),
              novo,
            ],
          };
        }),
      removerFamiliar: (cuidadorId, familiarId) =>
        set((s) => ({
          pacientes: s.pacientes.map((p) =>
            p.id === cuidadorId
              ? { ...p, cuidadorDeIds: (p.cuidadorDeIds ?? []).filter((x) => x !== familiarId) }
              : p,
          ),
          sessao:
            s.sessao.acompanhandoId === familiarId
              ? { ...s.sessao, acompanhandoId: null }
              : s.sessao,
          acessos: [
            {
              id: uid(),
              pacienteId: familiarId,
              quando: nowIso(),
              quem: "Você",
              acao: "Tirou o acesso de um familiar",
            },
            ...s.acessos,
          ],
        })),
      registrarAcesso: (pacienteId, quem, acao) =>
        set((s) => ({
          acessos: [{ id: uid(), pacienteId, quando: nowIso(), quem, acao }, ...s.acessos].slice(
            0,
            200,
          ),
        })),

      /* ------------------------- alertas, integrações, WhatsApp ------------------------- */

      resolverAlerta: (id) =>
        set((s) => ({
          alertas: s.alertas.map((a) => (a.id === id ? { ...a, resolvido: true } : a)),
        })),
      addAlerta: (a) =>
        set((s) => ({
          alertas: [{ ...a, id: uid(), data: nowIso(), resolvido: false }, ...s.alertas],
        })),
      setIntegracao: (k, v) => set((s) => ({ integracoes: { ...s.integracoes, [k]: v } })),
      waPush: (m) => set((s) => ({ wa: [...s.wa, { ...m, id: uid(), time: hhmm() }] })),
      waReset: () => set({ wa: WA_INICIAL() }),
      setWaModo: (m) => set({ waModo: m }),
      reset: () =>
        set((s) => ({
          ...gerarDados(),
          sessao: s.sessao,
          config: { ...CONFIG_INI },
          wa: WA_INICIAL(),
          integracoes: { ...INTEGRACOES_INI },
        })),
    }),
    {
      name: "filazero-demo-v3",
      skipHydration: true,
      partialize: ({ hydrated: _h, ...rest }) => rest as unknown as State,
      onRehydrateStorage: () => () => useApp.setState({ hydrated: true }),
    },
  ),
);

export const primeiro = primeiroNome;

/** Paciente atualmente em foco (o próprio ou o familiar acompanhado). */
export function usePacienteAtivo() {
  const { pacienteId, acompanhandoId } = useApp((s) => s.sessao);
  const pacientes = useApp((s) => s.pacientes);
  const titular = pacientes.find((p) => p.id === pacienteId) ?? null;
  const ativo = pacientes.find((p) => p.id === (acompanhandoId ?? pacienteId)) ?? null;
  return { titular, ativo, acompanhando: !!acompanhandoId };
}

/** Vagas do mês usadas pelo agente de saúde (B1). */
export function cotaDoAcs(encs: Encaminhamento[], acsId: string, cotaMes: number) {
  const hoje = new Date();
  const usadas = encs.filter(
    (e) =>
      e.categoria === "consulta_ubs" &&
      e.acsId === acsId &&
      e.agendamento &&
      !e.cancelado &&
      isSameMonth(parseISO(e.agendamento.data), hoje),
  ).length;
  return { cota: cotaMes, usadas, livres: Math.max(0, cotaMes - usadas) };
}

/** Agenda do dia de um posto: quem já chegou vem por prioridade; o resto, por horário (A2/C7). */
export function agendaDoDia(encs: Encaminhamento[], ubsId: string, data = dia(new Date())) {
  const doDia = encs.filter(
    (e) =>
      e.categoria === "consulta_ubs" &&
      !e.cancelado &&
      e.agendamento?.ubsId === ubsId &&
      e.agendamento.data === data &&
      !["liberada", "cancelada", "redistribuida"].includes(e.agendamento.status),
  );
  const naSala = doDia
    .filter((e) => e.agendamento!.status === "na_sala")
    .sort(
      (a, b) =>
        PRIORIDADE_PESO[a.prioridade] - PRIORIDADE_PESO[b.prioridade] ||
        a.agendamento!.hora.localeCompare(b.agendamento!.hora),
    );
  const aguardando = doDia
    .filter((e) => ["pendente", "confirmada", "sem_resposta"].includes(e.agendamento!.status))
    .sort((a, b) => a.agendamento!.hora.localeCompare(b.agendamento!.hora));
  const atendidos = doDia
    .filter((e) => ["compareceu", "falta"].includes(e.agendamento!.status))
    .sort((a, b) => a.agendamento!.hora.localeCompare(b.agendamento!.hora));
  const manha = doDia.filter((e) => e.agendamento!.hora < "12:00").length;
  const tarde = doDia.length - manha;
  return { naSala, aguardando, atendidos, manha, tarde, total: doDia.length };
}

/** Quantas pessoas estão antes do paciente na sala de espera (C7). */
export function pessoasAntes(encs: Encaminhamento[], encId: string) {
  const e = encs.find((x) => x.id === encId);
  if (!e?.agendamento || e.agendamento.status !== "na_sala") return null;
  const { naSala } = agendaDoDia(encs, e.agendamento.ubsId, e.agendamento.data);
  return naSala.findIndex((x) => x.id === encId);
}

export function useKpis() {
  const encs = useApp((s) => s.encaminhamentos);
  const naFila = encs.filter(
    (e) =>
      e.categoria === "encaminhamento" && !e.cancelado && ETAPAS_NA_FILA.includes(e.etapaAtual),
  ).length;
  const redistribuidas = encs.filter((e) => e.agendamento?.status === "redistribuida").length;
  const semRetorno = encs.filter(
    (e) =>
      e.categoria === "encaminhamento" &&
      !e.cancelado &&
      e.etapaAtual === "realizado" &&
      differenceInCalendarDays(new Date(), new Date(e.historico.at(-1)!.data)) > 15,
  ).length;
  const retornosNaoLidos = encs.filter((e) => e.desfecho && !e.desfecho.lidoPelaUbs).length;
  const faltas = encs.filter((e) => e.agendamento?.status === "falta").length;
  const abertos = encs.filter(emAberto).length;
  return {
    fila: HISTORICO.filaAntes + naFila,
    naFilaDemo: naFila,
    parados: encs.filter((e) => e.prazoExcedido).length,
    reaproveitadas: HISTORICO.reaproveitadasAntes + redistribuidas,
    redistribuidasDemo: redistribuidas,
    semRetorno,
    retornosNaoLidos,
    faltas,
    abertos,
  };
}
