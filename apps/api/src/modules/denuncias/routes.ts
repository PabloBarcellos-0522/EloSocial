import { Router } from "express";
import { denunciaSchema, type DenunciaInput } from "@elosocial/shared";
import { db, type DenunciaEntity } from "../../store/db";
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
  (req, res) => {
    const { usuario, organizacao } = sessao(req);
    const campanha = campanhaPorSlug(String(req.params.slug));
    if (!campanha || campanha.status === "RASCUNHO") throw erroNaoEncontrado("Campanha não encontrada.");
    if (organizacao && campanha.organizacaoId === organizacao.id) {
      throw erroProibido("Você não pode denunciar a própria campanha.");
    }

    const jaAberta = db.denuncias.some(
      (d) =>
        d.campanhaId === campanha.id &&
        d.usuarioId === usuario.id &&
        (d.status === "ABERTA" || d.status === "EM_ANALISE"),
    );
    if (jaAberta) throw erroConflito("Você já enviou uma denúncia para esta campanha. Ela está em análise.");

    const dados = req.body as DenunciaInput;
    const denuncia: DenunciaEntity = {
      id: db.id(),
      campanhaId: campanha.id,
      usuarioId: usuario.id,
      motivo: dados.motivo,
      descricao: dados.descricao || null,
      status: "ABERTA",
      criadaEm: new Date().toISOString(),
      analisadaEm: null,
      analisadaPor: null,
      observacaoAdmin: null,
    };
    db.denuncias.push(denuncia);
    res.status(201).json({ id: denuncia.id, status: denuncia.status });
  },
);
