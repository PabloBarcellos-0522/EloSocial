import { and, desc, eq, gte, ilike, inArray, isNull, lte, or, sql } from "drizzle-orm";
import { env } from "../config/env";
import { getDb, t } from "../db/index";
import { db as mem } from "../store/db";

export const isPg = () => env.hasDatabase;
export const pg = () => getDb();
export { mem, t };

const asDate = (v: any) => (v instanceof Date ? v : v ? new Date(v) : null);
const asIso = (v: any) => (v instanceof Date ? v.toISOString() : v ?? null);

export async function listarLinksCampanha(campanhaId: string) {
  if (isPg()) return pg().select().from(t.linksRastreaveis).where(eq(t.linksRastreaveis.campanhaId, campanhaId));
  return mem.links.filter((l) => l.campanhaId === campanhaId);
}

export async function listarAtualizacoesCampanha(campanhaId: string) {
  if (isPg()) return pg().select().from(t.atualizacoes).where(and(eq(t.atualizacoes.campanhaId, campanhaId), isNull(t.atualizacoes.excluidaEm))).orderBy(desc(t.atualizacoes.publicadaEm));
  return mem.atualizacoes.filter((a) => a.campanhaId === campanhaId).sort((a, b) => b.publicadaEm.localeCompare(a.publicadaEm));
}

export async function criarAtualizacao(row: typeof t.atualizacoes.$inferInsert) {
  if (isPg()) { const [r] = await pg().insert(t.atualizacoes).values(row).returning(); return r; }
  const r: any = { ...row, id: mem.id(), publicadaEm: (row as any).publicadaEm ?? new Date().toISOString(), excluidaEm: null };
  mem.atualizacoes.push(r); return r;
}

export async function obterOrganizacao(id: string) {
  if (isPg()) return (await pg().select().from(t.organizacoes).where(eq(t.organizacoes.id, id)).limit(1))[0] ?? null;
  return mem.organizacoes.find((o) => o.id === id) ?? null;
}
export async function listarOrganizacoes() {
  if (isPg()) return pg().select().from(t.organizacoes).where(isNull(t.organizacoes.excluidoEm));
  return mem.organizacoes.filter((o) => !(o as any).excluidoEm);
}
export async function obterOrganizacaoPorUsuario(usuarioId: string) {
  if (isPg()) return (await pg().select().from(t.organizacoes).where(and(eq(t.organizacoes.usuarioId, usuarioId), isNull(t.organizacoes.excluidoEm))).limit(1))[0] ?? null;
  return mem.organizacoes.find((o) => o.usuarioId === usuarioId) ?? null;
}
export async function criarOrganizacao(row: typeof t.organizacoes.$inferInsert) {
  if (isPg()) { const [r] = await pg().insert(t.organizacoes).values(row).returning(); return r; }
  const r: any = { ...row, id: mem.id(), verificada: false, verificadaEm: null, verificadaPor: null, criadoEm: new Date().toISOString(), excluidoEm: null };
  mem.organizacoes.push(r); return r;
}
export async function salvarOrganizacao(id: string, dados: Partial<typeof t.organizacoes.$inferInsert>) {
  if (isPg()) { const [r] = await pg().update(t.organizacoes).set(dados).where(eq(t.organizacoes.id, id)).returning(); return r; }
  const o = mem.organizacoes.find((x) => x.id === id); if (o) Object.assign(o, dados); return o;
}

export async function listarCampanhasPorOrg(orgId: string) {
  if (isPg()) return pg().select().from(t.campanhas).where(and(eq(t.campanhas.organizacaoId, orgId), isNull(t.campanhas.excluidoEm))).orderBy(desc(t.campanhas.criadoEm));
  return mem.campanhas.filter((c) => c.organizacaoId === orgId && !c.excluidoEm).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
}
export async function contarCampanhasAtivasOrg(orgId: string) {
  if (isPg()) { const [r] = await pg().select({ c: sql<number>`count(*)::int` }).from(t.campanhas).where(and(eq(t.campanhas.organizacaoId, orgId), eq(t.campanhas.status, "ATIVA" as any), isNull(t.campanhas.excluidoEm))); return r?.c ?? 0; }
  return mem.campanhas.filter((c) => c.organizacaoId === orgId && c.status === "ATIVA" && !c.excluidoEm).length;
}
export async function obterCampanhaPorId(id: string) {
  if (isPg()) return (await pg().select().from(t.campanhas).where(and(eq(t.campanhas.id, id), isNull(t.campanhas.excluidoEm))).limit(1))[0] ?? null;
  return mem.campanhas.find((c) => c.id === id && !c.excluidoEm) ?? null;
}
export async function obterCampanhaPorSlug(slug: string) {
  if (isPg()) return (await pg().select().from(t.campanhas).where(and(eq(t.campanhas.slug, slug), isNull(t.campanhas.excluidoEm))).limit(1))[0] ?? null;
  return mem.campanhas.find((c) => c.slug === slug && !c.excluidoEm) ?? null;
}
export async function obterCampanhaDoDono(id: string, orgId: string) {
  if (isPg()) return (await pg().select().from(t.campanhas).where(and(eq(t.campanhas.id, id), eq(t.campanhas.organizacaoId, orgId), isNull(t.campanhas.excluidoEm))).limit(1))[0] ?? null;
  return mem.campanhas.find((c) => c.id === id && c.organizacaoId === orgId && !c.excluidoEm) ?? null;
}
export async function listarCampanhasPublicas(filtro?: { pagina:number; limite:number; categoria?:string|null; organizacaoId?:string|null; ordem?:"recentes"|"progresso"|"encerrando" }) {
  if (!filtro) {
    if (isPg()) return pg().select().from(t.campanhas).where(and(inArray(t.campanhas.status, ["ATIVA","ENCERRADA"] as any), isNull(t.campanhas.excluidoEm)));
    return mem.campanhas.filter((c:any) => ["ATIVA","ENCERRADA"].includes(c.status) && !c.excluidoEm);
  }
  let lista: any[];
  if (isPg()) {
    const where: any[] = [isNull(t.campanhas.excluidoEm), inArray(t.campanhas.status, ["ATIVA","ENCERRADA"] as any)];
    if (filtro.categoria) where.push(eq(t.campanhas.categoria, filtro.categoria as any));
    if (filtro.organizacaoId) where.push(eq(t.campanhas.organizacaoId, filtro.organizacaoId));
    lista = await pg().select().from(t.campanhas).where(and(...where));
  } else {
    lista = mem.campanhas.filter((c:any)=>!c.excluidoEm && ["ATIVA","ENCERRADA"].includes(c.status));
    if (filtro.categoria) lista = lista.filter((c:any)=>c.categoria===filtro.categoria);
    if (filtro.organizacaoId) lista = lista.filter((c:any)=>c.organizacaoId===filtro.organizacaoId);
  }
  if (filtro.ordem === 'progresso') lista.sort((a:any,b:any)=>(Number(b.saldoInformado)/Math.max(Number(b.meta),1))-(Number(a.saldoInformado)/Math.max(Number(a.meta),1)));
  else if (filtro.ordem === 'encerrando') lista.sort((a:any,b:any)=>String(a.dataFim).localeCompare(String(b.dataFim)));
  else lista.sort((a:any,b:any)=>String(b.criadoEm).localeCompare(String(a.criadoEm)));
  const total = lista.length; const inicio=(filtro.pagina-1)*filtro.limite;
  return { dados: lista.slice(inicio,inicio+filtro.limite), total };
}

export async function slugCampanhaExiste(slug: string) {
  if (isPg()) { const [r] = await pg().select({ id: t.campanhas.id }).from(t.campanhas).where(eq(t.campanhas.slug, slug)).limit(1); return Boolean(r); }
  return mem.campanhas.some((c:any)=>c.slug===slug);
}

export async function listarIntencoesCampanha(campanhaId: string, filtro:{pagina:number;limite:number;de?:string;ate?:string}) {
  if (isPg()) {
    const links = await pg().select().from(t.linksRastreaveis).where(eq(t.linksRastreaveis.campanhaId, campanhaId));
    const linkIds = new Set(links.map((l:any)=>l.id));
    let ints = await pg().select().from(t.intencoesDoacao);
    ints = ints.filter((i:any)=>linkIds.has(i.linkId));
    if (filtro.de) ints = ints.filter((i:any)=>new Date(i.criadaEm).toISOString() >= `${filtro.de}T00:00:00`);
    if (filtro.ate) ints = ints.filter((i:any)=>new Date(i.criadaEm).toISOString() <= `${filtro.ate}T23:59:59`);
    ints.sort((a:any,b:any)=>new Date(b.criadaEm).getTime()-new Date(a.criadaEm).getTime());
    const total = ints.length; const inicio=(filtro.pagina-1)*filtro.limite;
    const dados = ints.slice(inicio,inicio+filtro.limite).map((i:any)=>{ const link=links.find((l:any)=>l.id===i.linkId); return { id:i.id, valor:String(i.valor), redeSocial: link?.redeSocial ?? 'DIRETO', criadaEm: new Date(i.criadaEm).toISOString() }; });
    return { dados, total };
  }
  const links = mem.links.filter((l:any)=>l.campanhaId===campanhaId);
  const linkIds = new Set(links.map((l:any)=>l.id));
  let lista = mem.intencoes.filter((i:any)=>linkIds.has(i.linkId));
  if (filtro.de) lista = lista.filter((i:any)=>i.criadaEm >= `${filtro.de}T00:00:00`);
  if (filtro.ate) lista = lista.filter((i:any)=>i.criadaEm <= `${filtro.ate}T23:59:59`);
  lista.sort((a:any,b:any)=>String(b.criadaEm).localeCompare(String(a.criadaEm)));
  const total = lista.length; const inicio=(filtro.pagina-1)*filtro.limite;
  const dados = lista.slice(inicio,inicio+filtro.limite).map((i:any)=>{ const link=links.find((l:any)=>l.id===i.linkId); return { id:i.id, valor:i.valor, redeSocial: link?.redeSocial ?? 'DIRETO', criadaEm:i.criadaEm }; });
  return { dados, total };
}
export async function listarTodasCampanhas() {
  if (isPg()) return pg().select().from(t.campanhas).where(isNull(t.campanhas.excluidoEm)).orderBy(desc(t.campanhas.criadoEm));
  return mem.campanhas.filter((c) => !c.excluidoEm).slice().sort((a,b)=>b.criadoEm.localeCompare(a.criadoEm));
}
export async function criarCampanha(row: any) {
  if (isPg()) { const [r] = await pg().insert(t.campanhas).values(row).returning(); return r; }
  const r: any = { ...row, id: mem.id(), saldoInformado: row.saldoInformado ?? "0.00", saldoAtualizadoEm: null, motivoSuspensao: null, criadoEm: new Date().toISOString(), atualizadoEm: new Date().toISOString(), excluidoEm: null };
  mem.campanhas.push(r); return r;
}
export async function criarCampanhaComLinks(campanhaRow: any, linksRows: any[]) {
  if (isPg()) {
    return pg().transaction(async (tx) => {
      const [campanha] = await tx.insert(t.campanhas).values(campanhaRow).returning();
      const links = await tx.insert(t.linksRastreaveis).values(linksRows.map((l) => ({ ...l, campanhaId: campanha.id }))).returning();
      return { campanha, links };
    });
  }
  const campanha: any = { ...campanhaRow, id: mem.id(), saldoInformado: campanhaRow.saldoInformado ?? "0.00", saldoAtualizadoEm: null, motivoSuspensao: null, criadoEm: new Date().toISOString(), atualizadoEm: new Date().toISOString(), excluidoEm: null };
  mem.campanhas.push(campanha);
  const links = linksRows.map((r: any) => ({ ...r, id: mem.id(), campanhaId: campanha.id, totalVisitas: 0, criadoEm: new Date().toISOString() }));
  mem.links.push(...links as any);
  return { campanha, links };
}
export async function salvarCampanha(id: string, dados: any) {
  if (isPg()) { const [r] = await pg().update(t.campanhas).set({ ...dados, atualizadoEm: new Date() }).where(eq(t.campanhas.id, id)).returning(); return r; }
  const c: any = mem.campanhas.find((x) => x.id === id); if (c) Object.assign(c, dados, { atualizadoEm: new Date().toISOString() }); return c;
}

export async function inserirLinks(rows: any[]) {
  if (isPg()) return pg().insert(t.linksRastreaveis).values(rows).returning();
  const created = rows.map((r: any) => ({ ...r, id: mem.id(), totalVisitas: 0, criadoEm: new Date().toISOString() }));
  mem.links.push(...created as any); return created;
}
export async function atualizarLink(id: string, campanhaId: string, dados: any) {
  if (isPg()) {
    const [r] = await pg().update(t.linksRastreaveis).set(dados).where(and(eq(t.linksRastreaveis.id, id), eq(t.linksRastreaveis.campanhaId, campanhaId))).returning();
    return r ?? null;
  }
  const l: any = mem.links.find((x: any) => x.id === id && x.campanhaId === campanhaId);
  if (!l) return null;
  Object.assign(l, dados);
  return l;
}
export async function excluirLink(id: string, campanhaId: string) {
  if (isPg()) {
    const [r] = await pg().delete(t.linksRastreaveis).where(and(eq(t.linksRastreaveis.id, id), eq(t.linksRastreaveis.campanhaId, campanhaId))).returning({ id: t.linksRastreaveis.id });
    return Boolean(r);
  }
  const idx = mem.links.findIndex((x: any) => x.id === id && x.campanhaId === campanhaId);
  if (idx < 0) return false;
  mem.links.splice(idx, 1);
  for (const chave of Array.from(mem.visitasDiarias.keys())) {
    if (chave.startsWith(`${id}:`)) mem.visitasDiarias.delete(chave);
  }
  mem.intencoes = mem.intencoes.filter((i: any) => i.linkId !== id);
  return true;
}
export async function obterLinkPorOrigem(campanhaId: string, codigo: string) {
  if (isPg()) return (await pg().select().from(t.linksRastreaveis).where(and(eq(t.linksRastreaveis.campanhaId, campanhaId), eq(t.linksRastreaveis.codigo, codigo))).limit(1))[0] ?? null;
  return mem.links.find((l) => l.campanhaId === campanhaId && l.codigo === codigo) ?? null;
}

export async function registrarVisita(linkId: string, data: string) {
  if (isPg()) {
    await pg().transaction(async (tx) => {
      await tx.execute(sql`INSERT INTO visitas_diarias (link_id, data, visitas) VALUES (${linkId}::uuid, ${data}::date, 1) ON CONFLICT (link_id, data) DO UPDATE SET visitas = visitas_diarias.visitas + 1`);
      await tx.execute(sql`UPDATE links_rastreaveis SET total_visitas = total_visitas + 1 WHERE id = ${linkId}::uuid`);
    });
    return;
  }
  mem.registrarVisita(linkId, data);
}

export async function txidUsado(txid: string) {
  if (isPg()) { const [r] = await pg().select({ id: t.intencoesDoacao.id }).from(t.intencoesDoacao).where(eq(t.intencoesDoacao.txid, txid)).limit(1); return Boolean(r); }
  return mem.tokenUsado(txid);
}
export async function criarIntencaoPix(row: any) {
  if (isPg()) { return pg().transaction(async (tx) => { const [r] = await tx.insert(t.intencoesDoacao).values(row).returning(); return r; }); }
  const r: any = { ...row, id: mem.id(), criadaEm: new Date().toISOString() }; mem.intencoes.push(r); return r;
}

export async function listarPontos(filtro?: { cidade?: string; uf?: string; tipos?: string[] }) {
  if (isPg()) {
    const conds: any[] = [isNull(t.pontosDoacao.excluidoEm)];
    if (filtro?.cidade) conds.push(ilike(t.pontosDoacao.cidade, filtro.cidade));
    if (filtro?.uf) conds.push(eq(t.pontosDoacao.uf, filtro.uf.toUpperCase()));
    let rows: any[] = await pg().select().from(t.pontosDoacao).where(and(...conds)).orderBy(t.pontosDoacao.nome);
    if (filtro?.tipos?.length) { const set = new Set(filtro.tipos); rows = rows.filter((p: any) => (p.itensAceitos ?? []).some((i: string) => set.has(i) || (set.has("ROUPAS") && i === "COBERTORES"))); }
    return rows;
  }
  let lista = mem.pontos.slice();
  if (filtro?.cidade) { const c = filtro.cidade.toLowerCase(); lista = lista.filter((p) => p.cidade.toLowerCase() === c); }
  if (filtro?.uf) { const uf = filtro.uf.toUpperCase(); lista = lista.filter((p) => p.uf === uf); }
  if (filtro?.tipos?.length) { const set = new Set(filtro.tipos); lista = lista.filter((p) => p.itensAceitos.some((i) => set.has(i) || (set.has("ROUPAS") && i === "COBERTORES"))); }
  return lista.sort((a,b)=>a.nome.localeCompare(b.nome));
}
export async function obterPonto(id: string) { if (isPg()) return (await pg().select().from(t.pontosDoacao).where(and(eq(t.pontosDoacao.id, id), isNull(t.pontosDoacao.excluidoEm))).limit(1))[0] ?? null; return mem.pontos.find((p) => p.id === id) ?? null; }
export async function listarPontosOrg(orgId: string) { if (isPg()) return pg().select().from(t.pontosDoacao).where(and(eq(t.pontosDoacao.organizacaoId, orgId), isNull(t.pontosDoacao.excluidoEm))); return mem.pontos.filter((p) => p.organizacaoId === orgId); }
export async function criarPonto(row: any) { if (isPg()) { const [r] = await pg().insert(t.pontosDoacao).values(row).returning(); return r; } const r: any = { ...row, id: mem.id(), atualizadoEm: new Date().toISOString(), excluidoEm: null }; mem.pontos.push(r); return r; }
export async function salvarPonto(id: string, dados: any) { if (isPg()) { const [r] = await pg().update(t.pontosDoacao).set({ ...dados, atualizadoEm: new Date() }).where(eq(t.pontosDoacao.id, id)).returning(); return r; } const p: any = mem.pontos.find((x) => x.id === id); if (p) Object.assign(p, dados, { atualizadoEm: new Date().toISOString() }); return p; }
export async function excluirPonto(id: string) { if (isPg()) { await pg().update(t.pontosDoacao).set({ excluidoEm: new Date() }).where(eq(t.pontosDoacao.id, id)); return; } mem.pontos = mem.pontos.filter((p) => p.id !== id); }

export async function criarDenuncia(row: any) { if (isPg()) { const [r] = await pg().insert(t.denuncias).values(row).returning(); return r; } const r: any = { ...row, id: mem.id(), status: row.status ?? "ABERTA", criadaEm: new Date().toISOString(), analisadaEm: null, analisadaPor: null, observacaoAdmin: null }; mem.denuncias.push(r); return r; }
export async function listarDenuncias() { if (isPg()) return pg().select().from(t.denuncias).orderBy(desc(t.denuncias.criadaEm)); return mem.denuncias.slice().sort((a,b)=>b.criadaEm.localeCompare(a.criadaEm)); }
export async function obterDenuncia(id: string) { if (isPg()) return (await pg().select().from(t.denuncias).where(eq(t.denuncias.id, id)).limit(1))[0] ?? null; return mem.denuncias.find((d) => d.id === id) ?? null; }
export async function salvarDenuncia(id: string, dados: any) { if (isPg()) { const [r] = await pg().update(t.denuncias).set(dados).where(eq(t.denuncias.id, id)).returning(); return r; } const d: any = mem.denuncias.find((x) => x.id === id); if (d) Object.assign(d, dados); return d; }
export async function denunciaAbertaExiste(campanhaId: string, usuarioId: string) { if (isPg()) { const [r] = await pg().select({ id: t.denuncias.id }).from(t.denuncias).where(and(eq(t.denuncias.campanhaId, campanhaId), eq(t.denuncias.usuarioId, usuarioId), inArray(t.denuncias.status, ["ABERTA","EM_ANALISE"] as any))).limit(1); return Boolean(r); } return mem.denuncias.some((d) => d.campanhaId === campanhaId && d.usuarioId === usuarioId && (d.status === "ABERTA" || d.status === "EM_ANALISE")); }

export async function listarUsuarios() { if (isPg()) return pg().select().from(t.usuarios).orderBy(desc(t.usuarios.criadoEm)); return mem.usuarios.slice(); }
export async function obterUsuario(id: string) { if (isPg()) return (await pg().select().from(t.usuarios).where(eq(t.usuarios.id, id)).limit(1))[0] ?? null; return mem.usuarios.find((u) => u.id === id) ?? null; }
export async function salvarUsuario(id: string, dados: any) { if (isPg()) { const [r] = await pg().update(t.usuarios).set({ ...dados, atualizadoEm: new Date() }).where(eq(t.usuarios.id, id)).returning(); return r; } const u: any = mem.usuarios.find((x) => x.id === id); if (u) Object.assign(u, dados); return u; }

export async function metricasAgregadas(campanhaId: string, de: string | null, ate: string) {
  if (isPg()) {
    const links = await pg().select().from(t.linksRastreaveis).where(eq(t.linksRastreaveis.campanhaId, campanhaId));
    const porRede: any[] = [];
    for (const link of links) {
      const [v] = await pg().select({ total: sql<number>`coalesce(sum(${t.visitasDiarias.visitas}),0)::int` }).from(t.visitasDiarias).where(and(eq(t.visitasDiarias.linkId, link.id), de ? gte(t.visitasDiarias.data, de) : sql`true`, lte(t.visitasDiarias.data, ate)));
      const [c] = await pg().select({ total: sql<number>`count(*)::int` }).from(t.intencoesDoacao).where(and(eq(t.intencoesDoacao.linkId, link.id), eq(t.intencoesDoacao.repetida, false), de ? gte(sql`(${t.intencoesDoacao.criadaEm} at time zone 'America/Sao_Paulo')::date`, de) : sql`true`, lte(sql`(${t.intencoesDoacao.criadaEm} at time zone 'America/Sao_Paulo')::date`, ate)));
      porRede.push({ redeSocial: link.redeSocial, codigo: link.codigo, visitas: Number(v?.total ?? 0), cliques: Number(c?.total ?? 0) });
    }
    return porRede;
  }
  const links = mem.links.filter((l) => l.campanhaId === campanhaId);
  return links.map((link) => ({ redeSocial: link.redeSocial, codigo: link.codigo, visitas: mem.visitasDoLink(link.id, de ?? "0000-01-01", ate), cliques: mem.intencoes.filter((i) => i.linkId === link.id && !i.repetida && (de === null || i.criadaEm.slice(0,10) >= de) && i.criadaEm.slice(0,10) <= ate).length }));
}

export async function estatisticasPublicas() {
  if (isPg()) {
    const [c] = await pg().select({ n: sql<number>`count(*)::int` }).from(t.campanhas).where(and(eq(t.campanhas.status, "ATIVA" as any), isNull(t.campanhas.excluidoEm), gte(t.campanhas.dataFim, sql`(now() at time zone 'America/Sao_Paulo')::date`)));
    const [o] = await pg().select({ n: sql<number>`count(*)::int` }).from(t.organizacoes).where(and(eq(t.organizacoes.verificada, true), isNull(t.organizacoes.excluidoEm)));
    const [p] = await pg().select({ n: sql<number>`count(*)::int` }).from(t.pontosDoacao).where(isNull(t.pontosDoacao.excluidoEm));
    return { campanhasAtivas: Number(c?.n ?? 0), instituicoes: Number(o?.n ?? 0), pontosNoMapa: Number(p?.n ?? 0), taxaPlataforma: "0.00" };
  }
  const { dataHojeSaoPaulo } = await import("@elosocial/shared");
  const hoje = dataHojeSaoPaulo();
  return { campanhasAtivas: mem.campanhas.filter((c) => c.status === "ATIVA" && !c.excluidoEm && c.dataFim >= hoje).length, instituicoes: mem.organizacoes.filter((o) => o.verificada).length, pontosNoMapa: mem.pontos.length, taxaPlataforma: "0.00" };
}
