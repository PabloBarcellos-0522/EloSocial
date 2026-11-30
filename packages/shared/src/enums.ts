export const CATEGORIAS = [
  "FOME",
  "SAUDE",
  "CRIANCA",
  "EMERGENCIA",
  "ANIMAIS",
  "OUTRA",
] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export const CATEGORIA_LABEL: Record<Categoria, string> = {
  FOME: "Combate à fome",
  SAUDE: "Saúde",
  CRIANCA: "Crianças",
  EMERGENCIA: "Emergência",
  ANIMAIS: "Animais",
  OUTRA: "Outra",
};

export const CATEGORIA_DESCRICAO: Record<Categoria, string> = {
  FOME: "Cestas básicas, refeições e segurança alimentar",
  SAUDE: "Tratamentos, medicamentos e cuidado",
  CRIANCA: "Infância, educação e proteção",
  EMERGENCIA: "Enchentes, desastres e situações urgentes",
  ANIMAIS: "Resgate, abrigo e proteção animal",
  OUTRA: "Outras causas sociais",
};

export const REDES = ["INSTAGRAM", "WHATSAPP", "FACEBOOK", "TIKTOK", "DIRETO"] as const;
export type RedeSocial = (typeof REDES)[number];

export const REDE_LABEL: Record<RedeSocial, string> = {
  INSTAGRAM: "Instagram",
  WHATSAPP: "WhatsApp",
  FACEBOOK: "Facebook",
  TIKTOK: "TikTok",
  DIRETO: "Acesso direto",
};

export const REDE_CODIGO: Record<RedeSocial, string> = {
  INSTAGRAM: "ig",
  WHATSAPP: "wa",
  FACEBOOK: "fb",
  TIKTOK: "tt",
  DIRETO: "dir",
};

export const CODIGO_REDE: Record<string, RedeSocial> = {
  ig: "INSTAGRAM",
  wa: "WHATSAPP",
  fb: "FACEBOOK",
  tt: "TIKTOK",
  dir: "DIRETO",
};

export const REDE_DICA: Record<RedeSocial, string> = {
  INSTAGRAM: "Use na bio ou no adesivo de link dos Stories.",
  WHATSAPP: "Envie em grupos e listas de transmissão com uma mensagem curta.",
  FACEBOOK: "Publique no feed e fixe o link nos comentários.",
  TIKTOK: "Coloque na bio e mencione o link no vídeo.",
  DIRETO: "Link para divulgações fora das redes (site, cartaz, QR impresso).",
};

export const STATUS_CAMPANHA = ["RASCUNHO", "ATIVA", "ENCERRADA", "SUSPENSA"] as const;
export type StatusCampanha = (typeof STATUS_CAMPANHA)[number];

export const STATUS_CAMPANHA_LABEL: Record<StatusCampanha, string> = {
  RASCUNHO: "Rascunho",
  ATIVA: "Ativa",
  ENCERRADA: "Encerrada",
  SUSPENSA: "Suspensa",
};

export const PERFIS = ["ORGANIZACAO", "DOADOR", "ADMIN"] as const;
export type Perfil = (typeof PERFIS)[number];

export const TIPOS_CHAVE_PIX = ["CPF", "CNPJ", "EMAIL", "TELEFONE", "ALEATORIA"] as const;
export type TipoChavePix = (typeof TIPOS_CHAVE_PIX)[number];

export const TIPO_CHAVE_PIX_LABEL: Record<TipoChavePix, string> = {
  CPF: "CPF",
  CNPJ: "CNPJ",
  EMAIL: "E-mail",
  TELEFONE: "Telefone",
  ALEATORIA: "Chave aleatória",
};

export const MOTIVOS_DENUNCIA = [
  "FRAUDE",
  "INFORMACAO_FALSA",
  "CONTEUDO_IMPROPRIO",
  "OUTRO",
] as const;
export type MotivoDenuncia = (typeof MOTIVOS_DENUNCIA)[number];

export const MOTIVO_DENUNCIA_LABEL: Record<MotivoDenuncia, string> = {
  FRAUDE: "Possível fraude ou golpe",
  INFORMACAO_FALSA: "Informação falsa ou enganosa",
  CONTEUDO_IMPROPRIO: "Conteúdo impróprio",
  OUTRO: "Outro motivo",
};

export const STATUS_DENUNCIA = ["ABERTA", "EM_ANALISE", "PROCEDENTE", "IMPROCEDENTE"] as const;
export type StatusDenuncia = (typeof STATUS_DENUNCIA)[number];

export const STATUS_DENUNCIA_LABEL: Record<StatusDenuncia, string> = {
  ABERTA: "Aberta",
  EM_ANALISE: "Em análise",
  PROCEDENTE: "Procedente",
  IMPROCEDENTE: "Improcedente",
};

export const ITENS_DOACAO = [
  "ALIMENTOS",
  "HIGIENE",
  "ROUPAS",
  "COBERTORES",
  "BRINQUEDOS",
  "LIVROS",
  "RACAO_ANIMAIS",
  "MOVEIS",
  "OUTROS",
] as const;
export type ItemDoacao = (typeof ITENS_DOACAO)[number];

export const ITEM_DOACAO_LABEL: Record<ItemDoacao, string> = {
  ALIMENTOS: "Alimentos",
  HIGIENE: "Higiene",
  ROUPAS: "Roupas",
  COBERTORES: "Cobertores",
  BRINQUEDOS: "Brinquedos",
  LIVROS: "Livros",
  RACAO_ANIMAIS: "Ração para animais",
  MOVEIS: "Móveis",
  OUTROS: "Outros",
};

export const PERIODOS = ["7d", "30d", "90d", "total"] as const;
export type Periodo = (typeof PERIODOS)[number];

export const PERIODO_LABEL: Record<Periodo, string> = {
  "7d": "7 dias",
  "30d": "30 dias",
  "90d": "90 dias",
  total: "Tudo",
};

export const UF_LIST = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
  "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;

export const VALOR_MINIMO = 1;
export const VALOR_MAXIMO = 50000;
export const TAXA_PLATAFORMA = "0.00";
export const AMOSTRA_MINIMA = 30;
