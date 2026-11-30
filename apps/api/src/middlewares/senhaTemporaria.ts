import type { RequestHandler } from "express";
import { erroProibido } from "../lib/erros";

export const bloquearSenhaTemporaria: RequestHandler = (req, _res, next) => {
  if ((req as any).senhaTemporaria) return next(erroProibido("Troque sua senha temporária antes de continuar."));
  next();
};
