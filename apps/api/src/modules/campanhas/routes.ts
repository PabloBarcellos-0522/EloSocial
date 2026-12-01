import { Router } from "express";
import type { z } from "zod";
import {
  campanhaAtualizacaoSchema,
  campanhaFiltroSchema,
  campanhaSchema,
  dataHojeSaoPaulo,
  linkRastreavelSchema,
  slugify,
  saldoSchema,
  type CampanhaInput,
  type LinkRastreavelInput,
} from "@elosocial/shared";
import { atualizarLink, criarCampanhaComLinks, excluirLink, inserirLinks, listarCampanhasPorOrg, listarCampanhasPublicas, obterCampanhaDoDono as repoCampanhaDoDono, obterCampanhaPorSlug as repoCampanhaPorSlug, salvarCampanha, slugCampanhaExiste } from "../../repos/index";
import { db } from "../../store/db";
import { exigirOrganizacao, sessao } from "../../middlewares/auth";
import { bloquearSenhaTemporaria } from "../../middlewares/senhaTemporaria";
import { consulta, validarBody, validarConsulta } from "../../middlewares/validar";
import {
  campanhaCard,
  campanhaDetalhe,
  campanhaPainel,
  campanhaPublica,
  campanhaVisivel,
  linksDaCampanha,
  statusEfetivo,
} from "../../servicos/apresentacao";
import { campanhaDoDono, campanhaPorId, campanhaPorSlug } from "../../servicos/consultas";
import { erroConflito, erroNaoEncontrado, erroProibido, erroValidacao } from "../../lib/erros";
import { REDES, type RedeSocial } from "@elosocial/shared";

export const campanhasRouter = Router();

type FiltroCampanhas = z.infer<typeof campanhaFiltroSchema>;

const CODIGOS: Record<RedeSocial, string> = {
  INSTAGRAM: "ig",
  WHATSAPP: "wa",
  FACEBOOK: "fb",
  TIKTOK: "tt",
  DIRETO: "dir",
};

function money(valor: number): string {
  return Number(valor).toFixed(2);
}

function slugUnico(titulo: string): string {
  const base = slugify(titulo) || "campanha";
  let slug = base;
  let contador = 2;
  while (db.campanhas.some((c) => c.slug === slug)) {
    slug = `${base}-${contador}`;
    contador += 1;
  }
  return slug;
}

campanhasRouter.get("/campanhas", validarConsulta(campanhaFiltroSchema), async (req, res) => {
  const filtro = consulta<FiltroCampanhas>(req);

  let lista = db.campanhas.filter((c) => {
    if (!campanhaVisivel(c)) return false;
    if (filtro.categoria && c.categoria !== filtro.categoria) return false;
    if (filtro.organizacaoId && c.organizacaoId !== filtro.organizacaoId) return false;
    return true;
  });

  if (filtro.ordem === "progresso") {
    lista.sort((a, b) => {
      const pa = Number(a.saldoInformado) / Math.max(Number(a.meta), 1);
      const pb = Number(b.saldoInformado) / Math.max(Number(b.meta), 1);
      return pb - pa;
    });
  } else if (filtro.ordem === "encerrando") {
    lista.sort((a, b) => a.dataFim.localeCompare(b.dataFim));
  } else {
    lista.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }

  const total = lista.length;
  const inicio = (filtro.pagina - 1) * filtro.limite;
  const dados = (await Promise.all(lista.slice(inicio, inicio + filtro.limite).map(campanhaCard))).filter((c): c is NonNullable<typeof c> => Boolean(c));

  res.setHeader("Cache-Control", "public, max-age=30");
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

campanhasRouter.get("/campanhas/:slug", async (req, res) => {
  const campanha = await repoCampanhaPorSlug(String(req.params.slug));
  if (!campanha || campanha.status === "RASCUNHO") {
    throw erroNaoEncontrado("Campanha não encontrada.");
  }
  const dto = await campanhaPublica(campanha);
  if (!dto) throw erroNaoEncontrado("Campanha não encontrada.");
  res.setHeader("Cache-Control", "public, max-age=30");
  res.json(dto);
});

campanhasRouter.get("/organizacoes/me/campanhas", exigirOrganizacao, async (req, res) => {
  const { organizacao } = sessao(req);
  const lista = await listarCampanhasPorOrg(organizacao!.id);
  const resolvida = (await Promise.all((lista as any[]).map((c) => campanhaPainel(c)))).filter((c): c is NonNullable<typeof c> => Boolean(c));
  res.json(resolvida);
});

campanhasRouter.get("/organizacoes/me/campanhas/:id", exigirOrganizacao, async (req, res) => {
  const { organizacao } = sessao(req);
  const campanha = await repoCampanhaDoDono(String(req.params.id), organizacao!.id);
  if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
  res.json(await campanhaDetalhe(campanha));
});

campanhasRouter.post("/campanhas", exigirOrganizacao, validarBody(campanhaSchema), async (req, res) => {
  const { organizacao } = sessao(req);
  const dados = req.body as CampanhaInput;
  const hoje = dataHojeSaoPaulo();
  if (dados.dataFim < hoje) {
    throw erroValidacao("O prazo final deve ser hoje ou uma data futura.", [
      { campo: "dataFim", mensagem: "Data no passado." },
    ]);
  }

  const slug = slugUnico(dados.titulo);
  const { campanha } = await criarCampanhaComLinks({
    organizacaoId: organizacao!.id, slug, titulo: dados.titulo, descricao: dados.descricao, categoria: dados.categoria as any,
    meta: money(dados.meta), saldoInformado: "0.00", status: "RASCUNHO" as any, imagemUrl: dados.imagemUrl || null,
    dataInicio: hoje, dataFim: dados.dataFim,
  } as any, REDES.map((rede) => ({ redeSocial: rede as any, codigo: CODIGOS[rede] })));
  res.status(201).json(await campanhaDetalhe(campanha));
});

campanhasRouter.patch(
  "/campanhas/:id",
  exigirOrganizacao, bloquearSenhaTemporaria,
  validarBody(campanhaAtualizacaoSchema),
  async (req, res) => {
    const { organizacao } = sessao(req);
    const campanha = await repoCampanhaDoDono(String(req.params.id), organizacao!.id);
    if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
    if (campanha.status === "SUSPENSA") {
      throw erroProibido("Campanhas suspensas não podem ser editadas.");
    }
    const dados = req.body as Partial<CampanhaInput>;

    if (dados.titulo !== undefined) campanha.titulo = dados.titulo;
    if (dados.descricao !== undefined) campanha.descricao = dados.descricao;
    if (dados.categoria !== undefined) campanha.categoria = dados.categoria;
    if (dados.meta !== undefined) campanha.meta = money(dados.meta);
    if (dados.dataFim !== undefined) campanha.dataFim = dados.dataFim;
    if (dados.imagemUrl !== undefined) campanha.imagemUrl = dados.imagemUrl || null;
    campanha.atualizadoEm = new Date().toISOString();

    res.json(await campanhaDetalhe(campanha));
  },
);

campanhasRouter.post("/campanhas/:id/publicar", exigirOrganizacao, async (req, res) => {
  const { organizacao } = sessao(req);
  const campanha = await repoCampanhaDoDono(String(req.params.id), organizacao!.id);
  if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
  if (!organizacao!.verificada) {
    throw erroProibido(
      "Sua organização ainda não foi verificada. Peça a verificação para publicar campanhas.",
    );
  }
  if (campanha.status === "ATIVA") throw erroConflito("Esta campanha já está publicada.");
  if (campanha.status === "SUSPENSA") throw erroProibido("Campanhas suspensas não podem ser publicadas.");
  if (campanha.dataFim < dataHojeSaoPaulo()) {
    throw erroConflito("Atualize o prazo final antes de publicar.");
  }
  campanha.status = "ATIVA";
  campanha.dataInicio = dataHojeSaoPaulo();
  campanha.atualizadoEm = new Date().toISOString();
  res.json(await campanhaDetalhe(campanha));
});

campanhasRouter.post("/campanhas/:id/encerrar", exigirOrganizacao, async (req, res) => {
  const { organizacao } = sessao(req);
  const campanha = await repoCampanhaDoDono(String(req.params.id), organizacao!.id);
  if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
  if (campanha.status === "SUSPENSA") throw erroProibido("Campanhas suspensas não podem ser encerradas.");
  if (campanha.status === "ENCERRADA") throw erroConflito("Esta campanha já está encerrada.");
  campanha.status = "ENCERRADA";
  campanha.atualizadoEm = new Date().toISOString();
  res.json(await campanhaDetalhe(campanha));
});

campanhasRouter.patch(
  "/campanhas/:id/saldo",
  exigirOrganizacao, bloquearSenhaTemporaria,
  validarBody(saldoSchema),
  async (req, res) => {
    const { organizacao } = sessao(req);
    const campanha = await repoCampanhaDoDono(String(req.params.id), organizacao!.id);
    if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
    if (campanha.status === "SUSPENSA") {
      throw erroProibido("Campanhas suspensas não podem ter o saldo atualizado.");
    }
    const { saldoInformado } = req.body as { saldoInformado: number };
    campanha.saldoInformado = money(saldoInformado);
    campanha.saldoAtualizadoEm = new Date().toISOString();
    campanha.atualizadoEm = new Date().toISOString();
    res.json({
      saldoInformado: campanha.saldoInformado,
      saldoAtualizadoEm: campanha.saldoAtualizadoEm,
      percentual: Math.round((Number(campanha.saldoInformado) / Number(campanha.meta)) * 1000) / 10,
    });
  },
);

campanhasRouter.delete("/campanhas/:id", exigirOrganizacao, async (req, res) => {
  const { organizacao } = sessao(req);
  const campanha = await repoCampanhaDoDono(String(req.params.id), organizacao!.id);
  if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
  if (campanha.status !== "RASCUNHO") {
    throw erroConflito("Apenas campanhas em rascunho podem ser removidas.");
  }
  campanha.excluidoEm = new Date().toISOString();
  res.status(204).end();
});

campanhasRouter.get("/campanhas/:id/links", exigirOrganizacao, async (req, res) => {
  const { organizacao } = sessao(req);
  const campanha = await repoCampanhaDoDono(String(req.params.id), organizacao!.id);
  if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
  res.json(await linksDaCampanha(campanha.id));
});

campanhasRouter.post("/campanhas/:id/links", exigirOrganizacao, bloquearSenhaTemporaria, validarBody(linkRastreavelSchema), async (req, res) => {
  const { organizacao } = sessao(req);
  const campanha = await repoCampanhaDoDono(String(req.params.id), organizacao!.id);
  if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
  if (campanha.status === "SUSPENSA") throw erroProibido("Campanhas suspensas não podem ser alteradas.");
  const dados = req.body as LinkRastreavelInput;
  const existentes = await linksDaCampanha(campanha.id);
  if (existentes.some((l) => l.codigo.toLowerCase() === dados.codigo.toLowerCase())) {
    throw erroConflito("Já existe um link com esse código nesta campanha.");
  }
  await inserirLinks([{ campanhaId: campanha.id, redeSocial: dados.redeSocial, codigo: dados.codigo, rotulo: dados.rotulo }]);
  res.status(201).json(await linksDaCampanha(campanha.id));
});

campanhasRouter.patch("/campanhas/:id/links/:linkId", exigirOrganizacao, bloquearSenhaTemporaria, validarBody(linkRastreavelSchema.partial().refine((v) => Object.keys(v).length > 0, "Informe ao menos um campo.")), async (req, res) => {
  const { organizacao } = sessao(req);
  const campanha = await repoCampanhaDoDono(String(req.params.id), organizacao!.id);
  if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
  if (campanha.status === "SUSPENSA") throw erroProibido("Campanhas suspensas não podem ser alteradas.");
  const dados = req.body as Partial<LinkRastreavelInput>;
  if (dados.codigo) {
    const codigo = dados.codigo;
    const existentes = await linksDaCampanha(campanha.id);
    if (existentes.some((l) => l.id !== String(req.params.linkId) && l.codigo.toLowerCase() === codigo.toLowerCase())) {
      throw erroConflito("Já existe um link com esse código nesta campanha.");
    }
  }
  const atualizado = await atualizarLink(String(req.params.linkId), campanha.id, dados);
  if (!atualizado) throw erroNaoEncontrado("Link não encontrado.");
  res.json(await linksDaCampanha(campanha.id));
});

campanhasRouter.delete("/campanhas/:id/links/:linkId", exigirOrganizacao, bloquearSenhaTemporaria, async (req, res) => {
  const { organizacao } = sessao(req);
  const campanha = await repoCampanhaDoDono(String(req.params.id), organizacao!.id);
  if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
  if (campanha.status === "SUSPENSA") throw erroProibido("Campanhas suspensas não podem ser alteradas.");
  const existentes = await linksDaCampanha(campanha.id);
  if (existentes.length <= 1) throw erroConflito("A campanha precisa ter ao menos um link rastreável.");
  const ok = await excluirLink(String(req.params.linkId), campanha.id);
  if (!ok) throw erroNaoEncontrado("Link não encontrado.");
  res.json(await linksDaCampanha(campanha.id));
});

export { statusEfetivo };
