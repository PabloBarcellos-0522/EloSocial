import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Copy,
  Heart,
  Link2,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useTitulo } from "../../hooks/useTitulo";
import { buttonClasses } from "../../components/ui/Button";

const PERGUNTAS = [
  {
    pergunta: "O EloSocial recebe ou guarda o dinheiro da doação?",
    resposta:
      "Não. A plataforma apenas exibe as campanhas e gera o código Pix em nome da instituição. O valor é transferido diretamente da sua conta bancária para a conta da organização. O EloSocial não tem acesso ao dinheiro e não cobra taxa.",
  },
  {
    pergunta: "Preciso criar uma conta para doar?",
    resposta:
      "Não. Qualquer pessoa pode visualizar campanhas e gerar um Pix. A conta é necessária apenas para denunciar uma campanha ou para instituições que querem publicar e acompanhar suas causas.",
  },
  {
    pergunta: "Como sei que a instituição é confiável?",
    resposta:
      "Toda organização passa por conferência de documentos antes de ser marcada como verificada. Apenas organizações verificadas podem publicar campanhas. Ainda assim, recomendamos ler as atualizações e, em caso de dúvida, conversar diretamente com a instituição.",
  },
  {
    pergunta: "O que significa “clique no Pix” nas métricas?",
    resposta:
      "É o registro de que alguém clicou no botão para gerar um Pix. Não é a confirmação de que o pagamento foi feito — o EloSocial não acompanha a liquidação bancária. Por isso falamos em intenções de doação, não em doações confirmadas.",
  },
  {
    pergunta: "Como funciona a doação de itens?",
    resposta:
      "No mapa de doação você encontra pontos de coleta, os itens aceitos e o horário de funcionamento. É possível traçar a rota até o local. A entrega e a conferência dos itens são feitas diretamente com a instituição.",
  },
  {
    pergunta: "Quanto custa para uma instituição participar?",
    resposta:
      "Nada. O cadastro e a publicação de campanhas são gratuitos. O EloSocial é um projeto social sem fins lucrativos e não cobra mensalidade nem comissão sobre doações.",
  },
];

export function ComoFunciona() {
  useTitulo("Como funciona", "Entenda como o EloSocial conecta doadores e instituições com Pix direto, campanhas verificadas, links rastreáveis e mapa de pontos de coleta.");

  return (
    <div>
      <section className="border-b border-line bg-white pattern-mints">
        <div className="shell py-12 sm:py-16">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-[11.5px] font-bold text-brand-700">
              <Sparkles className="h-3.5 w-3.5" /> Como funciona
            </span>
            <h1 className="mt-4 text-[32px] font-extrabold leading-tight tracking-tight text-ink sm:text-[42px]">
              Doar ficou simples. <span className="text-brand-600">E transparente.</span>
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-muted">
              O EloSocial é a ponte entre quem quer ajudar e instituições sérias. Sem intermediar
              dinheiro, sem cobrar taxas e com informação clara em cada etapa.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
              <Link to="/" className={buttonClasses("primario", "lg")}>
                <Search className="h-4 w-4" />
                Encontrar campanhas
              </Link>
              <Link to="/mapa" className={buttonClasses("contorno", "lg")}>
                <MapPin className="h-4 w-4" />
                Ver mapa de doação
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="shell py-14">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-100 px-3 py-1 text-[11.5px] font-bold text-accent-800">
              <Heart className="h-3.5 w-3.5" /> Para quem doa
            </span>
            <h2 className="mt-3 text-[24px] font-extrabold tracking-tight text-ink">Ajudar leva menos de 2 minutos</h2>
            <ol className="mt-6 space-y-5">
              {[
                {
                  icone: Search,
                  titulo: "Escolha uma campanha",
                  texto: "Filtre por causa, cidade ou instituição. Leia a história, veja o saldo informado e as atualizações.",
                },
                {
                  icone: QrCode,
                  titulo: "Gere o Pix direto",
                  texto: "Defina o valor e escaneie o QR Code ou use o copia e cola. O crédito vai para a conta da instituição.",
                },
                {
                  icone: BarChart3,
                  titulo: "Acompanhe o impacto",
                  texto: "Volte à página da campanha para ver novas atualizações e a evolução da meta.",
                },
              ].map((passo, i) => (
                <li key={passo.titulo} className="flex gap-4">
                  <div className="relative">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-100 text-brand-700">
                      <passo.icone className="h-5 w-5" />
                    </span>
                    {i < 2 && <span className="absolute left-1/2 top-11 h-[calc(100%-0.5rem)] w-px -translate-x-1/2 bg-line" />}
                  </div>
                  <div className="pb-1">
                    <p className="text-[14px] font-bold text-ink">{passo.titulo}</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted">{passo.texto}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-6 rounded-xl bg-brand-50 p-3.5 text-[12px] leading-relaxed text-brand-900">
              <strong>Importante:</strong> o EloSocial não confirma pagamentos. O saldo exibido é
              informado pela própria instituição.
            </div>
          </div>

          <div className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-[11.5px] font-bold text-brand-700">
              <Building2 className="h-3.5 w-3.5" /> Para instituições
            </span>
            <h2 className="mt-3 text-[24px] font-extrabold tracking-tight text-ink">Sua causa vista por mais gente</h2>
            <ol className="mt-6 space-y-5">
              {[
                {
                  icone: Users,
                  titulo: "Crie a conta e o perfil",
                  texto: "Cadastre a organização, informe CPF ou CNPJ e a chave Pix que receberá as doações.",
                },
                {
                  icone: ShieldCheck,
                  titulo: "Aguarde a verificação",
                  texto: "Nossa equipe confere os documentos. Organizações verificadas podem publicar campanhas.",
                },
                {
                  icone: Link2,
                  titulo: "Publique e divulgue",
                  texto: "Crie a campanha, gere links com origem para cada rede e acompanhe visitas e intenções de doação.",
                },
              ].map((passo, i) => (
                <li key={passo.titulo} className="flex gap-4">
                  <div className="relative">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent-100 text-accent-800">
                      <passo.icone className="h-5 w-5" />
                    </span>
                    {i < 2 && <span className="absolute left-1/2 top-11 h-[calc(100%-0.5rem)] w-px -translate-x-1/2 bg-line" />}
                  </div>
                  <div className="pb-1">
                    <p className="text-[14px] font-bold text-ink">{passo.titulo}</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted">{passo.texto}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link to="/cadastrar?perfil=ORGANIZACAO" className={buttonClasses("primario", "md", "mt-6 w-full")}>
              Cadastrar minha organização
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section id="links" className="scroll-mt-24 bg-brand-950 py-16 text-white">
        <div className="shell grid items-center gap-10 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11.5px] font-bold text-brand-100">
              <Link2 className="h-3.5 w-3.5" /> Links rastreáveis
            </span>
            <h2 className="mt-4 text-[28px] font-extrabold leading-tight tracking-tight sm:text-[34px]">
              Saiba de onde vêm as visitas — sem espionar ninguém.
            </h2>
            <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed text-brand-100/85">
              Cada campanha ganha links próprios para Instagram, WhatsApp, Facebook, TikTok e
              acesso direto. A instituição vê totais agregados por rede e entende onde divulgar
              melhor. Nada de dados pessoais de doadores.
            </p>
            <ul className="mt-5 space-y-2.5 text-[13px] text-brand-100/90">
              {[
                "Métricas por rede, com aviso de amostra pequena.",
                "Taxa de intenção: cliques no Pix divididos por visitas.",
                "Comparativo simples entre volume e conversão.",
                "Privacidade por padrão: apenas números agregados.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-300" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur">
            <div className="rounded-2xl bg-white p-4 text-ink">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Link do Instagram</p>
              <div className="mt-2 flex items-center gap-2 rounded-xl border border-line bg-canvas p-2.5">
                <Link2 className="h-4 w-4 shrink-0 text-brand-600" />
                <code className="min-w-0 flex-1 truncate text-[11.5px] text-ink">
                  elosocial.com.br/c/cestas-basicas?src=ig
                </code>
                <Copy className="h-4 w-4 shrink-0 text-muted" />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  { rotulo: "Visitas", valor: "520" },
                  { rotulo: "Cliques no Pix", valor: "73" },
                  { rotulo: "Taxa", valor: "14,0%" },
                ].map((m) => (
                  <div key={m.rotulo} className="rounded-xl bg-canvas p-2.5">
                    <p className="text-[15px] font-extrabold text-ink">{m.valor}</p>
                    <p className="text-[10px] leading-tight text-muted">{m.rotulo}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 p-2.5 text-[11px] text-brand-900">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent-600" />
                Instagram lidera em visitas e em taxa de interesse.
              </div>
            </div>
            <p className="mt-3 text-center text-[11px] text-brand-200/70">
              Exemplo ilustrativo de dados agregados. Nenhum doador é identificado.
            </p>
          </div>
        </div>
      </section>

      <section className="shell py-14">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[12px] font-bold uppercase tracking-wider text-accent-700">Transparência</p>
          <h2 className="mt-1 text-[28px] font-extrabold tracking-tight text-ink sm:text-[32px]">
            Perguntas frequentes
          </h2>
          <p className="mt-2 text-sm text-muted">Se ficar qualquer dúvida, fale com a instituição antes de doar.</p>
        </div>

        <div className="mx-auto mt-8 max-w-3xl divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {PERGUNTAS.map((item) => (
            <details key={item.pergunta} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[14px] font-semibold text-ink transition hover:bg-canvas/60">
                {item.pergunta}
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-line text-muted transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="px-5 pb-4 text-[13.5px] leading-relaxed text-muted">{item.resposta}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="shell pb-16">
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-line bg-white px-6 py-10 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-accent-100 text-accent-800">
            <Heart className="h-6 w-6" />
          </span>
          <h2 className="max-w-xl text-[24px] font-extrabold tracking-tight text-ink">
            Pronto para fazer parte desse elo?
          </h2>
          <p className="max-w-lg text-sm text-muted">
            Encontre uma causa que combina com você ou cadastre sua instituição para começar a receber doações.
          </p>
          <div className="mt-1 flex flex-col gap-2 sm:flex-row">
            <Link to="/" className={buttonClasses("primario", "md")}>
              Ver campanhas
            </Link>
            <Link to="/cadastrar?perfil=ORGANIZACAO" className={buttonClasses("contorno", "md")}>
              Cadastrar organização
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
