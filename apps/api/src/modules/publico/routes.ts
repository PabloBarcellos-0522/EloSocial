import { Router } from "express";
import {
  dataHojeSaoPaulo,
  mascararChavePix,
  pixSchema,
  visitaSchema,
  type EstatisticasDTO,
} from "@elosocial/shared";
import { db } from "../../store/db";
import { campanhaPorSlug, linkDaCampanhaPorOrigem } from "../../servicos/consultas";
import { campanhaVisivel } from "../../servicos/apresentacao";
import { validarBody } from "../../middlewares/validar";
import { limitePix, limiteVisita } from "../../middlewares/limiteTaxa";
import { erroConflito, erroNaoEncontrado } from "../../lib/erros";
import { gerarQrCodeSvg, gerarTxid, montarPayloadPix } from "../../pix/pix";

export const publicoRouter = Router();

publicoRouter.post(
  "/public/campanhas/:slug/visitas",
  limiteVisita,
  validarBody(visitaSchema),
  (req, res) => {
    const campanha = campanhaPorSlug(String(req.params.slug));
    if (!campanha || !campanhaVisivel(campanha)) {
      res.status(204).end();
      return;
    }
    const link = linkDaCampanhaPorOrigem(campanha.id, (req.body as { src?: string | null }).src);
    if (link) db.registrarVisita(link.id, dataHojeSaoPaulo());
    res.status(204).end();
  },
);

publicoRouter.post(
  "/public/campanhas/:slug/pix",
  limitePix,
  validarBody(pixSchema),
  async (req, res) => {
    const campanha = campanhaPorSlug(String(req.params.slug));
    if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
    if (campanha.status === "SUSPENSA") {
      throw erroConflito("Esta campanha está suspensa. O Pix não pode ser gerado.");
    }
    if (!campanhaVisivel(campanha)) {
      throw erroConflito("Esta campanha está encerrada. O Pix não pode ser gerado.");
    }
    const organizacao = db.organizacoes.find((o) => o.id === campanha.organizacaoId);
    if (!organizacao) throw erroNaoEncontrado("Organização não encontrada.");

    const { valor, src, repetida } = req.body as { valor: number; src?: string | null; repetida?: boolean };
    const link = linkDaCampanhaPorOrigem(campanha.id, src);
    if (!link) throw erroNaoEncontrado("Link de origem inválido.");

    const txid = gerarTxid((t) => db.tokenUsado(t));
    const payload = montarPayloadPix({
      chave: organizacao.chavePix,
      nomeRecebedor: organizacao.nome,
      cidade: organizacao.cidade,
      valor: valor.toFixed(2),
      txid,
    });
    const qrCodeSvg = await gerarQrCodeSvg(payload);

    db.intencoes.push({
      id: db.id(),
      linkId: link.id,
      valor: Number(valor).toFixed(2),
      txid,
      repetida: Boolean(repetida),
      criadaEm: new Date().toISOString(),
    });

    res.status(201).json({
      valor: Number(valor).toFixed(2),
      payload,
      qrCodeSvg,
      txid,
      recebedor: {
        nome: organizacao.nome,
        cidade: organizacao.cidade,
        chaveMascarada: mascararChavePix(organizacao.tipoChavePix, organizacao.chavePix),
      },
      geradoEm: new Date().toISOString(),
    });
  },
);

publicoRouter.get("/public/estatisticas", (_req, res) => {
  const campanhasAtivas = db.campanhas.filter((c) => campanhaVisivel(c)).length;
  const instituicoes = db.organizacoes.filter((o) => o.verificada).length;
  const pontosNoMapa = db.pontos.length;
  const resposta: EstatisticasDTO = {
    campanhasAtivas,
    instituicoes,
    pontosNoMapa,
    taxaPlataforma: "0.00",
  };
  res.setHeader("Cache-Control", "public, max-age=30");
  res.json(resposta);
});
