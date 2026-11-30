import { Router } from "express";
import crypto from "node:crypto";
import { z } from "zod";
import { env } from "../../config/env";
import { exigirLogin } from "../../middlewares/auth";
import { bloquearSenhaTemporaria } from "../../middlewares/senhaTemporaria";
import { validarBody } from "../../middlewares/validar";
import { erroValidacao } from "../../lib/erros";

export const uploadsRouter = Router();

uploadsRouter.post("/uploads/assinatura", exigirLogin, bloquearSenhaTemporaria, validarBody(z.object({ pasta: z.string().max(80).optional(), tipo: z.enum(["campanha","atualizacao","avatar"]).default("campanha") })), (req, res) => {
  if (!env.cloudinary.cloudName || !env.cloudinary.apiKey || !env.cloudinary.apiSecret) {
    throw erroValidacao("Cloudinary não configurado no servidor.");
  }
  const { tipo } = req.body as { tipo: "campanha"|"atualizacao"|"avatar" };
  const pastaBase = env.cloudinary.uploadFolder || "elosocial";
  const folder = `${pastaBase}/${tipo}`;
  const timestamp = Math.floor(Date.now()/1000);
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${env.cloudinary.uploadPreset ? `&upload_preset=${env.cloudinary.uploadPreset}` : ""}`;
  const signature = crypto.createHash("sha1").update(paramsToSign + env.cloudinary.apiSecret).digest("hex");
  res.json({ cloudName: env.cloudinary.cloudName, apiKey: env.cloudinary.apiKey, timestamp, folder, signature, uploadPreset: env.cloudinary.uploadPreset || undefined });
});
