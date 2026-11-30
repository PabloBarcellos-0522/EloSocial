import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().default(4000),
  DATABASE_URL: z.string().min(1).optional(),
  JWT_SECRET: z.string().min(32, "JWT_SECRET deve ter ao menos 32 caracteres.").optional(),
  JWT_EXPIRES_IN: z.string().default("8h"),
  ALLOWED_ORIGINS: z.string().default("http://localhost:5173"),
  PUBLIC_APP_URL: z.string().default("http://localhost:5173"),
  LOG_LEVEL: z.string().default("info"),
  NOMINATIM_USER_AGENT: z.string().default("EloSocial/1.0 (contato@elosocial.com.br)"),
  ADMIN_BOOTSTRAP_EMAIL: z.string().email().optional(),
  ADMIN_BOOTSTRAP_PASSWORD: z.string().min(8).optional(),
  ADMIN_BOOTSTRAP_NOME: z.string().min(2).optional(),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CLOUDINARY_UPLOAD_FOLDER: z.string().default("elosocial"),
  CLOUDINARY_UPLOAD_PRESET: z.string().optional(),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("Variáveis de ambiente inválidas:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const isProduction = parsed.data.NODE_ENV === "production";

if (isProduction && !parsed.data.DATABASE_URL) {
  console.error("DATABASE_URL é obrigatória em produção.");
  process.exit(1);
}
if (isProduction && !parsed.data.JWT_SECRET) {
  console.error("JWT_SECRET é obrigatório em produção (mínimo 32 caracteres).");
  process.exit(1);
}

export const env = {
  ...parsed.data,
  JWT_SECRET:
    parsed.data.JWT_SECRET ??
    "elosocial-desenvolvimento-segredo-local-com-mais-de-32-bytes",
  isProduction,
  hasDatabase: Boolean(parsed.data.DATABASE_URL),
  allowedOrigins: parsed.data.ALLOWED_ORIGINS.split(",").map((o) => o.trim()).filter(Boolean),
  adminBootstrap: {
    email: parsed.data.ADMIN_BOOTSTRAP_EMAIL,
    password: parsed.data.ADMIN_BOOTSTRAP_PASSWORD,
    nome: parsed.data.ADMIN_BOOTSTRAP_NOME,
  },
  cloudinary: {
    cloudName: parsed.data.CLOUDINARY_CLOUD_NAME,
    apiKey: parsed.data.CLOUDINARY_API_KEY,
    apiSecret: parsed.data.CLOUDINARY_API_SECRET,
    uploadFolder: parsed.data.CLOUDINARY_UPLOAD_FOLDER || "elosocial",
    uploadPreset: parsed.data.CLOUDINARY_UPLOAD_PRESET,
  },
};
