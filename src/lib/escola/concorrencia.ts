// Concorrência: as escolas ao redor, com a matrícula de cada uma.
//
// A fonte é o Censo Escolar por escola (src/data/escolas, gerado pelo pipeline)
// e as coordenadas do Catálogo de Escolas do INEP. Tudo aqui é conta pura:
// quem lê o arquivo é src/lib/escola/escolas.ts, no servidor.

export type Escola = {
  /** Código INEP. */
  id: number;
  nome: string;
  /** Código IBGE do município. */
  mun: number;
  /** 1 federal, 2 estadual, 3 municipal, 4 privada. */
  rede: number;
  /** Só para privadas: 1 particular, 2 comunitária, 3 confessional, 4 filantrópica. */
  cat: number;
  /** 1 urbana, 2 rural. */
  loc: number;
  cre: number;
  pre: number;
  ai: number;
  af: number;
  med: number;
  prof: number;
  eja: number;
  /** Total da educação básica. */
  mat: number;
  integral: number;
  lat: number | null;
  lon: number | null;
};

export const ETAPAS = [
  { id: "infantil", label: "Educação infantil", curto: "infantil", campos: ["cre", "pre"] },
  { id: "fundamental", label: "Ensino fundamental", curto: "fundamental", campos: ["ai", "af"] },
  { id: "medio", label: "Ensino médio", curto: "médio", campos: ["med"] },
  { id: "ept", label: "Educação profissional", curto: "profissional", campos: ["prof"] },
] as const;

export type EtapaId = (typeof ETAPAS)[number]["id"];

export const RAIOS = [1, 2, 5, 10] as const;
export const RAIO_PADRAO = 2;

const REDE: Record<number, string> = { 1: "Federal", 2: "Estadual", 3: "Municipal", 4: "Privada" };
const CATEGORIA: Record<number, string> = { 2: "comunitária", 3: "confessional", 4: "filantrópica" };

export function redeLabel(escola: Pick<Escola, "rede" | "cat">) {
  const rede = REDE[escola.rede] ?? "Rede não informada";
  return escola.rede === 4 && CATEGORIA[escola.cat] ? `${rede} ${CATEGORIA[escola.cat]}` : rede;
}

/** Cor de cada rede nos gráficos: as mesmas do Mercado (pública verde, privada azul). */
export const CORES_REDE = { publica: "var(--color-series-1)", privada: "var(--color-series-3)" } as const;

export const ehPrivada = (escola: Pick<Escola, "rede">) => escola.rede === 4;

/** As etapas do Censo Escolar que correspondem ao nível de ensino da ficha. O superior não está no censo. */
export function etapasDaFicha(teachingLevel: string): EtapaId[] {
  switch (teachingLevel) {
    case "infantil":
      return ["infantil"];
    case "fundamental":
      return ["fundamental"];
    case "medio":
      return ["medio"];
    case "ept":
      return ["ept"];
    case "superior":
      return [];
    default:
      return ["infantil", "fundamental", "medio"];
  }
}

export function etapasLabel(etapas: EtapaId[]) {
  const nomes = ETAPAS.filter((etapa) => etapas.includes(etapa.id)).map((etapa) => etapa.curto);
  if (nomes.length === 0) return "";
  if (nomes.length === 1) return nomes[0];
  return `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
}

/** Matrículas da escola nas etapas pedidas. */
export function alunos(escola: Escola, etapas: EtapaId[]) {
  let soma = 0;
  for (const etapa of ETAPAS) {
    if (!etapas.includes(etapa.id)) continue;
    for (const campo of etapa.campos) soma += escola[campo];
  }
  return soma;
}

type Ponto = { lat: number; lon: number };

const rad = (graus: number) => (graus * Math.PI) / 180;

/** Distância em linha reta, em quilômetros. */
export function distanciaKm(a: Ponto, b: Ponto) {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Deslocamento em km para leste (x) e para norte (y), bom para distâncias curtas. */
export function deslocamento(origem: Ponto, destino: Ponto) {
  return {
    x: rad(destino.lon - origem.lon) * 6371 * Math.cos(rad(origem.lat)),
    y: rad(destino.lat - origem.lat) * 6371,
  };
}

export type Vizinha = {
  escola: Escola;
  /** Matrículas nas etapas da leitura. */
  alunos: number;
  /** Distância até a escola da ficha; null quando a leitura é do município inteiro. */
  km: number | null;
  /** Posição em relação à escola da ficha, em km. */
  x: number | null;
  y: number | null;
};

type Soma = { escolas: number; alunos: number };

export type Concorrencia = {
  escopo: "raio" | "municipio";
  raioKm: number | null;
  etapas: EtapaId[];
  /** A escola da ficha no censo, quando foi ligada e oferece as etapas. */
  propria: Vizinha | null;
  /** As outras escolas: por distância no raio, por tamanho no município. */
  vizinhas: Vizinha[];
  /** Totais do recorte, contando a escola da ficha. */
  publicas: Soma;
  privadas: Soma;
  /** Parte da escola da ficha nas matrículas da mesma rede (privada entre privadas, pública entre públicas). */
  fatia: number | null;
  /** Posição da escola da ficha por tamanho, entre as da mesma rede. */
  posicao: number | null;
  /** Escolas do município com estas etapas que o INEP não localiza: ficam fora de qualquer raio. */
  semCoordenada: number;
};

const temPonto = (escola: Escola): escola is Escola & Ponto => escola.lat !== null && escola.lon !== null;

/**
 * Monta a leitura de concorrência. Com a escola da ficha localizada e um raio,
 * o recorte é o círculo ao redor dela; sem isso, é o município.
 */
export function concorrencia(input: {
  escolas: Escola[];
  municipio: number;
  etapas: EtapaId[];
  propria?: Escola | null;
  raioKm?: number | null;
}): Concorrencia {
  const { escolas, municipio, etapas } = input;
  const propria = input.propria ?? null;
  const centro = propria && temPonto(propria) ? propria : null;
  const raioKm = centro && input.raioKm ? input.raioKm : null;
  const oferecem = escolas.filter((escola) => alunos(escola, etapas) > 0);

  const recorte: Vizinha[] = [];
  for (const escola of oferecem) {
    if (propria && escola.id === propria.id) continue;
    if (centro && raioKm) {
      if (!temPonto(escola)) continue;
      const km = distanciaKm(centro, escola);
      if (km > raioKm) continue;
      recorte.push({ escola, alunos: alunos(escola, etapas), km, ...deslocamento(centro, escola) });
    } else if (escola.mun === municipio) {
      recorte.push({ escola, alunos: alunos(escola, etapas), km: null, x: null, y: null });
    }
  }
  recorte.sort((a, b) => (raioKm ? (a.km ?? 0) - (b.km ?? 0) : b.alunos - a.alunos) || a.escola.id - b.escola.id);

  const minha: Vizinha | null =
    propria && alunos(propria, etapas) > 0 ? { escola: propria, alunos: alunos(propria, etapas), km: centro ? 0 : null, x: centro ? 0 : null, y: centro ? 0 : null } : null;
  const todas = minha ? [minha, ...recorte] : recorte;
  const soma = (privada: boolean): Soma =>
    todas
      .filter((item) => ehPrivada(item.escola) === privada)
      .reduce((total, item) => ({ escolas: total.escolas + 1, alunos: total.alunos + item.alunos }), { escolas: 0, alunos: 0 });
  const publicas = soma(false);
  const privadas = soma(true);

  let fatia: number | null = null;
  let posicao: number | null = null;
  if (minha) {
    const mesmaRede = todas.filter((item) => ehPrivada(item.escola) === ehPrivada(minha.escola));
    const total = mesmaRede.reduce((sum, item) => sum + item.alunos, 0);
    fatia = total > 0 ? minha.alunos / total : null;
    posicao = 1 + mesmaRede.filter((item) => item.alunos > minha.alunos).length;
  }

  return {
    escopo: raioKm ? "raio" : "municipio",
    raioKm,
    etapas,
    propria: minha,
    vizinhas: recorte,
    publicas,
    privadas,
    fatia,
    posicao,
    semCoordenada: raioKm ? oferecem.filter((escola) => escola.mun === municipio && !temPonto(escola)).length : 0,
  };
}

const plural = (n: number, um: string, varios: string) => `${n.toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;

/** A frase que abre a tela, escrita a partir dos números. */
export function manchete(c: Concorrencia, cidade: string) {
  const etapa = etapasLabel(c.etapas);
  const outras = c.vizinhas.length;
  const onde = c.escopo === "raio" ? `a até ${c.raioKm} km da sua escola` : `em ${cidade}`;
  if (outras === 0) {
    return c.escopo === "raio" ? `Nenhuma outra escola com ${etapa} ${onde}.` : `O censo não registra escolas com ${etapa} ${onde}.`;
  }
  const privadas = c.vizinhas.filter((item) => ehPrivada(item.escola));
  const alunosPrivadas = privadas.reduce((sum, item) => sum + item.alunos, 0);
  const inicio = `${plural(outras, "escola oferece", "escolas oferecem")} ${etapa} ${onde}`;
  if (privadas.length === 0) return `${inicio}, todas públicas.`;
  return `${inicio}: ${plural(privadas.length, "privada", "privadas")}, com ${plural(alunosPrivadas, "aluno", "alunos")}.`;
}

/** Tokens do nome para a busca: sem acento, sem pontuação, em minúsculas. */
export function tokens(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2);
}

const RUIDO = new Set(["escola", "colegio", "centro", "educacional", "educacao", "ensino", "instituto", "de", "da", "do", "das", "dos", "e", "ltda", "eireli", "me"]);

/**
 * Procura a escola pelo nome dentro de um município. Sem termos úteis devolve
 * lista vazia: nome genérico demais casaria com metade da cidade.
 */
export function buscarEscolas(escolas: Escola[], municipio: number, busca: string, limite = 8) {
  const termos = tokens(busca).filter((token) => !RUIDO.has(token));
  if (termos.length === 0) return [];
  return escolas
    .filter((escola) => escola.mun === municipio)
    .map((escola) => {
      const nome = tokens(escola.nome);
      const acertos = termos.filter((termo) => nome.some((token) => token === termo || (termo.length >= 4 && token.startsWith(termo)))).length;
      return { escola, acertos };
    })
    .filter((item) => item.acertos > 0)
    .sort((a, b) => b.acertos - a.acertos || b.escola.mat - a.escola.mat)
    .slice(0, limite)
    .map((item) => item.escola);
}
