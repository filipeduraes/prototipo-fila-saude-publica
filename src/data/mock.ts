// Todos os dados são FICTÍCIOS. Nenhum nome, CNS, CPF ou telefone é real.
// Nomes de serviços da rede (Policlínica, CISAJE, Hospital Nossa Senhora da Saúde) aparecem
// apenas para tornar a demonstração realista; endereços, filas e números são inventados.
import { addDays, subDays, format, differenceInCalendarDays } from "date-fns";

/* ------------------------------------------------------------------ */
/* Tipos                                                               */
/* ------------------------------------------------------------------ */

export type Etapa =
  | "solicitado"
  | "teleconsultoria"
  | "em_analise"
  | "devolvido"
  | "autorizado"
  | "agendado"
  | "aguardando_tfd"
  | "realizado"
  | "aguardando_exame"
  | "retorno_ubs";

/** Que tipo de pedido é: consulta no posto, renovação de receita ou encaminhamento ao especialista. */
export type Categoria = "consulta_ubs" | "receita" | "encaminhamento";
export type Prioridade = "vermelho" | "amarelo" | "verde" | "azul";
export type Canal = "whatsapp" | "sms" | "ligacao" | "app";
export type Origem = "paciente" | "acs" | "ubs";
export type Grupo = "gestante" | "crianca" | "idoso" | "hipertenso" | "diabetico" | "acamado";
export type TipoAtendimento =
  | "agudo"
  | "cronico"
  | "prenatal"
  | "puericultura"
  | "mulher"
  | "mental"
  | "receita"
  | "visita"
  | "rural"
  | "geral";
export type StatusConf =
  | "confirmada"
  | "pendente"
  | "cancelada"
  | "sem_resposta"
  | "liberada"
  | "redistribuida"
  | "na_sala"
  | "compareceu"
  | "falta";

export interface UBS {
  id: string;
  nome: string;
  bairro: string;
  horario: string;
  acolhimento: string;
  distancia: string;
  telefone: string;
  ceps: string[];
  bairros: string[];
  populacao: number;
  /** Dia do mês em que abre a agenda do mês seguinte. */
  aberturaAgenda: number;
  zonaRural?: string;
}
export interface ACS {
  id: string;
  nome: string;
  ubsId: string;
  microarea: number;
  telefone: string;
  /** Vagas de consulta que o ACS distribui no mês. */
  cotaMes: number;
}
export interface Local {
  id: string;
  nome: string;
  tipo: "policlinica" | "consorcio" | "hospital" | "tfd";
  endereco: string;
  cidade: string;
}
export interface Servico {
  id: string;
  nome: string;
  tipo: "consulta" | "exame" | "procedimento";
  especialidade: boolean;
  agendamentoDireto: boolean;
  /** Onde o atendimento acontece. Sem localId = no próprio posto. */
  localId?: string;
  /** Especialidade sensível: familiar e ACS veem só "consulta especializada". */
  sensivel?: boolean;
}
export interface Oferta {
  ubsId: string;
  servicoId: string;
  cotaDia: number;
  ocupadasHoje: number;
  cotaSemana: number;
  ocupadasSemana: number;
  profissional: string;
  /** Limite de atendimentos por turno do profissional (A3). */
  limiteTurno: number;
}
export interface Paciente {
  id: string;
  nome: string;
  idade: number;
  idadeMeses?: number;
  cns: string;
  telefone: string;
  bairro: string;
  cep: string;
  endereco: string;
  canal: Canal;
  cuidadorDeIds?: string[];
  parentesco?: string;
  acsId: string;
  grupos: Grupo[];
  igSemanas?: number;
  ultimaConsulta?: string;
  vacinaAtrasada?: boolean;
  faltas: number;
  semCelular?: boolean;
  medicamentos?: string[];
}
export interface Agendamento {
  data: string;
  hora: string;
  /** Id do posto (UBS) ou do local especializado. */
  ubsId: string;
  status: StatusConf;
  redistribuidaPara?: string;
  chegadaEm?: string;
  prazoConfirmacao?: string;
}
export interface Historico {
  etapa: Etapa;
  data: string;
  responsavel: string;
  nota?: string;
}
export interface Desfecho {
  data: string;
  compareceu: boolean;
  conduta: string;
  profissional: string;
  anexo?: string;
  lidoPelaUbs: boolean;
  lidoEm?: string;
}
export interface Tfd {
  cidade: string;
  local: string;
  embarqueData: string;
  embarqueHora: string;
  pontoEmbarque: string;
  transporte: "onibus" | "ambulancia";
  acompanhante: boolean;
  documentos: string[];
}
export interface Triagem {
  sintomas: string[];
  dias?: number;
  sinaisAlerta: string[];
}
export interface Encaminhamento {
  id: string;
  protocolo: string;
  pacienteId: string;
  servicoId: string;
  categoria: Categoria;
  tipoAtendimento?: TipoAtendimento;
  ubsOrigemId: string;
  acsId?: string;
  origem: Origem;
  etapaAtual: Etapa;
  prioridade: Prioridade;
  prioridadeSugerida?: Prioridade;
  prioridadeConfirmada: boolean;
  posicaoFila?: number;
  posicaoSemanaPassada?: number;
  criadoEm: string;
  historico: Historico[];
  prazoExcedido: boolean;
  agendamento?: Agendamento;
  observacao?: string;
  motivo?: string;
  triagem?: Triagem;
  cancelado?: boolean;
  motivoCancelamento?: string;
  ajudaPedida?: boolean;
  desfecho?: Desfecho;
  tfd?: Tfd;
  medicamentos?: string[];
  grupoFamiliar?: string;
  sumiuDaOrigem?: boolean;
  avisoEntregue?: boolean;
  receitaEntregue?: boolean;
}
export interface Notificacao {
  id: string;
  pacienteId: string;
  tipo:
    | "vaga"
    | "autorizado"
    | "agendado"
    | "lembrete"
    | "confirmacao"
    | "remarcado"
    | "info"
    | "cuidado"
    | "retorno"
    | "agenda"
    | "receita"
    | "falta";
  titulo: string;
  texto: string;
  data: string;
  lida: boolean;
}
export interface Alerta {
  id: string;
  tipo:
    "parado" | "ajuda" | "ubs" | "integracao" | "retorno" | "sobrecarga" | "sumiu" | "cancelamento";
  severidade: "alta" | "media" | "baixa";
  titulo: string;
  descricao: string;
  data: string;
  resolvido: boolean;
  encId?: string;
  ubsId?: string;
  /** Quem cuida do alerta primeiro: o posto (UBS/ACS) ou a Secretaria. */
  nivel?: "ubs" | "secretaria";
}
export interface Atividade {
  id: string;
  texto: string;
  data: string;
}
/** Registro de toda mudança na fila (A4). */
export interface RegistroAuditoria {
  id: string;
  quando: string;
  quem: string;
  acao: string;
  motivo: string;
  encId?: string;
}
/** Quem acessou os dados do paciente (G3). */
export interface Acesso {
  id: string;
  pacienteId: string;
  quando: string;
  quem: string;
  acao: string;
}

/* ------------------------------------------------------------------ */
/* Etapas e prioridades                                                */
/* ------------------------------------------------------------------ */

export const ETAPA_LABEL: Record<Etapa, string> = {
  solicitado: "Pedido feito",
  teleconsultoria: "Teleconsultoria",
  em_analise: "Em análise",
  devolvido: "Devolvido ao posto",
  autorizado: "Aprovado",
  agendado: "Marcado",
  aguardando_tfd: "Viagem (TFD)",
  realizado: "Atendido",
  aguardando_exame: "Exame pedido pelo especialista",
  retorno_ubs: "Retorno ao posto",
};

/** Nome da etapa para cada tipo de pedido (linguagem simples, F3). */
export function etapaLabel(e: Pick<Encaminhamento, "categoria">, etapa: Etapa): string {
  if (e.categoria === "consulta_ubs") {
    const m: Partial<Record<Etapa, string>> = {
      solicitado: "Pedido enviado",
      em_analise: "Com a equipe do posto",
      agendado: "Consulta marcada",
      realizado: "Atendido",
    };
    return m[etapa] ?? ETAPA_LABEL[etapa];
  }
  if (e.categoria === "receita") {
    const m: Partial<Record<Etapa, string>> = {
      solicitado: "Pedido enviado",
      em_analise: "Com o médico",
      realizado: "Receita pronta",
    };
    return m[etapa] ?? ETAPA_LABEL[etapa];
  }
  return ETAPA_LABEL[etapa];
}

export function etapaFrase(e: Pick<Encaminhamento, "categoria">, etapa: Etapa): string {
  if (e.categoria === "consulta_ubs") {
    const m: Partial<Record<Etapa, string>> = {
      solicitado:
        "Seu pedido chegou para o seu agente de saúde e para a equipe do posto. Eles vão marcar o dia.",
      em_analise: "A equipe do posto está vendo o melhor dia para você.",
      agendado: "Sua consulta está marcada. Confirme sua presença quando receber o aviso.",
      realizado: "Atendimento feito. Se precisar voltar, o posto avisa.",
    };
    return m[etapa] ?? ETAPA_FRASE[etapa];
  }
  if (e.categoria === "receita") {
    const m: Partial<Record<Etapa, string>> = {
      solicitado: "Seu pedido de receita chegou ao posto.",
      em_analise: "O médico está vendo sua receita. Se precisar de consulta, o posto avisa.",
      realizado: "Sua receita está pronta. Retire no posto ou com seu agente de saúde.",
    };
    return m[etapa] ?? ETAPA_FRASE[etapa];
  }
  return ETAPA_FRASE[etapa];
}

export const ETAPA_FRASE: Record<Etapa, string> = {
  solicitado:
    "O pedido do seu médico foi registrado e vai para a Secretaria de Saúde. Costuma levar até 3 dias.",
  teleconsultoria:
    "Seu médico pediu a opinião de um especialista a distância, com a sua autorização. A resposta chega em até 5 dias.",
  em_analise:
    "A Secretaria de Saúde está vendo a prioridade do seu pedido. Costuma levar até 5 dias.",
  devolvido:
    "A Secretaria pediu mais informações ao seu posto. A equipe já foi avisada; você não precisa fazer nada.",
  autorizado:
    "Seu pedido foi aprovado. Agora a Secretaria de Saúde vai marcar o dia. Costuma levar até 7 dias.",
  agendado: "Sua consulta está marcada. Confirme sua presença quando receber o aviso.",
  aguardando_tfd:
    "Seu atendimento é em outra cidade. Veja abaixo o dia, a hora e o local do embarque.",
  realizado: "Atendimento feito. O resultado vai para o seu posto de saúde.",
  aguardando_exame:
    "O especialista pediu um exame. Seu posto faz o pedido e você volta para a fila do exame.",
  retorno_ubs:
    "O resultado do atendimento chegou ao seu posto de saúde. A equipe vai acompanhar você.",
};

export const PRAZO_ETAPA: Record<Etapa, number> = {
  solicitado: 3,
  teleconsultoria: 5,
  em_analise: 5,
  devolvido: 3,
  autorizado: 7,
  agendado: 60,
  aguardando_tfd: 60,
  realizado: 15,
  aguardando_exame: 7,
  retorno_ubs: 999,
};

/** Caminho principal de cada tipo de pedido. Etapas opcionais aparecem só quando acontecem. */
export function fluxo(e: Pick<Encaminhamento, "categoria" | "tfd">): Etapa[] {
  if (e.categoria === "consulta_ubs") return ["solicitado", "em_analise", "agendado", "realizado"];
  if (e.categoria === "receita") return ["solicitado", "em_analise", "realizado"];
  const f: Etapa[] = ["solicitado", "em_analise", "autorizado", "agendado"];
  if (e.tfd) f.push("aguardando_tfd");
  f.push("realizado", "retorno_ubs");
  return f;
}

/** Próxima etapa no caminho, inclusive saindo de uma etapa opcional. */
export function proximaEtapa(e: Encaminhamento): Etapa | null {
  if (e.etapaAtual === "teleconsultoria") return "em_analise";
  if (e.etapaAtual === "devolvido") return "em_analise";
  if (e.etapaAtual === "aguardando_exame") return "em_analise";
  const f = fluxo(e);
  const i = f.indexOf(e.etapaAtual);
  return i >= 0 && i < f.length - 1 ? f[i + 1] : null;
}

export const ETAPAS_FINAIS: Etapa[] = ["realizado", "retorno_ubs"];
export const ETAPAS_NA_FILA: Etapa[] = [
  "solicitado",
  "teleconsultoria",
  "em_analise",
  "devolvido",
  "autorizado",
];

/** Pedido ainda em andamento (não cancelado e não concluído). */
export function emAberto(e: Encaminhamento) {
  if (e.cancelado) return false;
  if (e.categoria === "encaminhamento") return e.etapaAtual !== "retorno_ubs";
  return e.etapaAtual !== "realizado";
}

export const PRIORIDADE_LABEL: Record<Prioridade, string> = {
  vermelho: "Vermelho · urgente",
  amarelo: "Amarelo · prioritário",
  verde: "Verde · pouco urgente",
  azul: "Azul · pode esperar",
};
export const PRIORIDADE_SIMPLES: Record<Prioridade, string> = {
  vermelho: "Urgente",
  amarelo: "Prioritário",
  verde: "Pouco urgente",
  azul: "Pode esperar",
};
export const PRIORIDADE_PESO: Record<Prioridade, number> = {
  vermelho: 0,
  amarelo: 1,
  verde: 2,
  azul: 3,
};

/* ------------------------------------------------------------------ */
/* Rede: postos, agentes, locais especializados, serviços              */
/* ------------------------------------------------------------------ */

export const UBS_LIST: UBS[] = [
  {
    id: "centro",
    nome: "UBS Centro",
    bairro: "Centro",
    horario: "Seg a sex, 7h às 17h",
    acolhimento: "Seg a sex, 7h às 8h",
    distancia: "1,2 km",
    telefone: "(38) 3531-0001",
    ceps: ["39300", "39304"],
    bairros: ["Centro"],
    populacao: 4900,
    aberturaAgenda: 25,
  },
  {
    id: "bomjesus",
    nome: "UBS Bom Jesus",
    bairro: "Bom Jesus",
    horario: "Seg a sex, 7h às 17h",
    acolhimento: "Seg a sex, 7h às 8h",
    distancia: "2,8 km",
    telefone: "(38) 3531-0002",
    ceps: ["39301"],
    bairros: ["Bom Jesus"],
    populacao: 3800,
    aberturaAgenda: 25,
  },
  {
    id: "riogrande",
    nome: "UBS Rio Grande",
    bairro: "Rio Grande",
    horario: "Seg a sex, 7h às 17h",
    acolhimento: "Seg a sex, 7h às 8h",
    distancia: "3,5 km",
    telefone: "(38) 3531-0003",
    ceps: ["39302"],
    bairros: ["Rio Grande"],
    populacao: 3100,
    aberturaAgenda: 25,
    zonaRural: "Comunidade rural de Batatal: quinta-feira, de 15 em 15 dias",
  },
  {
    id: "palha",
    nome: "UBS Palha",
    bairro: "Palha",
    horario: "Seg a sex, 7h às 16h",
    acolhimento: "Seg a sex, 7h às 8h",
    distancia: "4,1 km",
    telefone: "(38) 3531-0004",
    ceps: ["39303"],
    bairros: ["Palha"],
    populacao: 2800,
    aberturaAgenda: 25,
  },
  {
    id: "vila",
    nome: "UBS Vila Operária",
    bairro: "Vila Operária",
    horario: "Seg a sex, 7h às 17h",
    acolhimento: "Seg a sex, 7h às 8h",
    distancia: "2,2 km",
    telefone: "(38) 3531-0005",
    ceps: ["39305"],
    bairros: ["Vila Operária"],
    populacao: 3400,
    aberturaAgenda: 25,
  },
];

const NOMES_ACS = [
  ["Joana Ferreira", "Marcos Teixeira", "Lúcia Prado", "Vânia Costa", "Rita Alves"],
  ["Rosângela Dias", "Paulo Neves", "Cida Martins", "Eliane Rocha", "Tiago Lima"],
  ["Cleuza Santos", "Sandra Moura", "Renato Silva", "Graça Pinto", "Ivone Reis"],
  ["Débora Luz", "Antônia Cruz", "Fábio Mota", "Neide Lopes", "Sônia Brito"],
  ["Márcia Vaz", "Luiz Campos", "Zélia Araújo", "Beatriz Melo", "Adriana Leão"],
];
export const ACS_LIST: ACS[] = UBS_LIST.flatMap((u, i) =>
  NOMES_ACS[i].map((nome, j) => ({
    id: `acs-${u.id}-${j + 1}`,
    nome,
    ubsId: u.id,
    microarea: j + 1,
    telefone: `(38) 99${String(410 + i * 10 + j)}-${String(1200 + i * 37 + j * 11)}`,
    cotaMes: 18,
  })),
);
export const acsById = (id: string) => ACS_LIST.find((a) => a.id === id) ?? ACS_LIST[0];

export const LOCAIS_ESPECIALIZADOS: Local[] = [
  {
    id: "policlinica",
    nome: "Policlínica Municipal",
    tipo: "policlinica",
    endereco: "Centro",
    cidade: "Diamantina",
  },
  {
    id: "cisaje",
    nome: "CISAJE · consórcio regional de saúde",
    tipo: "consorcio",
    endereco: "Centro",
    cidade: "Diamantina",
  },
  {
    id: "hnss",
    nome: "Hospital Nossa Senhora da Saúde",
    tipo: "hospital",
    endereco: "Centro",
    cidade: "Diamantina",
  },
  {
    id: "tfd-bh",
    nome: "Hospital de referência (TFD)",
    tipo: "tfd",
    endereco: "Belo Horizonte",
    cidade: "Belo Horizonte",
  },
];

export const SERVICOS: Servico[] = [
  {
    id: "clinico",
    nome: "Médico(a) da família",
    tipo: "consulta",
    especialidade: false,
    agendamentoDireto: true,
  },
  {
    id: "receita",
    nome: "Renovação de receita",
    tipo: "procedimento",
    especialidade: false,
    agendamentoDireto: true,
  },
  {
    id: "odonto",
    nome: "Dentista",
    tipo: "consulta",
    especialidade: false,
    agendamentoDireto: false,
  },
  {
    id: "cardio",
    nome: "Cardiologia",
    tipo: "consulta",
    especialidade: true,
    agendamentoDireto: false,
    localId: "policlinica",
  },
  {
    id: "gineco",
    nome: "Ginecologia",
    tipo: "consulta",
    especialidade: true,
    agendamentoDireto: false,
    localId: "policlinica",
  },
  {
    id: "dermato",
    nome: "Dermatologia",
    tipo: "consulta",
    especialidade: true,
    agendamentoDireto: false,
    localId: "policlinica",
  },
  {
    id: "psiq",
    nome: "Psiquiatria",
    tipo: "consulta",
    especialidade: true,
    agendamentoDireto: false,
    localId: "policlinica",
    sensivel: true,
  },
  {
    id: "endocrino",
    nome: "Endocrinologia",
    tipo: "consulta",
    especialidade: true,
    agendamentoDireto: false,
    localId: "cisaje",
  },
  {
    id: "orto",
    nome: "Ortopedia",
    tipo: "consulta",
    especialidade: true,
    agendamentoDireto: false,
    localId: "cisaje",
  },
  {
    id: "oftalmo",
    nome: "Oftalmologia",
    tipo: "consulta",
    especialidade: true,
    agendamentoDireto: false,
    localId: "cisaje",
  },
  {
    id: "neuro",
    nome: "Neurologia",
    tipo: "consulta",
    especialidade: true,
    agendamentoDireto: false,
    localId: "tfd-bh",
  },
  {
    id: "usg",
    nome: "Ultrassonografia",
    tipo: "exame",
    especialidade: true,
    agendamentoDireto: false,
    localId: "cisaje",
  },
  {
    id: "sangue",
    nome: "Exames de sangue",
    tipo: "exame",
    especialidade: false,
    agendamentoDireto: false,
  },
];

export const SERVICO_AGENDAMENTO_DIRETO = "clinico";
export const SERVICOS_ENCAMINHAMENTO = SERVICOS.filter((s) => s.especialidade);

export const ubsById = (id: string) => UBS_LIST.find((u) => u.id === id) ?? UBS_LIST[0];
export const servicoById = (id: string) => SERVICOS.find((s) => s.id === id) ?? SERVICOS[0];
export const localById = (id: string) => LOCAIS_ESPECIALIZADOS.find((l) => l.id === id);

/** Posto ou local especializado, com nome e endereço para mostrar ao paciente. */
export function lugarById(id: string): { nome: string; endereco: string; tfd: boolean } {
  const l = localById(id);
  if (l) return { nome: l.nome, endereco: `${l.endereco} · ${l.cidade}`, tfd: l.tipo === "tfd" };
  const u = ubsById(id);
  return { nome: u.nome, endereco: `${u.bairro} · Diamantina`, tfd: false };
}
/** Onde o serviço é atendido: no local especializado ou no próprio posto do paciente. */
export const lugarDoServico = (servicoId: string, ubsOrigemId: string) =>
  servicoById(servicoId).localId ?? ubsOrigemId;

/** Nome do serviço para quem não é o paciente (familiar, ACS): esconde especialidade sensível (G3). */
export const nomeServicoPublico = (servicoId: string) =>
  servicoById(servicoId).sensivel ? "Consulta especializada" : servicoById(servicoId).nome;

/**
 * UBS de Referência: definida automaticamente pelo endereço/CEP do paciente.
 * Regra do SUS: cada pessoa é vinculada à unidade da sua área de abrangência.
 */
export const ubsDeReferencia = (p: Pick<Paciente, "cep" | "bairro">): UBS => {
  const cep = (p.cep ?? "").replace(/\D/g, "");
  const porCep = UBS_LIST.find((u) => u.ceps.some((prefixo) => cep.startsWith(prefixo)));
  if (porCep) return porCep;
  return UBS_LIST.find((u) => u.bairros.includes(p.bairro)) ?? UBS_LIST[0];
};

/* ------------------------------------------------------------------ */
/* Tipos de atendimento e agenda semanal da ESF (C3)                   */
/* ------------------------------------------------------------------ */

export const TIPOS_ATENDIMENTO: Record<
  TipoAtendimento,
  { nome: string; exemplo: string; dias: string; diasSemana: number[]; horas: string[] }
> = {
  agudo: {
    nome: "Problema que começou agora",
    exemplo: "febre, dor de garganta, ardência ao urinar",
    dias: "Acolhimento: seg a sex, 7h às 8h, sem marcar",
    diasSemana: [1, 2, 3, 4, 5],
    horas: ["07:00"],
  },
  cronico: {
    nome: "Pressão alta, diabetes ou doença antiga",
    exemplo: "acompanhamento, exames de rotina",
    dias: "Segunda a quarta",
    diasSemana: [1, 2, 3],
    horas: ["08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "14:00", "14:30", "15:00"],
  },
  prenatal: {
    nome: "Pré-natal (gestante)",
    exemplo: "consultas da gravidez",
    dias: "Terça à tarde",
    diasSemana: [2],
    horas: ["14:00", "14:40", "15:20", "16:00"],
  },
  puericultura: {
    nome: "Consulta da criança",
    exemplo: "crescimento, vacinas, rotina do bebê",
    dias: "Terça à tarde",
    diasSemana: [2],
    horas: ["14:00", "14:40", "15:20", "16:00"],
  },
  mulher: {
    nome: "Saúde da mulher",
    exemplo: "menopausa, sangramento, preventivo",
    dias: "Segunda a quarta",
    diasSemana: [1, 2, 3],
    horas: ["08:30", "09:30", "10:30", "14:00", "15:00"],
  },
  mental: {
    nome: "Saúde mental",
    exemplo: "ansiedade, tristeza, problemas de sono",
    dias: "Segunda a quarta",
    diasSemana: [1, 2, 3],
    horas: ["09:00", "10:00", "14:30", "15:30"],
  },
  receita: {
    nome: "Renovação de receita",
    exemplo: "remédio de uso contínuo",
    dias: "Sexta (dia administrativo)",
    diasSemana: [5],
    horas: ["08:00"],
  },
  visita: {
    nome: "Visita em casa",
    exemplo: "pessoa acamada ou que não consegue ir ao posto",
    dias: "Quarta à tarde",
    diasSemana: [3],
    horas: ["14:00", "15:00"],
  },
  rural: {
    nome: "Atendimento na zona rural",
    exemplo: "quem mora em Batatal",
    dias: "Quinta, de 15 em 15 dias",
    diasSemana: [4],
    horas: ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00"],
  },
  geral: {
    nome: "Outro motivo",
    exemplo: "consulta geral, resultado de exame",
    dias: "Quinta",
    diasSemana: [4],
    horas: ["08:30", "09:30", "10:30", "14:00", "15:00", "16:00"],
  },
};
/** Tipos que o paciente pode pedir pelo app (o agudo vai para o acolhimento). */
export const TIPOS_PEDIDO: TipoAtendimento[] = [
  "cronico",
  "prenatal",
  "puericultura",
  "mulher",
  "mental",
  "geral",
  "visita",
  "rural",
];

export const AGENDA_SEMANAL: { dia: string; manha: string; tarde: string }[] = [
  {
    dia: "Segunda",
    manha: "Acolhimento 7h–8h · doenças crônicas",
    tarde: "Doenças crônicas, saúde da mulher",
  },
  {
    dia: "Terça",
    manha: "Acolhimento 7h–8h · doenças crônicas",
    tarde: "Consulta da criança e pré-natal",
  },
  {
    dia: "Quarta",
    manha: "Acolhimento 7h–8h · saúde mental",
    tarde: "Visitas em casa · lavagem de ouvido",
  },
  { dia: "Quinta", manha: "Acolhimento 7h–8h · zona rural (quinzenal)", tarde: "Consultas gerais" },
  { dia: "Sexta", manha: "Acolhimento 7h–8h", tarde: "Receitas e tarefas administrativas" },
];

/** Próximos dias da semana em que o tipo de atendimento acontece. */
export function proximosDias(tipo: TipoAtendimento, n = 4, desde = new Date()): string[] {
  const out: string[] = [];
  let d = addDays(desde, 1);
  while (out.length < n) {
    if (TIPOS_ATENDIMENTO[tipo].diasSemana.includes(d.getDay())) out.push(dia(d));
    d = addDays(d, 1);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Triagem simples (C2) — orientação, não diagnóstico                  */
/* ------------------------------------------------------------------ */

export const SINAIS_EMERGENCIA = [
  "Falta de ar forte",
  "Dor forte no peito",
  "Desmaio ou confusão",
  "Sangramento forte",
  "Fraqueza ou boca torta de repente",
  "Bebê com menos de 3 meses com febre",
];
export const SINTOMAS_AGUDOS = [
  "Febre",
  "Dor de garganta",
  "Ardência ao urinar",
  "Tosse",
  "Diarreia ou vômito",
  "Dor forte (cabeça, barriga, costas)",
];

export type DestinoTriagem = "emergencia" | "acolhimento" | "pedido";
export function triar(a: {
  sinaisAlerta: string[];
  sintomasAgudos: string[];
  dias?: number;
  tipo: TipoAtendimento;
  paciente: Pick<Paciente, "idade" | "grupos">;
}): { destino: DestinoTriagem; prioridade: Prioridade } {
  if (a.sinaisAlerta.length) return { destino: "emergencia", prioridade: "vermelho" };
  if (a.sintomasAgudos.length && (a.dias ?? 0) <= 7)
    return { destino: "acolhimento", prioridade: "amarelo" };
  const g = a.paciente.grupos;
  if (
    g.includes("gestante") ||
    g.includes("crianca") ||
    g.includes("acamado") ||
    a.paciente.idade >= 60 ||
    a.tipo === "mental"
  )
    return { destino: "pedido", prioridade: "amarelo" };
  if (a.tipo === "geral") return { destino: "pedido", prioridade: "azul" };
  return { destino: "pedido", prioridade: "verde" };
}

/* ------------------------------------------------------------------ */
/* Cuidado programado (E1/E2) — regras de exemplo, a equipe define     */
/* ------------------------------------------------------------------ */

export const GRUPO_LABEL: Record<Grupo, string> = {
  gestante: "Gestante",
  crianca: "Criança",
  idoso: "Idoso",
  hipertenso: "Pressão alta",
  diabetico: "Diabetes",
  acamado: "Acamado",
};

export interface CuidadoPendente {
  grupo: Grupo;
  titulo: string;
  texto: string;
  tipo: TipoAtendimento;
}

export function cuidadoPendente(
  p: Paciente,
  encs: Encaminhamento[],
  now = new Date(),
): CuidadoPendente | null {
  const temConsultaAberta = encs.some(
    (e) => e.pacienteId === p.id && e.categoria === "consulta_ubs" && emAberto(e),
  );
  if (temConsultaAberta) return null;
  const dias = p.ultimaConsulta ? differenceInCalendarDays(now, new Date(p.ultimaConsulta)) : 999;
  if (p.grupos.includes("gestante") && p.igSemanas) {
    const intervalo = p.igSemanas <= 28 ? 30 : p.igSemanas <= 36 ? 15 : 7;
    if (dias >= intervalo)
      return {
        grupo: "gestante",
        tipo: "prenatal",
        titulo: "Hora da consulta de pré-natal",
        texto: `Com ${p.igSemanas} semanas de gravidez, a consulta é a cada ${intervalo} dias. A última foi há ${dias} dias.`,
      };
  }
  if (p.grupos.includes("crianca")) {
    if (p.vacinaAtrasada)
      return {
        grupo: "crianca",
        tipo: "puericultura",
        titulo: "Vacina atrasada",
        texto: "Há uma vacina do calendário atrasada. Leve a caderneta ao posto.",
      };
    const m = p.idadeMeses ?? 24;
    const intervalo = m <= 6 ? 30 : m <= 12 ? 60 : 180;
    if (dias >= intervalo)
      return {
        grupo: "crianca",
        tipo: "puericultura",
        titulo: "Hora da consulta da criança",
        texto: `A última consulta de rotina foi há ${dias} dias.`,
      };
  }
  const cronico = p.grupos.find((g) => g === "hipertenso" || g === "diabetico" || g === "idoso");
  if (cronico && dias >= 180)
    return {
      grupo: cronico,
      tipo: "cronico",
      titulo: "Hora de fazer o acompanhamento",
      texto: `Faz ${Math.floor(dias / 30)} meses desde a sua última consulta no posto.`,
    };
  return null;
}

/* ------------------------------------------------------------------ */
/* Integrações (G1)                                                    */
/* ------------------------------------------------------------------ */

export const INTEGRACOES: {
  id: string;
  nome: string;
  onde: string;
  le: string;
  devolve: string;
}[] = [
  {
    id: "viver",
    nome: "Viver (prontuário da prefeitura)",
    onde: "Diamantina",
    le: "Pedidos, encaminhamentos e evoluções",
    devolve: "Confirmações, faltas e retornos",
  },
  {
    id: "pec",
    nome: "PEC e-SUS APS",
    onde: "Postos de saúde",
    le: "Agenda do posto e cadastros",
    devolve: "Presença e faltas",
  },
  {
    id: "territorio",
    nome: "e-SUS Território (tablet do ACS)",
    onde: "Agentes de saúde",
    le: "Famílias e microáreas",
    devolve: "Pedidos feitos pelo ACS e visitas",
  },
  {
    id: "regulacao",
    nome: "e-SUS Regulação / SISREG",
    onde: "Secretaria de Saúde",
    le: "Etapas, prioridade e agendamentos",
    devolve: "Confirmação de presença",
  },
  {
    id: "site",
    nome: "Fila no site da prefeitura",
    onde: "Diamantina",
    le: "Posição oficial na fila",
    devolve: "Nada (só leitura)",
  },
  {
    id: "telessaude",
    nome: "Teleconsultoria (Telessaúde)",
    onde: "Médicos do posto",
    le: "Situação da teleconsultoria",
    devolve: "Nada (só leitura)",
  },
  {
    id: "privado",
    nome: "Sistemas de empresas (ex.: EM Infotec)",
    onde: "Outros municípios",
    le: "Por exportação de dados ou API",
    devolve: "Conforme o contrato",
  },
  {
    id: "whatsapp",
    nome: "WhatsApp Business",
    onde: "Pacientes",
    le: "Respostas dos pacientes",
    devolve: "Avisos e lembretes",
  },
  {
    id: "sms",
    nome: "SMS",
    onde: "Pacientes sem WhatsApp",
    le: "Respostas por número",
    devolve: "Avisos e lembretes",
  },
  {
    id: "ligacao",
    nome: "Ligação automática (URA)",
    onde: "Pacientes que não leem",
    le: "Tecla apertada",
    devolve: "Lembrete falado",
  },
];

/* ------------------------------------------------------------------ */
/* Geração dos dados de demonstração                                   */
/* ------------------------------------------------------------------ */

const PROFISSIONAIS = [
  "Dra. Helena Costa",
  "Dr. Marcos Pereira",
  "Dra. Luiza Fernandes",
  "Dr. Rafael Nunes",
  "Dra. Beatriz Lima",
  "Dr. Tiago Moreira",
];

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NOMES = [
  "José",
  "Ana",
  "João",
  "Francisca",
  "Antônio",
  "Luzia",
  "Sebastião",
  "Rosa",
  "Geraldo",
  "Terezinha",
  "Paulo",
  "Joana",
  "Raimundo",
  "Lúcia",
  "Pedro",
  "Marta",
  "Benedito",
  "Helena",
  "Lucas",
  "Vitória",
  "Rafael",
  "Juliana",
  "Marcos",
  "Patrícia",
  "Edson",
  "Cláudia",
  "Wellington",
  "Sônia",
  "Diego",
  "Aline",
  "Rogério",
  "Fernanda",
  "Gabriel",
  "Regina",
  "Matheus",
  "Simone",
  "Vinícius",
];
const NOMES_CRIANCA = ["Enzo", "Alice", "Miguel", "Helena", "Davi", "Laura"];
const SOBRENOMES = [
  "Souza",
  "Ferreira",
  "Rodrigues",
  "Pereira",
  "Costa",
  "Gomes",
  "Martins",
  "Ribeiro",
  "Lopes",
  "Mendes",
  "Batista",
  "Moreira",
  "Teixeira",
  "Barbosa",
  "Rocha",
];
const RUAS = [
  "Rua Direita",
  "Rua Macau de Baixo",
  "Rua da Quitanda",
  "Av. da Torre",
  "Rua Senhor do Bonfim",
  "Rua do Rosário",
];
const MOTIVOS_POR_TIPO: Partial<Record<TipoAtendimento, string[]>> = {
  geral: [
    "Dor no joelho há meses",
    "Dor nas costas há meses",
    "Consulta de rotina",
    "Mostrar resultado de exame",
  ],
  mental: [
    "Ansiedade e insônia",
    "Tristeza e desânimo há semanas",
    "Acompanhar o tratamento da depressão",
  ],
  mulher: ["Preventivo", "Planejamento familiar", "Mostrar resultado da mamografia"],
  puericultura: ["Consulta de rotina da criança", "Acompanhar o crescimento"],
};
/** Em NOMES os nomes alternam masculino/feminino; os de criança femininos vêm à parte. */
const FEMININOS = new Set([...NOMES.filter((_, i) => i % 2 === 1), "Alice", "Helena", "Laura"]);

/**
 * Tipo de consulta e motivo que combinam com a pessoa: criança vai para a consulta da
 * criança, "Saúde da mulher" só para mulheres e "doença crônica" só para quem é
 * hipertenso ou diabético. Sempre sorteia duas vezes, para não mudar o resto dos dados.
 */
function consultaPara(
  p: Paciente,
  pick: <T>(a: T[]) => T,
): { tipo: TipoAtendimento; motivo: string } {
  const g = p.grupos;
  const cronicos = [
    ...(g.includes("hipertenso") ? ["Acompanhar a pressão"] : []),
    ...(g.includes("diabetico") ? ["Controle do diabetes"] : []),
  ];
  const opcoes: TipoAtendimento[] = g.includes("crianca")
    ? ["puericultura"]
    : [
        "geral",
        "geral",
        "mental",
        ...(cronicos.length ? (["cronico", "cronico"] as const) : []),
        ...(FEMININOS.has(p.nome.split(" ")[0]) ? (["mulher"] as const) : []),
      ];
  const tipo = pick(opcoes);
  const motivo = pick(tipo === "cronico" ? cronicos : MOTIVOS_POR_TIPO[tipo]!);
  return { tipo, motivo };
}
const CONDUTAS = [
  "Ajustada a medicação. Retorno ao especialista em 3 meses; seguir acompanhamento no posto.",
  "Alta do especialista. Manter tratamento e acompanhamento no posto.",
  "Pedido de exame complementar. Paciente volta à fila do exame.",
  "Cirurgia indicada; paciente entrou na fila cirúrgica.",
];

export const iso = (d: Date) => d.toISOString();
export const dia = (d: Date) => format(d, "yyyy-MM-dd");

/** Dados de antes da implantação, mostrados no painel separados do que acontece na demo (H4). */
export const HISTORICO = {
  filaAntes: 1100,
  reaproveitadasAntes: 96,
};

export interface DadosDemo {
  pacientes: Paciente[];
  encaminhamentos: Encaminhamento[];
  ofertas: Oferta[];
  notificacoes: Notificacao[];
  alertas: Alerta[];
  atividades: Atividade[];
  auditoria: RegistroAuditoria[];
  acessos: Acesso[];
}

export function diasNaEtapa(e: Encaminhamento, now = new Date()) {
  const last = e.historico[e.historico.length - 1];
  return Math.max(0, Math.floor((now.getTime() - new Date(last.data).getTime()) / 86400000));
}
export function calcPrazoExcedido(e: Encaminhamento, now = new Date()) {
  if (e.cancelado || e.etapaAtual === "agendado" || e.etapaAtual === "retorno_ubs") return false;
  if (e.etapaAtual === "realizado" && e.categoria !== "encaminhamento") return false;
  if (e.etapaAtual === "aguardando_tfd") return false;
  return diasNaEtapa(e, now) > PRAZO_ETAPA[e.etapaAtual];
}

function responsavel(
  etapa: Etapa,
  e: Pick<Encaminhamento, "categoria" | "ubsOrigemId" | "servicoId" | "origem" | "acsId">,
  r: () => number,
) {
  const prof = PROFISSIONAIS[Math.floor(r() * PROFISSIONAIS.length)];
  const ubs = ubsById(e.ubsOrigemId).nome;
  const acs = e.acsId ? acsById(e.acsId).nome.split(" ")[0] : "ACS";
  if (e.categoria === "consulta_ubs" || e.categoria === "receita") {
    if (etapa === "solicitado")
      return e.origem === "acs"
        ? `Pedido feito pelo agente de saúde ${acs}`
        : e.origem === "ubs"
          ? `${ubs} — Recepção`
          : "Pedido pelo paciente (app/WhatsApp)";
    if (etapa === "em_analise") return `${ubs} — equipe e ACS ${acs}`;
    if (etapa === "agendado") return `Encaixado por ${acs} (agente de saúde)`;
    return `Atendido por ${prof}`;
  }
  const local = lugarById(lugarDoServico(e.servicoId, e.ubsOrigemId)).nome;
  switch (etapa) {
    case "solicitado":
      return `${ubs} — ${prof}`;
    case "teleconsultoria":
      return "Teleconsultoria — especialista a distância";
    case "em_analise":
    case "autorizado":
    case "devolvido":
      return "Regulação — Secretaria de Saúde";
    case "agendado":
      return "Central de Agendamento";
    case "aguardando_tfd":
      return "Setor de TFD — Secretaria de Saúde";
    case "realizado":
      return `Atendido em ${local}`;
    case "aguardando_exame":
      return `${local} — especialista`;
    case "retorno_ubs":
      return `Retorno enviado por ${local}`;
  }
}

function caminho(e: Encaminhamento, comTele: boolean): Etapa[] {
  const atual = e.etapaAtual;
  if (atual === "teleconsultoria") return ["solicitado", "teleconsultoria"];
  if (atual === "devolvido") return ["solicitado", "em_analise", "devolvido"];
  if (atual === "aguardando_exame")
    return ["solicitado", "em_analise", "autorizado", "agendado", "realizado", "aguardando_exame"];
  const f = fluxo(e);
  const path = f.slice(0, f.indexOf(atual) + 1);
  if (comTele && path.length > 1 && e.categoria === "encaminhamento")
    path.splice(1, 0, "teleconsultoria");
  return path;
}

export function gerarDados(): DadosDemo {
  const r = rng(42);
  const now = new Date();
  const pick = <T>(a: T[]) => a[Math.floor(r() * a.length)];
  const hAgo = (h: number) => iso(new Date(now.getTime() - h * 3600000));

  const pacientes: Paciente[] = [
    {
      id: "p1",
      nome: "Maria das Graças Silva",
      idade: 53,
      cns: "700 0012 3456 7801",
      telefone: "(38) 99812-3401",
      bairro: "Centro",
      cep: "39300-120",
      endereco: "Rua da Quitanda, 128 — Centro",
      canal: "whatsapp",
      acsId: "acs-centro-1",
      grupos: ["hipertenso"],
      ultimaConsulta: iso(subDays(now, 75)),
      faltas: 0,
      medicamentos: ["Losartana 50 mg", "Hidroclorotiazida 25 mg"],
    },
    {
      id: "p2",
      nome: "Carlos Almeida",
      idade: 41,
      cns: "700 0098 7654 3202",
      telefone: "(38) 99745-1102",
      bairro: "Bom Jesus",
      cep: "39301-080",
      endereco: "Av. Bernardo de Abranches, 450 — Bom Jesus",
      canal: "whatsapp",
      cuidadorDeIds: ["p3"],
      acsId: "acs-bomjesus-1",
      grupos: [],
      ultimaConsulta: iso(subDays(now, 300)),
      faltas: 0,
    },
    {
      id: "p3",
      nome: "Aparecida Almeida",
      idade: 78,
      cns: "700 0055 1122 3303",
      telefone: "(38) 99745-1102",
      bairro: "Bom Jesus",
      cep: "39301-080",
      endereco: "Av. Bernardo de Abranches, 450 — Bom Jesus",
      canal: "whatsapp",
      parentesco: "Mãe",
      acsId: "acs-bomjesus-1",
      grupos: ["idoso", "hipertenso"],
      ultimaConsulta: iso(subDays(now, 210)),
      faltas: 0,
      medicamentos: ["Anlodipino 5 mg"],
    },
    {
      id: "p4",
      nome: "Juliana Souza Rocha",
      idade: 27,
      cns: "700 0077 4455 6604",
      telefone: "(38) 99731-5504",
      bairro: "Centro",
      cep: "39300-310",
      endereco: "Rua Direita, 77 — Centro",
      canal: "whatsapp",
      acsId: "acs-centro-1",
      grupos: ["gestante"],
      igSemanas: 31,
      ultimaConsulta: iso(subDays(now, 19)),
      faltas: 0,
      cuidadorDeIds: ["p5"],
    },
    {
      id: "p5",
      nome: "Enzo Souza Rocha",
      idade: 1,
      idadeMeses: 20,
      cns: "700 0077 4455 6605",
      telefone: "(38) 99731-5504",
      bairro: "Centro",
      cep: "39300-310",
      endereco: "Rua Direita, 77 — Centro",
      canal: "whatsapp",
      parentesco: "Filho",
      acsId: "acs-centro-1",
      grupos: ["crianca"],
      vacinaAtrasada: true,
      ultimaConsulta: iso(subDays(now, 120)),
      faltas: 0,
    },
    {
      id: "p6",
      nome: "Sebastião Ramos Teixeira",
      idade: 81,
      cns: "700 0033 9911 2206",
      telefone: "(38) 3531-7706",
      bairro: "Centro",
      cep: "39300-455",
      endereco: "Rua do Rosário, 12 — Centro",
      canal: "ligacao",
      acsId: "acs-centro-1",
      grupos: ["idoso", "acamado", "diabetico"],
      ultimaConsulta: iso(subDays(now, 240)),
      faltas: 0,
      semCelular: true,
      medicamentos: ["Metformina 850 mg"],
    },
  ];

  const cepDaUbs = (ubsId: string) =>
    `${UBS_LIST.find((u) => u.id === ubsId)?.ceps[0] ?? "39300"}-${String(100 + Math.floor(r() * 899))}`;
  for (let i = 7; i <= 48; i++) {
    const ubs = i <= 16 ? UBS_LIST[0] : pick(UBS_LIST);
    const crianca = i % 9 === 0;
    const idade = crianca ? Math.floor(r() * 4) : 18 + Math.floor(r() * 70);
    const gestante = !crianca && idade < 40 && i % 5 === 0;
    const grupos: Grupo[] = [];
    if (crianca) grupos.push("crianca");
    if (gestante) grupos.push("gestante");
    if (idade >= 60) grupos.push("idoso");
    if (idade >= 45 && r() < 0.5) grupos.push("hipertenso");
    if (idade >= 45 && r() < 0.25) grupos.push("diabetico");
    const micro = 1 + Math.floor(r() * 5);
    pacientes.push({
      id: `p${i}`,
      nome: `${crianca ? NOMES_CRIANCA[i % NOMES_CRIANCA.length] : NOMES[(i * 7) % NOMES.length]} ${pick(SOBRENOMES)} ${pick(SOBRENOMES)}`,
      idade,
      idadeMeses: crianca ? idade * 12 + Math.floor(r() * 11) + 1 : undefined,
      cns: `700 00${String(10 + i).padStart(2, "0")} ${Math.floor(1000 + r() * 8999)} ${Math.floor(1000 + r() * 8999)}`,
      telefone: `(38) 99${Math.floor(100 + r() * 899)}-${Math.floor(1000 + r() * 8999)}`,
      bairro: ubs.bairro,
      cep: cepDaUbs(ubs.id),
      endereco: `${pick(RUAS)}, ${20 + Math.floor(r() * 900)} — ${ubs.bairro}`,
      canal: r() > 0.25 ? "whatsapp" : r() > 0.5 ? "sms" : "ligacao",
      acsId: `acs-${ubs.id}-${micro}`,
      grupos,
      igSemanas: gestante ? 12 + Math.floor(r() * 26) : undefined,
      vacinaAtrasada: crianca ? r() < 0.4 : undefined,
      ultimaConsulta: iso(subDays(now, 10 + Math.floor(r() * 300))),
      faltas: r() < 0.12 ? 2 + Math.floor(r() * 2) : r() < 0.2 ? 1 : 0,
      medicamentos: grupos.includes("hipertenso") ? ["Losartana 50 mg"] : undefined,
    });
  }
  const pac = (id: string) => pacientes.find((p) => p.id === id)!;

  const encs: Encaminhamento[] = [];
  let seq = 4700;
  const mk = (
    p: Partial<Encaminhamento> & {
      pacienteId: string;
      servicoId: string;
      etapaAtual: Etapa;
      criado: Date;
      spans?: number[];
      comTele?: boolean;
    },
  ) => {
    const pa = pac(p.pacienteId);
    const ubsId = ubsDeReferencia(pa).id;
    const categoria: Categoria =
      p.categoria ??
      (p.servicoId === "clinico"
        ? "consulta_ubs"
        : p.servicoId === "receita"
          ? "receita"
          : "encaminhamento");
    const e: Encaminhamento = {
      id: p.id ?? `e${encs.length + 1}`,
      protocolo: `FZ-2026-00${seq++}`,
      pacienteId: p.pacienteId,
      servicoId: p.servicoId,
      categoria,
      tipoAtendimento: p.tipoAtendimento,
      ubsOrigemId: ubsId,
      acsId: pa.acsId,
      origem: p.origem ?? (categoria === "encaminhamento" ? "ubs" : "paciente"),
      etapaAtual: p.etapaAtual,
      prioridade:
        p.prioridade ??
        pick<Prioridade>(["vermelho", "amarelo", "amarelo", "verde", "verde", "verde", "azul"]),
      prioridadeConfirmada: p.prioridadeConfirmada ?? true,
      prioridadeSugerida: p.prioridadeSugerida,
      criadoEm: iso(p.criado),
      historico: [],
      prazoExcedido: false,
      agendamento: p.agendamento,
      observacao: p.observacao,
      motivo: p.motivo,
      triagem: p.triagem,
      desfecho: p.desfecho,
      tfd: p.tfd,
      medicamentos: p.medicamentos,
      sumiuDaOrigem: p.sumiuDaOrigem,
    };
    const path = caminho(e, !!p.comTele);
    const spans = p.spans ?? path.map(() => 1 + Math.floor(r() * 5));
    let d = p.criado;
    e.historico = path.map((et, i) => {
      if (i > 0) d = addDays(d, spans[i - 1] ?? 2);
      if (d > now) d = now;
      return { etapa: et, data: iso(d), responsavel: responsavel(et, e, r) };
    });
    if (e.etapaAtual === "devolvido")
      e.historico[e.historico.length - 1].nota = "Faltou o resultado do último exame no pedido.";
    encs.push(e);
    return e;
  };
  const tfdPara = (data: string): Tfd => ({
    cidade: "Belo Horizonte",
    local: "Hospital de referência (endereço enviado na véspera)",
    embarqueData: data,
    embarqueHora: "04:30",
    pontoEmbarque: "Praça da Rodoviária de Diamantina",
    transporte: "onibus",
    acompanhante: true,
    documentos: ["Cartão do SUS", "Documento com foto", "Encaminhamento", "Exames anteriores"],
  });

  /* --- Maria (p1) --- */
  mk({
    id: "e1",
    pacienteId: "p1",
    servicoId: "cardio",
    etapaAtual: "autorizado",
    criado: subDays(now, 12),
    spans: [6, 4],
    prioridade: "amarelo",
    observacao: "Hipertensão de difícil controle.",
  });
  mk({
    id: "e2",
    pacienteId: "p1",
    servicoId: "usg",
    etapaAtual: "em_analise",
    criado: subDays(now, 4),
    spans: [2],
    prioridade: "verde",
  });
  mk({
    id: "e3",
    pacienteId: "p1",
    servicoId: "clinico",
    tipoAtendimento: "cronico",
    motivo: "Acompanhar a pressão",
    etapaAtual: "agendado",
    criado: subDays(now, 6),
    spans: [1, 2],
    prioridade: "verde",
    agendamento: { data: dia(addDays(now, 1)), hora: "14:00", ubsId: "centro", status: "pendente" },
  });
  mk({
    id: "e4",
    pacienteId: "p1",
    servicoId: "endocrino",
    etapaAtual: "retorno_ubs",
    criado: subDays(now, 70),
    comTele: true,
    spans: [2, 5, 4, 6, 30, 1],
    prioridade: "amarelo",
    observacao: "Sangramento e alteração hormonal.",
    agendamento: {
      data: dia(subDays(now, 3)),
      hora: "09:00",
      ubsId: "cisaje",
      status: "compareceu",
    },
    desfecho: {
      data: iso(subDays(now, 2)),
      compareceu: true,
      conduta: CONDUTAS[0],
      profissional: "Dra. Paula Andrade (Endocrinologia)",
      anexo: "contrarreferencia-endocrino.pdf",
      lidoPelaUbs: false,
    },
  });

  /* --- Aparecida (p3), acompanhada por Carlos --- */
  mk({
    id: "e5",
    pacienteId: "p3",
    servicoId: "oftalmo",
    etapaAtual: "solicitado",
    criado: subDays(now, 9),
    prioridade: "amarelo",
    observacao: "Catarata bilateral, dificuldade visual progressiva.",
  });
  mk({
    id: "e6",
    pacienteId: "p3",
    servicoId: "cardio",
    etapaAtual: "agendado",
    criado: subDays(now, 20),
    spans: [3, 5, 4],
    prioridade: "amarelo",
    agendamento: {
      data: dia(addDays(now, 5)),
      hora: "09:30",
      ubsId: "policlinica",
      status: "confirmada",
    },
  });
  const embarque = dia(addDays(now, 9));
  mk({
    id: "e7",
    pacienteId: "p3",
    servicoId: "neuro",
    etapaAtual: "aguardando_tfd",
    criado: subDays(now, 40),
    spans: [3, 8, 6, 10],
    prioridade: "amarelo",
    agendamento: { data: embarque, hora: "10:00", ubsId: "tfd-bh", status: "confirmada" },
    tfd: tfdPara(embarque),
  });

  /* --- Microárea 1 da UBS Centro (agente Joana) --- */
  mk({
    id: "e8",
    pacienteId: "p4",
    servicoId: "clinico",
    tipoAtendimento: "prenatal",
    motivo: "Consulta de pré-natal",
    etapaAtual: "solicitado",
    criado: subDays(now, 1),
    prioridade: "amarelo",
    prioridadeSugerida: "amarelo",
    prioridadeConfirmada: false,
  });
  mk({
    id: "e9",
    pacienteId: "p6",
    servicoId: "clinico",
    tipoAtendimento: "visita",
    motivo: "Acamado, pés inchados há uma semana",
    origem: "acs",
    etapaAtual: "solicitado",
    criado: subDays(now, 2),
    prioridade: "amarelo",
    prioridadeSugerida: "amarelo",
    prioridadeConfirmada: false,
  });
  mk({
    id: "e10",
    pacienteId: "p6",
    servicoId: "receita",
    categoria: "receita",
    tipoAtendimento: "receita",
    motivo: "Renovar receita de uso contínuo",
    medicamentos: ["Metformina 850 mg"],
    origem: "acs",
    etapaAtual: "solicitado",
    criado: subDays(now, 1),
    prioridade: "azul",
  });

  /* --- Pedidos de consulta aguardando encaixe em vários postos --- */
  for (let i = 0; i < 10; i++) {
    const p = pacientes[7 + Math.floor(r() * 40)];
    const { tipo, motivo } = consultaPara(p, pick);
    const sug = pick<Prioridade>(["verde", "verde", "amarelo", "azul"]);
    mk({
      pacienteId: p.id,
      servicoId: "clinico",
      tipoAtendimento: tipo,
      motivo,
      etapaAtual: "solicitado",
      criado: subDays(now, Math.floor(r() * 6)),
      prioridade: sug,
      prioridadeSugerida: sug,
      prioridadeConfirmada: r() < 0.4,
    });
  }
  /* --- Receitas para o médico avaliar --- */
  for (let i = 0; i < 4; i++) {
    const p = pacientes.filter((x) => x.medicamentos)[i + 1] ?? pacientes[10];
    mk({
      pacienteId: p.id,
      servicoId: "receita",
      categoria: "receita",
      tipoAtendimento: "receita",
      motivo: "Renovar receita de uso contínuo",
      medicamentos: p.medicamentos ?? ["Losartana 50 mg"],
      etapaAtual: i === 3 ? "realizado" : "solicitado",
      criado: subDays(now, 1 + i),
      prioridade: "azul",
    });
  }

  /* --- Agenda de hoje na UBS Centro (A2/A3/C7): passa do limite à tarde --- */
  const horasHoje = [
    "08:30",
    "09:00",
    "09:30",
    "10:00",
    "10:30",
    "11:00",
    "11:30",
    "14:00",
    "14:20",
    "14:40",
    "15:00",
    "15:20",
    "15:40",
    "16:00",
    "16:20",
    "16:40",
  ];
  const doCentro = pacientes.filter(
    (p) => ubsDeReferencia(p).id === "centro" && !["p1", "p4", "p5", "p6"].includes(p.id),
  );
  horasHoje.forEach((hora, i) => {
    const p = doCentro[i % doCentro.length];
    const manha = hora < "12:00";
    const status: StatusConf = manha
      ? i < 3
        ? "compareceu"
        : i < 5
          ? "na_sala"
          : "confirmada"
      : i === 15
        ? "sem_resposta"
        : i % 3 === 0
          ? "pendente"
          : "confirmada";
    const { tipo, motivo } = consultaPara(p, pick);
    mk({
      pacienteId: p.id,
      servicoId: "clinico",
      tipoAtendimento: tipo,
      motivo,
      etapaAtual: status === "compareceu" ? "realizado" : "agendado",
      criado: subDays(now, 20 + i),
      spans: [1, 2, 18],
      prioridade: i === 4 ? "amarelo" : pick<Prioridade>(["verde", "verde", "azul", "amarelo"]),
      agendamento: {
        data: dia(now),
        hora,
        ubsId: "centro",
        status,
        chegadaEm: status === "na_sala" ? hAgo(0.5 + i * 0.1) : undefined,
      },
    });
  });

  /* --- Encaminhamentos para especialistas (fila da Secretaria) --- */
  const etapasPeso: Etapa[] = [
    "solicitado",
    "em_analise",
    "em_analise",
    "em_analise",
    "autorizado",
    "autorizado",
    "agendado",
    "agendado",
    "realizado",
    "retorno_ubs",
    "retorno_ubs",
    "teleconsultoria",
    "devolvido",
  ];
  const horas = ["07:30", "08:00", "08:30", "09:00", "09:30", "10:00", "13:30", "14:00", "15:00"];
  const confs: StatusConf[] = ["confirmada", "confirmada", "pendente", "sem_resposta"];
  let ag48 = 0;
  while (encs.filter((e) => e.categoria === "encaminhamento").length < 110) {
    const etapa = pick(etapasPeso);
    const paciente = pacientes[6 + Math.floor(r() * 42)];
    const servico = r() < 0.28 ? "oftalmo" : pick(SERVICOS_ENCAMINHAMENTO).id;
    const idadeDias = 2 + Math.floor(r() * 45);
    const localId = lugarDoServico(servico, ubsDeReferencia(paciente).id);
    let agendamento: Agendamento | undefined;
    let desfecho: Desfecho | undefined;
    let tfd: Tfd | undefined;
    if (etapa === "agendado" || etapa === "realizado" || etapa === "retorno_ubs") {
      const near = etapa === "agendado" && ag48 < 12;
      const offset =
        etapa === "agendado"
          ? near
            ? ag48 % 2
            : 3 + Math.floor(r() * 11)
          : -(2 + Math.floor(r() * 25));
      if (etapa === "agendado") ag48++;
      const data = dia(addDays(now, offset));
      agendamento = {
        data,
        hora: pick(horas),
        ubsId: localId,
        status: etapa === "agendado" ? (near ? pick(confs) : "pendente") : "compareceu",
      };
      if (localId === "tfd-bh") tfd = tfdPara(data);
    }
    if (etapa === "retorno_ubs")
      desfecho = {
        data: iso(subDays(now, Math.floor(r() * 10))),
        compareceu: true,
        conduta: pick(CONDUTAS),
        profissional: pick(PROFISSIONAIS),
        lidoPelaUbs: r() < 0.6,
      };
    mk({
      pacienteId: paciente.id,
      servicoId: servico,
      etapaAtual: etapa,
      criado: subDays(now, idadeDias + (etapa === "realizado" || etapa === "retorno_ubs" ? 30 : 0)),
      comTele: r() < 0.15,
      agendamento,
      desfecho,
      tfd,
      spans:
        etapa === "agendado" || etapa === "realizado" || etapa === "retorno_ubs"
          ? [1, 2, Math.max(1, idadeDias - 5), 3, 20, 2]
          : undefined,
    });
  }
  // Um pedido que "sumiu" do sistema de origem (G2)
  const sumido = encs.find(
    (e) =>
      e.categoria === "encaminhamento" && e.etapaAtual === "em_analise" && e.pacienteId !== "p1",
  );
  if (sumido) sumido.sumiuDaOrigem = true;

  // Pedidos na fila: a última etapa começou há poucos dias, e só parte deles passa do prazo.
  const fixos = new Set(["e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8", "e9", "e10"]);
  for (const e of encs) {
    if (fixos.has(e.id) || !ETAPAS_NA_FILA.includes(e.etapaAtual)) continue;
    const ultima = e.historico[e.historico.length - 1];
    const prazo = PRAZO_ETAPA[e.etapaAtual];
    const atraso = r() < 0.2 ? prazo + 2 + Math.floor(r() * 6) : Math.floor(r() * prazo);
    const d = subDays(now, atraso);
    if (e.historico.length === 1) {
      ultima.data = iso(d);
      e.criadoEm = iso(d);
    } else {
      const anterior = new Date(e.historico[e.historico.length - 2].data);
      ultima.data = iso(d < anterior ? anterior : d);
    }
  }
  // datas futuras no histórico viram "agora"; prazos e posições
  for (const e of encs) {
    for (const h of e.historico) if (new Date(h.data) > now) h.data = iso(now);
    e.prazoExcedido = calcPrazoExcedido(e, now);
  }
  recalcPosicoes(encs);
  for (const e of encs)
    if (e.posicaoFila)
      e.posicaoSemanaPassada = Math.max(1, e.posicaoFila + Math.floor(r() * 6) - 1);

  /* --- Ofertas (vagas) --- */
  const ofertas: Oferta[] = [];
  for (const u of UBS_LIST) {
    for (const s of SERVICOS) {
      if (s.especialidade || s.id === "receita") continue;
      const cota = 10 + Math.floor(r() * 10);
      const ocup = Math.max(0, cota - Math.floor(r() * 2));
      ofertas.push({
        ubsId: u.id,
        servicoId: s.id,
        cotaDia: cota,
        ocupadasHoje: ocup,
        cotaSemana: cota * 5,
        ocupadasSemana: Math.min(cota * 5, ocup * 5 - Math.floor(r() * 3)),
        profissional: pick(PROFISSIONAIS),
        limiteTurno: 6,
      });
    }
    for (const s of SERVICOS_ENCAMINHAMENTO) {
      if (u.id !== "centro") continue;
      const cota = 4 + Math.floor(r() * 4);
      ofertas.push({
        ubsId: s.localId ?? u.id,
        servicoId: s.id,
        cotaDia: cota,
        ocupadasHoje: s.id === "oftalmo" ? cota : cota - 1,
        cotaSemana: cota * 5,
        ocupadasSemana: s.id === "oftalmo" ? cota * 5 : cota * 4,
        profissional: pick(PROFISSIONAIS),
        limiteTurno: 8,
      });
    }
  }

  /* --- Avisos, alertas, atividades, auditoria, acessos --- */
  const notificacoes: Notificacao[] = [
    {
      id: "n1",
      pacienteId: "p1",
      tipo: "autorizado",
      titulo: "Pedido aprovado ✅",
      texto: "Seu pedido de Cardiologia foi aprovado. Agora a Secretaria vai marcar o dia.",
      data: hAgo(5),
      lida: false,
    },
    {
      id: "n2",
      pacienteId: "p1",
      tipo: "confirmacao",
      titulo: "Confirme sua presença",
      texto:
        "Consulta com a médica da família amanhã às 14:00 na UBS Centro. Responda até as 18h de hoje.",
      data: hAgo(2),
      lida: false,
    },
    {
      id: "n3",
      pacienteId: "p1",
      tipo: "retorno",
      titulo: "Resultado da Endocrinologia chegou ao posto",
      texto:
        "O especialista enviou o retorno da sua consulta. A equipe do posto vai acompanhar você.",
      data: hAgo(30),
      lida: true,
    },
    {
      id: "n4",
      pacienteId: "p1",
      tipo: "info",
      titulo: "Pedido em análise",
      texto: "Seu Ultrassom está com a Secretaria de Saúde.",
      data: hAgo(60),
      lida: true,
    },
    {
      id: "n5",
      pacienteId: "p3",
      tipo: "lembrete",
      titulo: "Lembrete de consulta",
      texto: "Cardiologia de Dona Aparecida em 5 dias, 09:30, Policlínica Municipal.",
      data: hAgo(8),
      lida: false,
    },
    {
      id: "n6",
      pacienteId: "p3",
      tipo: "info",
      titulo: "Pedido demorando",
      texto:
        "O pedido de Oftalmologia passou do prazo normal. A agente de saúde e o posto já foram avisados.",
      data: hAgo(20),
      lida: false,
    },
    {
      id: "n7",
      pacienteId: "p3",
      tipo: "agendado",
      titulo: "Viagem marcada (TFD) 🚌",
      texto: `Neurologia em Belo Horizonte. Embarque ${embarque.split("-").reverse().join("/")} às 04:30 na Praça da Rodoviária.`,
      data: hAgo(70),
      lida: true,
    },
    {
      id: "n8",
      pacienteId: "p4",
      tipo: "cuidado",
      titulo: "Hora da consulta de pré-natal",
      texto: "Com 31 semanas, a consulta é a cada 15 dias. Seu pedido já está com a agente Joana.",
      data: hAgo(26),
      lida: false,
    },
  ];
  const alertas: Alerta[] = [
    {
      id: "a1",
      tipo: "parado",
      severidade: "alta",
      titulo: "Oftalmologia parada há 9 dias",
      descricao: "Pedido de Aparecida A. está em 'Pedido feito' acima do prazo de 3 dias.",
      data: hAgo(3),
      resolvido: false,
      encId: "e5",
      nivel: "secretaria",
    },
    {
      id: "a2",
      tipo: "ubs",
      severidade: "media",
      titulo: "UBS Bom Jesus acima do limite",
      descricao: "Pedidos de consulta 40% acima da média dos últimos 30 dias.",
      data: hAgo(6),
      resolvido: false,
      ubsId: "bomjesus",
      nivel: "secretaria",
    },
    {
      id: "a3",
      tipo: "integracao",
      severidade: "baixa",
      titulo: "Atraso na sincronização com o Viver",
      descricao: "Última sincronização levou 4 min (normal: 30 s). Restabelecida automaticamente.",
      data: hAgo(14),
      resolvido: false,
      nivel: "secretaria",
    },
    {
      id: "a4",
      tipo: "ajuda",
      severidade: "media",
      titulo: "Pedido de ajuda de paciente",
      descricao: "José F. pediu ajuda sobre um encaminhamento de Ortopedia.",
      data: hAgo(26),
      resolvido: false,
      nivel: "ubs",
      ubsId: "centro",
    },
    {
      id: "a5",
      tipo: "sobrecarga",
      severidade: "media",
      titulo: "Agenda da tarde acima do limite na UBS Centro",
      descricao: "9 consultas marcadas para um limite de 6 por turno.",
      data: hAgo(1),
      resolvido: false,
      ubsId: "centro",
      nivel: "ubs",
    },
  ];
  if (sumido)
    alertas.push({
      id: "a6",
      tipo: "sumiu",
      severidade: "alta",
      titulo: "Encaminhamento não encontrado no Viver",
      descricao: `O pedido ${sumido.protocolo} (${servicoById(sumido.servicoId).nome}) sumiu do sistema de origem. Última informação: em análise na regulação desde ${format(new Date(sumido.historico.at(-1)!.data), "dd/MM")}.`,
      data: hAgo(4),
      resolvido: false,
      encId: sumido.id,
      nivel: "secretaria",
    });
  const atividades: Atividade[] = [
    {
      id: "t1",
      texto: "Vaga de Ortopedia do CISAJE redistribuída para Rosa M. em 4 min",
      data: hAgo(0.3),
    },
    { id: "t2", texto: "12 pacientes confirmaram presença por WhatsApp", data: hAgo(1) },
    {
      id: "t3",
      texto: "Agente Joana encaixou 3 pedidos de consulta na UBS Centro",
      data: hAgo(2.5),
    },
    { id: "t4", texto: "Regulação aprovou 18 encaminhamentos", data: hAgo(4) },
    { id: "t5", texto: "Sincronização com o Viver concluída", data: hAgo(5) },
  ];
  const auditoria: RegistroAuditoria[] = [
    {
      id: "au1",
      quando: hAgo(28),
      quem: "regulacao.medico",
      acao: "Prioridade de Ortopedia mudou de Verde para Amarelo",
      motivo: "Piora clínica descrita no novo laudo",
    },
    {
      id: "au2",
      quando: hAgo(50),
      quem: "enf.centro",
      acao: "Prioridade sugerida confirmada (Verde)",
      motivo: "Triagem da enfermagem",
    },
    {
      id: "au3",
      quando: hAgo(75),
      quem: "regulacao.adm",
      acao: "Encaixe extra em Cardiologia",
      motivo: "Vaga liberada por cancelamento",
    },
  ];
  const acessos: Acesso[] = [
    { id: "ac1", pacienteId: "p1", quando: hAgo(1), quem: "Você", acao: "Entrou no portal" },
    {
      id: "ac2",
      pacienteId: "p1",
      quando: hAgo(20),
      quem: "Joana (agente de saúde)",
      acao: "Viu a data da sua consulta",
    },
    {
      id: "ac3",
      pacienteId: "p1",
      quando: hAgo(30),
      quem: "Enfermagem — UBS Centro",
      acao: "Leu o retorno da Endocrinologia",
    },
    {
      id: "ac4",
      pacienteId: "p1",
      quando: hAgo(52),
      quem: "Regulação — Secretaria de Saúde",
      acao: "Analisou o pedido de Cardiologia",
    },
    {
      id: "ac5",
      pacienteId: "p3",
      quando: hAgo(3),
      quem: "Carlos (familiar autorizado)",
      acao: "Viu os pedidos",
    },
    {
      id: "ac6",
      pacienteId: "p3",
      quando: hAgo(40),
      quem: "Setor de TFD — Secretaria de Saúde",
      acao: "Marcou a viagem",
    },
  ];

  return {
    pacientes,
    encaminhamentos: encs,
    ofertas,
    notificacoes,
    alertas,
    atividades,
    auditoria,
    acessos,
  };
}

/** Lista de espera de um serviço especializado: ordem por prioridade, depois data do pedido. */
export function filaDeEspera(encs: Encaminhamento[], servicoId: string) {
  return encs
    .filter(
      (e) =>
        e.servicoId === servicoId &&
        e.categoria === "encaminhamento" &&
        !e.cancelado &&
        ETAPAS_NA_FILA.includes(e.etapaAtual),
    )
    .sort(
      (a, b) =>
        PRIORIDADE_PESO[a.prioridade] - PRIORIDADE_PESO[b.prioridade] ||
        a.criadoEm.localeCompare(b.criadoEm),
    );
}

export function recalcPosicoes(encs: Encaminhamento[]) {
  for (const s of SERVICOS_ENCAMINHAMENTO) {
    filaDeEspera(encs, s.id).forEach((e, i) => (e.posicaoFila = i + 1));
  }
  for (const e of encs)
    if (e.categoria !== "encaminhamento" || !ETAPAS_NA_FILA.includes(e.etapaAtual) || e.cancelado)
      e.posicaoFila = undefined;
}

/** Previsão em faixa pelo histórico do serviço (D6). */
export function previsaoDias(servicoId: string, posicao: number): [number, number] {
  const media = ESPERA_ESPECIALIDADE.find((x) => x.id === servicoId)?.dias ?? 20;
  return [Math.round(media * 0.5 + posicao * 0.4), Math.round(media * 1.2 + posicao * 0.9)];
}

/** Indicadores dos grupos prioritários por posto (E2). Regras de exemplo. */
export function indicadoresCuidado(pacientes: Paciente[], encs: Encaminhamento[], ubsId?: string) {
  const lista = ubsId ? pacientes.filter((p) => ubsDeReferencia(p).id === ubsId) : pacientes;
  const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 100);
  const gest = lista.filter((p) => p.grupos.includes("gestante"));
  const cri = lista.filter((p) => p.grupos.includes("crianca"));
  const cron = lista.filter((p) => p.grupos.some((g) => g === "hipertenso" || g === "diabetico"));
  const emDia = (p: Paciente) => !cuidadoPendente(p, encs);
  return {
    gestantes: {
      total: gest.length,
      emDia: gest.filter(emDia).length,
      pct: pct(gest.filter(emDia).length, gest.length),
    },
    criancas: {
      total: cri.length,
      emDia: cri.filter((p) => !p.vacinaAtrasada).length,
      pct: pct(cri.filter((p) => !p.vacinaAtrasada).length, cri.length),
    },
    cronicos: {
      total: cron.length,
      emDia: cron.filter(emDia).length,
      pct: pct(cron.filter(emDia).length, cron.length),
    },
  };
}

// Séries históricas para os gráficos
export const SERIE_FILA = [
  { mes: "Mai", fila: 2140, presencial: 310 },
  { mes: "Jun", fila: 2010, presencial: 290 },
  { mes: "Jul", fila: 1820, presencial: 210 },
  { mes: "Ago", fila: 1610, presencial: 160 },
  { mes: "Set", fila: 1420, presencial: 120 },
  { mes: "Out", fila: 1248, presencial: 90 },
];
export const ESPERA_ESPECIALIDADE = [
  { id: "oftalmo", nome: "Oftalmologia", dias: 41 },
  { id: "neuro", nome: "Neurologia (TFD)", dias: 38 },
  { id: "orto", nome: "Ortopedia", dias: 29 },
  { id: "cardio", nome: "Cardiologia", dias: 24 },
  { id: "endocrino", nome: "Endocrinologia", dias: 22 },
  { id: "usg", nome: "Ultrassom", dias: 19 },
  { id: "psiq", nome: "Psiquiatria", dias: 17 },
  { id: "dermato", nome: "Dermatologia", dias: 15 },
  { id: "gineco", nome: "Ginecologia", dias: 12 },
];
export const SEMANAS = [
  { semana: "S1", compareceram: 412, faltas: 58, reaproveitadas: 18, confirmaram: 61 },
  { semana: "S2", compareceram: 438, faltas: 49, reaproveitadas: 22, confirmaram: 68 },
  { semana: "S3", compareceram: 451, faltas: 41, reaproveitadas: 26, confirmaram: 74 },
  { semana: "S4", compareceram: 470, faltas: 37, reaproveitadas: 30, confirmaram: 79 },
];
export const LOGS_ACESSO = [
  {
    quando: "Hoje 08:12",
    usuario: "recepcao.centro",
    acao: "Consultou encaminhamento FZ-2026-004704",
    ip: "10.0.2.14",
  },
  {
    quando: "Hoje 07:58",
    usuario: "regulacao.adm",
    acao: "Aprovou 6 encaminhamentos",
    ip: "10.0.1.3",
  },
  {
    quando: "Ontem 17:40",
    usuario: "secretaria.saude",
    acao: "Exportou relatório de demanda (anonimizado)",
    ip: "10.0.1.8",
  },
  {
    quando: "Ontem 15:02",
    usuario: "acs.joana",
    acao: "Encaixou pedido de consulta (microárea 1)",
    ip: "10.0.4.22",
  },
  { quando: "Ontem 09:15", usuario: "sistema", acao: "Sincronização com o Viver", ip: "—" },
];
