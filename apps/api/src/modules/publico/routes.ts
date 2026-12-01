import { Router } from "express";
import { dataHojeSaoPaulo, mascararChavePix, pixSchema, visitaSchema } from "@elosocial/shared";
import { validarBody } from "../../middlewares/validar";
import { limitePix, limiteVisita } from "../../middlewares/limiteTaxa";
import { erroConflito, erroNaoEncontrado } from "../../lib/erros";
import { gerarQrCodeSvg, gerarTxid, montarPayloadPix } from "../../pix/pix";
import { campanhaVisivel } from "../../servicos/apresentacao";
import { criarIntencaoPix, estatisticasPublicas, obterCampanhaPorSlug, obterLinkPorOrigem, obterOrganizacao, registrarVisita, txidUsado } from "../../repos/index";

export const publicoRouter = Router();

publicoRouter.post("/public/campanhas/:slug/visitas", limiteVisita, validarBody(visitaSchema), async (req, res) => {
  const campanha = await obterCampanhaPorSlug(String(req.params.slug));
  if (!campanha || !campanhaVisivel(campanha as any)) { res.status(204).end(); return; }
  const origem = String((req.body as { src?: string | null }).src ?? "direto");
  const link = await obterLinkPorOrigem(String((campanha as any).id), origem);
  if (link) await registrarVisita(String((link as any).id), dataHojeSaoPaulo());
  res.status(204).end();
});

publicoRouter.post("/public/campanhas/:slug/pix", limitePix, validarBody(pixSchema), async (req, res) => {
  const campanha = await obterCampanhaPorSlug(String(req.params.slug));
  if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
  if ((campanha as any).status === "SUSPENSA") throw erroConflito("Esta campanha está suspensa. O Pix não pode ser gerado.");
  if (!campanhaVisivel(campanha as any)) throw erroConflito("Esta campanha está encerrada. O Pix não pode ser gerado.");
  const organizacao = await obterOrganizacao(String((campanha as any).organizacaoId));
  if (!organizacao) throw erroNaoEncontrado("Organização não encontrada.");

  const { valor, src, repetida } = req.body as { valor: number; src?: string | null; repetida?: boolean };
  let link = await obterLinkPorOrigem(String((campanha as any).id), src ?? "direto");
  if (!link) link = await obterLinkPorOrigem(String((campanha as any).id), "dir");
  if (!link) throw erroNaoEncontrado("Link de origem inválido.");

  const txid = await (async () => {
    for (let i = 0; i < 20; i++) { const t = gerarTxid(() => false); if (!(await txidUsado(t))) return t; }
    throw erroConflito("Não foi possível gerar um identificador Pix único.");
  })();

  const payload = montarPayloadPix({
    chave: String((organizacao as any).chavePix),
    nomeRecebedor: String((organizacao as any).nome),
    cidade: String((organizacao as any).cidade),
    valor: Number(valor).toFixed(2),
    txid,
  });
  const qrCodeSvg = await gerarQrCodeSvg(payload);
  await criarIntencaoPix({ linkId: String((link as any).id), valor: Number(valor).toFixed(2), txid, repetida: Boolean(repetida) } as any);

  res.status(201).json({
    valor: Number(valor).toFixed(2), payload, qrCodeSvg, txid,
    recebedor: { nome: (organizacao as any).nome, cidade: (organizacao as any).cidade, chaveMascarada: mascararChavePix((organizacao as any).tipoChavePix, String((organizacao as any).chavePix)) },
    geradoEm: new Date().toISOString(),
  });
});

publicoRouter.get("/public/estatisticas", async (_req, res) => {
  res.setHeader("Cache-Control", "public, max-age=30");
  res.json(await estatisticasPublicas());
});
