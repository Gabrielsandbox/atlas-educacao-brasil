import { teachingLevels, type Profile } from "@/lib/escola/account";
import { int, seriesBasica } from "@/lib/escola/atlas-data";
import { suggestActions } from "@/lib/escola/acoes";
import { cite } from "@/lib/escola/fontes";
import type { UserMemory } from "@/lib/escola/memory";
import type { Municipio } from "@/lib/escola/territorio";

export type Channel = {
  name: string;
  do: string;
  why: string;
};

export type MarketingPlan = {
  audience: string;
  audienceWhy: string;
  say: string;
  never: string[];
  channels: Channel[];
  spend: string;
  spendWhy: string;
  measure: string;
  source: string;
};

function occupancyOf(profile: Profile) {
  return Number(profile.occupancy.replace(",", ".").replace(/[^\d.]/g, "")) || 0;
}

/**
 * A etapa da ficha já com a preposição certa: "do ensino fundamental" e "no
 * ensino fundamental", "da educação infantil" e "na educação infantil".
 */
function levelName(profile: Profile) {
  const label = teachingLevels.find((item) => item.id === profile.teachingLevel)?.label.toLowerCase();
  if (!label || profile.teachingLevel === "varias") return { de: "da etapa que você já dá", em: "na etapa que você já dá" };
  const feminine = label.startsWith("educação");
  return { de: `${feminine ? "da" : "do"} ${label}`, em: `${feminine ? "na" : "no"} ${label}` };
}

export function marketingPlan(profile: Profile, municipio: Municipio | null, memory: UserMemory): MarketingPlan {
  const actions = suggestActions(profile, municipio, memory);
  const ids = new Set(actions.map((action) => action.id));
  const city = municipio?.nome || profile.city || "a sua cidade";
  const level = levelName(profile);
  const occupancy = occupancyOf(profile);
  const full = occupancy >= 90;
  const empty = occupancy > 0 && occupancy < 75;
  const basic = profile.segment !== "faculdade" && profile.teachingLevel !== "superior";
  const latest = seriesBasica[seriesBasica.length - 1];
  const previous = seriesBasica[seriesBasica.length - 2];
  const heard = [...memory.priorities, ...memory.openQuestions, ...memory.facts].join(" ").toLowerCase();

  let audience = `Pais ${level.de} em ${city}, e quem já estuda aí.`;
  let audienceWhy = `A educação básica foi de ${int(previous.total)} matrículas em ${previous.ano} para ${int(latest.total)} em ${latest.ano}. Audiência fora da sua etapa paga para nadar contra a idade.`;
  if (ids.has("etapa")) {
    const open = actions.find((action) => action.id === "etapa");
    audience = `Quem ainda não tem vaga na etapa que ${city} não cobre.`;
    audienceWhy = open?.why ?? audienceWhy;
  } else if (full) {
    audience = "Famílias que já estudam na escola, e o irmão.";
    audienceWhy = `A ocupação informada é ${occupancy.toLocaleString("pt-BR")}%. Anúncio para desconhecido traz visita que a sala não recebe.`;
  } else if (!basic) {
    audience = `Quem precisa do que o curso presencial faz e o EaD não faz, em ${city}.`;
    audienceWhy = "No superior, a maior parte da matrícula do país já é a distância. O anúncio genérico de vestibular disputa com esse estoque.";
  }

  let say = `Visita nesta semana ${level.em}. Uma turma, não um slogan.`;
  if (ids.has("etapa")) say = `A vaga é na etapa que falta em ${city}. Marque a visita.`;
  if (ids.has("integral") && actions.find((action) => action.id === "integral")?.title.startsWith("Monte")) {
    say = `Dia inteiro ${level.em}, em ${city}. Venha ver a rotina, não um folheto.`;
  }
  if (ids.has("tecnico")) say = `Técnico junto do médio, em ${city}. A visita mostra a oficina, não a fachada.`;
  if (ids.has("ead")) say = "O anúncio nomeia o laboratório, a clínica ou o campus. Não diz só o nome do curso.";
  if (full) say = "Lista de espera da turma cheia. A vaga, se abrir, vai primeiro para quem já está aqui.";

  const never = ["a melhor escola da cidade", "nota do Brasil no criativo"];
  if (basic) never.push("aula a distância como se fosse a matrícula da escola");
  if (ids.has("preco") || heard.includes("desconto")) never.push("desconto, matrícula grátis ou preço no título");
  if (actions.find((action) => action.id === "integral")?.title.startsWith("Não copie")) never.push("tempo integral como se fosse novidade na cidade");
  if (ids.has("medio")) never.push("IDEB nacional como prova da sua turma");

  const channels: Channel[] = [];
  if (basic) {
    channels.push({
      name: "WhatsApp de quem já estuda",
      do: full
        ? "Peça indicação só se abrir vaga. Não mande campanha de matrícula para a base inteira."
        : "Rematrícula primeiro. Depois um pedido de indicação para a mesma etapa, com data de visita.",
      why: "A matrícula mais barata é a de quem já te conhece. A coorte do país está menor.",
    });
  }
  channels.push({
    name: basic ? "Busca no Google" : "Busca do curso",
    do: `Uma página só, com a frase acima e o nome de ${city}. A busca é a etapa, não a marca.`,
    why: "É a pergunta que a família já digita. Anunciar a página inicial espalha o clique.",
  });
  if (!full) {
    channels.push({
      name: "Prova, não calendário",
      do: ids.has("tecnico")
        ? "Mostre a oficina e o aluno no técnico. Sem grade de posts e sem frase de efeito."
        : "Mostre a rotina da oferta que você está vendendo. Sem grade de posts.",
      why: "Rede social confirma a visita. Não substitui a secretaria.",
    });
  }

  let spend = "Não compre mídia até a ficha ter a ocupação. O censo não diz se a sua sala está vazia.";
  let spendWhy = "Sem ocupação, anúncio pode lotar uma escola cheia ou gastar em cima de uma turma que a indicação enche.";
  if (full) {
    spend = "Verba de aquisição: zero.";
    spendWhy = `Ocupação informada de ${occupancy.toLocaleString("pt-BR")}%. O dinheiro deste ano fica na retenção, não no clique.`;
  } else if (empty) {
    spend = "Verba só na busca da etapa, por trinta dias. Pare se a visita não virar matrícula.";
    spendWhy = `Ocupação informada de ${occupancy.toLocaleString("pt-BR")}%. Há cadeira. Não há motivo para anunciar o que a escola não dá.`;
  } else if (occupancy > 0) {
    spend = "Busca pequena da etapa. Sem campanha de desconto e sem ampliar para outra cidade.";
    spendWhy = `Ocupação informada de ${occupancy.toLocaleString("pt-BR")}%. A básica encolheu no país. O anúncio cobre a cadeira que falta, não cria demanda.`;
  }

  const source = municipio ? `${cite.censoSerie} · ${cite.censo2024}` : cite.censoSerie;

  return {
    audience,
    audienceWhy,
    say,
    never,
    channels: channels.slice(0, 3),
    spend,
    spendWhy,
    measure: "Visita marcada, visita que virou matrícula, rematrícula. Seguidores não entram na conta.",
    source,
  };
}

export function marketingBrief(plan: MarketingPlan) {
  return [
    `Para quem: ${plan.audience}`,
    `Por quê: ${plan.audienceWhy}`,
    `Frase: ${plan.say}`,
    `Não entra no anúncio: ${plan.never.join("; ")}`,
    plan.channels.map((channel, index) => `${index + 1}. ${channel.name}. ${channel.do}`).join("\n"),
    `Verba: ${plan.spend}`,
    `Conta do mês: ${plan.measure}`,
  ].join("\n");
}
