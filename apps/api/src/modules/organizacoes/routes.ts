import { Router } from "express";
import { organizacaoFiltroSchema, organizacaoSchema, normalizarChavePix } from "@elosocial/shared";
import { db, type OrganizacaoEntity } from "../../store/db";
import { exigirOrganizacao, exigirPerfil, sessao } from "../../middlewares/auth";
import { consulta, validarBody, validarConsulta } from "../../middlewares/validar";
import { conferirSenha } from "../../lib/senha";
import { erroConflito, erroNaoEncontrado, erroValidacao } from "../../lib/erros";
import { campanhaCard, orgDTO, orgPublica } from "../../servicos/apresentacao";
import { campanhaVisivel } from "../../servicos/apresentacao";
import type { OrganizacaoInput } from "@elosocial/shared";
import type { z } from "zod";

export const organizacoesRouter = Router();

type FiltroOrgs = z.infer<typeof organizacaoFiltroSchema>;

organizacoesRouter.post(
  "/organizacoes",
  exigirPerfil("ORGANIZACAO"),
  validarBody(organizacaoSchema),
  (req, res) => {
    const { usuario } = sessao(req);
    if (req.auth?.organizacao) {
      throw erroConflito("Sua conta já possui uma organização cadastrada.");
    }
    const dados = req.body as OrganizacaoInput;

    const org: OrganizacaoEntity = {
      id: db.id(),
      usuarioId: usuario.id,
      nome: dados.nome,
      documento: dados.documento.replace(/\D/g, ""),
      descricao: dados.descricao || null,
      cidade: dados.cidade,
      uf: dados.uf,
      tipoChavePix: dados.tipoChavePix,
      chavePix: normalizarChavePix(dados.tipoChavePix, dados.chavePix),
      verificada: false,
      verificadaEm: null,
      verificadaPor: null,
      criadoEm: new Date().toISOString(),
    };
    db.organizacoes.push(org);
    res.status(201).json(orgDTO(org));
  },
);

organizacoesRouter.get("/organizacoes/me", exigirOrganizacao, (req, res) => {
  const { organizacao } = sessao(req);
  res.json(orgDTO(organizacao!));
});

organizacoesRouter.patch(
  "/organizacoes/me",
  exigirOrganizacao,
  validarBody(organizacaoSchema),
  async (req, res) => {
    const { organizacao } = sessao(req);
    const org = organizacao!;
    const dados = req.body as OrganizacaoInput;

    const novaChave = normalizarChavePix(dados.tipoChavePix, dados.chavePix);
    const chaveMudou = novaChave !== org.chavePix || dados.tipoChavePix !== org.tipoChavePix;

    if (chaveMudou) {
      if (!dados.senhaAtual) {
        throw erroValidacao("Informe sua senha atual para alterar a chave Pix.", [
          { campo: "senhaAtual", mensagem: "Senha obrigatória para trocar a chave Pix." },
        ]);
      }
      const confere = await conferirSenha(dados.senhaAtual, sessao(req).usuario.senhaHash);
      if (!confere) {
        throw erroValidacao("Senha atual incorreta.", [
          { campo: "senhaAtual", mensagem: "Senha incorreta." },
        ]);
      }
    }

    org.nome = dados.nome;
    org.documento = dados.documento.replace(/\D/g, "");
    org.descricao = dados.descricao || null;
    org.cidade = dados.cidade;
    org.uf = dados.uf;
    org.tipoChavePix = dados.tipoChavePix;
    org.chavePix = novaChave;

    res.json(orgDTO(org));
  },
);

organizacoesRouter.get("/organizacoes", validarConsulta(organizacaoFiltroSchema), (req, res) => {
  const filtro = consulta<FiltroOrgs>(req);
  const busca = filtro.q?.toLowerCase();
  const cidade = filtro.cidade?.toLowerCase();

  let lista = db.organizacoes.filter((org) => {
    if (busca && !org.nome.toLowerCase().includes(busca)) return false;
    if (cidade && org.cidade.toLowerCase() !== cidade) return false;
    return true;
  });

  lista = lista.sort((a, b) => {
    if (a.verificada !== b.verificada) return a.verificada ? -1 : 1;
    return a.nome.localeCompare(b.nome);
  });

  const total = lista.length;
  const inicio = (filtro.pagina - 1) * filtro.limite;
  const dados = lista.slice(inicio, inicio + filtro.limite).map(orgPublica);

  res.json({
    dados,
    meta: {
      pagina: filtro.pagina,
      limite: filtro.limite,
      total,
      totalPaginas: Math.max(1, Math.ceil(total / filtro.limite)),
    },
  });
});

organizacoesRouter.get("/organizacoes/:id", (req, res) => {
  const org = db.organizacoes.find((o) => o.id === String(req.params.id));
  if (!org) throw erroNaoEncontrado("Organização não encontrada.");

  const campanhas = db.campanhas
    .filter((c) => c.organizacaoId === org.id && campanhaVisivel(c))
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
    .map(campanhaCard)
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  res.json({ ...orgPublica(org), campanhas });
});
