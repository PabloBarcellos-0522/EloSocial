import { Router } from "express";
import { eqByEmail } from "../../servicos/consultas";
import { db, type UsuarioEntity } from "../../store/db";
import { validarBody } from "../../middlewares/validar";
import { loginSchema, registroSchema, senhaTrocaSchema, usuarioAtualizacaoSchema } from "@elosocial/shared";
import { conferirSenha, gerarHashSenha } from "../../lib/senha";
import { COOKIE_SESSAO, assinarToken, opcoesCookie } from "../../lib/jwt";
import { erroConflito, erroNaoAutenticado, erroNaoEncontrado, erroProibido, erroValidacao } from "../../lib/erros";
import { orgDTO, usuarioDTO } from "../../servicos/apresentacao";
import { exigirLogin, sessao } from "../../middlewares/auth";
import { limiteLogin, limiteRegistro } from "../../middlewares/limiteTaxa";

export const authRouter = Router();

function respostaSessao(usuario: UsuarioEntity) {
  const organizacao = db.organizacoes.find((o) => o.usuarioId === usuario.id) ?? null;
  return { usuario: usuarioDTO(usuario), organizacao: organizacao ? orgDTO(organizacao) : null };
}

authRouter.post("/auth/registro", limiteRegistro, validarBody(registroSchema), async (req, res) => {
  const { nome, email, senha, perfil } = req.body as {
    nome: string;
    email: string;
    senha: string;
    perfil: "ORGANIZACAO" | "DOADOR";
  };

  if (eqByEmail(email)) {
    throw erroConflito("Já existe uma conta com este e-mail.");
  }

  const usuario: UsuarioEntity = {
    id: db.id(),
    nome,
    email,
    senhaHash: await gerarHashSenha(senha),
    perfil,
    ativo: true,
    criadoEm: new Date().toISOString(),
    excluidoEm: null,
  };
  db.usuarios.push(usuario);

  const token = assinarToken(usuario.id, usuario.perfil);
  res.cookie(COOKIE_SESSAO, token, opcoesCookie);
  res.status(201).json(respostaSessao(usuario));
});

authRouter.post("/auth/login", limiteLogin, validarBody(loginSchema), async (req, res) => {
  const { email, senha } = req.body as { email: string; senha: string };
  const usuario = eqByEmail(email);

  if (!usuario || !usuario.ativo || usuario.excluidoEm) {
    throw erroNaoAutenticado("E-mail ou senha inválidos.");
  }
  const confere = await conferirSenha(senha, usuario.senhaHash);
  if (!confere) throw erroNaoAutenticado("E-mail ou senha inválidos.");

  const token = assinarToken(usuario.id, usuario.perfil);
  res.cookie(COOKIE_SESSAO, token, opcoesCookie);
  res.json(respostaSessao(usuario));
});

authRouter.post("/auth/logout", (_req, res) => {
  res.clearCookie(COOKIE_SESSAO, { path: "/" });
  res.status(204).end();
});

authRouter.get("/auth/me", exigirLogin, (req, res) => {
  const { usuario } = sessao(req);
  res.json(respostaSessao(usuario));
});

authRouter.patch("/auth/senha", exigirLogin, validarBody(senhaTrocaSchema), async (req, res) => {
  const { usuario } = sessao(req);
  const { senhaAtual, novaSenha } = req.body as { senhaAtual: string; novaSenha: string };
  const confere = await conferirSenha(senhaAtual, usuario.senhaHash);
  if (!confere) throw erroValidacao("A senha atual está incorreta.", [{ campo: "senhaAtual", mensagem: "Senha incorreta." }]);
  usuario.senhaHash = await gerarHashSenha(novaSenha);
  res.status(204).end();
});

authRouter.patch("/usuarios/me", exigirLogin, validarBody(usuarioAtualizacaoSchema), (req, res) => {
  const { usuario } = sessao(req);
  usuario.nome = (req.body as { nome: string }).nome;
  res.json(usuarioDTO(usuario));
});

authRouter.delete("/usuarios/me", exigirLogin, async (req, res) => {
  const { usuario } = sessao(req);
  const senha = String(req.body?.senha ?? "");
  const confere = await conferirSenha(senha, usuario.senhaHash);
  if (!confere) throw erroValidacao("A senha está incorreta.", [{ campo: "senha", mensagem: "Senha incorreta." }]);

  if (usuario.perfil === "ADMIN") throw erroProibido("Contas administrativas não podem ser excluídas por aqui.");

  usuario.nome = "Usuário removido";
  usuario.email = `removido+${usuario.id}@elosocial.invalid`;
  usuario.senhaHash = await gerarHashSenha(db.id());
  usuario.ativo = false;
  usuario.excluidoEm = new Date().toISOString();
  db.denuncias.forEach((d) => {
    if (d.usuarioId === usuario.id) d.usuarioId = null;
  });
  res.clearCookie(COOKIE_SESSAO, { path: "/" });
  res.status(204).end();
});

authRouter.get("/usuarios/me", exigirLogin, (req, res) => {
  const { usuario } = sessao(req);
  const encontrado = db.usuarios.find((u) => u.id === usuario.id);
  if (!encontrado) throw erroNaoEncontrado("Usuário não encontrado.");
  res.json(usuarioDTO(encontrado));
});
