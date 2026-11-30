import { db, type CampanhaEntity, type UsuarioEntity } from "../store/db";

export function eqByEmail(email: string): UsuarioEntity | undefined {
  const alvo = email.trim().toLowerCase();
  return db.usuarios.find((u) => u.email.toLowerCase() === alvo);
}

export function campanhaPorSlug(slug: string): CampanhaEntity | undefined {
  return db.campanhas.find((c) => c.slug === slug && !c.excluidoEm);
}

export function campanhaPorId(id: string): CampanhaEntity | undefined {
  return db.campanhas.find((c) => c.id === id && !c.excluidoEm);
}

export function campanhaDoDono(id: string, organizacaoId: string): CampanhaEntity | undefined {
  return db.campanhas.find(
    (c) => c.id === id && c.organizacaoId === organizacaoId && !c.excluidoEm,
  );
}

export function linkDaCampanhaPorOrigem(campanhaId: string, codigo: string | null | undefined) {
  const codigoNormalizado = (codigo ?? "dir").trim().toLowerCase();
  return db.links.find((l) => l.campanhaId === campanhaId && l.codigo === codigoNormalizado);
}
