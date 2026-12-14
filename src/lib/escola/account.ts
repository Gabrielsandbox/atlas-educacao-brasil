export const segments = [
  { id: "escola", label: "Escola" },
  { id: "rede", label: "Rede de ensino" },
  { id: "faculdade", label: "Faculdade ou centro universitário" },
  { id: "profissional", label: "Educação profissional" },
  { id: "gestao", label: "Gestão pública" },
  { id: "pesquisa", label: "Consultoria ou pesquisa" },
] as const;

export const teachingLevels = [
  { id: "infantil", label: "Educação infantil" },
  { id: "fundamental", label: "Ensino fundamental" },
  { id: "medio", label: "Ensino médio" },
  { id: "superior", label: "Ensino superior" },
  { id: "ept", label: "Educação profissional" },
  { id: "varias", label: "Mais de uma etapa" },
] as const;

export const roles = [
  { id: "direcao", label: "Direção" },
  { id: "coordenacao", label: "Coordenação pedagógica" },
  { id: "mantenedor", label: "Mantenedor" },
  { id: "comercial", label: "Comercial" },
  { id: "pesquisa", label: "Pesquisa" },
  { id: "outro", label: "Outro" },
] as const;

export const states = [
  "AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT",
  "PA", "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO",
] as const;

export const dependences = [
  { id: "privada", label: "Privada" },
  { id: "publica", label: "Pública" },
  { id: "filantropica", label: "Filantrópica" },
] as const;

export const shifts = [
  { id: "manha", label: "Manhã" },
  { id: "tarde", label: "Tarde" },
  { id: "noite", label: "Noite" },
  { id: "integral", label: "Integral" },
] as const;

export function isSchoolSegment(segment: string) {
  return segment === "escola" || segment === "rede" || segment === "faculdade" || segment === "profissional";
}

export const plans = [
  {
    id: "observatorio",
    name: "Observatório",
    blurb: "Para quem está chegando no mercado.",
    monthly: 0,
    annual: 0,
    items: ["Panorama nacional", "Uma conta", "Leitura editorial do corte"],
  },
  {
    id: "instituicao",
    name: "Instituição",
    blurb: "A leitura completa para uma escola ou mantenedora.",
    monthly: 690,
    annual: 6900,
    items: ["Básica, superior e profissional", "IDEB, FUNDEB e território", "Corte por ano"],
  },
  {
    id: "rede",
    name: "Rede",
    blurb: "Várias unidades, com acesso combinado.",
    monthly: null,
    annual: null,
    items: ["Tudo de Instituição", "Vários usuários", "Recorte sob medida"],
  },
] as const;

export type PlanId = (typeof plans)[number]["id"];

export type SegmentId = (typeof segments)[number]["id"];

export type Profile = {
  segment: string;
  institutionName: string;
  teachingLevel: string;
  roleTitle: string;
  city: string;
  state: string;
  address: string;
  neighborhood: string;
  courses: string;
  hours: string;
  shifts: string;
  dependence: string;
  enrollment: string;
  tuition: string;
  occupancy: string;
};

export const emptyProfile: Profile = {
  segment: "escola",
  institutionName: "",
  teachingLevel: "",
  roleTitle: "",
  city: "",
  state: "SP",
  address: "",
  neighborhood: "",
  courses: "",
  hours: "",
  shifts: "",
  dependence: "",
  enrollment: "",
  tuition: "",
  occupancy: "",
};

export type PlanIntent = {
  planCode: string;
  billingInterval: string;
  status: string;
};
