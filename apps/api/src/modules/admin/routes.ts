import { Router } from "express";
import type { z } from "zod";
import {
  analiseDenunciaSchema,
  denunciaFiltroSchema,
  suspensaoSchema,
  paginacaoSchema,
  type DenunciaDTO,
  type VerificacaoOrganizacaoDTO,
} from "@elosocial/shared";
import { db } from "../../store/db";
import { exigirPerfil, sessao } from "../../middlewares/auth";
import { consulta, validarBody, validarConsulta } from "../../middlewares/validar";
import { campanhaPorId, eqByEmail } from "../../servicos/consultas";
import { erroNaoEncontrado } from "../../lib/erros";
import { gerarSenhaTemporaria, gerarHashSenha } from "../../lib/senha";

export const adminRouter = Router();

adminRouter.use("/admin", exigirPerfil("ADMIN"));

function denunciaDTO(id: string): DenunciaDTO | null {
  const denuncia = db.denuncias.find((d) => d.id === id);
  if (!denuncia) return null;
  const campanha = db.campanhas.find((c) => c.id === denuncia.campanhaId);
  if (!campanha) return null;
  const usuario = db.usuarios.find((u) => u.id === denuncia.usuarioId) ?? null;
  return {
    id: denuncia.id,
    motivo: denuncia.motivo,
    descricao: denuncia.descricao,
    status: denuncia.status,
    criadaEm: denuncia.criadaEm,
    analisadaEm: denuncia.analisadaEm,
    observacaoAdmin: denuncia.observacaoAdmin,
    usuario: usuario ? { id: usuario.id, nome: usuario.nome, email: usuario.email } : null,
    campanha: { id: campanha.id, slug: campanha.slug, titulo: campanha.titulo, status: campanha.status },
  };
}

adminRouter.get("/admin/denuncias", validarConsulta(denunciaFiltroSchema), (req, res) => {
  const filtro = consulta<z.infer<typeof denunciaFiltroSchema>>(req);
  let lista = db.denuncias
    .filter((d) => (filtro.status ? d.status === filtro.status : true))
    .sort((a, b) => b.criadaEm.localeCompare(a.criadaEm));
  const total = lista.length;
  const inicio = (filtro.pagina - 1) * filtro.limite;
  lista = lista.slice(inicio, inicio + filtro.limite);
  res.json({
    dados: lista.map((d) => denunciaDTO(d.id)).filter((d): d is DenunciaDTO => Boolean(d)),
    meta: {
      pagina: filtro.pagina,
      limite: filtro.limite,
      total,
      totalPaginas: Math.max(1, Math.ceil(total / filtro.limite)),
    },
  });
});

adminRouter.patch(
  "/admin/denuncias/:id",
  validarBody(analiseDenunciaSchema),
  (req, res) => {
    const denuncia = db.denuncias.find((d) => d.id === String(req.params.id));
    if (!denuncia) throw erroNaoEncontrado("Denúncia não encontrada.");
    const { status, observacao } = req.body as { status: DenunciaDTO["status"]; observacao?: string };
    denuncia.status = status;
    denuncia.analisadaEm = new Date().toISOString();
    denuncia.analisadaPor = sessao(req).usuario.id;
    denuncia.observacaoAdmin = observacao || null;
    res.json(denunciaDTO(denuncia.id));
  },
);

adminRouter.post("/admin/campanhas/:id/suspender", validarBody(suspensaoSchema), (req, res) => {
  const campanha = campanhaPorId(String(req.params.id));
  if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
  const { motivo } = req.body as { motivo: string };
  campanha.status = "SUSPENSA";
  campanha.motivoSuspensao = motivo;
  campanha.atualizadoEm = new Date().toISOString();
  res.json({ id: campanha.id, status: campanha.status, motivoSuspensao: campanha.motivoSuspensao });
});

adminRouter.post("/admin/campanhas/:id/reativar", (req, res) => {
  const campanha = campanhaPorId(String(req.params.id));
  if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
  campanha.status = "ATIVA";
  campanha.motivoSuspensao = null;
  campanha.atualizadoEm = new Date().toISOString();
  res.json({ id: campanha.id, status: campanha.status });
});

adminRouter.get("/admin/organizacoes", validarConsulta(paginacaoSchema), (req, res) => {
  const filtro = consulta<{ pagina: number; limite: number }>(req);
  const verificada = req.query.verificada;
  let lista = db.organizacoes.slice();
  if (verificada === "true") lista = lista.filter((o) => o.verificada);
  if (verificada === "false") lista = lista.filter((o) => !o.verificada);
  lista.sort((a, b) => {
    if (a.verificada !== b.verificada) return a.verificada ? 1 : -1;
    return b.criadoEm.localeCompare(a.criadoEm);
  });

  const total = lista.length;
  const inicio = (filtro.pagina - 1) * filtro.limite;
  const dados: VerificacaoOrganizacaoDTO[] = lista.slice(inicio, inicio + filtro.limite).map((org) => {
    const responsavel = db.usuarios.find((u) => u.id === org.usuarioId);
    return {
      id: org.id,
      nome: org.nome,
      documento: org.documento,
      cidade: org.cidade,
      uf: org.uf,
      descricao: org.descricao,
      verificada: org.verificada,
      verificadaEm: org.verificadaEm,
      criadaEm: org.criadoEm,
      campanhas: db.campanhas.filter((c) => c.organizacaoId === org.id && !c.excluidoEm).length,
      responsavel: responsavel
        ? { nome: responsavel.nome, email: responsavel.email }
        : { nome: "—", email: "—" },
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
});

adminRouter.post("/admin/organizacoes/:id/verificar", (req, res) => {
  const org = db.organizacoes.find((o) => o.id === String(req.params.id));
  if (!org) throw erroNaoEncontrado("Organização não encontrada.");
  org.verificada = true;
  org.verificadaEm = new Date().toISOString();
  org.verificadaPor = sessao(req).usuario.id;
  res.json({ id: org.id, verificada: org.verificada, verificadaEm: org.verificadaEm });
});

adminRouter.post("/admin/organizacoes/:id/remover-verificacao", (req, res) => {
  const org = db.organizacoes.find((o) => o.id === String(req.params.id));
  if (!org) throw erroNaoEncontrado("Organização não encontrada.");
  org.verificada = false;
  org.verificadaEm = null;
  org.verificadaPor = null;
  res.json({ id: org.id, verificada: org.verificada });
});

adminRouter.post("/admin/usuarios/:id/redefinir-senha", async (req, res) => {
  const usuario = db.usuarios.find((u) => u.id === String(req.params.id));
  if (!usuario) throw erroNaoEncontrado("Usuário não encontrado.");
  const senhaTemporaria = gerarSenhaTemporaria();
  usuario.senhaHash = await gerarHashSenha(senhaTemporaria);
  res.json({ senhaTemporaria, aviso: "Exiba esta senha uma única vez e peça a troca no próximo acesso." });
});

adminRouter.get("/admin/usuarios/busca", (req, res) => {
  const email = String(req.query.email ?? "");
  if (!email) {
    res.json([]);
    return;
  }
  const usuario = eqByEmail(email);
  res.json(
    usuario
      ? [{ id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil }]
      : [],
  );
});
