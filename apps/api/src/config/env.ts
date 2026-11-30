import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().default(4000),
  DATABASE_URL: z.string().optional(),
  JWT_SECRET: z.string().min(1).optional(),
  JWT_EXPIRES_IN: z.string().default("8h"),
  ALLOWED_ORIGINS: z.string().default("http://localhost:5173"),
  PUBLIC_APP_URL: z.string().default("http://localhost:5173"),
  LOG_LEVEL: z.string().default("info"),
  NOMINATIM_USER_AGENT: z.string().default("EloSocial/1.0 (contato@elosocial.com.br)"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("Variáveis de ambiente inválidas:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  JWT_SECRET:
    parsed.data.JWT_SECRET ??
    "elosocial-desenvolvimento-segredo-local-com-mais-de-32-bytes",
  isProduction: parsed.data.NODE_ENV === "production",
  allowedOrigins: parsed.data.ALLOWED_ORIGINS.split(",").map((o) => o.trim()).filter(Boolean),
};

if (env.isProduction && !parsed.data.JWT_SECRET) {
  console.error("JWT_SECRET é obrigatório em produção.");
  process.exit(1);
}
