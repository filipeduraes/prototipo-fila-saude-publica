import { create } from "zustand";
import { useApp, MENU, type WaMsg } from "@/store/app";
import {
  acsById,
  etapaLabel,
  lugarById,
  servicoById,
  ubsDeReferencia,
  emAberto,
  TIPOS_ATENDIMENTO,
  type TipoAtendimento,
} from "@/data/mock";
import { fmtData, primeiroNome } from "@/lib/format";

export const useWaTyping = create<{ typing: boolean }>(() => ({ typing: false }));

const MARIA = "p1";
/** Tipo de consulta à espera do motivo digitado ou falado. */
let aguardandoMotivo: TipoAtendimento | null = null;

type Bot = Omit<WaMsg, "id" | "time">;
const bot = (text: string, options?: Bot["options"]): Bot => ({ from: "bot", text, options });
const voltar = { label: "↩️ Menu", value: "menu" };

const SUGESTOES: Partial<Record<TipoAtendimento, string[]>> = {
  cronico: ["Acompanhar a pressão", "Controle do diabetes"],
  prenatal: ["Consulta de pré-natal"],
  puericultura: ["Consulta de rotina da criança"],
  mulher: ["Preventivo", "Menopausa"],
  mental: ["Ansiedade", "Problemas para dormir"],
  geral: ["Mostrar resultado de exame", "Dor antiga que não passa"],
};

function maria() {
  const s = useApp.getState();
  return s.pacientes.find((p) => p.id === MARIA)!;
}

function enviarPedido(tipo: TipoAtendimento, motivo: string): Bot[] {
  aguardandoMotivo = null;
  const p = maria();
  const acs = acsById(p.acsId);
  const [e] = useApp.getState().pedirConsulta({
    pacienteId: MARIA,
    tipo,
    motivo,
    prioridadeSugerida: tipo === "mental" ? "amarelo" : "verde",
    origem: "paciente",
    triagem: { sintomas: [], sinaisAlerta: [] },
  });
  return [
    bot(
      `✅ Pedido enviado!\n\n📋 Protocolo: *${e.protocolo}*\n🩺 ${TIPOS_ATENDIMENTO[tipo].nome}\n📅 ${TIPOS_ATENDIMENTO[tipo].dias}\n\nSua agente de saúde, *${primeiroNome(acs.nome)}*, vai marcar o dia. Você recebe a data aqui e confirma na véspera.`,
      [voltar],
    ),
  ];
}

function reply(value: string): Bot[] {
  const s = useApp.getState();
  const [cmd, a, ...resto] = value.split(":");
  const b = resto.join(":");
  const p = maria();
  const ubs = ubsDeReferencia(p);
  const acs = acsById(p.acsId);
  switch (cmd) {
    case "menu":
      aguardandoMotivo = null;
      return [bot("Como posso ajudar? Escolha uma opção:", MENU)];

    case "consulta":
      return [
        bot("Do que você precisa?", [
          { label: "🤒 Começou agora (febre, dor…)", value: "agudo" },
          { label: "🩺 Pressão, diabetes", value: "tipo:cronico" },
          { label: "👩 Saúde da mulher", value: "tipo:mulher" },
          { label: "🧠 Saúde mental", value: "tipo:mental" },
          { label: "📋 Outro motivo", value: "tipo:geral" },
          voltar,
        ]),
      ];

    case "agudo":
      return [
        bot(
          "Está sentindo *falta de ar forte, dor forte no peito, desmaio ou sangramento forte*?",
          [
            { label: "🚨 Sim", value: "emerg" },
            { label: "Não", value: "acolh" },
          ],
        ),
      ];

    case "emerg":
      aguardandoMotivo = null;
      return [
        bot(
          "🚨 *Procure atendimento agora.*\n\nLigue *192* (SAMU) ou vá à UPA. Não espere consulta.",
          [voltar],
        ),
      ];

    case "acolh":
      return [
        bot(
          `Casos que começaram há poucos dias são atendidos no *acolhimento* da ${ubs.nome}:\n\n🕖 ${ubs.acolhimento}, sem marcar.\n\nFora desse horário a equipe pode não conseguir atender.`,
          [{ label: "Não consigo nesse horário", value: "tipo:geral" }, voltar],
        ),
      ];

    case "tipo":
      return [
        bot(
          "Antes: está sentindo *falta de ar forte, dor forte no peito, desmaio ou sangramento forte* agora?",
          [
            { label: "🚨 Sim", value: "emerg" },
            { label: "Não", value: `motivo:${a}` },
          ],
        ),
      ];

    case "motivo": {
      aguardandoMotivo = a as TipoAtendimento;
      const sug = SUGESTOES[a as TipoAtendimento] ?? SUGESTOES.geral!;
      return [
        bot("Conte em uma frase o motivo. Pode escrever ou *mandar um áudio* 🎤.", [
          ...sug.map((m) => ({ label: m, value: `enviar:${a}:${m}` })),
          voltar,
        ]),
      ];
    }

    case "enviar":
      return enviarPedido(a as TipoAtendimento, b);

    case "pedido": {
      const encs = s.encaminhamentos.filter((e) => e.pacienteId === MARIA && emAberto(e));
      const linhas = encs.map((e) => {
        const nome =
          e.categoria === "consulta_ubs"
            ? TIPOS_ATENDIMENTO[e.tipoAtendimento ?? "geral"].nome
            : e.categoria === "receita"
              ? "Receita"
              : servicoById(e.servicoId).nome;
        const extra =
          e.etapaAtual === "agendado" && e.agendamento
            ? ` → ${fmtData(e.agendamento.data)} às ${e.agendamento.hora}, ${lugarById(e.agendamento.ubsId).nome}`
            : e.posicaoFila
              ? ` → posição ${e.posicaoFila}ª (casos graves passam na frente)`
              : e.etapaAtual === "solicitado" && e.categoria === "consulta_ubs"
                ? ` → ${primeiroNome(acs.nome)} vai marcar o dia`
                : "";
        return `📋 *${nome}* — ${etapaLabel(e, e.etapaAtual)}${extra}`;
      });
      return [
        bot(
          linhas.length
            ? `Seus pedidos:\n\n${linhas.join("\n\n")}`
            : "Você não tem pedidos em aberto.",
          [voltar],
        ),
      ];
    }

    case "presenca": {
      const e = s.encaminhamentos.find(
        (x) =>
          x.pacienteId === MARIA &&
          x.etapaAtual === "agendado" &&
          x.agendamento &&
          ["pendente", "confirmada", "sem_resposta"].includes(x.agendamento.status),
      );
      if (!e) return [bot("Você não tem consultas para confirmar agora. 🙂", [voltar])];
      const ag = e.agendamento!;
      const nome =
        e.categoria === "consulta_ubs" ? "consulta no posto" : servicoById(e.servicoId).nome;
      return [
        bot(
          `⏰ Lembrete: sua *${nome}* é ${fmtData(ag.data)}, às ${ag.hora}, ${lugarById(ag.ubsId).nome}.\n\nVocê vai? Responda até as 18h.`,
          [
            { label: "👍 Sim, vou", value: `sim:${e.id}` },
            { label: "❌ Não posso ir", value: `nao:${e.id}` },
            { label: "🙂 Não preciso mais", value: `naopreciso:${e.id}` },
          ],
        ),
      ];
    }
    case "sim":
      s.confirmarPresenca(a);
      return [
        bot(
          "Ótimo! ✅ Presença confirmada. Chegue 15 min antes; chegar mais cedo não adianta a sua vez. Leve o Cartão do SUS.",
          [voltar],
        ),
      ];
    case "nao":
      s.liberarVaga(a);
      return [
        bot(
          `Tudo bem! 💚 Liberamos sua vaga para outra pessoa. ${primeiroNome(acs.nome)}, sua agente de saúde, pode marcar outro dia.`,
          [{ label: "🔁 Pedir outro dia", value: "consulta" }, voltar],
        ),
      ];
    case "naopreciso":
      s.naoPrecisoMais(a);
      return [
        bot(
          "Que bom que melhorou! 💚 A vaga foi para quem está esperando. Se precisar, é só pedir de novo.",
          [voltar],
        ),
      ];

    case "receita": {
      const meds = p.medicamentos ?? [];
      return [
        bot("Qual remédio de uso contínuo você quer renovar?", [
          ...meds.map((m, i) => ({ label: `💊 ${m}`, value: `rec:${i}` })),
          ...(meds.length > 1 ? [{ label: "💊 Todos", value: "rec:all" }] : []),
          voltar,
        ]),
      ];
    }
    case "rec": {
      const meds = p.medicamentos ?? [];
      const lista = a === "all" ? meds : [meds[Number(a)]].filter(Boolean);
      const e = s.pedirReceita({ pacienteId: MARIA, medicamentos: lista, origem: "paciente" });
      return [
        bot(
          `💊 Pedido de receita enviado!\n\n📋 Protocolo: *${e.protocolo}*\n${lista.join(", ")}\n\nO médico avalia e a receita costuma ficar pronta na *sexta*. Retire na ${ubs.nome} ou com ${primeiroNome(acs.nome)}.`,
          [voltar],
        ),
      ];
    }

    case "ondeir":
      return [
        bot(
          `🧭 *Onde devo ir?*\n\n🚨 *Emergência* (falta de ar forte, dor no peito, desmaio): ligue 192 ou vá à UPA.\n\n🤒 *Começou há poucos dias* (febre, dor de garganta): acolhimento na ${ubs.nome}, ${ubs.acolhimento.toLowerCase()}, sem marcar.\n\n🩺 *Acompanhamento ou problema antigo*: peça consulta.\n\n💊 *Receita ou papelada*: peça a renovação de receita.`,
          [
            { label: "1️⃣ Pedir consulta", value: "consulta" },
            { label: "4️⃣ Renovar receita", value: "receita" },
            voltar,
          ],
        ),
      ];

    case "acs":
      return [
        bot(
          `👩🏽‍⚕️ Sua agente de saúde é *${acs.nome}* (microárea ${acs.microarea}).\n📞 ${acs.telefone}\n\nEla responde em horário de trabalho, de segunda a sexta. Para casos agudos, vá ao acolhimento (${ubs.acolhimento.toLowerCase()}).`,
          [voltar],
        ),
      ];

    case "quero": {
      const e = s.encaminhamentos.find(
        (x) =>
          x.pacienteId === MARIA &&
          x.categoria === "encaminhamento" &&
          ["em_analise", "solicitado", "autorizado"].includes(x.etapaAtual),
      );
      if (!e)
        return [
          bot("No momento não há nenhuma vaga para você. Avisaremos assim que abrir. 🙂", [voltar]),
        ];
      const ag = s.aceitarOferta(e.id).agendamento!;
      return [
        bot(
          `🎉 A vaga é sua!\n\n📋 Protocolo: *${e.protocolo}*\n🩺 ${servicoById(e.servicoId).nome} — ${fmtData(ag.data)}, ${ag.hora}\n🏥 ${lugarById(ag.ubsId).nome}\n\nVou te lembrar na véspera.`,
          [voltar],
        ),
      ];
    }
    case "naoquero":
      return [
        bot("Sem problemas. Você continua na fila e a vaga vai para a próxima pessoa. 👍", [
          voltar,
        ]),
      ];

    default:
      return [bot("Não entendi 🤔. Escolha uma opção ou responda com o número:", MENU)];
  }
}

function parseTexto(t: string) {
  const x = t.toLowerCase().trim();
  if (/^(oi|olá|ola|menu|inicio|início)/.test(x)) return "menu";
  if (/consulta|marcar|agendar|médic|medic/.test(x)) return "consulta";
  if (/pedido|status|fila/.test(x)) return "pedido";
  if (/presen|confirm/.test(x)) return "presenca";
  if (/receita|remédio|remedio/.test(x)) return "receita";
  if (/onde|urgên|urgen|febre|dor/.test(x)) return "ondeir";
  if (/agente|acs|ubs|posto|falar/.test(x)) return "acs";
  return "?";
}

function responder(v: string) {
  useWaTyping.setState({ typing: true });
  setTimeout(() => {
    const msgs = reply(v);
    msgs.forEach((m, i) =>
      setTimeout(() => {
        useApp.getState().waPush(m);
        if (i === msgs.length - 1) useWaTyping.setState({ typing: false });
      }, i * 600),
    );
  }, 800);
}

/** Envia o que o paciente tocou ou digitou. Números escolhem a opção da última mensagem (SMS). */
export function waSend(label: string, value?: string) {
  const { waPush, wa } = useApp.getState();
  waPush({ from: "user", text: label });
  let v = value;
  if (!v) {
    const n = Number(label.trim());
    const ultima = [...wa].reverse().find((m) => m.from === "bot");
    if (Number.isInteger(n) && n > 0 && ultima?.options?.[n - 1]) v = ultima.options[n - 1].value;
    else if (aguardandoMotivo && label.trim().length > 3)
      v = `enviar:${aguardandoMotivo}:${label.trim()}`;
    else v = parseTexto(label);
  }
  responder(v);
}

/** Áudio simulado (F2): o paciente fala e o sistema transcreve. */
export function waAudio() {
  const { waPush } = useApp.getState();
  const fala = aguardandoMotivo
    ? "minha pressão tá alta de novo, queria ver com a doutora"
    : "bom dia, eu queria marcar uma consulta pra ver minha pressão";
  waPush({ from: "user", audio: true, text: `🎤 Áudio (0:07)\n“${fala}”` });
  responder(aguardandoMotivo ? `enviar:${aguardandoMotivo}:${fala}` : "tipo:cronico");
}

/** Lê a mensagem em voz alta (F2), para quem não lê bem. */
export function falar(texto: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  const limpo = texto.replace(/[*_~]/g, "").replace(/\p{Extended_Pictographic}/gu, "");
  const u = new SpeechSynthesisUtterance(limpo);
  u.lang = "pt-BR";
  u.rate = 0.95;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
  return true;
}

export function waSimular(
  tipo: "lembrete" | "vaga" | "agendado" | "cuidado" | "retorno" | "agenda",
) {
  const { waPush } = useApp.getState();
  const s = useApp.getState();
  const p = maria();
  const acs = acsById(p.acsId);
  if (tipo === "lembrete") {
    reply("presenca").forEach(waPush);
    return;
  }
  if (tipo === "vaga") {
    const e = s.encaminhamentos.find(
      (x) =>
        x.pacienteId === MARIA &&
        x.categoria === "encaminhamento" &&
        ["em_analise", "solicitado", "autorizado"].includes(x.etapaAtual),
    );
    const servico = e ? servicoById(e.servicoId).nome : "Ultrassonografia";
    waPush(
      bot(
        `🎉 Abriu uma vaga de *${servico}* para amanhã, 09:00 (alguém cancelou). Você está entre os primeiros da fila. Confirme em até *${s.config.prazoVagaHoras} horas*.`,
        [
          { label: "✅ Quero a vaga", value: "quero" },
          { label: "Não quero", value: "naoquero" },
        ],
      ),
    );
    return;
  }
  if (tipo === "agendado") {
    const e = s.encaminhamentos.find(
      (x) =>
        x.pacienteId === MARIA && x.categoria === "encaminhamento" && x.etapaAtual === "autorizado",
    );
    if (e) {
      s.avancar(e.id);
      const ag = useApp.getState().encaminhamentos.find((x) => x.id === e.id)!.agendamento!;
      waPush(
        bot(
          `🗓️ Boa notícia, Maria! Sua consulta de *${servicoById(e.servicoId).nome}* foi marcada pela Secretaria de Saúde.\n\n📅 ${fmtData(ag.data)} às ${ag.hora}\n🏥 ${lugarById(ag.ubsId).nome} (${lugarById(ag.ubsId).endereco})\n\nO posto e a ${primeiroNome(acs.nome)} também foram avisados.`,
          [
            { label: "👍 Sim, vou", value: `sim:${e.id}` },
            { label: "📋 Meus pedidos", value: "pedido" },
          ],
        ),
      );
    } else waPush(bot("Nenhum pedido aprovado esperando data. 🙂", [voltar]));
    return;
  }
  if (tipo === "cuidado") {
    waPush(
      bot(
        `💚 Oi, Maria! Faz tempo que você não faz o acompanhamento da pressão no posto. Quer pedir uma consulta? ${primeiroNome(acs.nome)} marca o dia para você.`,
        [{ label: "🩺 Pedir consulta", value: "tipo:cronico" }, voltar],
      ),
    );
    return;
  }
  if (tipo === "retorno") {
    waPush(
      bot(
        "📨 O resultado da sua consulta de *Endocrinologia* chegou ao seu posto. A equipe vai acompanhar você; se precisar de uma nova consulta, avisamos por aqui.",
        [voltar],
      ),
    );
    return;
  }
  const prox = new Date();
  prox.setMonth(prox.getMonth() + 1);
  waPush(
    bot(
      `📅 A agenda de *${prox.toLocaleDateString("pt-BR", { month: "long" })}* da ${ubsDeReferencia(p).nome} abriu. Quer pedir consulta? ${primeiroNome(acs.nome)} marca o dia.`,
      [{ label: "1️⃣ Pedir consulta", value: "consulta" }, voltar],
    ),
  );
}
