import type { NextFunction, Request, RequestHandler, Response } from "express";
import { ZodError, type ZodTypeAny } from "zod";
import { erroValidacao } from "../lib/erros";

function formatarDetalhes(erro: ZodError) {
  return erro.issues.map((issue) => ({
    campo: issue.path.join("."),
    mensagem: issue.message,
  }));
}

export function validarBody<T extends ZodTypeAny>(schema: T): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const resultado = schema.safeParse(req.body);
    if (!resultado.success) {
      return next(erroValidacao("Verifique os campos destacados.", formatarDetalhes(resultado.error)));
    }
    req.body = resultado.data;
    next();
  };
}

export function validarConsulta<T extends ZodTypeAny>(schema: T): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const resultado = schema.safeParse(req.query);
    if (!resultado.success) {
      return next(erroValidacao("Parâmetros inválidos.", formatarDetalhes(resultado.error)));
    }
    req.consulta = resultado.data as Record<string, unknown>;
    next();
  };
}

export function consulta<T>(req: Request): T {
  return (req.consulta ?? {}) as T;
}

export function validarParams<T extends ZodTypeAny>(schema: T): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const resultado = schema.safeParse(req.params);
    if (!resultado.success) {
      return next(erroValidacao("Parâmetros inválidos.", formatarDetalhes(resultado.error)));
    }
    next();
  };
}
