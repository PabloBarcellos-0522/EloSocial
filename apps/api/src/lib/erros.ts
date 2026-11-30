export type CodigoErro =
  | "VALIDACAO"
  | "NAO_AUTENTICADO"
  | "PROIBIDO"
  | "NAO_ENCONTRADO"
  | "CONFLITO"
  | "LIMITE_EXCEDIDO"
  | "INTERNO";

const STATUS: Record<CodigoErro, number> = {
  VALIDACAO: 422,
  NAO_AUTENTICADO: 401,
  PROIBIDO: 403,
  NAO_ENCONTRADO: 404,
  CONFLITO: 409,
  LIMITE_EXCEDIDO: 429,
  INTERNO: 500,
};

export class AppError extends Error {
  codigo: CodigoErro;
  status: number;
  detalhes?: unknown;

  constructor(codigo: CodigoErro, mensagem: string, detalhes?: unknown) {
    super(mensagem);
    this.codigo = codigo;
    this.status = STATUS[codigo];
    this.detalhes = detalhes;
  }
}

export const erroValidacao = (mensagem: string, detalhes?: unknown) =>
  new AppError("VALIDACAO", mensagem, detalhes);
export const erroNaoAutenticado = (mensagem = "Faça login para continuar.") =>
  new AppError("NAO_AUTENTICADO", mensagem);
export const erroProibido = (mensagem = "Você não tem permissão para esta ação.") =>
  new AppError("PROIBIDO", mensagem);
export const erroNaoEncontrado = (mensagem = "Recurso não encontrado.") =>
  new AppError("NAO_ENCONTRADO", mensagem);
export const erroConflito = (mensagem: string, detalhes?: unknown) =>
  new AppError("CONFLITO", mensagem, detalhes);
export const erroLimite = (mensagem = "Muitas tentativas. Aguarde um pouco.") =>
  new AppError("LIMITE_EXCEDIDO", mensagem);
