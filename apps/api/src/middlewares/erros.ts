import type { ErrorRequestHandler, RequestHandler } from "express";
import { randomUUID } from "node:crypto";
import { ZodError } from "zod";
import { AppError } from "../lib/erros";
import { logger } from "../lib/logger";

export const requestId: RequestHandler = (req, res, next) => {
  const id = req.header("x-request-id") ?? randomUUID();
  req.requestId = id;
  res.setHeader("x-request-id", id);
  next();
};

export const naoEncontrado: RequestHandler = (req, res) => {
  res.status(404).json({
    erro: {
      codigo: "NAO_ENCONTRADO",
      mensagem: `Rota não encontrada: ${req.method} ${req.path}`,
      requestId: req.requestId,
    },
  });
};

export const tratamentoErros: ErrorRequestHandler = (erro, req, res, _next) => {
  if (erro instanceof AppError) {
    if (erro.status >= 500) {
      logger.error({ err: erro, requestId: req.requestId }, "erro de aplicação");
    }
    res.status(erro.status).json({
      erro: {
        codigo: erro.codigo,
        mensagem: erro.message,
        detalhes: erro.detalhes,
        requestId: req.requestId,
      },
    });
    return;
  }

  if (erro instanceof ZodError) {
    res.status(422).json({
      erro: {
        codigo: "VALIDACAO",
        mensagem: "Verifique os campos informados.",
        detalhes: erro.issues.map((i) => ({ campo: i.path.join("."), mensagem: i.message })),
        requestId: req.requestId,
      },
    });
    return;
  }

  if ((erro as { type?: string }).type === "entity.parse.failed") {
    res.status(422).json({
      erro: {
        codigo: "VALIDACAO",
        mensagem: "Corpo da requisição inválido.",
        requestId: req.requestId,
      },
    });
    return;
  }

  logger.error({ err: erro, requestId: req.requestId }, "erro não tratado");
  res.status(500).json({
    erro: {
      codigo: "INTERNO",
      mensagem: "Ocorreu um erro inesperado. Tente novamente em instantes.",
      requestId: req.requestId,
    },
  });
};

export const asyncHandler =
  <T extends RequestHandler>(fn: T): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
