import { Router } from "express";
import { and, eq, isNull } from "drizzle-orm";
import { loginSchema, registroSchema, senhaTrocaSchema, usuarioAtualizacaoSchema } from "@elosocial/shared";
import { env } from "../../config/env";
import { getDb, t } from "../../db/index";
import { db, type UsuarioEntity } from "../../store/db";
import { validarBody } from "../../middlewares/validar";
import { conferirSenha, gerarHashSenha } from "../../lib/senha";
import { COOKIE_SESSAO, assinarToken, opcoesCookie } from "../../lib/jwt";
import { erroConflito, erroNaoAutenticado, erroProibido, erroValidacao } from "../../lib/erros";
import { orgDTO, usuarioDTO } from "../../servicos/apresentacao";
import { eqByEmail } from "../../servicos/consultas";
import { exigirLogin, sessao } from "../../middlewares/auth";
import { limiteLogin, limiteRegistro } from "../../middlewares/limiteTaxa";
import { asyncHandler } from "../../middlewares/erros";
import { randomUUID } from "node:crypto";

export const authRouter = Router();

async function respostaSessao(usuario: any) {
  if (env.hasDatabase) {
    const pg = getDb();
    const [organizacao] = await pg.select().from(t.organizacoes).where(and(eq(t.organizacoes.usuarioId, usuario.id), isNull(t.organizacoes.excluidoEm))).limit(1);
    return { usuario: usuarioDTO(usuario), organizacao: organizacao ? await orgDTO(organizacao) : null };
  }
  const organizacao = db.organizacoes.find((o) => o.usuarioId === usuario.id) ?? null;
  return { usuario: usuarioDTO(usuario), organizacao: organizacao ? await orgDTO(organizacao) : null };
}

authRouter.post("/auth/registro", limiteRegistro, validarBody(registroSchema), asyncHandler(async (req, res) => {
  const { nome, email, senha, perfil } = req.body as { nome: string; email: string; senha: string; perfil: "ORGANIZACAO" | "DOADOR" };
  if (await eqByEmail(email)) throw erroConflito("Já existe uma conta com este e-mail.");
  const senhaHash = await gerarHashSenha(senha);

  if (env.hasDatabase) {
    const pg = getDb();
    const [usuario] = await pg.insert(t.usuarios).values({ nome, email: email.toLowerCase(), senhaHash, perfil, ativo: true }).returning();
    const token = assinarToken(usuario.id, usuario.perfil);
    res.cookie(COOKIE_SESSAO, token, opcoesCookie);
    res.status(201).json(await respostaSessao(usuario));
    return;
  }

  const usuario: UsuarioEntity = { id: db.id(), nome, email, senhaHash, perfil, ativo: true, criadoEm: new Date().toISOString(), excluidoEm: null };
  db.usuarios.push(usuario);
  const token = assinarToken(usuario.id, usuario.perfil);
  res.cookie(COOKIE_SESSAO, token, opcoesCookie);
  res.status(201).json(await respostaSessao(usuario));
}));

authRouter.post("/auth/login", limiteLogin, validarBody(loginSchema), asyncHandler(async (req, res) => {
  const { email, senha } = req.body as { email: string; senha: string };
  const usuario = await eqByEmail(email);
  if (!usuario || !usuario.ativo || usuario.excluidoEm) throw erroNaoAutenticado("E-mail ou senha inválidos.");
  const confere = await conferirSenha(senha, String((usuario as any).senhaHash));
  if (!confere) throw erroNaoAutenticado("E-mail ou senha inválidos.");
  const token = assinarToken(usuario.id, String((usuario as any).perfil));
  res.cookie(COOKIE_SESSAO, token, opcoesCookie);
  res.json(await respostaSessao(usuario));
}));

authRouter.post("/auth/logout", (_req, res) => {
  res.clearCookie(COOKIE_SESSAO, { path: "/" });
  res.status(204).end();
});

authRouter.get("/auth/me", exigirLogin, asyncHandler(async (req, res) => {
  const { usuario } = sessao(req);
  res.json(await respostaSessao(usuario));
}));

authRouter.patch("/auth/senha", exigirLogin, validarBody(senhaTrocaSchema), asyncHandler(async (req, res) => {
  const { usuario } = sessao(req);
  const { senhaAtual, novaSenha } = req.body as { senhaAtual: string; novaSenha: string };
  const confere = await conferirSenha(senhaAtual, String((usuario as any).senhaHash));
  if (!confere) throw erroValidacao("A senha atual está incorreta.", [{ campo: "senhaAtual", mensagem: "Senha incorreta." }]);
  const senhaHash = await gerarHashSenha(novaSenha);
  if (env.hasDatabase) {
    await getDb().update(t.usuarios).set({ senhaHash, senhaTemporaria: false, atualizadoEm: new Date() }).where(eq(t.usuarios.id, usuario.id));
  } else {
    (usuario as UsuarioEntity).senhaHash = senhaHash;
    (usuario as any).senhaTemporaria = false;
  }
  res.status(204).end();
}));

authRouter.patch("/usuarios/me", exigirLogin, validarBody(usuarioAtualizacaoSchema), asyncHandler(async (req, res) => {
  const { usuario } = sessao(req);
  const nome = (req.body as { nome: string }).nome;
  if (env.hasDatabase) {
    const [atualizado] = await getDb().update(t.usuarios).set({ nome, atualizadoEm: new Date() }).where(eq(t.usuarios.id, usuario.id)).returning();
    res.json(usuarioDTO(atualizado));
    return;
  }
  (usuario as UsuarioEntity).nome = nome;
  res.json(usuarioDTO(usuario));
}));

authRouter.delete("/usuarios/me", exigirLogin, asyncHandler(async (req, res) => {
  const { usuario } = sessao(req);
  const senha = String(req.body?.senha ?? "");
  const confere = await conferirSenha(senha, String((usuario as any).senhaHash));
  if (!confere) throw erroValidacao("A senha está incorreta.", [{ campo: "senha", mensagem: "Senha incorreta." }]);
  if (usuario.perfil === "ADMIN") throw erroProibido("Contas administrativas não podem ser excluídas por aqui.");
  const emailAnon = `removido+${usuario.id}@elosocial.invalid`;
  const senhaHash = await gerarHashSenha(randomUUID());

  if (env.hasDatabase) {
    const pg = getDb();
    await pg.update(t.usuarios).set({ nome: "Usuário removido", email: emailAnon, senhaHash, ativo: false, excluidoEm: new Date(), atualizadoEm: new Date() }).where(eq(t.usuarios.id, usuario.id));
    await pg.update(t.denuncias).set({ usuarioId: null }).where(eq(t.denuncias.usuarioId, usuario.id));
  } else {
    (usuario as UsuarioEntity).nome = "Usuário removido";
    (usuario as UsuarioEntity).email = emailAnon;
    (usuario as UsuarioEntity).senhaHash = senhaHash;
    (usuario as UsuarioEntity).ativo = false;
    (usuario as UsuarioEntity).excluidoEm = new Date().toISOString();
    db.denuncias.forEach((d) => { if (d.usuarioId === usuario.id) d.usuarioId = null; });
  }
  res.clearCookie(COOKIE_SESSAO, { path: "/" });
  res.status(204).end();
}));

authRouter.get("/usuarios/me", exigirLogin, asyncHandler(async (req, res) => {
  const { usuario } = sessao(req);
  res.json(usuarioDTO(usuario));
}));
