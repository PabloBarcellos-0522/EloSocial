import { Router } from "express";
import type { z } from "zod";
import { geocodificacaoSchema, pontoFiltroSchema, pontoSchema, type PontoInput } from "@elosocial/shared";
import { db, type PontoEntity } from "../../store/db";
import { exigirOrganizacao, sessao } from "../../middlewares/auth";
import { consulta, validarBody, validarConsulta } from "../../middlewares/validar";
import { pontoDTO } from "../../servicos/apresentacao";
import { erroNaoEncontrado, erroProibido } from "../../lib/erros";
import { env } from "../../config/env";

export const pontosRouter = Router();

type FiltroPontos = z.infer<typeof pontoFiltroSchema>;

pontosRouter.get("/pontos-doacao", validarConsulta(pontoFiltroSchema), (req, res) => {
  const filtro = consulta<FiltroPontos>(req);
  let lista = db.pontos.slice();

  if (filtro.cidade) {
    const cidade = filtro.cidade.toLowerCase();
    lista = lista.filter((p) => p.cidade.toLowerCase() === cidade);
  }
  if (filtro.uf) {
    const uf = filtro.uf.toUpperCase();
    lista = lista.filter((p) => p.uf === uf);
  }
  if (filtro.tipo && filtro.tipo.length > 0) {
    const tipos = new Set(filtro.tipo);
    lista = lista.filter((p) =>
      p.itensAceitos.some((item) => {
        if (tipos.has(item)) return true;
        if (tipos.has("ROUPAS") && item === "COBERTORES") return true;
        return false;
      }),
    );
  }

  lista.sort((a, b) => a.nome.localeCompare(b.nome));
  const dados = lista.map(pontoDTO).filter((p): p is NonNullable<typeof p> => Boolean(p));
  res.setHeader("Cache-Control", "public, max-age=30");
  res.json(dados);
});

pontosRouter.get("/pontos-doacao/:id", (req, res) => {
  const ponto = db.pontos.find((p) => p.id === String(req.params.id));
  const dto = ponto ? pontoDTO(ponto) : null;
  if (!dto) throw erroNaoEncontrado("Ponto de doação não encontrado.");
  res.json(dto);
});

pontosRouter.get("/organizacoes/me/pontos-doacao", exigirOrganizacao, (req, res) => {
  const { organizacao } = sessao(req);
  const dados = db.pontos
    .filter((p) => p.organizacaoId === organizacao!.id)
    .map(pontoDTO)
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  res.json(dados);
});

pontosRouter.post("/pontos-doacao", exigirOrganizacao, validarBody(pontoSchema), (req, res) => {
  const { organizacao } = sessao(req);
  const dados = req.body as PontoInput;
  const ponto: PontoEntity = {
    id: db.id(),
    organizacaoId: organizacao!.id,
    nome: dados.nome,
    endereco: dados.endereco,
    cidade: dados.cidade,
    uf: dados.uf,
    latitude: dados.latitude,
    longitude: dados.longitude,
    itensAceitos: dados.itensAceitos,
    horario: dados.horario,
    atualizadoEm: new Date().toISOString(),
  };
  db.pontos.push(ponto);
  res.status(201).json(pontoDTO(ponto));
});

pontosRouter.patch("/pontos-doacao/:id", exigirOrganizacao, validarBody(pontoSchema), (req, res) => {
  const { organizacao } = sessao(req);
  const ponto = db.pontos.find((p) => p.id === String(req.params.id));
  if (!ponto) throw erroNaoEncontrado("Ponto de doação não encontrado.");
  if (ponto.organizacaoId !== organizacao!.id) throw erroProibido();
  const dados = req.body as PontoInput;
  ponto.nome = dados.nome;
  ponto.endereco = dados.endereco;
  ponto.cidade = dados.cidade;
  ponto.uf = dados.uf;
  ponto.latitude = dados.latitude;
  ponto.longitude = dados.longitude;
  ponto.itensAceitos = dados.itensAceitos;
  ponto.horario = dados.horario;
  ponto.atualizadoEm = new Date().toISOString();
  res.json(pontoDTO(ponto));
});

pontosRouter.delete("/pontos-doacao/:id", exigirOrganizacao, (req, res) => {
  const { organizacao } = sessao(req);
  const ponto = db.pontos.find((p) => p.id === String(req.params.id));
  if (!ponto) throw erroNaoEncontrado("Ponto de doação não encontrado.");
  if (ponto.organizacaoId !== organizacao!.id) throw erroProibido();
  db.pontos = db.pontos.filter((p) => p.id !== ponto.id);
  res.status(204).end();
});

pontosRouter.get("/geocodificacao", exigirOrganizacao, validarConsulta(geocodificacaoSchema), async (req, res) => {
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
