import { Router } from "express";
import { atualizacaoSchema, type AtualizacaoInput } from "@elosocial/shared";
import { db, type AtualizacaoEntity } from "../../store/db";
import { exigirOrganizacao, sessao } from "../../middlewares/auth";
import { validarBody } from "../../middlewares/validar";
import { campanhaDoDono, campanhaPorSlug } from "../../servicos/consultas";
import { atualizacaoDTO, atualizacoesDaCampanha } from "../../servicos/apresentacao";
import { erroNaoEncontrado, erroProibido } from "../../lib/erros";

export const atualizacoesRouter = Router();

atualizacoesRouter.get("/campanhas/:slug/atualizacoes", (req, res) => {
  const campanha = campanhaPorSlug(String(req.params.slug));
  if (!campanha || campanha.status === "RASCUNHO") {
    throw erroNaoEncontrado("Campanha não encontrada.");
  }
  res.setHeader("Cache-Control", "public, max-age=30");
  res.json(atualizacoesDaCampanha(campanha.id));
});

atualizacoesRouter.post(
  "/campanhas/:id/atualizacoes",
  exigirOrganizacao,
  validarBody(atualizacaoSchema),
  (req, res) => {
    const { organizacao } = sessao(req);
    const campanha = campanhaDoDono(String(req.params.id), organizacao!.id);
    if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
    if (campanha.status === "SUSPENSA") throw erroProibido("Campanhas suspensas não recebem atualizações.");

    const dados = req.body as AtualizacaoInput;
    const atualizacao: AtualizacaoEntity = {
      id: db.id(),
      campanhaId: campanha.id,
      titulo: dados.titulo,
      texto: dados.texto,
      valorRecebido:
        dados.valorRecebido === undefined || dados.valorRecebido === null || dados.valorRecebido === ""
          ? null
          : Number(dados.valorRecebido).toFixed(2),
      fotoUrl: dados.fotoUrl || null,
      publicadaEm: new Date().toISOString(),
    };
    db.atualizacoes.push(atualizacao);
    res.status(201).json(atualizacaoDTO(atualizacao));
  },
);

atualizacoesRouter.delete("/atualizacoes/:id", exigirOrganizacao, (req, res) => {
  const { organizacao } = sessao(req);
  const atualizacao = db.atualizacoes.find((a) => a.id === String(req.params.id));
  if (!atualizacao) throw erroNaoEncontrado("Atualização não encontrada.");
  const campanha = campanhaDoDono(atualizacao.campanhaId, organizacao!.id);
  if (!campanha) throw erroNaoEncontrado("Atualização não encontrada.");
  db.atualizacoes = db.atualizacoes.filter((a) => a.id !== atualizacao.id);
  res.status(204).end();
});
