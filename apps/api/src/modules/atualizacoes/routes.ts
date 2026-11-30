import { Router } from "express";
import { atualizacaoSchema, type AtualizacaoInput } from "@elosocial/shared";
import { criarAtualizacao, pg, t, isPg, mem } from "../../repos/index";
import { eq } from "drizzle-orm";
import { exigirOrganizacao, sessao } from "../../middlewares/auth";
import { bloquearSenhaTemporaria } from "../../middlewares/senhaTemporaria";
import { validarBody } from "../../middlewares/validar";
import { campanhaDoDono, campanhaPorSlug } from "../../servicos/consultas";
import { atualizacaoDTO, atualizacoesDaCampanha } from "../../servicos/apresentacao";
import { erroNaoEncontrado, erroProibido } from "../../lib/erros";

export const atualizacoesRouter = Router();

atualizacoesRouter.get("/campanhas/:slug/atualizacoes", async (req, res) => {
  const campanha = await campanhaPorSlug(String(req.params.slug));
  if (!campanha || campanha.status === "RASCUNHO") {
    throw erroNaoEncontrado("Campanha não encontrada.");
  }
  res.setHeader("Cache-Control", "public, max-age=30");
  res.json(await atualizacoesDaCampanha(campanha.id));
});

atualizacoesRouter.post(
  "/campanhas/:id/atualizacoes",
  exigirOrganizacao, bloquearSenhaTemporaria,
  validarBody(atualizacaoSchema),
  async (req, res) => {
    const { organizacao } = sessao(req);
    const campanha = await campanhaDoDono(String(req.params.id), organizacao!.id);
    if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
    if (campanha.status === "SUSPENSA") throw erroProibido("Campanhas suspensas não recebem atualizações.");

    const dados = req.body as AtualizacaoInput;
    const atualizacao = await criarAtualizacao({
      campanhaId: String((campanha as any).id), titulo: dados.titulo, texto: dados.texto,
      valorRecebido: dados.valorRecebido === undefined || dados.valorRecebido === null || dados.valorRecebido === "" ? null : Number(dados.valorRecebido).toFixed(2),
      fotoUrl: dados.fotoUrl || null, publicadaEm: new Date(),
    } as any);
    res.status(201).json(atualizacaoDTO(atualizacao));
  },
);

atualizacoesRouter.delete("/atualizacoes/:id", exigirOrganizacao, bloquearSenhaTemporaria, async (req, res) => {
  const { organizacao } = sessao(req);
  const id = String(req.params.id);
  let atualizacao: any = null;
  if (isPg()) { atualizacao = (await pg().select().from(t.atualizacoes).where(eq(t.atualizacoes.id, id)).limit(1))[0] ?? null; }
  else { atualizacao = mem.atualizacoes.find((a) => a.id === id) ?? null; }
  if (!atualizacao) throw erroNaoEncontrado("Atualização não encontrada.");
  const campanha = await campanhaDoDono(String(atualizacao.campanhaId), organizacao!.id);
  if (!campanha) throw erroNaoEncontrado("Atualização não encontrada.");
  if (isPg()) await pg().update(t.atualizacoes).set({ excluidaEm: new Date() }).where(eq(t.atualizacoes.id, id));
  else mem.atualizacoes = mem.atualizacoes.filter((a) => a.id !== id);
  res.status(204).end();
});
