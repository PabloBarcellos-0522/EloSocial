import bcrypt from "bcryptjs";
import {
  dataHojeSaoPaulo,
  REDE_LABEL,
  REDES as REDES_SHARED,
  type Categoria,
  type ItemDoacao,
  type RedeSocial,
} from "@elosocial/shared";
import {
  db,
  type AtualizacaoEntity,
  type CampanhaEntity,
  type OrganizacaoEntity,
  type PontoEntity,
  type UsuarioEntity,
} from "./db";

const SENHA_DEMO = "elosocial123";

function addDias(data: string, dias: number): string {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

function isoDiasAtras(dias: number, hora = 12): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - dias);
  d.setUTCHours(hora, 0, 0, 0);
  return d.toISOString();
}

function isoHorasAtras(horas: number): string {
  return new Date(Date.now() - horas * 3_600_000).toISOString();
}

function money(valor: number | string): string {
  return Number(valor).toFixed(2);
}

interface SeedOrg {
  nome: string;
  email: string;
  documento: string;
  descricao: string;
  cidade: string;
  uf: string;
  verificada: boolean;
  chavePix: string;
  tipoChavePix: OrganizacaoEntity["tipoChavePix"];
}

interface SeedCampanha {
  slug: string;
  titulo: string;
  descricao: string;
  categoria: Categoria;
  meta: number;
  saldo: number;
  imagemUrl?: string | null;
  diasParaEncerrar: number;
  status?: CampanhaEntity["status"];
  redes?: Partial<Record<RedeSocial, { visitas: number; cliques: number }>>;
}

const REDES: RedeSocial[] = [...REDES_SHARED];
const CODIGOS: Record<RedeSocial, string> = {
  INSTAGRAM: "ig",
  WHATSAPP: "wa",
  FACEBOOK: "fb",
  TIKTOK: "tt",
  DIRETO: "dir",
};

const ORGS: SeedOrg[] = [
  {
    nome: "Associação Mãos Unidas",
    email: "maosunidas@elosocial.com.br",
    documento: "11222333000181",
    descricao:
      "Há 12 anos mobilizamos voluntários em Vila Velha para garantir alimentação digna a famílias em situação de vulnerabilidade.",
    cidade: "Vila Velha",
    uf: "ES",
    verificada: true,
    chavePix: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
    tipoChavePix: "ALEATORIA",
  },
  {
    nome: "Instituto Vida Plena",
    email: "vidaplena@elosocial.com.br",
    documento: "22333444000162",
    descricao:
      "Rede de apoio a famílias que acompanham crianças em tratamento de saúde na Grande Vitória.",
    cidade: "Vitória",
    uf: "ES",
    verificada: true,
    chavePix: "contato@vidaplena.org.br",
    tipoChavePix: "EMAIL",
  },
  {
    nome: "Rede de Apoio Animal",
    email: "apoioanimal@elosocial.com.br",
    documento: "33444555000143",
    descricao:
      "Resgatamos, tratamos e encaminhamos cães e gatos vítimas de maus-tratos na Serra e região.",
    cidade: "Serra",
    uf: "ES",
    verificada: true,
    chavePix: "5527999887766",
    tipoChavePix: "TELEFONE",
  },
  {
    nome: "Projeto Semear",
    email: "semear@elosocial.com.br",
    documento: "44555666000124",
    descricao:
      "Educação como caminho: apoiamos escolas comunitárias em Cariacica com material e reforço escolar.",
    cidade: "Cariacica",
    uf: "ES",
    verificada: true,
    chavePix: "12345678909",
    tipoChavePix: "CPF",
  },
  {
    nome: "Fundo de Emergência Capixaba",
    email: "emergencia@elosocial.com.br",
    documento: "55666777000105",
    descricao:
      "Resposta rápida a desastres naturais no Espírito Santo, com kits de primeira necessidade.",
    cidade: "Guarapari",
    uf: "ES",
    verificada: true,
    chavePix: "fundo@emergenciacapixaba.org.br",
    tipoChavePix: "EMAIL",
  },
  {
    nome: "Casa de Acolhimento Esperança",
    email: "esperanca@elosocial.com.br",
    documento: "66777888000186",
    descricao:
      "Acolhimento noturno e distribuição de agasalhos para pessoas em situação de rua em Vila Velha.",
    cidade: "Vila Velha",
    uf: "ES",
    verificada: true,
    chavePix: "a9b8c7d6-e5f4-4a3b-8c2d-1e0f9a8b7c6d",
    tipoChavePix: "ALEATORIA",
  },
  {
    nome: "Lar dos Idosos Bem Viver",
    email: "bemviver@elosocial.com.br",
    documento: "77888999000167",
    descricao:
      "Cuidado e moradia assistida para 42 idosos em situação de vulnerabilidade em Cariacica.",
    cidade: "Cariacica",
    uf: "ES",
    verificada: false,
    chavePix: "b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e",
    tipoChavePix: "ALEATORIA",
  },
];

const CAMPANHAS: SeedCampanha[] = [
  {
    slug: "cestas-basicas",
    titulo: "Cestas básicas para 120 famílias",
    descricao:
      "Cada cesta alimenta uma família por duas semanas. Com R$ 85 compramos arroz, feijão, óleo, leite, macarrão e itens de higiene. As entregas são feitas por voluntários cadastrados e toda compra é registrada em nota fiscal, publicada nas atualizações.\n\nNossa meta é atender 120 famílias do bairro São Torquato e região até o fim do mês. Qualquer valor ajuda — e o Pix cai direto na conta da associação.",
    categoria: "FOME",
    meta: 10000,
    saldo: 6800,
    diasParaEncerrar: 24,
    redes: {
      INSTAGRAM: { visitas: 520, cliques: 73 },
      WHATSAPP: { visitas: 210, cliques: 61 },
      FACEBOOK: { visitas: 260, cliques: 21 },
      TIKTOK: { visitas: 150, cliques: 8 },
      DIRETO: { visitas: 100, cliques: 11 },
    },
  },
  {
    slug: "tratamento-pequena-laura",
    titulo: "Tratamento da pequena Laura",
    descricao:
      "Laura tem 6 anos e está em tratamento acompanhado por uma equipe multidisciplinar em Vitória. A campanha ajuda a família com deslocamento, alimentação durante as internações e medicamentos que não são cobertos pelo plano.\n\nTodos os gastos são prestados em contas mensais, com autorização da família para divulgar as imagens. Não divulgamos detalhes clínicos nem o nome completo da criança.",
    categoria: "SAUDE",
    meta: 25000,
    saldo: 18250,
    diasParaEncerrar: 41,
    redes: {
      INSTAGRAM: { visitas: 380, cliques: 64 },
      WHATSAPP: { visitas: 290, cliques: 88 },
      FACEBOOK: { visitas: 120, cliques: 14 },
      TIKTOK: { visitas: 90, cliques: 9 },
      DIRETO: { visitas: 60, cliques: 7 },
    },
  },
  {
    slug: "racao-abrigo-animal",
    titulo: "Ração e abrigo para 80 cães resgatados",
    descricao:
      "O abrigo da Rede de Apoio Animal acolhe hoje 80 cães resgatados de maus-tratos. Precisamos de ração, vermífugos e material de limpeza para manter o espaço seguro enquanto buscamos adoções responsáveis.\n\nCada R$ 1 ajuda a garantir o próximo saco de ração. Visitas ao abrigo podem ser agendadas pelo Instagram.",
    categoria: "ANIMAIS",
    meta: 8000,
    saldo: 3120,
    diasParaEncerrar: 18,
    redes: {
      INSTAGRAM: { visitas: 240, cliques: 31 },
      WHATSAPP: { visitas: 130, cliques: 29 },
      FACEBOOK: { visitas: 80, cliques: 11 },
      TIKTOK: { visitas: 110, cliques: 6 },
      DIRETO: { visitas: 40, cliques: 4 },
    },
  },
  {
    slug: "material-escolar-semear",
    titulo: "Material escolar para 300 crianças",
    descricao:
      "Estamos montando kits com caderno, lápis, mochila e livros para crianças de três escolas comunitárias de Cariacica. Muitas famílias não conseguem comprar o básico no início do ano letivo.\n\nO kit completo custa R$ 40. O Projeto Semear entrega pessoalmente e publica fotos das turmas que receberam o material.",
    categoria: "CRIANCA",
    meta: 12000,
    saldo: 9450,
    diasParaEncerrar: 33,
    redes: {
      INSTAGRAM: { visitas: 410, cliques: 52 },
      WHATSAPP: { visitas: 180, cliques: 47 },
      FACEBOOK: { visitas: 150, cliques: 18 },
      TIKTOK: { visitas: 220, cliques: 14 },
      DIRETO: { visitas: 70, cliques: 6 },
    },
  },
  {
    slug: "enchentes-kits-emergencia",
    titulo: "Enchentes: kits de emergência",
    descricao:
      "As chuvas de novembro deixaram famílias desabrigadas em Guarapari. Cada kit contém água, colchão, cobertor, itens de higiene e alimentos não perecíveis para os primeiros dias.\n\nO Fundo mantém um estoque mínimo e distribui com apoio da Defesa Civil. A prestação de contas é publicada a cada entrega.",
    categoria: "EMERGENCIA",
    meta: 30000,
    saldo: 21400,
    diasParaEncerrar: 9,
    redes: {
      INSTAGRAM: { visitas: 610, cliques: 120 },
      WHATSAPP: { visitas: 340, cliques: 130 },
      FACEBOOK: { visitas: 210, cliques: 36 },
      TIKTOK: { visitas: 180, cliques: 21 },
      DIRETO: { visitas: 130, cliques: 19 },
    },
  },
  {
    slug: "cobertores-inverno",
    titulo: "Cobertores e agasalhos para o inverno",
    descricao:
      "A Casa de Acolhimento Esperança distribui cobertores, meias e agasalhos para pessoas em situação de rua nas noites mais frias de Vila Velha. Cada kit de inverno custa R$ 70 e dura toda a estação.\n\nAlém da distribuição, mantemos uma lavanderia solidária para higienizar as doações recebidas.",
    categoria: "OUTRA",
    meta: 6000,
    saldo: 5280,
    diasParaEncerrar: 50,
    redes: {
      INSTAGRAM: { visitas: 300, cliques: 44 },
      WHATSAPP: { visitas: 260, cliques: 71 },
      FACEBOOK: { visitas: 90, cliques: 12 },
      TIKTOK: { visitas: 70, cliques: 5 },
      DIRETO: { visitas: 55, cliques: 8 },
    },
  },
  {
    slug: "natal-solidario-2026",
    titulo: "Natal Solidário 2026",
    descricao:
      "Rascunho da campanha de fim de ano da Associação Mãos Unidas, com brinquedos e ceia para as famílias atendidas.",
    categoria: "CRIANCA",
    meta: 15000,
    saldo: 0,
    diasParaEncerrar: 70,
    status: "RASCUNHO",
  },
];

const ATUALIZACOES: Array<{ slug: string; titulo: string; texto: string; valor: number | null; dias: number }> = [
  {
    slug: "cestas-basicas",
    titulo: "Primeira entrega do mês concluída",
    texto:
      "Entregamos 40 cestas no sábado, no bairro São Torquato. As notas fiscais das compras estão disponíveis para consulta com a coordenação. Obrigado a cada pessoa que doou!",
    valor: 3400,
    dias: 4,
  },
  {
    slug: "cestas-basicas",
    titulo: "Novo parceiro de logística",
    texto:
      "Uma transportadora local se ofereceu para levar as cestas até as famílias. Com isso, mais R$ 300 que seriam gastos com frete vão virar comida.",
    valor: null,
    dias: 12,
  },
  {
    slug: "tratamento-pequena-laura",
    titulo: "Exames do mês e próximos passos",
    texto:
      "Os exames de acompanhamento foram concluídos e a equipe médica ajustou o tratamento. A família agradece as mensagens de carinho. Seguimos com os deslocamentos semanais para Vitória.",
    valor: 5200,
    dias: 6,
  },
  {
    slug: "tratamento-pequena-laura",
    titulo: "Agradecimento da família",
    texto:
      "Recebemos a visita da avó da Laura, que pediu para agradecer em nome de todos. Ela disse que nunca imaginou tanta solidariedade de pessoas que nem conhece.",
    valor: null,
    dias: 19,
  },
  {
    slug: "racao-abrigo-animal",
    titulo: "Ração entregue e vacinação em dia",
    texto:
      "Compramos 20 sacos de ração e vacinamos 12 cães contra a gripe canina. O abrigo agradece as doações de cobertores e jornais.",
    valor: 1450,
    dias: 3,
  },
  {
    slug: "material-escolar-semear",
    titulo: "Kits entregues na Escola Vila Nova",
    texto:
      "Foram 80 kits entregues para as turmas do primeiro ao terceiro ano. As crianças ficaram muito felizes com as mochilas novas!",
    valor: 3200,
    dias: 8,
  },
  {
    slug: "enchentes-kits-emergencia",
    titulo: "120 kits já distribuídos",
    texto:
      "Com apoio da Defesa Civil, entregamos 120 kits no bairro Muquiçaba. Água, colchões e cobertores chegaram às famílias ainda no primeiro dia.",
    valor: 8400,
    dias: 2,
  },
  {
    slug: "enchentes-kits-emergencia",
    titulo: "Novo ponto de coleta aberto",
    texto:
      "Abrimos um ponto de coleta no centro de Guarapari para receber doações físicas. Funciona de segunda a sábado, das 8h às 18h.",
    valor: null,
    dias: 10,
  },
  {
    slug: "cobertores-inverno",
    titulo: "Lavanderia solidária em funcionamento",
    texto:
      "Nossa lavanderia já higienizou mais de 200 peças doadas. Cada cobertor limpo dura mais e chega com dignidade a quem precisa.",
    valor: 980,
    dias: 5,
  },
];

const PONTOS_BASE: Array<{
  org: number;
  nome: string;
  endereco: string;
  cidade: string;
  lat: number;
  lng: number;
  itens: ItemDoacao[];
  horario: string;
}> = [
  { org: 0, nome: "Sede da Mãos Unidas", endereco: "Rua das Palmeiras, 245 – São Torquato", cidade: "Vila Velha", lat: -20.3295, lng: -40.2881, itens: ["ALIMENTOS", "HIGIENE"], horario: "Seg–Sex, 8h às 17h" },
  { org: 0, nome: "Igreja Bom Pastor", endereco: "Av. Carlos Lindenberg, 1120 – Ilha das Flores", cidade: "Vila Velha", lat: -20.3331, lng: -40.3012, itens: ["ALIMENTOS", "ROUPAS", "COBERTORES"], horario: "Sáb e Dom, 9h às 13h" },
  { org: 0, nome: "Mercado Comunitário da Glória", endereco: "Rua São João, 88 – Glória", cidade: "Vila Velha", lat: -20.3222, lng: -40.2798, itens: ["ALIMENTOS", "HIGIENE", "OUTROS"], horario: "Ter–Sáb, 7h às 15h" },
  { org: 1, nome: "Casa de Apoio Vida Plena", endereco: "Rua Afonso Sarlo, 310 – Bento Ferreira", cidade: "Vitória", lat: -20.3089, lng: -40.3085, itens: ["HIGIENE", "ALIMENTOS", "BRINQUEDOS"], horario: "Seg–Sex, 9h às 18h" },
  { org: 1, nome: "Farmácia Solidária Jardim Camburi", endereco: "Av. Dante Michelini, 2450 – Jardim Camburi", cidade: "Vitória", lat: -20.2661, lng: -40.2938, itens: ["HIGIENE", "OUTROS"], horario: "Seg–Sáb, 8h às 20h" },
  { org: 1, nome: "Clínica Amiga da Criança", endereco: "Rua Constante Sodré, 145 – Santa Lúcia", cidade: "Vitória", lat: -20.3238, lng: -40.2884, itens: ["BRINQUEDOS", "LIVROS"], horario: "Seg–Sex, 8h às 16h" },
  { org: 2, nome: "Abrigo da Rede de Apoio Animal", endereco: "Rua das Acácias, 640 – Planalto Serrano", cidade: "Serra", lat: -20.1428, lng: -40.3121, itens: ["RACAO_ANIMAIS", "COBERTORES", "OUTROS"], horario: "Seg–Dom, 8h às 17h" },
  { org: 2, nome: "Pet Shop Parceiro Manguinhos", endereco: "Av. Central, 355 – Manguinhos", cidade: "Serra", lat: -20.1912, lng: -40.2452, itens: ["RACAO_ANIMAIS"], horario: "Seg–Sáb, 9h às 19h" },
  { org: 2, nome: "Feira de Adoção Praça do Sol", endereco: "Praça do Sol, s/n – Barcelona", cidade: "Serra", lat: -20.1585, lng: -40.2748, itens: ["RACAO_ANIMAIS", "OUTROS"], horario: "Domingos, 9h às 14h" },
  { org: 3, nome: "Escola Comunitária Vila Nova", endereco: "Rua Bahia, 120 – Nova Rosa da Penha", cidade: "Cariacica", lat: -20.2901, lng: -40.4213, itens: ["LIVROS", "ROUPAS", "BRINQUEDOS"], horario: "Seg–Sex, 7h às 17h" },
  { org: 3, nome: "Centro Cultural Semear", endereco: "Rua Vitória, 45 – Campo Grande", cidade: "Cariacica", lat: -20.2812, lng: -40.4031, itens: ["LIVROS", "MOVEIS", "BRINQUEDOS"], horario: "Ter–Sáb, 8h às 18h" },
  { org: 3, nome: "Biblioteca Jardim América", endereco: "Av. Expedito Garcia, 780 – Jardim América", cidade: "Cariacica", lat: -20.3045, lng: -40.3897, itens: ["LIVROS"], horario: "Seg–Sex, 9h às 18h" },
  { org: 4, nome: "Centro de Distribuição Guarapari", endereco: "Av. Muquiçaba, 2100 – Muquiçaba", cidade: "Guarapari", lat: -20.6621, lng: -40.4985, itens: ["ALIMENTOS", "HIGIENE", "COBERTORES"], horario: "Seg–Sáb, 8h às 18h" },
  { org: 4, nome: "Ponto de Coleta Centro", endereco: "Rua da Areia, 90 – Centro", cidade: "Guarapari", lat: -20.6689, lng: -40.4912, itens: ["ALIMENTOS", "ROUPAS", "OUTROS"], horario: "Seg–Sáb, 8h às 18h" },
  { org: 4, nome: "Defesa Civil de Guarapari", endereco: "Av. Beira-Mar, 500 – Praia do Morro", cidade: "Guarapari", lat: -20.6512, lng: -40.5124, itens: ["COBERTORES", "ALIMENTOS", "MOVEIS"], horario: "24 horas" },
  { org: 5, nome: "Casa Esperança", endereco: "Rua Sete de Setembro, 410 – Centro", cidade: "Vila Velha", lat: -20.3378, lng: -40.2919, itens: ["ROUPAS", "COBERTORES", "HIGIENE"], horario: "Seg–Dom, 18h às 22h" },
  { org: 5, nome: "Igreja São Francisco", endereco: "Rua Padre Anchieta, 75 – Praia da Costa", cidade: "Vila Velha", lat: -20.3471, lng: -40.2845, itens: ["ROUPAS", "COBERTORES"], horario: "Sáb, 9h às 16h" },
  { org: 5, nome: "Lavanderia Solidária Itapuã", endereco: "Rua Brasília, 220 – Itapuã", cidade: "Vila Velha", lat: -20.3187, lng: -40.2731, itens: ["ROUPAS", "COBERTORES", "OUTROS"], horario: "Seg–Sex, 8h às 16h" },
  { org: 0, nome: "Padaria Pão da Serra", endereco: "Rua Teresina, 30 – Serra Dourada", cidade: "Serra", lat: -20.1499, lng: -40.3368, itens: ["ALIMENTOS"], horario: "Seg–Sáb, 6h às 13h" },
  { org: 4, nome: "Escola Municipal Nova Esperança", endereco: "Rua Ceará, 500 – Novo México", cidade: "Vila Velha", lat: -20.3118, lng: -40.3231, itens: ["ALIMENTOS", "HIGIENE", "BRINQUEDOS"], horario: "Seg–Sex, 7h às 17h" },
  { org: 1, nome: "Associação de Moradores Fradinhos", endereco: "Rua José de Alencar, 18 – Fradinhos", cidade: "Vitória", lat: -20.3277, lng: -40.3022, itens: ["ALIMENTOS", "ROUPAS"], horario: "Seg–Sex, 8h às 12h" },
  { org: 2, nome: "Clínica Veterinária Amigo Fiel", endereco: "Av. Getúlio Vargas, 990 – Bairro de Fátima", cidade: "Serra", lat: -20.1631, lng: -40.2911, itens: ["RACAO_ANIMAIS", "OUTROS"], horario: "Seg–Sáb, 8h às 19h" },
  { org: 3, nome: "Projeto Semear – Sede", endereco: "Rodovia BR-262, km 4 – Jardim Botânico", cidade: "Cariacica", lat: -20.2733, lng: -40.4166, itens: ["LIVROS", "ROUPAS", "MOVEIS", "BRINQUEDOS"], horario: "Seg–Sex, 9h às 17h" },
];

function distribuirVisitas(linkId: string, total: number, diasAtrasInicio: number, dias: number): void {
  if (total <= 0) return;
  const hoje = dataHojeSaoPaulo();
  const base = Math.floor(total / dias);
  let resto = total % dias;
  for (let i = 0; i < dias; i++) {
    const data = addDias(hoje, -(diasAtrasInicio + i));
    const extra = resto > 0 ? 1 : 0;
    if (resto > 0) resto--;
    db.registrarVisita(linkId, data, base + extra);
  }
}

function criarIntencoes(linkId: string, cliques: number, diasAtrasInicio: number, dias: number, seed: number): void {
  const hoje = new Date();
  for (let i = 0; i < cliques; i++) {
    const dia = diasAtrasInicio + ((i * 7 + seed) % dias);
    const data = new Date(hoje);
    data.setUTCDate(data.getUTCDate() - dia);
    data.setUTCHours(8 + (i % 12), (i * 13) % 60, 0, 0);
    db.intencoes.push({
      id: db.id(),
      linkId,
      valor: money([20, 30, 50, 50, 75, 100, 150, 200][(i + seed) % 8]),
      txid: criarTxid(),
      repetida: false,
      criadaEm: data.toISOString(),
    });
  }
  const repetidas = Math.max(1, Math.round(cliques * 0.08));
  for (let i = 0; i < repetidas; i++) {
    const data = new Date(hoje);
    data.setUTCDate(data.getUTCDate() - (diasAtrasInicio + (i % dias)));
    data.setUTCHours(19, (i * 17) % 60, 0, 0);
    db.intencoes.push({
      id: db.id(),
      linkId,
      valor: money([20, 50, 100][i % 3]),
      txid: criarTxid(),
      repetida: true,
      criadaEm: data.toISOString(),
    });
  }
}

const ALFABETO = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function criarTxid(): string {
  let txid = "";
  for (let i = 0; i < 25; i++) txid += ALFABETO[Math.floor(Math.random() * ALFABETO.length)];
  if (db.tokenUsado(txid)) return criarTxid();
  return txid;
}

export function seedDatabase(): void {
  if (db.usuarios.length > 0) return;

  const senhaHash = bcrypt.hashSync(SENHA_DEMO, 10);

  const admin: UsuarioEntity = {
    id: db.id(),
    nome: "Admin EloSocial",
    email: "admin@elosocial.com.br",
    senhaHash,
    perfil: "ADMIN",
    senhaTemporaria: false,
    ativo: true,
    criadoEm: isoDiasAtras(180),
    excluidoEm: null,
  };
  const doador: UsuarioEntity = {
    id: db.id(),
    nome: "Ana Souza",
    email: "doador@elosocial.com.br",
    senhaHash,
    perfil: "DOADOR",
    senhaTemporaria: false,
    ativo: true,
    criadoEm: isoDiasAtras(90),
    excluidoEm: null,
  };
  db.usuarios.push(admin, doador);

  const orgsCriadas: OrganizacaoEntity[] = [];

  ORGS.forEach((seedOrg, index) => {
    const usuario: UsuarioEntity = {
      id: db.id(),
      nome: seedOrg.nome,
      email: seedOrg.email,
      senhaHash,
      perfil: "ORGANIZACAO",
      senhaTemporaria: false,
      ativo: true,
      criadoEm: isoDiasAtras(110 - index * 8),
      excluidoEm: null,
    };
    db.usuarios.push(usuario);
    const org: OrganizacaoEntity = {
      id: db.id(),
      usuarioId: usuario.id,
      nome: seedOrg.nome,
      documento: seedOrg.documento,
      descricao: seedOrg.descricao,
      cidade: seedOrg.cidade,
      uf: seedOrg.uf,
      tipoChavePix: seedOrg.tipoChavePix,
      chavePix: seedOrg.chavePix,
      verificada: seedOrg.verificada,
      verificadaEm: seedOrg.verificada ? isoDiasAtras(100 - index * 7) : null,
      verificadaPor: seedOrg.verificada ? admin.id : null,
      criadoEm: isoDiasAtras(110 - index * 8),
    };
    db.organizacoes.push(org);
    orgsCriadas.push(org);
  });

  CAMPANHAS.forEach((seedCampanha, index) => {
    const org = orgsCriadas[index];
    const status = seedCampanha.status ?? "ATIVA";
    const campanha: CampanhaEntity = {
      id: db.id(),
      organizacaoId: org.id,
      slug: seedCampanha.slug,
      titulo: seedCampanha.titulo,
      descricao: seedCampanha.descricao,
      categoria: seedCampanha.categoria,
      meta: money(seedCampanha.meta),
      saldoInformado: money(seedCampanha.saldo),
      saldoAtualizadoEm: seedCampanha.saldo > 0 ? isoDiasAtras(1 + index) : null,
      status,
      imagemUrl: seedCampanha.imagemUrl ?? null,
      dataInicio: addDias(dataHojeSaoPaulo(), -25 - index * 3),
      dataFim: addDias(dataHojeSaoPaulo(), seedCampanha.diasParaEncerrar),
      motivoSuspensao: null,
      criadoEm: isoDiasAtras(30 + index),
      atualizadoEm: isoDiasAtras(index + 1),
      excluidoEm: null,
    };
    db.campanhas.push(campanha);

    const links = REDES.map((rede) => {
      const link = {
        id: db.id(),
        campanhaId: campanha.id,
        redeSocial: rede,
        codigo: CODIGOS[rede],
        rotulo: REDE_LABEL[rede],
        totalVisitas: 0,
      };
      db.links.push(link);
      return link;
    });

    if (seedCampanha.redes) {
      links.forEach((link, linkIndex) => {
        const dados = seedCampanha.redes?.[link.redeSocial];
        if (!dados) return;
        distribuirVisitas(link.id, dados.visitas, 0, 30);
        distribuirVisitas(link.id, Math.round(dados.visitas * 0.68), 30, 30);
        criarIntencoes(link.id, dados.cliques, 0, 30, index * 5 + linkIndex);
        criarIntencoes(link.id, Math.round(dados.cliques * 0.62), 30, 30, index * 3 + linkIndex);
      });
    }
  });

  // Campanha encerrada para demonstrar prestação de contas
  const orgSemear = orgsCriadas[3];
  db.campanhas.push({
    id: db.id(),
    organizacaoId: orgSemear.id,
    slug: "biblioteca-comunitaria",
    titulo: "Biblioteca comunitária do Jardim América",
    descricao:
      "Campanha encerrada com sucesso: montamos uma biblioteca com 1.200 livros doados para as crianças da comunidade. Obrigado a todos que participaram!",
    categoria: "CRIANCA",
    meta: money(5000),
    saldoInformado: money(5000),
    saldoAtualizadoEm: isoDiasAtras(20),
    status: "ENCERRADA",
    imagemUrl: null,
    dataInicio: addDias(dataHojeSaoPaulo(), -90),
    dataFim: addDias(dataHojeSaoPaulo(), -20),
    motivoSuspensao: null,
    criadoEm: isoDiasAtras(95),
    atualizadoEm: isoDiasAtras(20),
    excluidoEm: null,
  });

  ATUALIZACOES.forEach((a) => {
    const campanha = db.campanhas.find((c) => c.slug === a.slug);
    if (!campanha) return;
    const atualizacao: AtualizacaoEntity = {
      id: db.id(),
      campanhaId: campanha.id,
      titulo: a.titulo,
      texto: a.texto,
      valorRecebido: a.valor === null ? null : money(a.valor),
      fotoUrl: null,
      publicadaEm: isoDiasAtras(a.dias, 10),
    };
    db.atualizacoes.push(atualizacao);
  });

  PONTOS_BASE.forEach((ponto, index) => {
    const org = orgsCriadas[ponto.org];
    const entity: PontoEntity = {
      id: db.id(),
      organizacaoId: org.id,
      nome: ponto.nome,
      endereco: ponto.endereco,
      cidade: ponto.cidade,
      uf: "ES",
      latitude: ponto.lat,
      longitude: ponto.lng,
      itensAceitos: ponto.itens,
      horario: ponto.horario,
      atualizadoEm: isoDiasAtras(index % 15),
    };
    db.pontos.push(entity);
  });

  // Denúncia de exemplo para a fila do admin
  const campanhaDenunciada = db.campanhas.find((c) => c.slug === "cobertores-inverno");
  if (campanhaDenunciada) {
    db.denuncias.push({
      id: db.id(),
      campanhaId: campanhaDenunciada.id,
      usuarioId: doador.id,
      motivo: "INFORMACAO_FALSA",
      descricao:
        "A descrição menciona uma lavanderia que não encontrei no endereço informado. Gostaria que a equipe verificasse.",
      status: "ABERTA",
      criadaEm: isoHorasAtras(9),
      analisadaEm: null,
      analisadaPor: null,
      observacaoAdmin: null,
    });
  }
}

export { SENHA_DEMO };
