import { Router } from "express";
import type { z } from "zod";
import { geocodificacaoSchema, pontoFiltroSchema, pontoSchema, type PontoInput } from "@elosocial/shared";
import { criarPonto, excluirPonto, listarPontos, listarPontosOrg, obterPonto, salvarPonto } from "../../repos/index";
import { exigirOrganizacao, sessao } from "../../middlewares/auth";
import { bloquearSenhaTemporaria } from "../../middlewares/senhaTemporaria";
import { consulta, validarBody, validarConsulta } from "../../middlewares/validar";
import { pontoDTO } from "../../servicos/apresentacao";
import { erroNaoEncontrado, erroProibido } from "../../lib/erros";
import { env } from "../../config/env";

export const pontosRouter = Router();

type FiltroPontos = z.infer<typeof pontoFiltroSchema>;

pontosRouter.get("/pontos-doacao", validarConsulta(pontoFiltroSchema), async (req, res) => {
  const filtro = consulta<FiltroPontos>(req);
  const lista = await listarPontos({ cidade: filtro.cidade, uf: filtro.uf, tipos: filtro.tipo as any });
  const dados = (await Promise.all((lista as any[]).map(pontoDTO))).filter((p): p is NonNullable<typeof p> => Boolean(p));
  res.setHeader("Cache-Control", "public, max-age=30");
  res.json(dados);
});

pontosRouter.get("/pontos-doacao/:id", async (req, res) => {
  const ponto = await obterPonto(String(req.params.id));
  const dto = ponto ? await pontoDTO(ponto) : null;
  if (!dto) throw erroNaoEncontrado("Ponto de doação não encontrado.");
  res.json(dto);
});

pontosRouter.get("/organizacoes/me/pontos-doacao", exigirOrganizacao, bloquearSenhaTemporaria, async (req, res) => {
  const { organizacao } = sessao(req);
  const dados = (await Promise.all((await listarPontosOrg(organizacao!.id) as any[]).map(pontoDTO))).filter((p): p is NonNullable<typeof p> => Boolean(p));
  res.json(dados);
});

pontosRouter.post("/pontos-doacao", exigirOrganizacao, bloquearSenhaTemporaria, validarBody(pontoSchema), async (req, res) => {
  const { organizacao } = sessao(req);
  const dados = req.body as PontoInput;
  const ponto = await criarPonto({ organizacaoId: organizacao!.id, nome: dados.nome, endereco: dados.endereco, cidade: dados.cidade, uf: dados.uf, latitude: dados.latitude, longitude: dados.longitude, itensAceitos: dados.itensAceitos as any, horario: dados.horario } as any);
  res.status(201).json(await pontoDTO(ponto));
});

pontosRouter.patch("/pontos-doacao/:id", exigirOrganizacao, bloquearSenhaTemporaria, validarBody(pontoSchema), async (req, res) => {
  const { organizacao } = sessao(req);
  const ponto = await obterPonto(String(req.params.id));
  if (!ponto) throw erroNaoEncontrado("Ponto de doação não encontrado.");
  if ((ponto as any).organizacaoId !== organizacao!.id) throw erroProibido();
  const dados = req.body as PontoInput;
  const salvo = await salvarPonto((ponto as any).id, { nome: dados.nome, endereco: dados.endereco, cidade: dados.cidade, uf: dados.uf, latitude: dados.latitude, longitude: dados.longitude, itensAceitos: dados.itensAceitos as any, horario: dados.horario });
  res.json(await pontoDTO(salvo));
});

pontosRouter.delete("/pontos-doacao/:id", exigirOrganizacao, bloquearSenhaTemporaria, async (req, res) => {
  const { organizacao } = sessao(req);
  const ponto = await obterPonto(String(req.params.id));
  if (!ponto) throw erroNaoEncontrado("Ponto de doação não encontrado.");
  if ((ponto as any).organizacaoId !== organizacao!.id) throw erroProibido();
  await excluirPonto((ponto as any).id);
  res.status(204).end();
});

pontosRouter.get("/geocodificacao", exigirOrganizacao, bloquearSenhaTemporaria, validarConsulta(geocodificacaoSchema), async (req, res) => {
  const { q } = consulta<{ q: string }>(req);
  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("q", q);
    url.searchParams.set("limit", "5");
    url.searchParams.set("countrycodes", "br");
    const resposta = await fetch(url, {
      headers: { "User-Agent": env.NOMINATIM_USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(6000),
    });
    if (!resposta.ok) {
      res.json([]);
      return;
    }
    const dados = (await resposta.json()) as Array<{ display_name: string; lat: string; lon: string }>;
    res.json(
      dados.map((d) => ({
        rotulo: d.display_name,
        latitude: Number(d.lat),
        longitude: Number(d.lon),
      })),
    );
  } catch {
    res.json([]);
  }
});
