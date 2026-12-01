import type {
  Categoria,
  ItemDoacao,
  MotivoDenuncia,
  Perfil,
  Periodo,
  RedeSocial,
  StatusCampanha,
  StatusDenuncia,
  TipoChavePix,
} from "./enums";

export interface PaginacaoMeta {
  pagina: number;
  limite: number;
  total: number;
  totalPaginas: number;
}

export interface ListaPaginada<T> {
  dados: T[];
  meta: PaginacaoMeta;
}

export interface UsuarioDTO {
  id: string;
  nome: string;
  email: string;
  perfil: Perfil;
  senhaTemporaria?: boolean;
  criadoEm: string;
}

export interface SessaoDTO {
  usuario: UsuarioDTO;
  organizacao: OrganizacaoDTO | null;
}

export interface OrganizacaoResumo {
  id: string;
  nome: string;
  cidade: string;
  uf: string;
  verificada: boolean;
}

export interface OrganizacaoDTO extends OrganizacaoResumo {
  descricao: string | null;
  documento: string;
  tipoChavePix: TipoChavePix;
  chavePix: string;
  chavePixMascarada: string;
  verificadaEm: string | null;
  criadaEm: string;
  campanhasAtivas?: number;
}

export interface OrganizacaoPublica extends OrganizacaoResumo {
  descricao: string | null;
  campanhasAtivas: number;
}

export interface CampanhaCard {
  id: string;
  slug: string;
  titulo: string;
  descricao: string;
  categoria: Categoria;
  meta: string;
  saldoInformado: string;
  percentual: number;
  imagemUrl: string | null;
  status: StatusCampanha;
  dataFim: string;
  criadoEm: string;
  organizacao: OrganizacaoResumo;
}

export interface AtualizacaoDTO {
  id: string;
  campanhaId: string;
  titulo: string;
  texto: string;
  valorRecebido: string | null;
  fotoUrl: string | null;
  publicadaEm: string;
}

export interface LinkRastreavelDTO {
  id: string;
  redeSocial: RedeSocial;
  codigo: string;
  rotulo: string;
  url: string;
  totalVisitas: number;
}

export interface CampanhaPublica extends CampanhaCard {
  saldoAtualizadoEm: string | null;
  dataInicio: string;
  motivoSuspensao?: string | null;
  atualizacoes: AtualizacaoDTO[];
  links?: LinkRastreavelDTO[];
}

export interface CampanhaPainel extends CampanhaCard {
  saldoAtualizadoEm: string | null;
  dataInicio: string;
  motivoSuspensao: string | null;
  links: LinkRastreavelDTO[];
}

export interface CampanhaDetalhe extends CampanhaPainel {
  atualizacoes: AtualizacaoDTO[];
}

export interface MetricasRede {
  redeSocial: RedeSocial;
  codigo: string;
  visitas: number;
  cliques: number;
  taxa: number | null;
  amostraPequena: boolean;
}

export interface MetricasDTO {
  periodo: Periodo;
  de: string | null;
  ate: string;
  visitas: number;
  cliques: number;
  taxa: number | null;
  saldoInformado: string;
  meta: string;
  percentualMeta: number;
  variacaoVisitas: number | null;
  variacaoCliques: number | null;
  porRede: MetricasRede[];
  destaque: { rede: RedeSocial; texto: string } | null;
}

export interface PixResultDTO {
  valor: string;
  payload: string;
  qrCodeSvg: string;
  txid: string;
  recebedor: { nome: string; cidade: string; chaveMascarada: string };
  geradoEm: string;
}

export interface IntencaoDoacaoDTO {
  id: string;
  valor: string;
  redeSocial: RedeSocial;
  criadaEm: string;
}

export interface PontoDoacaoDTO {
  id: string;
  organizacaoId: string;
  organizacao: OrganizacaoResumo;
  nome: string;
  endereco: string;
  cidade: string;
  uf: string;
  latitude: number;
  longitude: number;
  itensAceitos: ItemDoacao[];
  horario: string;
  atualizadoEm: string;
  campanhaSlug: string | null;
}

export interface EstatisticasDTO {
  campanhasAtivas: number;
  instituicoes: number;
  pontosNoMapa: number;
  taxaPlataforma: string;
}

export interface DenunciaDTO {
  id: string;
  motivo: MotivoDenuncia;
  descricao: string | null;
  status: StatusDenuncia;
  criadaEm: string;
  analisadaEm: string | null;
  observacaoAdmin: string | null;
  usuario: { id: string; nome: string; email: string } | null;
  campanha: { id: string; slug: string; titulo: string; status: StatusCampanha };
}

export interface VerificacaoOrganizacaoDTO {
  id: string;
  nome: string;
  documento: string;
  cidade: string;
  uf: string;
  descricao: string | null;
  verificada: boolean;
  verificadaEm: string | null;
  criadaEm: string;
  campanhas: number;
  responsavel: { nome: string; email: string };
}

export interface RespostaErro {
  erro: { codigo: string; mensagem: string; detalhes?: unknown; requestId?: string };
}
