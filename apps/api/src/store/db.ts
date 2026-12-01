import { randomUUID } from "node:crypto";
import type { Categoria, ItemDoacao, MotivoDenuncia, Perfil, RedeSocial, StatusCampanha, StatusDenuncia, TipoChavePix } from "@elosocial/shared";

export interface UsuarioEntity {
  id: string;
  nome: string;
  email: string;
  senhaHash: string;
  perfil: Perfil;
  senhaTemporaria?: boolean;
  ativo: boolean;
  criadoEm: string;
  excluidoEm: string | null;
}

export interface OrganizacaoEntity {
  id: string;
  usuarioId: string;
  nome: string;
  documento: string;
  descricao: string | null;
  cidade: string;
  uf: string;
  tipoChavePix: TipoChavePix;
  chavePix: string;
  verificada: boolean;
  verificadaEm: string | null;
  verificadaPor: string | null;
  criadoEm: string;
}

export interface CampanhaEntity {
  id: string;
  organizacaoId: string;
  slug: string;
  titulo: string;
  descricao: string;
  categoria: Categoria;
  meta: string;
  saldoInformado: string;
  saldoAtualizadoEm: string | null;
  status: StatusCampanha;
  imagemUrl: string | null;
  dataInicio: string;
  dataFim: string;
  motivoSuspensao: string | null;
  criadoEm: string;
  atualizadoEm: string;
  excluidoEm: string | null;
}

export interface LinkEntity {
  id: string;
  campanhaId: string;
  redeSocial: RedeSocial;
  codigo: string;
  rotulo?: string | null;
  totalVisitas: number;
}

export interface IntencaoEntity {
  id: string;
  linkId: string;
  valor: string;
  txid: string;
  repetida: boolean;
  criadaEm: string;
}

export interface AtualizacaoEntity {
  id: string;
  campanhaId: string;
  titulo: string;
  texto: string;
  valorRecebido: string | null;
  fotoUrl: string | null;
  publicadaEm: string;
}

export interface PontoEntity {
  id: string;
  organizacaoId: string;
  nome: string;
  endereco: string;
  cidade: string;
  uf: string;
  latitude: number;
  longitude: number;
  itensAceitos: ItemDoacao[];
  horario: string;
  atualizadoEm: string;
}

export interface DenunciaEntity {
  id: string;
  campanhaId: string;
  usuarioId: string | null;
  motivo: MotivoDenuncia;
  descricao: string | null;
  status: StatusDenuncia;
  criadaEm: string;
  analisadaEm: string | null;
  analisadaPor: string | null;
  observacaoAdmin: string | null;
}

class Database {
  usuarios: UsuarioEntity[] = [];
  organizacoes: OrganizacaoEntity[] = [];
  campanhas: CampanhaEntity[] = [];
  links: LinkEntity[] = [];
  visitasDiarias = new Map<string, number>();
  intencoes: IntencaoEntity[] = [];
  atualizacoes: AtualizacaoEntity[] = [];
  pontos: PontoEntity[] = [];
  denuncias: DenunciaEntity[] = [];

  id(): string {
    return randomUUID();
  }

  chaveVisita(linkId: string, data: string): string {
    return `${linkId}::${data}`;
  }

  registrarVisita(linkId: string, data: string, quantidade = 1): void {
    const chave = this.chaveVisita(linkId, data);
    this.visitasDiarias.set(chave, (this.visitasDiarias.get(chave) ?? 0) + quantidade);
    const link = this.links.find((l) => l.id === linkId);
    if (link) link.totalVisitas += quantidade;
  }

  visitasDoLink(linkId: string, de: string, ate: string): number {
    let total = 0;
    for (const [chave, valor] of this.visitasDiarias) {
      const [id, data] = chave.split("::");
      if (id === linkId && data >= de && data <= ate) total += valor;
    }
    return total;
  }

  tokenUsado(txid: string): boolean {
    return this.intencoes.some((i) => i.txid === txid);
  }
}

export const db = new Database();
