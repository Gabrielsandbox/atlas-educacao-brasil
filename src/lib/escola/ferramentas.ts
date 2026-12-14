import type { Profile } from "@/lib/escola/account";
import type { MarketingPlan } from "@/lib/escola/marketing";
import type { UserMemory } from "@/lib/escola/memory";

export type ToolCategory = "Atendimento" | "Comercial" | "Automação";

export type SuggestedTool = {
  id: string;
  name: string;
  category: ToolCategory;
  forThis: string;
  how: string;
  notWhen: string;
  weight: number;
};

function occupancyOf(profile: Profile) {
  return Number(profile.occupancy.replace(",", ".").replace(/[^\d.]/g, "")) || 0;
}

function enrollmentOf(profile: Profile) {
  return Number(profile.enrollment.replace(/\D/g, "")) || 0;
}

export function suggestTools(profile: Profile, plan: MarketingPlan, memory: UserMemory): SuggestedTool[] {
  const occupancy = occupancyOf(profile);
  const enrollment = enrollmentOf(profile);
  const full = occupancy >= 90;
  const publicSchool = profile.dependence === "publica" || profile.segment === "gestao";
  const research = profile.segment === "pesquisa";
  const large = profile.segment === "rede" || profile.segment === "faculdade" || profile.segment === "profissional" || enrollment >= 800;
  const buysAds = plan.spend.startsWith("Verba só na busca") || plan.spend.startsWith("Busca pequena");
  const heard = [...memory.priorities, ...memory.facts, ...memory.openQuestions].join(" ").toLowerCase();
  const tools: SuggestedTool[] = [];

  tools.push({
    id: "whatsapp",
    name: "WhatsApp Business",
    category: "Atendimento",
    forThis: publicSchool
      ? "O pai da escola pública também resolve a vida no WhatsApp. O número tem de ser da escola."
      : "A visita e a rematrícula desta escola acontecem na conversa, não no anúncio.",
    how: "Um número da instituição, com mais de uma pessoa. Atalhos para horário, documentos e visita. O chip pessoal da secretaria não é o canal.",
    notWhen: "Não serve para disparo em massa nem para responder mensalidade sem o texto que a escola aprovou.",
    weight: 100,
  });

  tools.push({
    id: "agenda",
    name: "Google Agenda",
    category: "Atendimento",
    forThis: "A operação marca visita e reunião. Sem horário, o interesse esfria.",
    how: "Cada visita vira um horário com nome, etapa e quem atende. A família recebe a confirmação no WhatsApp.",
    notWhen: "Não substitui a lista de quem veio e quem matriculou.",
    weight: 86,
  });

  if (!research) {
    tools.push({
      id: "respostas",
      name: "Respostas prontas",
      category: "Automação",
      forThis: "As mesmas perguntas voltam toda semana. Uma IA só ajuda depois que essas respostas existem.",
      how: "Escreva as vinte perguntas reais: horário, documentos, vaga, mensalidade. A secretaria manda o texto. Um robô só pode ler esse texto, sem inventar número.",
      notWhen: "Não deixe um modelo de linguagem falar pela escola sem esse texto aprovado.",
      weight: heard.includes("atend") ? 92 : 78,
    });
  }

  if (!large && !publicSchool) {
    tools.push({
      id: "planilha",
      name: "Google Planilhas",
      category: "Comercial",
      forThis: enrollment
        ? `Com ${enrollment.toLocaleString("pt-BR")} matrículas na ficha, um CRM é máquina demais para o que a secretaria faz hoje.`
        : "A ficha não tem o tamanho da escola. Antes de um sistema, a lista da visita cabe numa planilha.",
      how: "Colunas: nome, etapa, origem, visita, matriculou. Um mês dessa lista mostra se o anúncio vale.",
      notWhen: "Não compre plataforma de marketing enquanto essa lista não existir.",
      weight: 90,
    });
  }

  if (large && !publicSchool) {
    tools.push({
      id: "rd",
      name: "RD Station",
      category: "Comercial",
      forThis: "A operação é grande o bastante para a visita se perder entre unidades, curso e secretaria.",
      how: "Um funil só: interesse, visita, matrícula, rematrícula. A origem tem de ser a etapa, não um formulário genérico.",
      notWhen: full
        ? "A ocupação informada passa de 90%. O funil é de rematrícula e lista de espera, não de campanha."
        : "Não ligue anúncio antes de o funil distinguir visita de matrícula.",
      weight: full ? 62 : 80,
    });
    tools.push({
      id: "n8n",
      name: "n8n",
      category: "Automação",
      forThis: "Rede, faculdade ou curso profissional junta formulário, planilha e WhatsApp. Alguém copia esses dados à mão.",
      how: "A visita marcada na agenda avisa o WhatsApp da secretaria e entra na lista. Automatize um passo que já está escrito.",
      notWhen: "Não automatize um processo que a equipe ainda não faz igual duas vezes.",
      weight: 58,
    });
  }

  if (!research) {
    tools.push({
      id: "perfil",
      name: "Perfil da Empresa no Google",
      category: "Comercial",
      forThis: full
        ? "Quem procura a escola no mapa tem de achar o endereço e a lista de espera, não uma campanha."
        : `A busca da etapa em ${profile.city || "a cidade"} cai neste perfil antes de cair no anúncio.`,
      how: full
        ? "Horário, endereço e telefone da escola. Sem oferta de vaga que a sala não tem."
        : "Horário, endereço, telefone e a etapa que a leitura manda anunciar. Um perfil, não dez.",
      notWhen: "Não publique mensalidade nem nota do Brasil aqui.",
      weight: publicSchool ? 64 : 74,
    });
  }

  if (buysAds && !publicSchool) {
    tools.push({
      id: "ads",
      name: "Google Ads",
      category: "Comercial",
      forThis: "A leitura de marketing desta conta autoriza busca, e só busca.",
      how: "Uma campanha, a etapa, a cidade, trinta dias. A página é a da visita. Pare se a visita não virar matrícula.",
      notWhen: "Não abra Meta Ads, não anuncie a home e não use desconto no título.",
      weight: 70,
    });
  }

  if (large && !full) {
    tools.push({
      id: "bot",
      name: "Botconversa",
      category: "Atendimento",
      forThis: "O volume de conversa passa do que uma pessoa responde no mesmo dia.",
      how: "O robô marca a visita e entrega as respostas prontas. Uma pessoa assume quando a família pergunta preço ou vaga.",
      notWhen: "Não deixe o robô conduzir a matrícula inteira.",
      weight: 66,
    });
  }

  return tools.sort((a, b) => b.weight - a.weight).slice(0, 6);
}

export function toolsBrief(tools: SuggestedTool[]) {
  if (tools.length === 0) return "Sem ficha, não há ferramenta sugerida.";
  return tools
    .map((tool) => `${tool.name} (${tool.category}). Para esta operação: ${tool.forThis} Uso: ${tool.how} Não use quando: ${tool.notWhen}`)
    .join("\n");
}
