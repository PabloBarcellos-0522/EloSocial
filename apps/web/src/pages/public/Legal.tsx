import { Link } from "react-router-dom";
import { ArrowLeft, FileText, ShieldCheck } from "lucide-react";
import { useTitulo } from "../../hooks/useTitulo";
import { buttonClasses } from "../../components/ui/Button";

interface Secao {
  titulo: string;
  paragrafos: string[];
  itens?: string[];
}

function PaginaLegal({
  titulo,
  resumo,
  atualizadoEm,
  secoes,
}: {
  titulo: string;
  resumo: string;
  atualizadoEm: string;
  secoes: Secao[];
}) {
  return (
    <div className="shell max-w-3xl py-10">
      <Link
        to="/"
        className="mb-5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted transition hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar ao início
      </Link>

      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-[11.5px] font-bold text-brand-700">
          <FileText className="h-3.5 w-3.5" /> Documento legal
        </span>
        <h1 className="mt-3 text-[32px] font-extrabold tracking-tight text-ink sm:text-[38px]">{titulo}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{resumo}</p>
        <p className="mt-2 text-[12px] text-muted">Última atualização: {atualizadoEm}</p>
      </div>

      <div className="space-y-7 rounded-2xl border border-line bg-white p-6 sm:p-8">
        {secoes.map((secao, i) => (
          <section key={secao.titulo}>
            <h2 className="text-[17px] font-bold text-ink">
              {i + 1}. {secao.titulo}
            </h2>
            <div className="mt-2 space-y-2">
              {secao.paragrafos.map((texto) => (
                <p key={texto} className="text-[13.5px] leading-relaxed text-muted">
                  {texto}
                </p>
              ))}
            </div>
            {secao.itens && (
              <ul className="mt-2 space-y-1.5 pl-5">
                {secao.itens.map((item) => (
                  <li key={item} className="list-disc text-[13.5px] leading-relaxed text-muted">
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
        <p className="text-[12.5px] leading-relaxed text-brand-900/85">
          Este documento é parte de um projeto demonstrativo. Para dúvidas sobre dados pessoais ou
          uso da plataforma, escreva para <strong>contato@elosocial.com.br</strong>.
        </p>
      </div>

      <Link to="/" className={buttonClasses("contorno", "md", "mt-6")}>
        Entendi, voltar ao site
      </Link>
    </div>
  );
}

export function Termos() {
  useTitulo("Termos de uso", "Condições de uso da plataforma EloSocial para doadores, organizações e administradores.");
  return (
    <PaginaLegal
      titulo="Termos de uso"
      resumo="Estas condições explicam o papel do EloSocial, as responsabilidades das instituições e o que você pode esperar ao usar a plataforma."
      atualizadoEm="30 de novembro de 2026"
      secoes={[
        {
          titulo: "Sobre o EloSocial",
          paragrafos: [
            "O EloSocial é uma plataforma social sem fins lucrativos que aproxima doadores de instituições que atuam em causas sociais, especialmente no Espírito Santo. A plataforma exibe campanhas, gera códigos Pix em nome das instituições e oferece ferramentas de divulgação e métricas.",
            "O EloSocial não recebe, não guarda e não movimenta os valores doados. Não há cobrança de taxa sobre doações.",
          ],
        },
        {
          titulo: "Cadastro e responsabilidades",
          paragrafos: [
            "Para publicar campanhas, a instituição deve criar uma conta e informar dados verdadeiros, incluindo documento (CPF ou CNPJ) e chave Pix válida. O responsável declara ter poderes para representar a organização.",
            "Você é responsável por manter a confidencialidade da sua senha e por todas as atividades realizadas na sua conta.",
          ],
          itens: [
            "Manter os dados da organização e da chave Pix atualizados.",
            "Atualizar o saldo informado e publicar prestações de contas com honestidade.",
            "Responder a questionamentos de doadores e da equipe EloSocial.",
          ],
        },
        {
          titulo: "Campanhas e verificação",
          paragrafos: [
            "A verificação confere documentos da instituição, mas não constitui auditoria de cada campanha nem garantia de resultados. Apenas organizações verificadas podem publicar campanhas.",
            "O EloSocial pode solicitar informações adicionais, suspender campanhas e remover conteúdos que violem estes termos ou que apresentem indícios de fraude.",
          ],
        },
        {
          titulo: "Doações via Pix",
          paragrafos: [
            "O Pix é gerado diretamente para a conta da instituição. Ao copiar o código ou escanear o QR Code, a transação ocorre entre você e o seu banco, sem participação do EloSocial.",
            "O registro de “clique no Pix” representa uma intenção de doação e não confirma que o pagamento foi concluído. O saldo exibido nas campanhas é informado pela instituição.",
          ],
        },
        {
          titulo: "Condutas proibidas",
          paragrafos: ["É vedado utilizar a plataforma para:"],
          itens: [
            "Publicar informações falsas, enganosas ou documentos de terceiros sem autorização.",
            "Solicitar doações para finalidades diferentes das descritas na campanha.",
            "Praticar fraude, lavagem de dinheiro ou qualquer atividade ilícita.",
            "Assediar, ameaçar ou discriminar pessoas ou grupos.",
            "Tentar acessar áreas restritas, contas de terceiros ou comprometer a segurança da plataforma.",
          ],
        },
        {
          titulo: "Denúncias e suspensão",
          paragrafos: [
            "Qualquer usuário autenticado pode denunciar uma campanha. As denúncias são analisadas pela equipe administrativa, que pode manter, suspender ou encerrar a campanha.",
            "Contas e organizações que descumprirem estes termos podem ser suspensas ou removidas, sem prejuízo de outras medidas cabíveis.",
          ],
        },
        {
          titulo: "Limitação de responsabilidade",
          paragrafos: [
            "O EloSocial não se responsabiliza pela execução das campanhas, pela aplicação dos recursos pelas instituições nem por eventuais divergências entre o saldo informado e os valores efetivamente recebidos.",
            "Recomendamos que o doador leia as atualizações, conheça a instituição e, em caso de dúvida, entre em contato diretamente antes de doar.",
          ],
        },
        {
          titulo: "Alterações e contato",
          paragrafos: [
            "Estes termos podem ser atualizados para refletir melhorias da plataforma ou mudanças legais. A data de atualização será sempre indicada no topo.",
            "Dúvidas podem ser enviadas para contato@elosocial.com.br.",
          ],
        },
      ]}
    />
  );
}

export function Privacidade() {
  useTitulo("Política de privacidade", "Como o EloSocial coleta, usa e protege dados pessoais, em conformidade com a LGPD.");
  return (
    <PaginaLegal
      titulo="Política de privacidade"
      resumo="Transparência também vale para dados. Entenda quais informações o EloSocial coleta, por quê e como você pode exercer seus direitos."
      atualizadoEm="30 de novembro de 2026"
      secoes={[
        {
          titulo: "Dados que coletamos",
          paragrafos: [
            "Coletamos apenas o necessário para operar a plataforma e manter a segurança das contas.",
          ],
          itens: [
            "Dados de cadastro: nome, e-mail, senha (armazenada com hash) e perfil de acesso.",
            "Dados da organização: nome, documento, cidade, UF, descrição e chave Pix (exibida de forma mascarada ao público).",
            "Conteúdo enviado: campanhas, atualizações, pontos de doação e denúncias.",
            "Dados técnicos: cookie de sessão, registros de acesso e métricas agregadas de visitas e cliques.",
          ],
        },
        {
          titulo: "Como usamos os dados",
          paragrafos: ["Utilizamos os dados para:"],
          itens: [
            "Criar e autenticar contas e manter sua sessão ativa.",
            "Exibir campanhas e permitir o contato entre doadores e instituições.",
            "Gerar códigos Pix em nome da instituição escolhida.",
            "Calcular métricas agregadas de divulgação por rede social.",
            "Prevenir fraudes, analisar denúncias e cumprir obrigações legais.",
          ],
        },
        {
          titulo: "Compartilhamento",
          paragrafos: [
            "Não vendemos dados pessoais. Informações públicas da organização e da campanha são exibidas na plataforma por natureza.",
            "Dados podem ser compartilhados com provedores de infraestrutura estritamente para operar o serviço, ou com autoridades quando houver obrigação legal.",
          ],
        },
        {
          titulo: "Cookies e armazenamento local",
          paragrafos: [
            "Usamos um cookie de sessão httpOnly para autenticação. Também podemos usar armazenamento local para evitar registros duplicados de visitas e melhorar a experiência.",
            "Você pode limpar cookies e dados do navegador a qualquer momento, mas isso encerrará sua sessão.",
          ],
        },
        {
          titulo: "Métricas e privacidade",
          paragrafos: [
            "As métricas de campanhas são agregadas por rede de origem. Não identificamos individualmente doadores nem rastreamos sua navegação fora da plataforma.",
          ],
        },
        {
          titulo: "Segurança",
          paragrafos: [
            "Adotamos medidas técnicas e organizacionais para proteger os dados, incluindo hash de senhas, cookies httpOnly, controle de acesso por perfil e limites de requisição.",
            "Nenhum sistema é totalmente imune a incidentes. Em caso de evento relevante, comunicaremos os titulares afetados conforme a legislação.",
          ],
        },
        {
          titulo: "Seus direitos (LGPD)",
          paragrafos: ["Nos termos da Lei Geral de Proteção de Dados, você pode solicitar:"],
          itens: [
            "Confirmação da existência de tratamento e acesso aos seus dados.",
            "Correção de dados incompletos ou desatualizados.",
            "Anonimização, bloqueio ou eliminação de dados desnecessários.",
            "Portabilidade e informação sobre compartilhamentos.",
            "Revogação de consentimento, quando aplicável.",
          ],
        },
        {
          titulo: "Retenção e contato",
          paragrafos: [
            "Mantemos os dados enquanto a conta estiver ativa ou pelo prazo necessário para cumprir obrigações legais e prevenir fraudes. Contas excluídas têm os dados pessoais anonimizados.",
            "Para exercer seus direitos, escreva para contato@elosocial.com.br.",
          ],
        },
      ]}
    />
  );
}
