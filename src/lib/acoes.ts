import type { Profile } from "@/lib/account";
import { ideb, int, profissional, seriesBasica, seriesSuperior } from "@/lib/atlas-data";
import { cite } from "@/lib/fontes";
import type { UserMemory } from "@/lib/memory";
import { plain, type Municipio } from "@/lib/territorio";

export type Action = {
  id: string;
  title: string;
  move: string;
  why: string;
  source: string;
  weight: number;
};

function pct(part: number, total: number) {
  if (!total) return "0";
  return ((part / total) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
}

function offers(profile: Profile, words: string[]) {
  const hay = `${plain(profile.courses)} ${profile.teachingLevel} ${profile.segment}`;
  return words.some((word) => hay.includes(word));
}

export function suggestActions(profile: Profile, municipio: Municipio | null, memory: UserMemory): Action[] {
  const actions: Action[] = [];
  const basic = profile.segment !== "faculdade" && profile.teachingLevel !== "superior";
  const superior = profile.segment === "faculdade" || profile.teachingLevel === "superior";
  const privateSchool = profile.dependence !== "publica";
  const hasIntegral = profile.shifts.split(",").includes("integral");
  const enrollment = Number(profile.enrollment.replace(/\D/g, "")) || 0;
  const occupancy = Number(profile.occupancy.replace(",", ".").replace(/[^\d.]/g, "")) || 0;
  const latest = seriesBasica[seriesBasica.length - 1];
  const previous = seriesBasica[seriesBasica.length - 2];
  const drop = previous.total - latest.total;
  const sup = seriesSuperior[seriesSuperior.length - 1];
  const medio = ideb.find((row) => row.etapa === "Ensino médio");

  if (basic) {
    let weight = 82;
    let move = "Não abra série nem curso novo para repor matrícula. Segure a rematrícula e ocupe as vagas que já existem.";
    let why = `A educação básica foi de ${int(previous.total)} matrículas em ${previous.ano} para ${int(latest.total)} em ${latest.ano}. São ${int(drop)} a menos. A queda acompanha a idade, não um desconto.`;
    if (occupancy && occupancy < 75) {
      weight = 96;
      move = `A ocupação que você informou é ${occupancy.toLocaleString("pt-BR")}%. Encha essa turma antes de abrir outra.`;
    } else if (occupancy >= 90) {
      weight = 70;
      move = `Você informou ocupação de ${occupancy.toLocaleString("pt-BR")}%. A escola está cheia. O ganho deste ano é fila, não mais uma série.`;
      why += " Abrir oferta com a sala cheia espalha a equipe sem ganhar matrícula nova.";
    }
    actions.push({
      id: "reter",
      title: "Encha a turma que já existe",
      move,
      why,
      source: cite.censoSerie,
      weight,
    });
  }

  if (privateSchool && basic) {
    const share = municipio && municipio.mat ? municipio.priv / municipio.mat : latest.privada / latest.total;
    const where = municipio ? `${municipio.nome}` : "no país";
    const detail = municipio
      ? `${int(municipio.priv)} matrículas privadas em ${int(municipio.mat)}`
      : `${int(latest.privada)} em ${int(latest.total)}`;
    if (share < 0.35) {
      actions.push({
        id: "preco",
        title: "Não dispute preço com a rede pública",
        move: "A mensalidade não tira aluno de escola gratuita. Cobre pelo que a rede pública da cidade não faz. Se for dar desconto, dê em troca de rematrícula, não de anúncio.",
        why: `Em ${where}, a rede privada é ${pct(share, 1)}% da matrícula (${detail}).`,
        source: municipio ? cite.censo2024 : cite.censoSerie,
        weight: municipio ? 64 : 48,
      });
    }
  }

  if (basic && !hasIntegral) {
    const cityShare = municipio && municipio.mat ? municipio.integral / municipio.mat : null;
    if (cityShare == null) {
      actions.push({
        id: "integral",
        title: "Integral, antes de curso novo",
        move: "Se for mexer na estrutura, alongue o dia numa etapa que você já tem. Sem a cidade na ficha, não dá para saber se o integral local já está cheio.",
        why: "No país, o estoque da básica cai. O tempo integral é o pedaço que ainda cresce dentro da rede.",
        source: cite.censoSerie,
        weight: 46,
      });
    } else if (cityShare < 0.22) {
      actions.push({
        id: "integral",
        title: "Monte um turno integral",
        move: "Abra integral numa etapa que você já oferece. Não crie um curso novo para isso.",
        why: `Em ${municipio?.nome}, o integral é ${pct(municipio?.integral ?? 0, municipio?.mat ?? 1)}% das matrículas (${int(municipio?.integral ?? 0)} de ${int(municipio?.mat ?? 0)}). Ainda cabe permanência. A matrícula total da básica, no país, está caindo.`,
        source: cite.censo2024,
        weight: cityShare < 0.12 ? 78 : 62,
      });
    } else {
      actions.push({
        id: "integral",
        title: "Não copie o integral da cidade",
        move: "A cidade já tem tempo integral. Diferencie a etapa que você já dá, em vez de abrir o mesmo turno que a rede ao lado.",
        why: `Em ${municipio?.nome}, o integral já é ${pct(municipio?.integral ?? 0, municipio?.mat ?? 1)}% das matrículas (${int(municipio?.integral ?? 0)} de ${int(municipio?.mat ?? 0)}).`,
        source: cite.censo2024,
        weight: 44,
      });
    }
  }

  if (municipio && basic) {
    const stages = [
      { id: "infantil", label: "educação infantil", enrolled: municipio.inf, age: municipio.p04 ?? 0, ageLabel: "0 a 4 anos", words: ["infantil", "creche", "pre"] },
      { id: "fundamental", label: "fundamental", enrolled: municipio.fund, age: (municipio.p59 ?? 0) + (municipio.p1014 ?? 0), ageLabel: "5 a 14 anos", words: ["fundamental"] },
      { id: "medio", label: "ensino médio", enrolled: municipio.med, age: municipio.p1517 ?? 0, ageLabel: "15 a 17 anos", words: ["medio", "médio"] },
    ];
    const open = stages
      .map((stage) => ({ ...stage, ratio: stage.age ? stage.enrolled / stage.age : 1 }))
      .filter((stage) => stage.ratio < 0.75 && !offers(profile, stage.words))
      .sort((a, b) => a.ratio - b.ratio)[0];
    if (open) {
      actions.push({
        id: "etapa",
        title: `Se for abrir oferta, abra ${open.label}`,
        move: `A idade de ${open.ageLabel} em ${municipio.nome} ainda não está na escola. As outras faixas já estão. Não abra uma etapa que a cidade já cobre.`,
        why: `${int(open.enrolled)} matrículas de ${open.label} para ${int(open.age)} pessoas de ${open.ageLabel}. A idade é o Censo de 2022. A matrícula é 2024. Não é taxa de atendimento.`,
        source: `${cite.censo2024} · ${cite.ibgeMun}`,
        weight: 72 + (0.75 - open.ratio) * 20,
      });
    }
  }

  const thinProf = !municipio || municipio.mat === 0 || municipio.prof / municipio.mat < 0.08;
  if (thinProf && (offers(profile, ["medio", "médio", "ept", "profissional"]) || profile.segment === "profissional")) {
    const local = municipio
      ? ` Em ${municipio.nome}, o profissional é ${int(municipio.prof)} matrículas, ${pct(municipio.prof, municipio.mat)}% do município.`
      : "";
    actions.push({
      id: "tecnico",
      title: "Encoste um técnico no médio",
      move: "O produto que cresceu no país é o profissional, não mais uma série regular. Se a escola tem médio, o curso novo é técnico junto dele.",
      why: `A educação profissional saiu de ${int(profissional.base2021)} em 2021 para ${int(profissional.total)} em 2025, mais ${profissional.crescimento5a.toLocaleString("pt-BR")}% .${local}`,
      source: municipio ? `${cite.censo2025} · ${cite.censo2024}` : cite.censo2025,
      weight: 66,
    });
  }

  if (superior && sup) {
    actions.push({
      id: "ead",
      title: "Não copie o curso que virou distância",
      move: "Deixe presencial o que precisa de laboratório, clínica ou campus. O curso genérico, no país, já é a distância.",
      why: `No superior de ${sup.ano}, o EaD é ${pct(sup.ead, sup.total)}% das matrículas (${int(sup.ead)} de ${int(sup.total)}).`,
      source: cite.superior,
      weight: 88,
    });
  }

  if (medio && offers(profile, ["medio", "médio", "varias"])) {
    actions.push({
      id: "medio",
      title: "Não venda o médio pela média do país",
      move: "A etapa não bateu a meta. Mostre o que a sua turma faz, não a nota nacional.",
      why: `IDEB ${medio.etapa.toLowerCase()} em 2025: ${medio.y2025.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}, meta ${medio.meta.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}.`,
      source: cite.ideb,
      weight: 52,
    });
  }

  const heard = plain([...memory.priorities, ...memory.openQuestions, ...memory.facts].join(" "));
  for (const action of actions) {
    if (action.id === "integral" && heard.includes("integral")) action.weight += 24;
    if (action.id === "preco" && (heard.includes("mensal") || heard.includes("desconto") || heard.includes("preco"))) action.weight += 24;
    if (action.id === "tecnico" && (heard.includes("curso") || heard.includes("tecnico"))) action.weight += 18;
    if (action.id === "reter" && (heard.includes("matric") || heard.includes("vaga") || heard.includes("ocup"))) action.weight += 12;
  }

  return actions.sort((a, b) => b.weight - a.weight).slice(0, 4);
}

export function actionsBrief(actions: Action[]) {
  if (actions.length === 0) return "Sem leitura suficiente para sugerir uma ação.";
  return actions
    .map((action, index) => `${index + 1}. ${action.title}\nFaça: ${action.move}\nPor quê: ${action.why}\nFonte: ${action.source}`)
    .join("\n\n");
}
