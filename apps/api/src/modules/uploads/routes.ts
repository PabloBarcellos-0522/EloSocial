import { Router } from "express";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { env } from "../../config/env";
import { exigirLogin } from "../../middlewares/auth";
import { bloquearSenhaTemporaria } from "../../middlewares/senhaTemporaria";
import { validarBody } from "../../middlewares/validar";

export const uploadsRouter = Router();
const uploadsDir = path.resolve(process.cwd(), "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

uploadsRouter.post("/uploads/assinatura", exigirLogin, bloquearSenhaTemporaria, validarBody(z.object({ pasta: z.string().max(80).optional(), tipo: z.enum(["campanha","atualizacao","avatar"]).default("campanha") })), (req, res) => {
  const { tipo } = req.body as { tipo: "campanha"|"atualizacao"|"avatar" };
  if (!env.cloudinary.cloudName || !env.cloudinary.apiKey || !env.cloudinary.apiSecret) {
    res.json({ modo: "local", uploadUrl: "/api/v1/uploads/local", tipo });
    return;
  }
  const pastaBase = env.cloudinary.uploadFolder || "elosocial";
  const folder = `${pastaBase}/${tipo}`;
  const timestamp = Math.floor(Date.now()/1000);
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${env.cloudinary.uploadPreset ? `&upload_preset=${env.cloudinary.uploadPreset}` : ""}`;
  const signature = crypto.createHash("sha1").update(paramsToSign + env.cloudinary.apiSecret).digest("hex");
  res.json({ modo: "cloudinary", cloudName: env.cloudinary.cloudName, apiKey: env.cloudinary.apiKey, timestamp, folder, signature, uploadPreset: env.cloudinary.uploadPreset || undefined });
});

uploadsRouter.post("/uploads/local", exigirLogin, bloquearSenhaTemporaria, (req, res) => {
  const contentType = String(req.headers["content-type"] || "");
  if (!contentType.includes("multipart/form-data")) { res.status(400).json({ erro: "Multipart obrigatório." }); return; }
  const chunks: Buffer[] = [];
  req.on("data", (c) => chunks.push(Buffer.from(c)));
  req.on("end", () => {
    const buf = Buffer.concat(chunks);
    const m = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
    const boundary = m?.[1] || m?.[2];
    if (!boundary) { res.status(400).json({ erro: "Boundary inválido." }); return; }
    const parts = buf.toString("latin1").split("--" + boundary);
    const filePart = parts.find((p) => p.includes("filename="));
    if (!filePart) { res.status(400).json({ erro: "Arquivo não encontrado." }); return; }
    const typeMatch = filePart.match(/Content-Type: ([^\r\n]+)/i);
    const mime = (typeMatch?.[1] || "image/jpeg").trim();
    if (!/^image\/(png|jpe?g|webp|gif)$/i.test(mime)) { res.status(400).json({ erro: "Tipo de imagem inválido." }); return; }
    const sep = "\r\n\r\n";
    const idx = filePart.indexOf(sep);
    if (idx < 0) { res.status(400).json({ erro: "Arquivo inválido." }); return; }
    const body = filePart.slice(idx + sep.length);
    const cleaned = body.replace(/\r\n--$/, "").replace(/\r\n$/, "");
    const data = Buffer.from(cleaned, "latin1");
    if (data.length > 5 * 1024 * 1024) { res.status(400).json({ erro: "Imagem acima de 5MB." }); return; }
    const ext = mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : mime.includes("gif") ? "gif" : "jpg";
    const nome = `${Date.now()}-${crypto.randomUUID().slice(0,8)}.${ext}`;
    fs.writeFileSync(path.join(uploadsDir, nome), data);
    const base = `${req.protocol}://${req.get("host")}`;
    res.json({ secure_url: `${base}/uploads/${nome}` });
  });
});
