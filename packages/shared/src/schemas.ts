import { z } from "zod";
import {
  CATEGORIAS,
  ITENS_DOACAO,
  MOTIVOS_DENUNCIA,
  PERFIS,
  PERIODOS,
  REDES,
  TIPOS_CHAVE_PIX,
  UF_LIST,
  VALOR_MAXIMO,
  VALOR_MINIMO,
} from "./enums";

const texto = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `Informe ao menos ${min} caracteres.`)
    .max(max, `Use no máximo ${max} caracteres.`);

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Informe um e-mail válido.")
  .max(254, "E-mail muito longo.");

export const senhaSchema = z
  .string()
  .min(8, "A senha precisa ter ao menos 8 caracteres.")
  .max(72, "A senha pode ter no máximo 72 caracteres.")
  .refine((v) => new TextEncoder().encode(v).length <= 72, "A senha excede 72 bytes.");

export const ufSchema = z.enum(UF_LIST, { errorMap: () => ({ message: "Selecione a UF." }) });

export const categoriaSchema = z.enum(CATEGORIAS);
export const itemSchema = z.enum(ITENS_DOACAO);
export const motivoSchema = z.enum(MOTIVOS_DENUNCIA);
export const periodoSchema = z.enum(PERIODOS).default("30d");

const decimal = (min: number, max: number, msg: string) =>
  z.coerce
    .number({ invalid_type_error: msg })
    .min(min, msg)
    .max(max, msg)
    .refine((v) => Number.isFinite(v) && Math.round(v * 100) === v * 100, msg);

export const valorMonetarioSchema = decimal(
  VALOR_MINIMO,
  VALOR_MAXIMO,
  `O valor deve estar entre R$ ${VALOR_MINIMO},00 e R$ ${VALOR_MAXIMO.toLocaleString("pt-BR")},00.`,
);

export const metaSchema = decimal(1, 100_000_000, "Informe uma meta válida, maior que zero.");

export function somenteDigitos(valor: string): string {
  return valor.replace(/\D/g, "");
}

export function validarCPF(valor: string): boolean {
  const cpf = somenteDigitos(valor);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const calc = (base: number) => {
    let soma = 0;
    for (let i = 0; i < base; i++) soma += Number(cpf[i]) * (base + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return calc(9) === Number(cpf[9]) && calc(10) === Number(cpf[10]);
}

export function validarCNPJ(valor: string): boolean {
  const cnpj = somenteDigitos(valor);
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;
  const calc = (base: number) => {
    const pesos =
      base === 12
        ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
        : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let soma = 0;
    for (let i = 0; i < base; i++) soma += Number(cnpj[i]) * pesos[i];
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  return calc(12) === Number(cnpj[12]) && calc(13) === Number(cnpj[13]);
}

export function validarDocumento(valor: string): boolean {
  const doc = somenteDigitos(valor);
  return doc.length === 11 ? validarCPF(doc) : doc.length === 14 ? validarCNPJ(doc) : false;
}

export function normalizarChavePix(tipo: (typeof TIPOS_CHAVE_PIX)[number], chave: string): string {
  const bruto = chave.trim();
  switch (tipo) {
    case "CPF":
    case "CNPJ":
      return somenteDigitos(bruto);
    case "TELEFONE": {
      const d = somenteDigitos(bruto);
      const semPais = d.startsWith("55") && d.length > 11 ? d.slice(2) : d;
      return `+55${semPais}`;
    }
    case "EMAIL":
      return bruto.toLowerCase();
    case "ALEATORIA":
      return bruto.toLowerCase();
    default:
      return bruto;
  }
}

export function validarChavePix(tipo: (typeof TIPOS_CHAVE_PIX)[number], chave: string): boolean {
  const chaveNormalizada = normalizarChavePix(tipo, chave);
  switch (tipo) {
    case "CPF":
      return validarCPF(chaveNormalizada);
    case "CNPJ":
      return validarCNPJ(chaveNormalizada);
    case "EMAIL":
      return z.string().email().safeParse(chaveNormalizada).success;
    case "TELEFONE":
      return /^\+55\d{10,11}$/.test(chaveNormalizada);
    case "ALEATORIA":
      return /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i.test(chaveNormalizada);
    default:
      return false;
  }
}

export function mascararChavePix(tipo: (typeof TIPOS_CHAVE_PIX)[number], chave: string): string {
  if (!chave) return "••••••";
  if (tipo === "EMAIL") {
    const [nome, dominio] = chave.split("@");
    if (!dominio) return "••••••";
    return `${nome.slice(0, 2)}•••@${dominio}`;
  }
  if (tipo === "TELEFONE") {
    return chave.length > 4 ? `••••${chave.slice(-4)}` : "••••";
  }
  if (tipo === "ALEATORIA") {
    return `••••${chave.slice(-4)}`;
  }
  return chave.length > 6 ? `•••.${chave.slice(3, 6)}.•••-${chave.slice(-2)}` : "••••";
}

export const registroSchema = z.object({
  nome: texto(2, 120),
  email: emailSchema,
  senha: senhaSchema,
  perfil: z.enum(["ORGANIZACAO", "DOADOR"]),
});

export const loginSchema = z.object({
  email: emailSchema,
  senha: z.string().min(1, "Informe a senha."),
});

export const organizacaoSchema = z
  .object({
    nome: texto(3, 150),
    documento: z.string().trim().min(11, "Informe o CPF ou CNPJ.").max(18),
    descricao: z.string().trim().max(1000, "Máximo de 1.000 caracteres.").optional().or(z.literal("")),
    cidade: texto(2, 80),
    uf: ufSchema,
    tipoChavePix: z.enum(TIPOS_CHAVE_PIX),
    chavePix: z.string().trim().min(3, "Informe a chave Pix.").max(77),
    senhaAtual: z.string().optional(),
  })
  .superRefine((dados, ctx) => {
    if (!validarDocumento(dados.documento)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["documento"], message: "CPF ou CNPJ inválido." });
    }
    if (!validarChavePix(dados.tipoChavePix, dados.chavePix)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["chavePix"],
        message: "Chave Pix inválida para o tipo selecionado.",
      });
    }
  });

export const campanhaSchema = z.object({
  titulo: texto(5, 120),
  descricao: texto(20, 5000),
  categoria: categoriaSchema,
  meta: metaSchema,
  dataFim: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida.")
    .refine((v) => !Number.isNaN(new Date(`${v}T12:00:00`).getTime()), "Data inválida."),
  imagemUrl: z.string().url("Imagem inválida.").max(500).optional().nullable(),
});

export const campanhaAtualizacaoSchema = campanhaSchema.partial();

export const saldoSchema = z.object({
  saldoInformado: decimal(0, 100_000_000, "Informe um saldo válido."),
});

export const atualizacaoSchema = z.object({
  titulo: texto(3, 120),
  texto: texto(5, 2000),
  valorRecebido: z
    .union([z.literal(""), z.coerce.number().positive("O valor deve ser maior que zero.")])
    .optional()
    .nullable(),
  fotoUrl: z.string().url("Imagem inválida.").max(500).optional().nullable(),
});

export const pontoSchema = z.object({
  nome: texto(3, 120),
  endereco: texto(5, 200),
  cidade: texto(2, 80),
  uf: ufSchema,
  latitude: decimal(-90, 90, "Latitude inválida."),
  longitude: decimal(-180, 180, "Longitude inválida."),
  itensAceitos: z.array(itemSchema).min(1, "Selecione ao menos um item."),
  horario: texto(3, 150),
});

export const denunciaSchema = z.object({
  motivo: motivoSchema,
  descricao: z.string().trim().max(1000, "Máximo de 1.000 caracteres.").optional().or(z.literal("")),
});

export const pixSchema = z.object({
  valor: valorMonetarioSchema,
  src: z.string().trim().max(10).optional().nullable(),
  repetida: z.boolean().optional().default(false),
});

export const visitaSchema = z.object({
  src: z.string().trim().max(10).optional().nullable(),
});

export const senhaTrocaSchema = z.object({
  senhaAtual: z.string().min(1, "Informe a senha atual."),
  novaSenha: senhaSchema,
});

export type SenhaTrocaInput = z.infer<typeof senhaTrocaSchema>;

export const usuarioAtualizacaoSchema = z.object({ nome: texto(2, 120) });

export const perfilSchema = z.enum(PERFIS);
export const statusDenunciaSchema = z.enum(["ABERTA", "EM_ANALISE", "PROCEDENTE", "IMPROCEDENTE"]);

export const analiseDenunciaSchema = z.object({
  status: statusDenunciaSchema,
  observacao: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const suspensaoSchema = z.object({
  motivo: texto(5, 500),
});

export const denunciaFiltroSchema = z.object({
  status: statusDenunciaSchema.optional(),
  pagina: z.coerce.number().int().min(1).default(1),
  limite: z.coerce.number().int().min(1).max(100).default(20),
});

export const paginacaoSchema = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  limite: z.coerce.number().int().min(1).max(50).default(9),
});

export const campanhaFiltroSchema = paginacaoSchema.extend({
  categoria: categoriaSchema.optional(),
  organizacaoId: z.string().uuid().optional(),
  q: z.string().trim().max(120).optional(),
  ordem: z.enum(["recentes", "progresso", "encerrando"]).default("recentes"),
});

export const organizacaoFiltroSchema = paginacaoSchema.extend({
  q: z.string().trim().max(120).optional(),
  cidade: z.string().trim().max(80).optional(),
});

export const pontoFiltroSchema = z.object({
  tipo: z
    .union([itemSchema, z.array(itemSchema)])
    .optional()
    .transform((v) => (v === undefined ? undefined : Array.isArray(v) ? v : [v])),
  cidade: z.string().trim().max(80).optional(),
  uf: z.string().trim().length(2).optional(),
});

export const geocodificacaoSchema = z.object({
  q: z.string().trim().min(4, "Informe um endereço.").max(200),
});

export const intencoesFiltroSchema = paginacaoSchema.extend({
  de: z.string().optional(),
  ate: z.string().optional(),
});

export const linkRastreavelSchema = z.object({
  codigo: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Código muito curto.")
    .max(20, "Código muito longo.")
    .regex(/^[a-z0-9_-]+$/, "Use apenas letras, números, hífen ou sublinhado."),
  rotulo: texto(2, 40),
  redeSocial: z.enum(REDES).default("DIRETO"),
});

export type RegistroInput = z.infer<typeof registroSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type OrganizacaoInput = z.infer<typeof organizacaoSchema>;
export type CampanhaInput = z.infer<typeof campanhaSchema>;
export type AtualizacaoInput = z.infer<typeof atualizacaoSchema>;
export type PontoInput = z.infer<typeof pontoSchema>;
export type DenunciaInput = z.infer<typeof denunciaSchema>;
export type PixInput = z.infer<typeof pixSchema>;
export type LinkRastreavelInput = z.infer<typeof linkRastreavelSchema>;
