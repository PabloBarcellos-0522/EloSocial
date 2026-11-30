import { Router } from "express";
import { organizacaoFiltroSchema, organizacaoSchema, normalizarChavePix } from "@elosocial/shared";
import { criarOrganizacao, listarCampanhasPorOrg, listarOrganizacoes, obterOrganizacao, salvarOrganizacao } from "../../repos/index";
import { exigirOrganizacao, exigirPerfil, sessao } from "../../middlewares/auth";
import { bloquearSenhaTemporaria } from "../../middlewares/senhaTemporaria";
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
  exigirPerfil("ORGANIZACAO"), bloquearSenhaTemporaria,
  validarBody(organizacaoSchema),
  async (req, res) => {
    const { usuario } = sessao(req);
    if (req.auth?.organizacao) {
      throw erroConflito("Sua conta já possui uma organização cadastrada.");
    }
    const dados = req.body as OrganizacaoInput;

    const org = await criarOrganizacao({
      usuarioId: usuario.id, nome: dados.nome, documento: dados.documento.replace(/\D/g, ""),
      descricao: dados.descricao || null, cidade: dados.cidade, uf: dados.uf,
      tipoChavePix: dados.tipoChavePix as any, chavePix: normalizarChavePix(dados.tipoChavePix, dados.chavePix),
    } as any);
    res.status(201).json(await orgDTO(org));
  },
);

organizacoesRouter.get("/organizacoes/me", exigirOrganizacao, async (req, res) => {
  const { organizacao } = sessao(req);
  res.json(await orgDTO(organizacao!));
});

organizacoesRouter.patch(
  "/organizacoes/me",
  exigirOrganizacao, bloquearSenhaTemporaria,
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

    const salvo = await salvarOrganizacao(String((org as any).id), { nome: dados.nome, documento: dados.documento.replace(/\D/g, ""), descricao: dados.descricao || null, cidade: dados.cidade, uf: dados.uf, tipoChavePix: dados.tipoChavePix as any, chavePix: novaChave });
    if (!salvo) throw erroNaoEncontrado("Organização não encontrada.");
    res.json(await orgDTO(salvo));
  },
);

organizacoesRouter.get("/organizacoes", validarConsulta(organizacaoFiltroSchema), async (req, res) => {
  const filtro = consulta<FiltroOrgs>(req);
  const busca = filtro.q?.toLowerCase();
  const cidade = filtro.cidade?.toLowerCase();

  let lista = (await listarOrganizacoes() as any[]).filter((org) => {
    if (busca && !String(org.nome).toLowerCase().includes(busca)) return false;
    if (cidade && String(org.cidade).toLowerCase() !== cidade) return false;
    return true;
  });

  lista = lista.sort((a, b) => {
    if (a.verificada !== b.verificada) return a.verificada ? -1 : 1;
    return a.nome.localeCompare(b.nome);
  });

  const total = lista.length;
  const inicio = (filtro.pagina - 1) * filtro.limite;
  const dados = await Promise.all(lista.slice(inicio, inicio + filtro.limite).map(orgPublica));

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

organizacoesRouter.get("/organizacoes/:id", async (req, res) => {
  const org = await obterOrganizacao(String(req.params.id));
  if (!org) throw erroNaoEncontrado("Organização não encontrada.");
  const campanhasRaw = (await listarCampanhasPorOrg(String((org as any).id)) as any[]).filter((c) => campanhaVisivel(c));
  const campanhas = (await Promise.all(campanhasRaw.map(campanhaCard))).filter((c): c is NonNullable<typeof c> => Boolean(c));
  res.json({ ...(await orgPublica(org)), campanhas });
});
