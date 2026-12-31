export const HELP_CATEGORIES = ["Primeiros passos", "Dia a dia", "Dinheiro", "Configuração"] as const
export type HelpCategory = (typeof HELP_CATEGORIES)[number]

export interface HelpTopic {
  id: string
  category: HelpCategory
  question: string
  answer: string
  steps?: string[]
  href?: string
  linkLabel?: string
  /** Telas em que o assunto aparece primeiro. */
  pages: string[]
  keywords?: string
  adminOnly?: boolean
  staffOnly?: boolean
}

const MEMBER_PAGE = "/academia/alunos/[id]"
const SETTINGS = "/academia/configuracoes"

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: "comecar",
    category: "Primeiros passos",
    question: "Por onde eu começo?",
    answer: "Com poucos passos a academia já fica pronta para usar.",
    steps: [
      "Crie os planos que a academia vende.",
      "Cadastre os alunos ou importe de uma planilha.",
      "Matricule cada aluno em um plano.",
      "Registre as presenças na recepção.",
      "Confira as Regras automáticas e ajuste os prazos.",
    ],
    href: "/academia/planos?novo=1",
    linkLabel: "Criar meu primeiro plano",
    pages: ["/academia"],
    keywords: "início iniciar tutorial configurar primeiro acesso",
    adminOnly: true,
  },
  {
    id: "comecar-equipe",
    category: "Primeiros passos",
    question: "Por onde eu começo?",
    answer: "Na recepção, quase tudo acontece em três telas.",
    steps: [
      "Registrar presença: marque quem chegou para treinar.",
      "Alunos: cadastre, matricule e consulte a ficha de cada um.",
      "Ação de hoje: veja quem precisa de atenção.",
    ],
    href: "/academia/checkin",
    pages: ["/academia"],
    keywords: "início iniciar tutorial primeiro acesso",
    staffOnly: true,
  },
  {
    id: "criar-plano",
    category: "Primeiros passos",
    question: "Como crio um plano?",
    answer: "Os planos são o que a academia vende, como Mensal ou Trimestral. Eles aparecem na hora de matricular.",
    steps: ["Em Planos, clique em Novo plano.", "Informe nome, valor e duração em meses ou dias.", "Salve. Mudar o valor depois não altera matrículas já feitas."],
    href: "/academia/planos?novo=1",
    linkLabel: "Criar plano",
    pages: ["/academia/planos"],
    keywords: "preço valor mensalidade cadastrar editar",
    adminOnly: true,
  },
  {
    id: "cadastrar-aluno",
    category: "Primeiros passos",
    question: "Como cadastro um aluno?",
    answer: "Só o nome é obrigatório. O resto pode ser preenchido depois.",
    steps: [
      "Em Alunos, clique em Novo aluno.",
      "Preencha os dados. Com o WhatsApp, você chama o aluno com um clique.",
      "Se escolher um plano, a matrícula começa hoje e a mensalidade fica pendente.",
    ],
    href: "/academia/alunos?novo=1",
    linkLabel: "Cadastrar aluno",
    pages: ["/academia", "/academia/alunos"],
    keywords: "novo cliente adicionar incluir cadastro",
  },
  {
    id: "importar",
    category: "Primeiros passos",
    question: "Como trago alunos de outro sistema?",
    answer: "Você pode importar uma planilha Excel ou CSV, inclusive a exportada do Secullum.",
    steps: ["Em Alunos, clique em Importar e escolha o arquivo.", "Confira se cada coluna foi reconhecida.", "Revise a prévia e confirme. Nada é gravado antes disso."],
    href: "/academia/alunos/importar",
    linkLabel: "Importar alunos",
    pages: ["/academia/alunos", "/academia/alunos/importar"],
    keywords: "importação planilha excel csv secullum migrar",
    adminOnly: true,
  },
  {
    id: "matricular",
    category: "Primeiros passos",
    question: "Como matriculo um aluno em um plano?",
    answer: "A matrícula define até quando o aluno pode treinar e gera a mensalidade.",
    steps: [
      "Abra a ficha do aluno e clique em Matricular / renovar.",
      "Escolha o plano.",
      "Ligue “Já recebeu o pagamento?” se ele pagou na hora. Desligado, a mensalidade fica pendente.",
    ],
    href: "/academia/alunos?status=NO_PLAN",
    linkLabel: "Ver alunos sem plano",
    pages: ["/academia/alunos", MEMBER_PAGE, "/academia/planos"],
    keywords: "matrícula contratar assinar",
  },
  {
    id: "celular",
    category: "Primeiros passos",
    question: "Como instalo o sistema no celular?",
    answer: "Abra o site no navegador do celular e adicione à tela inicial.",
    steps: ["iPhone (Safari): toque em Compartilhar e depois em Adicionar à Tela de Início.", "Android (Chrome): abra o menu de três pontos e toque em Instalar app ou Adicionar à tela inicial."],
    pages: [],
    keywords: "aplicativo app baixar smartphone",
  },
  {
    id: "presenca",
    category: "Dia a dia",
    question: "Como registro uma presença?",
    answer: "A presença alimenta o controle de frequência de cada aluno.",
    steps: [
      "Busque o aluno por nome, CPF, telefone ou senha da catraca.",
      "Clique em Registrar (no celular, OK).",
      "Registrou por engano? Use a setinha de desfazer em Presenças de hoje.",
    ],
    href: "/academia/checkin",
    pages: ["/academia/checkin"],
    keywords: "check-in checkin entrada frequência desfazer",
  },
  {
    id: "hoje",
    category: "Dia a dia",
    question: "Para que serve a Ação de hoje?",
    answer: "É a lista do que precisa de atenção: cobranças, planos vencendo, alunos sumidos e acessos negados na catraca. Ao marcar Resolvido, o caso some até amanhã e volta se o problema continuar.",
    href: "/academia/hoje",
    pages: ["/academia", "/academia/hoje"],
    keywords: "pendências tarefas resolvido",
  },
  {
    id: "renovar",
    category: "Dia a dia",
    question: "Como renovo um plano?",
    answer: "Em Renovações ficam os alunos com plano vencendo ou vencido.",
    steps: [
      "Clique em Renovar ao lado do aluno.",
      "Para vários de uma vez, marque os alunos, escolha o plano e use o botão Renovar do topo.",
      "Fora dessa lista, use Matricular / renovar na ficha do aluno.",
    ],
    href: "/academia/renovacoes",
    pages: ["/academia/renovacoes", MEMBER_PAGE],
    keywords: "renovação vencimento vencido lote",
  },
  {
    id: "risco",
    category: "Dia a dia",
    question: "O que é um aluno em risco?",
    answer: "É quem está há vários dias sem treinar. O aviso serve para você chamar o aluno antes que ele desista. Se a ausência continuar e a desativação automática estiver ligada, ele fica inativo.",
    href: "/academia/alunos?status=AT_RISK",
    linkLabel: "Ver alunos em risco",
    pages: ["/academia/alunos", "/academia/avisos"],
    keywords: "sumido ausente faltando status",
  },
  {
    id: "editar-aluno",
    category: "Dia a dia",
    question: "Como edito os dados de um aluno?",
    answer: "Abra a ficha do aluno e clique em Editar. Se ele vai ficar um tempo fora, por viagem ou lesão, desligue o Controle automático para o sistema não desativá-lo.",
    href: "/academia/alunos",
    pages: [MEMBER_PAGE],
    keywords: "alterar telefone cadastro pausar trancar viagem lesão",
  },
  {
    id: "treino",
    category: "Dia a dia",
    question: "Como monto o treino de um aluno?",
    answer: "Cada aluno pode ter um treino por dia da semana.",
    steps: ["Abra a ficha do aluno e entre em Treinos da semana.", "Escolha o dia, adicione os exercícios e clique em Salvar treino.", "Depois, use Enviar treino por WhatsApp."],
    href: "/academia/alunos",
    pages: [MEMBER_PAGE],
    keywords: "exercício ficha série",
  },
  {
    id: "desativar",
    category: "Dia a dia",
    question: "Desativar ou excluir um aluno?",
    answer: "Desativar tira o aluno dos ativos e guarda o histórico. Excluir apaga tudo, inclusive matrículas e mensalidades, e não pode ser desfeito. As duas opções ficam na ficha do aluno.",
    href: "/academia/alunos",
    pages: [MEMBER_PAGE],
    keywords: "remover apagar inativar cancelar",
    adminOnly: true,
  },
  {
    id: "reativar",
    category: "Dia a dia",
    question: "Como reativo um aluno?",
    answer: "Filtre os alunos por Inativos, abra o menu de três pontos e escolha Reativar aluno. Se ele foi desativado manualmente, só um administrador pode reativar.",
    href: "/academia/alunos?status=INACTIVE",
    linkLabel: "Ver alunos inativos",
    pages: [],
    keywords: "voltar inativo ativar",
  },
  {
    id: "avisos",
    category: "Dia a dia",
    question: "Como funcionam os avisos?",
    answer: "O sino mostra o que o sistema percebeu, como alunos sumidos e planos vencendo. Clique em um aviso para abrir a ficha do aluno. Na tela Avisos, o que você marca como lido vai para o Histórico.",
    href: "/academia/avisos",
    pages: ["/academia/avisos"],
    keywords: "notificações sino alertas",
  },
  {
    id: "financeiro",
    category: "Dinheiro",
    question: "Como funciona o Financeiro?",
    answer: "Ele resume o mês escolhido. O dinheiro entra sozinho quando uma mensalidade é paga.",
    steps: [
      "Entrou: mensalidades pagas no mês, pela data do pagamento.",
      "Saiu: despesas do mês, incluindo as fixas.",
      "Sobrou ou Faltou: o que entrou menos o que saiu.",
      "Ainda vai vencer e Venceu e não pagou: mensalidades em aberto. Clique para ver os nomes.",
    ],
    href: "/academia/financeiro",
    linkLabel: "Abrir o Financeiro",
    pages: ["/academia", "/academia/financeiro"],
    keywords: "dinheiro caixa faturamento receita lucro relatório onde fica",
    adminOnly: true,
  },
  {
    id: "baixa",
    category: "Dinheiro",
    question: "Como registro um pagamento?",
    answer: "Abra a ficha do aluno, encontre a mensalidade pendente e clique em Dar baixa. Depois escolha a forma de pagamento.",
    href: "/academia/alunos",
    pages: [MEMBER_PAGE, "/academia/financeiro"],
    keywords: "receber recebi pagar baixa mensalidade quitar",
  },
  {
    id: "atraso",
    category: "Dinheiro",
    question: "Como vejo quem está devendo?",
    answer: "No Financeiro, a lista Alunos em atraso mostra quem tem mensalidade vencida. O cartão Venceu e não pagou mostra só o mês escolhido.",
    href: "/academia/financeiro",
    pages: ["/academia/financeiro"],
    keywords: "inadimplente devedor atraso atrasado débito",
    adminOnly: true,
  },
  {
    id: "despesa",
    category: "Dinheiro",
    question: "Como lanço uma despesa?",
    answer: "As despesas ficam no Financeiro, em Despesas deste mês.",
    steps: [
      "Clique em Nova despesa e informe valor, descrição, categoria e data.",
      "Para contas como aluguel, marque Todo mês (despesa fixa).",
      "O botão Fixas permite mudar o valor ou parar uma despesa fixa.",
    ],
    href: "/academia/financeiro?novo=1",
    linkLabel: "Lançar despesa",
    pages: ["/academia/financeiro"],
    keywords: "gasto custo conta aluguel pagar saída",
    adminOnly: true,
  },
  {
    id: "ocultar",
    category: "Dinheiro",
    question: "Como escondo os valores da tela?",
    answer: "No topo do Financeiro, clique em Ocultar valores. É útil quando tem alguém por perto.",
    href: "/academia/financeiro",
    pages: [],
    keywords: "ocultar privacidade",
    adminOnly: true,
  },
  {
    id: "pix",
    category: "Dinheiro",
    question: "Como recebo por Pix?",
    answer: "O Pix usa a conta Mercado Pago da academia, e a mensalidade é baixada sozinha quando o aluno paga. O Mercado Pago cobra uma taxa por Pix.",
    steps: ["Em Regras automáticas, vá até Recebimento por Pix e clique em Conectar Mercado Pago.", "Na ficha do aluno, clique em Cobrar via Pix.", "Mostre o QR Code ou envie pelo WhatsApp."],
    href: `${SETTINGS}#pix`,
    linkLabel: "Ir para Recebimento por Pix",
    pages: ["/academia/financeiro", SETTINGS],
    keywords: "mercado pago qr code",
    adminOnly: true,
  },
  {
    id: "cobrancas",
    category: "Dinheiro",
    question: "Como funciona a fila de cobrança?",
    answer: "O sistema separa os lembretes do dia com a mensagem pronta, e você confirma cada envio no WhatsApp.",
    steps: ["Ative Usar fila de cobrança em Regras automáticas.", "Escolha os dias e, se quiser, mude os textos.", "Clique em Salvar fila e abra Cobranças no menu."],
    href: `${SETTINGS}#cobrancas`,
    linkLabel: "Configurar cobranças",
    pages: ["/academia/cobrancas", SETTINGS],
    keywords: "cobrar lembrete mensagem whatsapp texto",
    adminOnly: true,
  },
  {
    id: "regras",
    category: "Configuração",
    question: "Como mudo as regras automáticas?",
    answer: "Ali você define depois de quantos dias o aluno fica em risco ou inativo, quando avisar do vencimento e como a catraca se comporta. Termine clicando em Salvar, no topo.",
    href: SETTINGS,
    pages: [SETTINGS],
    keywords: "configurações ajustes prazo carência",
    adminOnly: true,
  },
  {
    id: "telegram",
    category: "Configuração",
    question: "Como recebo alertas no Telegram?",
    answer: "O bot manda um resumo diário e avisos na hora, como Pix recebido.",
    steps: ["Em Regras automáticas, clique em Conectar Telegram.", "No Telegram, toque em Iniciar.", "Volte ao sistema e clique em Já vinculei."],
    href: `${SETTINGS}#telegram`,
    pages: [SETTINGS],
    keywords: "bot resumo notificação",
    adminOnly: true,
  },
  {
    id: "catraca",
    category: "Configuração",
    question: "Como conecto uma catraca?",
    answer: "A catraca conversa com o sistema por um programa instalado no computador da recepção.",
    steps: ["Em Catracas, preencha Novo equipamento e clique em Cadastrar.", "Copie o token do agente. Ele aparece uma única vez.", "Cole o token na configuração do programa da recepção."],
    href: "/academia/configuracoes/catracas",
    pages: ["/academia/configuracoes/catracas"],
    keywords: "equipamento leitor topdata token",
    adminOnly: true,
  },
  {
    id: "acesso-aluno",
    category: "Configuração",
    question: "Como libero um aluno na catraca?",
    answer: "Abra a ficha do aluno e entre em Acesso / catraca. Lá você cadastra senha, cartão ou digital.",
    href: "/academia/alunos",
    pages: [MEMBER_PAGE, "/academia/configuracoes/catracas"],
    keywords: "senha cartão digital biometria credencial",
  },
  {
    id: "acessos",
    category: "Configuração",
    question: "Onde vejo quem passou na catraca?",
    answer: "Acessos do dia mostra as entradas liberadas e negadas pela catraca. Presenças marcadas na recepção ficam em Registrar presença.",
    href: "/academia/acessos",
    pages: ["/academia/acessos"],
    keywords: "acesso negado bloqueado histórico",
  },
]

export function topicsFor(isAdmin: boolean) {
  return HELP_TOPICS.filter((t) => (isAdmin ? !t.staffOnly : !t.adminOnly))
}

/** Converte /academia/alunos/123 em /academia/alunos/[id]. */
export function helpPageKey(pathname: string) {
  return /^\/academia\/alunos\/(?!importar$)[^/]+$/.test(pathname) ? MEMBER_PAGE : pathname
}

/** Na ficha de um aluno, esconde atalhos para ações que já estão nessa mesma tela. */
export function topicHref(topic: HelpTopic, pathname: string) {
  if (helpPageKey(pathname) === MEMBER_PAGE && (topic.href === "/academia/alunos" || topic.pages.includes(MEMBER_PAGE))) {
    return undefined
  }
  return topic.href
}

const STOPWORDS = new Set(["a", "o", "as", "os", "um", "uma", "de", "do", "da", "dos", "das", "e", "em", "no", "na", "para", "pra", "como", "que", "eu", "meu", "minha", "onde", "fica", "faco", "fazer", "quero"])

function normalize(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
}

/** Corta o fim das palavras longas para "cadastrar" achar "cadastro". */
function stem(word: string) {
  return word.length > 5 ? word.slice(0, word.length - 2) : word.replace(/s$/, "")
}

export function searchTopics(topics: HelpTopic[], query: string) {
  const words = normalize(query).split(/[^a-z0-9]+/).filter((w) => w && !STOPWORDS.has(w))
  if (words.length === 0) return topics
  const terms = words.map(stem)

  const scored = topics.map((topic) => {
    const title = normalize(`${topic.question} ${topic.keywords ?? ""}`)
    const body = normalize(`${topic.answer} ${(topic.steps ?? []).join(" ")}`)
    let score = 0
    let hits = 0
    for (const term of terms) {
      const points = title.includes(term) ? 3 : body.includes(term) ? 1 : 0
      if (points) hits++
      score += points
    }
    return { topic, score, hits }
  })
  const full = scored.filter((s) => s.hits === terms.length)
  // Sem resultado exato, mostra os que batem com parte da busca.
  return (full.length ? full : scored.filter((s) => s.hits > 0)).sort((a, b) => b.score - a.score).map((s) => s.topic)
}
