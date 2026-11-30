import { Router } from "express";
import { denunciaSchema, type DenunciaInput } from "@elosocial/shared";
import { criarDenuncia, denunciaAbertaExiste } from "../../repos/index";
import { exigirLogin, sessao } from "../../middlewares/auth";
import { validarBody } from "../../middlewares/validar";
import { limiteDenuncia } from "../../middlewares/limiteTaxa";
import { campanhaPorSlug } from "../../servicos/consultas";
import { erroConflito, erroNaoEncontrado, erroProibido } from "../../lib/erros";

export const denunciasRouter = Router();

denunciasRouter.post(
  "/campanhas/:slug/denuncias",
  limiteDenuncia,
  exigirLogin,
  validarBody(denunciaSchema),
  async (req, res) => {
    const { usuario, organizacao } = sessao(req);
    const campanha = await campanhaPorSlug(String(req.params.slug));
    if (!campanha || campanha.status === "RASCUNHO") throw erroNaoEncontrado("Campanha não encontrada.");
    if (organizacao && (campanha as any).organizacaoId === organizacao.id) {
      throw erroProibido("Você não pode denunciar a própria campanha.");
    }

    const jaAberta = await denunciaAbertaExiste(String((campanha as any).id), usuario.id);
    if (jaAberta) throw erroConflito("Você já enviou uma denúncia para esta campanha. Ela está em análise.");

    const dados = req.body as DenunciaInput;
    const denuncia = await criarDenuncia({ campanhaId: String((campanha as any).id), usuarioId: usuario.id, motivo: dados.motivo as any, descricao: dados.descricao || null, status: "ABERTA" as any } as any);
    res.status(201).json({ id: (denuncia as any).id, status: (denuncia as any).status });
  },
);
