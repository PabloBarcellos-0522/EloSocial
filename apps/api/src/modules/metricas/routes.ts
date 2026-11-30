import { Router } from "express";
import { z } from "zod";
import { intencoesFiltroSchema, periodoSchema, type IntencaoDoacaoDTO } from "@elosocial/shared";
import { db } from "../../store/db";
import { exigirOrganizacao, sessao } from "../../middlewares/auth";
import { bloquearSenhaTemporaria } from "../../middlewares/senhaTemporaria";
import { consulta, validarConsulta } from "../../middlewares/validar";
import { campanhaDoDono } from "../../servicos/consultas";
import { listarIntencoesCampanha } from "../../repos/index";
import { calcularMetricas } from "../../servicos/metricas";
import { erroNaoEncontrado } from "../../lib/erros";

export const metricasRouter = Router();

const periodoQuery = z.object({ periodo: periodoSchema.default("30d") });

metricasRouter.get(
  "/campanhas/:id/metricas",
  exigirOrganizacao, bloquearSenhaTemporaria,
  validarConsulta(periodoQuery),
  async (req, res) => {
    const { organizacao } = sessao(req);
    const campanha = await campanhaDoDono(String(req.params.id), organizacao!.id);
    if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
    const { periodo } = consulta<{ periodo: z.infer<typeof periodoSchema> }>(req);
    res.json(await calcularMetricas(campanha as any, periodo as any));
  },
);

metricasRouter.get(
  "/campanhas/:id/intencoes",
  exigirOrganizacao, bloquearSenhaTemporaria,
  validarConsulta(intencoesFiltroSchema),
  async (req, res) => {
    const { organizacao } = sessao(req);
    const campanha = await campanhaDoDono(String(req.params.id), organizacao!.id);
    if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");

    const filtro = consulta<{ pagina: number; limite: number; de?: string; ate?: string }>(req);
    const links = db.links.filter((l) => l.campanhaId === campanha.id);
    const linkIds = new Set(links.map((l) => l.id));

    let lista = db.intencoes
      .filter((i) => linkIds.has(i.linkId))
      .filter((i) => (filtro.de ? i.criadaEm >= `${filtro.de}T00:00:00` : true))
      .filter((i) => (filtro.ate ? i.criadaEm <= `${filtro.ate}T23:59:59` : true))
      .sort((a, b) => b.criadaEm.localeCompare(a.criadaEm));

    const total = lista.length;
    const inicio = (filtro.pagina - 1) * filtro.limite;
    lista = lista.slice(inicio, inicio + filtro.limite);

    const dados: IntencaoDoacaoDTO[] = lista.map((i) => {
      const link = links.find((l) => l.id === i.linkId);
      return {
        id: i.id,
        valor: i.valor,
        redeSocial: link?.redeSocial ?? "DIRETO",
        criadaEm: i.criadaEm,
      };
    });

    res.json({
      dados,
      meta: {
        pagina: filtro.pagina,
        limite: filtro.limite,
        total,
        totalPaginas: Math.max(1, Math.ceil(total / filtro.limite)),
      },
    });
  },
);
