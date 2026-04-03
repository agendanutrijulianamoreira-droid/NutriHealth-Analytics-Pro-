export interface Account {
  email: string;
  senhaHash: string;
  profileComplete: boolean;
  createdAt: string;
}

export interface Theme {
  id: string;
  primary: string;
  secondary: string;
  primaryLight: string;
  primaryDark: string;
}

export interface Profile {
  nome: string;
  crn: string;
  especialidade: string;
  telefone: string;
  emailProfissional: string;
  foto: string;
  nomeConsultorio: string;
  logo: string;
  tema: Theme;
  estiloParecer: "tecnico" | "acessivel" | "equilibrado";
  instrucoesIA: string;
  onboardingCompleto: boolean;
  createdAt: string;
}

export interface Patient {
  id: string;
  nome: string;
  dataNascimento: string;
  sexo: "M" | "F";
  telefone: string;
  email: string;
  createdAt: string;
}

export interface Avaliacao {
  id: string;
  pacienteId: string;
  data: string;
  peso: number;
  altura: number;
  imc: number;
  classificacaoIMC: string;
  percentualGordura?: number;
  classificacaoGordura?: string;
  percentualMassaMuscular?: number;
  massaMuscular?: number;
  massaGordura?: number;
  massaLivreGordura?: number;
  gorduraVisceral?: number;
  idadeMetabolica?: number;
  aguaCorporalTotal?: number;
  proteina?: number;
  minerais?: number;
  taxaMetabolicaBasal?: number;
  relacaoCinturaQuadril?: number;
  pontuacaoInBody?: number;
  circCintura?: number;
  circBraco?: number;
  circQuadril?: number;
  circAbdome?: number;
}

export interface Anamnese {
  id: string;
  pacienteId: string;
  data: string;
  formato: string;
  respostas: Record<string, any>;
}

export interface Exame {
  id: string;
  pacienteId: string;
  data: string;
  nomeExame: string;
  resultado: string;
  valorReferencia: string;
  unidade: string;
  status: "normal" | "alterado" | "critico";
}

export interface Parecer {
  id: string;
  pacienteId: string;
  data: string;
  conteudo: string;
  htmlDesign: string;
  crn: string;
}

export interface CustomForm {
  id: string;
  nome: string;
  descricao: string;
  campos: FormField[];
  createdAt: string;
  updatedAt?: string;
}

export interface FormField {
  id: string;
  label: string;
  type: "text" | "textarea" | "number" | "select" | "radio" | "checkbox";
  options?: string[];
  required: boolean;
}

export interface FormResponse {
  id: string;
  formId: string;
  pacienteId: string;
  data: string;
  respostas: Record<string, any>;
}

export interface FoodItem {
  id: string;
  nome: string;
  quantidade: string;
  macros: {
    kcal: number;
    proteina: number;
    lipidio: number;
    carboidrato: number;
  };
  substitutos: Replacement[];
}

export interface Replacement {
  id: string;
  nome: string;
  quantidade: string;
}

export interface Meal {
  id: string;
  nome: string;
  horario: string;
  alimentos: FoodItem[];
  totalMacros: {
    kcal: number;
    proteina: number;
    lipidio: number;
    carboidrato: number;
  };
}

export interface MenuPlan {
  id: string;
  pacienteId: string;
  data: string;
  titulo: string;
  refeicoes: Meal[];
  resumoGeral: {
    totalKcal: number;
    totalProteina: number;
    totalLipidio: number;
    totalCarboidrato: number;
  };
}
