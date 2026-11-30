import { Router } from "express";
import { and, eq, isNull, sql } from "drizzle-orm";
import { analiseDenunciaSchema, denunciaFiltroSchema, paginacaoSchema, suspensaoSchema, type DenunciaDTO, type VerificacaoOrganizacaoDTO } from "@elosocial/shared";
import { isPg, pg, t, mem } from "../../repos/index";
import { listarDenuncias, listarOrganizacoes, obterCampanhaPorId, obterDenuncia, obterOrganizacao, obterUsuario, salvarCampanha, salvarDenuncia, salvarOrganizacao, salvarUsuario } from "../../repos/index";
import { exigirPerfil, sessao } from "../../middlewares/auth";
import { bloquearSenhaTemporaria } from "../../middlewares/senhaTemporaria";
import { consulta, validarBody, validarConsulta } from "../../middlewares/validar";
import { eqByEmail } from "../../servicos/consultas";
import { erroNaoEncontrado } from "../../lib/erros";
import { gerarHashSenha, gerarSenhaTemporaria } from "../../lib/senha";

export const adminRouter = Router();
adminRouter.use("/admin", exigirPerfil("ADMIN"), bloquearSenhaTemporaria);

async function denunciaDTO(denuncia: any): Promise<DenunciaDTO | null> {
  if (!denuncia) return null;
  const campanha = await obterCampanhaPorId(String(denuncia.campanhaId));
  if (!campanha) return null;
  const usuario = denuncia.usuarioId ? await obterUsuario(String(denuncia.usuarioId)) : null;
  const iso = (v: any) => (v instanceof Date ? v.toISOString() : v ?? null);
  return {
    id: denuncia.id, motivo: denuncia.motivo, descricao: denuncia.descricao ?? null, status: denuncia.status,
    criadaEm: iso(denuncia.criadaEm), analisadaEm: iso(denuncia.analisadaEm), observacaoAdmin: denuncia.observacaoAdmin ?? null,
    usuario: usuario ? { id: (usuario as any).id, nome: (usuario as any).nome, email: (usuario as any).email } : null,
    campanha: { id: (campanha as any).id, slug: (campanha as any).slug, titulo: (campanha as any).titulo, status: (campanha as any).status },
  };
}

adminRouter.get("/admin/denuncias", validarConsulta(denunciaFiltroSchema), async (req, res) => {
  const filtro = consulta<any>(req);
  let lista: any[] = await listarDenuncias() as any[];
  if (filtro.status) lista = lista.filter((d) => d.status === filtro.status);
  const total = lista.length;
  const inicio = (filtro.pagina - 1) * filtro.limite;
  const dados = (await Promise.all(lista.slice(inicio, inicio + filtro.limite).map(denunciaDTO))).filter((d): d is DenunciaDTO => Boolean(d));
  res.json({ dados, meta: { pagina: filtro.pagina, limite: filtro.limite, total, totalPaginas: Math.max(1, Math.ceil(total / filtro.limite)) } });
});

adminRouter.patch("/admin/denuncias/:id", validarBody(analiseDenunciaSchema), async (req, res) => {
  const denuncia = await obterDenuncia(String(req.params.id));
  if (!denuncia) throw erroNaoEncontrado("Denúncia não encontrada.");
  const { status, observacao } = req.body as { status: DenunciaDTO["status"]; observacao?: string };
  const salva = await salvarDenuncia(String((denuncia as any).id), { status: status as any, analisadaEm: new Date(), analisadaPor: sessao(req).usuario.id, observacaoAdmin: observacao || null } as any);
  res.json(await denunciaDTO(salva));
});

adminRouter.post("/admin/campanhas/:id/suspender", validarBody(suspensaoSchema), async (req, res) => {
  const campanha = await obterCampanhaPorId(String(req.params.id));
  if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
  const { motivo } = req.body as { motivo: string };
  await salvarCampanha(String((campanha as any).id), { status: "SUSPENSA" as any, motivoSuspensao: motivo });
  res.json({ id: (campanha as any).id, status: "SUSPENSA", motivoSuspensao: motivo });
});

adminRouter.post("/admin/campanhas/:id/reativar", async (req, res) => {
  const campanha = await obterCampanhaPorId(String(req.params.id));
  if (!campanha) throw erroNaoEncontrado("Campanha não encontrada.");
  await salvarCampanha(String((campanha as any).id), { status: "ATIVA" as any, motivoSuspensao: null });
  res.json({ id: (campanha as any).id, status: "ATIVA" });
});

adminRouter.get("/admin/organizacoes", validarConsulta(paginacaoSchema), async (req, res) => {
  const filtro = consulta<{ pagina: number; limite: number }>(req);
  const verificada = req.query.verificada;
  let lista: any[] = await listarOrganizacoes() as any[];
  if (verificada === "true") lista = lista.filter((o) => o.verificada);
  if (verificada === "false") lista = lista.filter((o) => !o.verificada);
  lista.sort((a,b)=> (a.verificada !== b.verificada ? (a.verificada ? 1 : -1) : String(b.criadoEm).localeCompare(String(a.criadoEm))));
  const total = lista.length;
  const inicio = (filtro.pagina - 1) * filtro.limite;
  const pagina = lista.slice(inicio, inicio + filtro.limite);
  const dados: VerificacaoOrganizacaoDTO[] = [];
  for (const org of pagina) {
    const responsavel = await obterUsuario(String(org.usuarioId));
    let campanhas = 0;
    if (isPg()) { const [r] = await pg().select({ n: sql<number>`count(*)::int` }).from(t.campanhas).where(and(eq(t.campanhas.organizacaoId, org.id), isNull(t.campanhas.excluidoEm))); campanhas = Number(r?.n ?? 0); }
    else { campanhas = mem.campanhas.filter((c) => c.organizacaoId === org.id && !c.excluidoEm).length; }
    const iso = (v:any)=> v instanceof Date ? v.toISOString() : v ?? null;
    dados.push({
      id: org.id, nome: org.nome, documento: org.documento, cidade: org.cidade, uf: org.uf, descricao: org.descricao ?? null,
      verificada: Boolean(org.verificada), verificadaEm: iso(org.verificadaEm), criadaEm: iso(org.criadoEm), campanhas,
      responsavel: responsavel ? { nome: (responsavel as any).nome, email: (responsavel as any).email } : { nome: "—", email: "—" },
    });
  }
  res.json({ dados, meta: { pagina: filtro.pagina, limite: filtro.limite, total, totalPaginas: Math.max(1, Math.ceil(total / filtro.limite)) } });
});

adminRouter.post("/admin/organizacoes/:id/verificar", async (req, res) => {
  const org = await obterOrganizacao(String(req.params.id));
  if (!org) throw erroNaoEncontrado("Organização não encontrada.");
  const salvo = await salvarOrganizacao(String((org as any).id), { verificada: true, verificadaEm: new Date(), verificadaPor: sessao(req).usuario.id } as any);
  res.json({ id: (salvo as any).id, verificada: true, verificadaEm: (salvo as any).verificadaEm instanceof Date ? (salvo as any).verificadaEm.toISOString() : (salvo as any).verificadaEm });
});

adminRouter.post("/admin/organizacoes/:id/remover-verificacao", async (req, res) => {
  const org = await obterOrganizacao(String(req.params.id));
  if (!org) throw erroNaoEncontrado("Organização não encontrada.");
  const salvo = await salvarOrganizacao(String((org as any).id), { verificada: false, verificadaEm: null, verificadaPor: null } as any);
  res.json({ id: (salvo as any).id, verificada: false });
});

adminRouter.post("/admin/usuarios/:id/redefinir-senha", async (req, res) => {
  const usuario = await obterUsuario(String(req.params.id));
  if (!usuario) throw erroNaoEncontrado("Usuário não encontrado.");
  const senhaTemporaria = gerarSenhaTemporaria();
  await salvarUsuario(String((usuario as any).id), { senhaHash: await gerarHashSenha(senhaTemporaria), senhaTemporaria: true } as any);
  res.json({ senhaTemporaria, aviso: "Exiba esta senha uma única vez. Troca obrigatória no próximo acesso." });
});

adminRouter.get("/admin/usuarios/busca", async (req, res) => {
  const email = String(req.query.email ?? "");
  if (!email) { res.json([]); return; }
  const usuario = await eqByEmail(email);
  res.json(usuario ? [{ id: (usuario as any).id, nome: (usuario as any).nome, email: (usuario as any).email, perfil: (usuario as any).perfil }] : []);
});
