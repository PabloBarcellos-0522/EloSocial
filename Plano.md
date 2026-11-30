# Planejamento Técnico e Estratégico de Desenvolvimento: EloSocial

Li as 35 páginas do PDF, incluindo tabelas, o diagrama UML (p. 27) e os protótipos (p. 31–33). Nada foi implementado, e não há código, scripts nem arquivos neste material.

**Convenções**
- **[Doc]**: determinado pelo PDF.
- **[Sug]**: recomendação minha, onde o documento é omisso.
- **(P)**: elemento presente no protótipo.
- **(S)**: aprimoramento sugerido.
- **D01…D27**: decisões técnicas (Seção 16).
- **S-01…S-08**: habilitadores técnicos sugeridos (Seção 2.4).

**Não consegui confirmar aqui**
- Os valores exatos de cor, que devem ser extraídos do Figma.
- As versões estáveis das bibliotecas.
- Os limites vigentes dos planos gratuitos.

Esses pontos estão marcados como "verificar na S1".

---

## 1. Resumo executivo

**O que construir.** Um site gratuito que:
- gera links rastreáveis por rede social para cada campanha;
- gera Pix estático (BR Code) direto para a conta da instituição;
- mostra um painel com visitas, cliques no Pix e taxa de interesse por rede;
- publica atualizações e saldo informado;
- oferece um mapa de pontos de doação.

A plataforma não toca no dinheiro.

**Arquitetura recomendada.** Monorepo TypeScript com:
- uma SPA React (Vite + Tailwind) na Vercel;
- uma API REST Node.js (Express 5) no Render;
- PostgreSQL na Neon;
- imagens no Cloudinary;
- mapa com Leaflet + OpenStreetMap.

O navegador fala apenas com a origem da Vercel, que repassa `/api/*` ao Render. Isso evita CORS e problemas de cookie entre sites, inclusive no Safari.

**Decisões-chave**
1. Express 5 + Zod + Pino. Drizzle ORM com migrações SQL versionadas.
2. Sessão por JWT em cookie `httpOnly` (8 h), sem refresh no MVP.
3. Pix gerado no servidor: BR Code estático com CRC16-CCITT, QR em SVG, e `IntencaoDoacao` registrada na mesma operação.
4. Métricas por período exigem uma tabela agregada de visitas diárias (`visitas_diarias`), que não está na UML. Ela não guarda IP nem identificador de visitante.
5. A localização do usuário nunca sai do navegador: a distância é calculada no cliente.
6. Organização precisa ser verificada manualmente por um admin para publicar campanha.
7. Deploy contínuo desde a S2 (e não só na S8).

**Diagnóstico**
- **Viabilidade técnica:** boa. A stack é simples e o Pix estático é um algoritmo pequeno.
- **Capacidade:** o risco crítico R01 é real. Minha estimativa indica cerca de 56 h além das 320 h alocadas, em frontend e backend (Seção 12.9). O documento fala em 32 h de reserva, mas as 320 h já estão 100% alocadas.
- **Gargalo:** Teo concentra todo o backend. O frontend de Alexandre tem ~12 telas em ~40 h de páginas.
- **Mitigação:** "linha de corte" por camadas (Tiers), portões de decisão em S2, S4, S5 e S7, contrato de API primeiro com mocks (MSW), e um fallback "Mapa-lite" (Seção 12.9).

---

## 2. Análise do documento e consolidação dos requisitos

### 2.1 Síntese

| Item | Conteúdo [Doc] |
|---|---|
| Frentes | (i) campanhas com Pix e métricas; (ii) mapa de pontos de doação |
| Requisitos | 18 RF (M: 12 · S: 5 · C: 1), 12 RNF |
| Modelo | 8 classes persistentes + serviço `GeradorPix` |
| Tamanho | 130 PF (+4 PF do RF17 não contado), 320 h, 8 sprints de 1 semana |
| Caminho crítico | A01 → A05 → A11 → A14 → A17 → A24 → A26 → A30 |
| Orçamento | R$ 0 no desenvolvimento (até R$ 40 de domínio) |
| Limitação assumida | Clique no Pix = intenção, não confirmação |

### 2.2 Definições operacionais das métricas [Sug, a validar com o PO]

| Termo | Definição |
|---|---|
| **Visita** | Abertura da página pública de uma campanha ATIVA, contada uma vez por sessão de aba e por link. É contagem de visitas, não de visitantes únicos. |
| **Origem** | Rede social do link usado (`?src=`). Sem parâmetro ou parâmetro inválido conta como DIRETO. |
| **Clique no Pix / intenção** | Cada geração de Pix com sucesso gera uma linha em `intencoes_doacao`. Só a 1ª geração por sessão e campanha entra nos KPIs (ver D22). |
| **Taxa de interesse** | Cliques no Pix ÷ visitas. Com visitas = 0 mostra "—". Pode passar de 100% se houver falha de contagem, então não é limitada. |
| **Saldo informado** | Valor digitado pela organização (RF12). É independente do campo "valor recebido" das atualizações. |
| **Período** | 7, 30 ou 90 dias, ou total. O período anterior tem o mesmo tamanho, imediatamente antes. Os dias seguem o fuso America/Sao_Paulo. |

### 2.3 Inconsistências e ambiguidades encontradas

| # | Onde | Problema | Resolução recomendada |
|---|---|---|---|
| 1 | §15.5 × §11 | A reserva de 32 h não existe no cronograma: as 320 h estão 100% alocadas. | Usar 1 h/pessoa/semana nas S3–S8 (24 h) mais 8 h na S8 como reserva explícita. |
| 2 | RF07 (M) × RF12 (S) | A barra de progresso depende do saldo, que só vem do RF12. | Tratar RF12 como Must. §16.2 já o inclui no MVP. |
| 3 | §9 × §16.2 | O MVP inclui RF16 (S) e exclui RF15 e RF17. A22 já prevê "suspensão", mas o RF17 diz "se houver folga". O menu do protótipo mostra "Organizações" (RF15). | O MVP é todos os M + RF12 + RF16. RF17 entra em versão mínima dentro da A22. Se RF15 não sair, ocultar o item "Organizações". |
| 4 | EE-05 × EE-06, RF08 × RF09 | O clique e o registro da intenção são o mesmo evento, contado duas vezes. | Uma única operação atômica: gera o Pix e registra a intenção. A contagem de PF permanece. |
| 5 | RNF05 × RF10 | "Agregado e anônimo" × "últimos 30 dias" e "▲18% vs. período anterior". `totalVisitas` sozinho não permite filtrar por período. | Nova tabela `visitas_diarias` (S-06) com contadores por link e dia, sem identificação. |
| 6 | UML × protótipo × RNF12 | Faltam campos: `slug` (URL `/c/cestas-basicas`), `titulo` da atualização (negrito no protótipo), `saldo_atualizado_em` (RNF12, "atualizado em 28/11"), `uf` ("Vila Velha/ES") e `cidade` no ponto (RF14). | Adicionar esses campos (Seção 8). |
| 7 | RF13 | Exige coordenadas, mas usuários leigos não digitam lat/lng. | Marcar o pin no mapa Leaflet, com busca de endereço opcional (S-07). |
| 8 | `verificada` e selo ✓ × exclusão de CNPJ automático | O selo aparece no protótipo, e o hero diz "Campanhas verificadas". Nenhum RF define quem verifica. R05 pede "verificação básica". | Verificação manual por admin (S-01). Só organização verificada publica campanha (D20). |
| 9 | §5.3 × RNF03/RNF07 × piloto na S7 | Os RNF de desempenho e disponibilidade valem para planos pagos, mas o piloto roda em produção na S7–S8. O Render gratuito "dorme" e o Vercel Hobby é não comercial. | Decidir D18 (Render Starter ≈ R$ 37/mês no piloto, ou keep-alive) e mostrar um estado "acordando o servidor". |
| 10 | Domínio "opcional" × protótipo | O protótipo usa `elosocial.com.br`, que pode não estar disponível. | Checar no Registro.br na S1 (D19). O plano funciona sem domínio próprio (rewrite). |
| 11 | A26 (deploy só na S8) | Surpresas de cookie, CORS, variáveis e cold start apareceriam tarde demais. | Pipeline e deploy do "esqueleto" na S2. Todo merge em `main` publica (Seção 14). |
| 12 | A10 × A11 | Cadastro de campanha exige autenticação, mas não há dependência declarada. | Dependência A10 → A11, sequenciadas dentro da S3. |
| 13 | Exclusão de e-mail × auth | Sem e-mail não há "esqueci minha senha" nem verificação de e-mail. | Reset assistido por admin no piloto (D21). |
| 14 | A05/A06 | O esqueleto do backend (erros, logs, auth, config) não tem dono nem horas. A06 tem 4 h. | Tratar o esqueleto como parte da A05, usando este plano como especificação. |
| 15 | §16.6 "visitantes por mês" | O sistema conta visitas, não visitantes. | Renomear a meta para "visitas por mês" (500). |
| 16 | LGPD × Pix | O BR Code expõe a chave de forma legível (o protótipo mostra um e-mail). Chaves de CPF, telefone ou e-mail viram dado pessoal público. | Orientar o uso de chave aleatória ou CNPJ e avisar no cadastro (Seção 11). |
| 17 | Protótipo "Tratamento da pequena Laura" | Campanha sobre criança e saúde envolve dados sensíveis e de menor (LGPD arts. 11 e 14). | Termos exigem autorização para imagem e dados. Canal de remoção. Evitar nome completo e detalhes clínicos. |
| 18 | Filtros do protótipo × UML | Os chips não mostram "Outra", mas o enum tem 6 categorias. | O chip "Outra" aparece só se houver campanhas nela. |

### 2.4 Habilitadores técnicos sugeridos (não são RF, mas o MVP depende deles)

| ID | Habilitador | Motivo | Prioridade |
|---|---|---|---|
| S-01 | Verificação manual de organização (admin) | Selo do protótipo, R05, hero "campanhas verificadas" | Must (mínimo) |
| S-02 | Termos de uso, política de privacidade e rodapé | LGPD, A19 | Must |
| S-03 | Endpoint de estatísticas públicas (home) | Quatro indicadores do hero (P) | Should |
| S-04 | Seed de demonstração (6 campanhas e ~23 pontos fictícios do protótipo) | Contingência do R02 e demo | Must |
| S-05 | Pré-visualização OG (título e imagem) para crawlers | Links compartilhados no WhatsApp, Instagram e Facebook | Should |
| S-06 | Tabela `visitas_diarias` | Períodos do RF10 | Must |
| S-07 | Busca de endereço (Nominatim) no cadastro de ponto | Usabilidade do RF13 | Could |
| S-08 | Reset de senha assistido por admin | Sem e-mail | Could |

---

## 3. Escopo do MVP e priorização

| RF | Prio [Doc] | No MVP | Tier |
|---|---|---|---|
| RF01 Contas e perfis | M | Sim | 0 |
| RF02 Organização com chave Pix | M | Sim | 0 |
| RF03 CRUD de campanhas | M | Sim | 0 |
| RF04 Links por rede | M | Sim | 0 |
| RF05 Contagem de visitas | M | Sim | 0 |
| RF06 Lista com filtro | M | Sim | 0 |
| RF07 Página pública | M | Sim | 0 |
| RF08 Pix + QR | M | Sim | 0 |
| RF09 Registro da intenção | M | Sim | 0 |
| RF10 Painel de métricas | M | Sim | 0 |
| RF12 Saldo manual | S → **M** | Sim | 0 |
| RF11 Atualizações | M | Sim | 1 |
| RF13 Cadastro de pontos | M | Sim | 1 |
| RF14 Mapa com filtro | M | Sim | 1 |
| RF16 Denunciar | S | Sim (doc §16.2) | 1 |
| RF17 Moderação (admin) | S | Versão mínima dentro da A22 | 1/2 |
| RF15 Lista de organizações | S | Só com folga | 2 |
| RF18 Intenções por período | C | Pós-MVP | 3 |

**Tier 0** valida a hipótese do MVP. **Tier 1** completa o MVP do documento. **Tier 2** só entra com folga: RF15, UI refinada de admin, S-05, texto de "insight" no painel, S-07. **Tier 3** é pós-MVP.

**Fora do escopo** [Doc, §6.6]: processar dinheiro, confirmação de pagamento, Pix dinâmico, apps nativos, verificação de CNPJ, e-mail e push, chat, recorrência, logística de coleta.

---

## 4. Identidade visual e planejamento UX/UI

### 4.1 Identidade visual observada (valores aproximados: extrair do Figma na S1)

| Token | Valor aprox. | Uso |
|---|---|---|
| Primária (verde-petróleo) | ≈ #0F6B5C | Hero, botões primários, item ativo do menu, cabeçalho de tabela, barras de destaque |
| Primária clara (menta) | ≈ #E3F1EE | Item ativo da sidebar, tags, fundos suaves |
| Acento (laranja) | ≈ #E07A2D | CTA secundário, barras de progresso, pill de distância, marcadores, "Denunciar" |
| Neutros | Fundo ≈ #F2F4F3 · Card #FFF · Borda ≈ #DCE3E0 · Texto ≈ #1B2B27 · Secundário ≈ #5E6E69 | Superfícies e texto |
| Capas sem imagem | 6 gradientes (laranja, verde-água, azul, roxo, dourado, verde) | Campanha sem foto; escolha determinística por id (S) |
| Tipografia | Sans-serif geométrica (aparenta Inter), escala 12/14/16/20/24/32/40 | Wordmark: "Elo" escuro, "Social" laranja |
| Forma | Cards ≈12 px, botões ≈8 px, chips em pílula, sombras leves | Estilo "cartão limpo" |

**Alerta de contraste (S).** Texto branco sobre o laranja do protótipo dá cerca de 3:1, abaixo do mínimo de 4,5:1 do AA. Usar laranja mais escuro (≈ #B8500A) nos botões com texto branco, ou texto escuro sobre o laranja claro. Chips e rótulos de 10–11 px devem subir para no mínimo 12 px. Áreas de toque devem ter 44 px.

### 4.2 Padrões de interface a preservar
- Cabeçalho com moldura simples (a "barra de navegador" dos protótipos é só moldura de mockup).
- Cartões com cabeçalho, linhas e CTA claros.
- Chips de filtro (ativo em verde-petróleo).
- Barra de progresso laranja com valor e % sempre em texto.
- Dados sempre acompanhados de rótulo e unidade.
- Avisos de transparência em texto pequeno: "O EloSocial não recebe nem movimenta o dinheiro".

### 4.3 As quatro telas

**Home (Fig. 10)**
1. Navbar (P): logo · Campanhas · Mapa de doação · Como funciona · Organizações · Entrar · Cadastrar organização.
2. Hero verde-petróleo (P): título "Doe direto para quem precisa.", subtítulo, CTAs ("Ver campanhas" laranja, "Encontrar ponto de doação" contorno) e 4 indicadores (campanhas ativas, instituições, pontos no mapa, R$ 0 de taxa).
3. Filtros (P): chips (Todas + categorias) à esquerda e "Ordenar" à direita.
4. Grade de cards (P): capa, pill de categoria, título, organização com ✓, barra de progresso, "R$ x de R$ y" e %.
5. (S) "Carregar mais" e rodapé com links legais.

Comportamento:
- Chips são de seleção única e gravam `?categoria=` na URL, o que mantém o estado compartilhável.
- Ordenações (S): mais recentes (padrão), maior progresso, encerrando em breve.
- O card inteiro é clicável por um único link (o título).
- "Ver campanhas" rola até a grade. "Encontrar ponto" leva a `/mapa`.
- Os indicadores do hero vêm de S-03. Se a chamada falhar, a faixa é omitida.
- O % pode passar de 100% no texto, mas a barra visual é limitada a 100%.

**Página da campanha (Fig. 11), URL `/c/:slug?src=ig`**
1. Coluna principal: capa com pill de categoria; título; linha da organização ("✓ Associação Mãos Unidas · Vila Velha/ES · organização verificada"); descrição; "Atualizações da organização" (data, título em negrito e texto); "⚑ Denunciar campanha".
2. Cartão de doação (P): "R$ 6.800 arrecadados / meta R$ 10.000", barra, "Saldo informado pela organização · atualizado em 28/11", "Escolha o valor" (R$ 20 · R$ 50 · R$ 100 · "Outro valor…"), botão "Gerar Pix de R$ 50,00", e o bloco "Pix gerado" com QR, código em fonte monoespaçada, "Copiar código" e aviso de transparência.

Comportamento:
- O valor R$ 50 vem pré-selecionado (P). O rótulo do botão acompanha o valor.
- O botão fica desabilitado se o valor for inválido (mínimo R$ 1,00, máximo R$ 50.000,00).
- Com um valor padrão, o doador chega ao código em 2 cliques (Gerar, depois Copiar), dentro do RNF01 (máximo de 3 cliques).
- Durante a chamada o botão mostra spinner. Após o sucesso, o foco vai para o título do bloco "Pix gerado".
- Se o valor mudar depois de gerado, o QR fica esmaecido com o aviso "Valor alterado. Gere novamente." (S)
- Campanha ENCERRADA: o cartão de Pix é substituído por "Campanha encerrada", e as atualizações continuam visíveis.
- Campanha SUSPENSA: mostra apenas um aviso de suspensão.
- Copiar usa a Clipboard API com fallback. Em navegadores embutidos de redes sociais, que costumam bloquear isso, mostrar o código selecionável com "Toque e segure para copiar".
- Mobile (S): a ordem é capa → título → cartão de doação → descrição → atualizações. Barra fixa "Doar via Pix" que rola até o cartão. No celular, "Copiar código" vem antes do QR, pois o doador está no mesmo aparelho.
- (S) Texto "Confira o nome do recebedor no seu app antes de pagar".

**Painel da organização (Fig. 12)**
1. Sidebar (P): Painel · Minhas campanhas · Links rastreáveis · Atualizações · Pontos de doação · Dados da organização.
2. Topo (P): nome da organização e "Sair".
3. Cabeçalho da campanha (P): título, "Últimos 30 dias · dados agregados e anônimos", botões "Atualizar saldo" (contorno) e "+ Publicar atualização".
4. Quatro KPIs (P): Visitas (▲% vs. período anterior), Cliques no Pix (▲%), Taxa de interesse ("cliques ÷ visitas"), Saldo informado (% da meta).
5. Gráfico "Interesse real por rede social" (P): barras com a taxa por rede, rótulo inteiro.
6. Tabela "Desempenho dos links" (P): Origem · Visitas · Cliques Pix · Taxa (1 casa decimal), com a frase de destaque abaixo.

Comportamento:
- (S) Seletor de campanha no cabeçalho, pois o painel é por campanha. Seletor de período segmentado (7d, 30d, 90d, Tudo).
- A frase "o Instagram traz mais visitas, mas o WhatsApp converte o dobro" é só um exemplo no protótipo. Se implementada (Tier 2), é regra simples no cliente, com amostra mínima de 30 visitas por rede. Redes com menos de 30 visitas ganham a etiqueta "amostra pequena".
- A variação vs. período anterior é "—" quando o período anterior é zero.
- "Atualizar saldo" abre um diálogo com o valor atual, a data da última atualização e uma máscara de moeda.
- "Publicar atualização" abre um formulário com título, texto, valor recebido (opcional) e foto (opcional).
- A tabela é a alternativa acessível ao gráfico.

**Mapa (Fig. 13)**
1. Painel lateral (P): "Pontos próximos" com "Usando sua localização (não armazenada)", chips de tipo de item (Todos, Roupas, Alimentos…) e lista de pontos com nome, pill de distância, horário e tags.
2. Mapa Leaflet (P): marcadores, ponto azul do usuário, popup com nome, endereço, distância, tags, "Como chegar →" e "Ver campanha →", atribuição OSM e zoom ±.

Comportamento:
- A geolocalização só é pedida ao clicar em "Usar minha localização" (S), nunca ao abrir a página. O padrão é a lista ordenada por nome.
- Permissão negada, indisponível ou com timeout mostra uma mensagem e o campo "Informar cidade", que filtra por cidade (sem distância).
- A distância é calculada no navegador (D27), e a coordenada do usuário nunca é enviada ao servidor.
- Clicar num item da lista centraliza o mapa e abre o popup. Clicar num marcador destaca o item e rola a lista até ele.
- "Como chegar" abre um link externo de rotas por coordenadas, sem chave de API.
- "Ver campanha" leva a `/?organizacaoId=…` (a lista de campanhas filtrada por organização), que não depende do RF15.
- O protótipo não traz legenda de cores dos marcadores. Usar laranja como padrão e verde-petróleo para o ponto selecionado.
- O filtro usa um vocabulário controlado de itens (ver Seção 8). O chip "Roupas" também casa "Cobertores".
- Mobile (S): controle segmentado "Mapa | Lista". O mapa ocupa ~50% da altura, e a lista fica abaixo.
- A lista é a alternativa acessível ao mapa.

### 4.4 Responsividade (a partir de 360 px, mobile-first)

| Breakpoint | Home | Campanha | Painel | Mapa |
|---|---|---|---|---|
| 360–639 | 1 coluna; chips com rolagem horizontal; estatísticas 2×2 | Cartão de doação logo após o título; barra fixa de CTA | Sidebar vira menu inferior ou gaveta; KPIs 2×2; tabela com rolagem horizontal | Alternância Mapa/Lista |
| 640–1023 | 2 colunas | 1 coluna larga | Gaveta | Mapa + lista empilhados |
| ≥1024 | 3 colunas | 2 colunas, cartão fixo à direita | Sidebar fixa | Lista à esquerda, mapa à direita |

Regras gerais:
- Sem rolagem horizontal da página.
- Imagens com largura e altura declaradas (evita deslocamento de layout).
- Texto mínimo de 14 px no corpo.
- Testar dentro dos navegadores embutidos de Instagram, WhatsApp, Facebook e TikTok, que é de onde vem o tráfego.

### 4.5 Estados de interface

| Elemento | Carregando | Vazio | Erro | Sucesso |
|---|---|---|---|---|
| Grade de campanhas | Skeleton de 6 cards | "Nenhuma campanha nesta categoria" + limpar filtro | Mensagem + "Tentar novamente" | Grade |
| Página da campanha | Skeleton | 404 amigável | Retry | Conteúdo |
| Gerar Pix | Spinner no botão | n/a | "Não foi possível gerar o Pix. Tente de novo." | QR + código + aviso "copiado" |
| Painel | Skeleton dos KPIs | "Ainda sem visitas. Compartilhe seus links." | Retry | Dados |
| Mapa | Skeleton do mapa | "Nenhum ponto encontrado" | Mensagem + campo cidade | Marcadores |
| Formulários | Botão desabilitado com spinner | n/a | Erro por campo (validação) e banner (falha de servidor) | Toast + redirecionamento |

Estado especial de servidor frio: se a primeira chamada passar de 4 s, mostrar "Acordando o servidor… pode levar até 1 minuto" (somente enquanto estiver em plano gratuito).

### 4.6 Acessibilidade e usabilidade (WCAG 2.1 AA, RNF09)
- Navegação por teclado em todos os fluxos principais, com foco visível.
- `lang="pt-BR"`, landmarks (`header`, `nav`, `main`) e título único por página.
- Rótulos associados aos campos, erros ligados por `aria-describedby`, `aria-live` nas mensagens de "copiado" e de erro.
- Barra de progresso com `role="progressbar"`.
- Seletor de valores como grupo de rádio.
- Diálogos com foco preso e fechamento por ESC.
- Textos alternativos nas imagens (a capa recebe o título da campanha).
- Informação nunca só por cor: o % e os rótulos são sempre textuais.
- Máscaras de moeda e de chave Pix por tipo. Linguagem simples, sem jargão, com ajuda contextual para usuários pouco familiarizados com tecnologia.
- Em "Links rastreáveis", dica por rede (por exemplo, Instagram: usar na bio ou no adesivo de link dos Stories).

### 4.7 Telas ausentes no protótipo (definidas com os mesmos componentes)

| Tela | Campos e comportamento |
|---|---|
| Entrar | E-mail, senha, "Cadastrar-se". Mensagem genérica em erro de credencial. |
| Cadastro | Escolha "Sou uma organização" ou "Sou doador" (só para denunciar); nome, e-mail, senha (8 a 72 bytes). Para organização, segue o passo "Dados da organização". |
| Dados da organização | Nome, CPF/CNPJ, descrição, cidade, UF, tipo e chave Pix. Aviso: a chave fica visível no código Pix; prefira chave aleatória ou CNPJ. Trocar a chave pede a senha. |
| Nova ou editar campanha | Título, descrição, categoria, meta, prazo, imagem (opcional). Botões "Salvar rascunho" e "Publicar". Se a organização não estiver verificada, "Publicar" é bloqueado com explicação. |
| Minhas campanhas | Lista com status, ações e atalho ao painel. |
| Links rastreáveis | Cinco linhas (rede, URL, copiar, visitas) com dica por rede. |
| Atualizações | Lista e formulário (título, texto, valor recebido, foto). |
| Pontos de doação | Lista e formulário: nome, endereço, cidade, UF, itens (múltipla escolha), horário, pin no mapa e busca opcional de endereço. |
| Denunciar | Diálogo com motivo (fraude, informação falsa, conteúdo impróprio, outro) e descrição. Exige login. |
| Admin | Fila de denúncias, suspender e reativar campanha, e fila de organizações para verificar. |
| Páginas estáticas | Como funciona, Política de privacidade, Termos de uso, 404. |

---

## 5. Mapa de páginas e componentes do frontend

### 5.1 Rotas

| Rota | Tela | Acesso | RF | Protótipo |
|---|---|---|---|---|
| `/` | Home (campanhas) | Público | RF06 | Fig. 10 |
| `/c/:slug` | Página da campanha | Público | RF07, 08, 09, 11, 16 | Fig. 11 |
| `/mapa` | Mapa de pontos | Público | RF14 | Fig. 13 |
| `/como-funciona`, `/privacidade`, `/termos` | Estáticas | Público | — | — |
| `/organizacoes`, `/organizacoes/:id` | Lista e perfil | Público (Tier 2) | RF15 | — |
| `/entrar`, `/cadastrar` | Autenticação | Público | RF01 | — |
| `/painel` | Redireciona para a 1ª campanha ou estado vazio | ORGANIZACAO | — | — |
| `/painel/:slug` | Métricas | ORGANIZACAO (dona) | RF10, RF12 | Fig. 12 |
| `/painel/:slug/links`, `/painel/:slug/atualizacoes` | Links e atualizações | ORGANIZACAO (dona) | RF04, RF11 | — |
| `/painel/campanhas`, `/painel/campanhas/nova`, `/painel/campanhas/:slug/editar` | Gestão de campanhas | ORGANIZACAO | RF03 | — |
| `/painel/pontos` | Pontos de doação | ORGANIZACAO | RF13 | — |
| `/painel/organizacao` | Dados da organização | ORGANIZACAO | RF02 | — |
| `/admin/denuncias`, `/admin/organizacoes` | Moderação e verificação | ADMIN | RF17, S-01 | — |
| `*` | 404 | Público | — | — |

Guardas de rota: `RequireAuth(perfis)` redireciona para `/entrar?next=…`. O `robots.txt` bloqueia `/painel` e `/admin`. O Leaflet e o painel são carregados sob demanda (code splitting por rota).

### 5.2 Componentes reutilizáveis

| Grupo | Componentes |
|---|---|
| Base | Button (primário, acento, contorno, fantasma, loading), Chip (seleção, rolável), Badge (categoria, ✓ verificada, distância), ProgressBar, Skeleton, EmptyState, ErrorState, Toast, ConfirmDialog, Dialog |
| Layout | PublicLayout (Navbar, Footer), DashboardLayout (Sidebar/BottomNav, Topbar), PageHeader |
| Formulário | FormField, TextInput, Textarea, Select, CurrencyInput (BRL), PixKeyInput (máscara por tipo), ImageUploader (redimensiona no cliente), ItemTypePicker (itens aceitos) |
| Campanhas | CampaignCard, CampaignGrid, CategoryFilterBar, SortSelect, StatTile, OrgBadge, UpdateItem/UpdateTimeline, ReportDialog |
| Doação | AmountSelector, PixCard (estados: ocioso, carregando, resultado, erro, desatualizado), CopyButton (com fallback) |
| Painel | KpiCard (com variação), NetworkBarChart (SVG/CSS próprio, D09), LinksTable, PeriodSelector, CampaignSwitcher, LinkRow (copiar) |
| Mapa | MapView (react-leaflet com ícones `divIcon`), PlaceList, PlaceListItem, PlacePopup, LocationPrompt (botão + campo cidade) |

Os ícones padrão do Leaflet quebram com bundlers, então usar `divIcon` próprio. Isso também reproduz os pins do protótipo.

---

## 6. Arquitetura geral da aplicação

### 6.1 Visão geral

```mermaid
flowchart LR
  subgraph Cliente["Navegador (celular ou desktop)"]
    SPA["React SPA (Vite)<br/>Tailwind, React Router, TanStack Query"]
    LEAF["Leaflet"]
  end
  subgraph Vercel
    EST["Arquivos estáticos<br/>+ rewrite de /api/*"]
    OG["Função OG para crawlers (opcional)"]
  end
  subgraph Render
    API["API Node.js (Express 5)<br/>rotas, serviços, repositórios"]
    PIX["PixService<br/>BR Code, CRC16, QR"]
  end
  DB[("Neon PostgreSQL")]
  CLD["Cloudinary<br/>imagens"]
  OSM["OpenStreetMap<br/>tiles"]
  NOM["Nominatim<br/>geocodificação"]
  SPA --> EST
  EST -->|"/api/*"| API
  API --> PIX
  API --> DB
  API -->|"assina upload"| CLD
  SPA -->|"upload direto"| CLD
  LEAF --> OSM
  API --> NOM
```

### 6.2 Divisão de responsabilidades

| Camada | Responsabilidades |
|---|---|
| **Frontend React** | Telas, formulários e validação de UX (esquemas Zod compartilhados), estado do servidor (TanStack Query), distância e ordenação no mapa, cópia do código, upload de imagem direto ao Cloudinary, contagem de visita 1×/sessão. Nunca decide regras de negócio. |
| **Backend Node.js** | Autenticação e autorização, regras de negócio, validação definitiva, geração do Pix, registro de visitas e intenções, cálculo de métricas, moderação, assinatura de upload, proxy de geocodificação. |
| **PostgreSQL** | Persistência, integridade (FK, CHECK, UNIQUE), agregados diários, índices. |
| **Serviços externos** | Cloudinary (imagens), OSM (tiles), Nominatim (endereço→coordenada, só no cadastro de ponto). Nenhum envolve dinheiro. |
| **Leaflet** | Renderização do mapa. Dados de pontos vêm da API. |
| **PixService** | Função pura e sem estado: monta o payload BR Code, calcula o CRC16 e gera o QR. Não acessa banco. |

### 6.3 Fluxo de dados principal

```mermaid
sequenceDiagram
  actor D as Doador
  participant W as React (/c/:slug)
  participant A as API
  participant P as PixService
  participant B as PostgreSQL
  D->>W: Abre /c/cestas-basicas?src=ig
  W->>A: POST visitas (src=ig, 1x por sessao)
  A->>B: upsert em visitas_diarias e soma em total_visitas
  D->>W: Escolhe R$ 50 e clica em Gerar Pix
  W->>A: POST pix (valor, src, repetida)
  A->>B: busca campanha ATIVA, organizacao e link
  A->>P: gerar(chave, valor, nome, cidade, txid)
  P-->>A: payload com CRC16 valido e QR
  A->>B: insert em intencoes_doacao
  A-->>W: payload e QR
  W-->>D: Exibe QR e botao Copiar codigo
```

- **Visita:** a contagem é um `POST` separado, disparado pelo cliente, e não um efeito do `GET` da página. Assim prefetch e crawlers de pré-visualização (WhatsApp, Instagram) não inflam a métrica.
- **Painel:** `GET metricas` agrega `visitas_diarias` e `intencoes_doacao` por link e período.
- **Mapa:** `GET pontos-doacao` devolve os pontos ativos. O cliente calcula a distância e ordena.

### 6.4 Convenções da API REST
- Base `/api/v1`, JSON, chaves em camelCase pt-BR alinhadas à UML.
- Datas em ISO 8601 UTC. Dinheiro como string decimal ("50.00") (D25).
- Rotas públicas e de doador usam `:slug`. Rotas de dono e admin usam `:id` (UUID).
- Paginação `?pagina=&limite=` com resposta `{ dados, meta: { pagina, limite, total } }`.
- Cache: `Cache-Control` curto (30 s) em listagens públicas. Nunca em rotas autenticadas.
- Verbos de estado (publicar, encerrar, suspender) são `POST` em sub-recurso de ação.

### 6.5 Organização do backend
Rotas finas, regras nos serviços, SQL nos repositórios.
- Cada módulo tem 4 arquivos: `routes`, `service`, `repo`, `schemas`.
- Módulos por domínio: auth, usuarios, organizacoes, campanhas, links, pix, metricas, atualizacoes, pontos-doacao, denuncias, admin, uploads, publico.
- Dependências sempre descem (rota → serviço → repositório). Nenhum módulo importa o repositório de outro: usa o serviço.

### 6.6 Tratamento de erros
- Classe única de erro de aplicação com código, status e mensagem.
- Um middleware final converte tudo em `{ erro: { codigo, mensagem, detalhes?, requestId } }`.
- Códigos: `VALIDACAO` 422, `NAO_AUTENTICADO` 401, `PROIBIDO` 403, `NAO_ENCONTRADO` 404, `CONFLITO` 409, `LIMITE_EXCEDIDO` 429, `INTERNO` 500.
- Erros internos nunca vazam stack ou SQL. Falhas de FK e UNIQUE do banco são traduzidas para 409.
- No frontend, `ErrorBoundary` por rota e mapeamento de `detalhes` para erros por campo.

### 6.7 Autenticação, autorização e sessão (D06)
- **Login:** e-mail e senha. Hash bcrypt com custo 12. A senha tem de 8 a 72 bytes (limite do bcrypt).
- **Sessão:** JWT (HS256, segredo ≥ 32 bytes em variável de ambiente) em cookie `HttpOnly; Secure; SameSite=Lax`. Validade de 8 h, sem refresh no MVP. Claims mínimas: id, perfil, expiração.
- **Revalidação:** a cada requisição autenticada o middleware consulta o usuário pelo id (`ativo`, `perfil`). Isso permite bloquear imediatamente.
- **Mesma origem:** a Vercel faz `rewrite` de `/api/*` para o Render. O navegador só fala com a origem da Vercel, o que elimina CORS e cookies de terceiros (Safari). Em desenvolvimento o proxy do Vite cumpre o mesmo papel.
- **Plano B:** se o spike da S1 falhar (por exemplo, timeout do rewrite com a API dormindo), usar subdomínio `api.` do mesmo domínio (cookie no mesmo site). Isso torna o domínio obrigatório.
- **CSRF:** SameSite=Lax, mais exigência de `Content-Type: application/json` nas mutações, mais checagem do `Origin` contra a lista permitida.
- **Autorização:** (1) perfil exigido pela rota; (2) propriedade do recurso (a organização dona do recurso é a do usuário). Todo endpoint de dono precisa de teste de IDOR.
- **Admin:** só criado por script de bootstrap (variável de ambiente), nunca por cadastro.
- **Limites de taxa** (em memória, instância única):

| Rota | Limite |
|---|---|
| Login | 5 por 15 min por IP + e-mail |
| Registro | 10 por hora por IP |
| Visita | 120 por min por IP |
| Gerar Pix | 30 por min por IP |
| Denúncia | 10 por dia por usuário |
| Geocodificação | 1 por segundo (política do Nominatim) |
| Demais | 300 por min por IP |

Verificar na S1 a configuração de `trust proxy` (cadeia Vercel → Render) para ler o IP real.

### 6.8 Validação e sanitização
- Esquemas Zod em `packages/shared`, usados no front (formulários) e no back (definitivo).
- Valida corpo, query e params. Strings são aparadas e normalizadas (espaços, caracteres de controle).
- Texto livre é sempre texto puro: sem HTML, e o React escapa na renderização. Quebras de linha por CSS.
- Validadores específicos: CPF/CNPJ com dígitos verificadores, chave Pix por tipo, moeda com no máximo 2 casas, URLs de imagem restritas ao domínio do Cloudinary.
- Consultas sempre parametrizadas pelo ORM.

### 6.9 Configuração por variáveis de ambiente
- **API:** `NODE_ENV`, `PORT`, `DATABASE_URL` (conexão com pool), `DATABASE_URL_DIRECT` (migrações), `JWT_SECRET`, `JWT_EXPIRES_IN`, `ALLOWED_ORIGINS`, `PUBLIC_APP_URL`, `TRUST_PROXY_HOPS`, `LOG_LEVEL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_UPLOAD_PRESET`, `NOMINATIM_USER_AGENT`.
- **Frontend (públicas):** `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_API_BASE`.
- O servidor valida todas as variáveis com Zod ao subir e falha rápido se algo faltar.
- Existe um `.env.example` sem valores. Segredos ficam só nos painéis (Render, Vercel, GitHub), nunca no repositório.

### 6.10 Logs
- Pino em JSON, com `requestId` por requisição, devolvido no cabeçalho de resposta.
- Registrar: método, rota **sem query string**, status, duração, id do usuário.
- Redação obrigatória: `authorization`, `cookie`, `senha`, `chavePix` e qualquer coordenada. A rota de pontos não recebe coordenadas (D27).
- Não registrar IP em logs de aplicação. Os logs de infraestrutura (Render e Vercel) podem conter IP e entram na política de privacidade.
- Eventos de auditoria em log: troca de chave Pix, verificação de organização, suspensão de campanha, exclusão de conta. Sem o valor da chave.

---

## 7. Estrutura de pastas e organização do código

```
elosocial/
├─ apps/
│  ├─ api/
│  │  ├─ src/
│  │  │  ├─ app.ts, server.ts        # monta o Express; sobe e encerra o processo
│  │  │  ├─ config/                  # leitura e validação das variáveis de ambiente
│  │  │  ├─ db/
│  │  │  │  ├─ client                # pool de conexão
│  │  │  │  ├─ schema/               # tabelas (espelham a Seção 8)
│  │  │  │  ├─ migrations/           # SQL versionado e revisado
│  │  │  │  └─ seeds/                # demo (S-04) e bootstrap do admin
│  │  │  ├─ modules/
│  │  │  │  ├─ auth/  usuarios/  organizacoes/  campanhas/  links/
│  │  │  │  ├─ pix/                  # pix.service, brcode, crc16, qrcode
│  │  │  │  ├─ metricas/  atualizacoes/  pontos-doacao/  denuncias/
│  │  │  │  ├─ admin/  uploads/  publico/
│  │  │  ├─ middlewares/             # auth, perfil, validar, limiteTaxa, origem, erro, requestId
│  │  │  └─ lib/                     # logger, erros, jwt, senha, slug, datas, geocodificação
│  │  └─ tests/                      # unit/, integration/, fixtures/
│  └─ web/
│     ├─ public/                     # favicon, robots.txt, imagem OG padrão
│     └─ src/
│        ├─ main, App, routes        # entrada, rotas e guardas
│        ├─ styles/                  # Tailwind e tokens de design
│        ├─ components/ui/           # componentes base (Seção 5.2)
│        ├─ components/layout/       # layouts público e do painel
│        ├─ features/                # campanhas, pix, painel, mapa, auth, atualizacoes,
│        │                           # denuncias, organizacoes, pontos, admin
│        ├─ pages/                   # uma por rota, finas
│        ├─ lib/                     # cliente de API, formatação BRL/data, haversine, copiar
│        ├─ hooks/
│        └─ mocks/                   # MSW gerado do contrato
├─ packages/
│  └─ shared/                        # esquemas Zod, enums, constantes, tipos de DTO
├─ docs/                             # adr/ (decisões), api/ (contrato), runbooks/
├─ .github/workflows/                # ci, migração manual, backup semanal
├─ package.json                      # workspaces
└─ README.md, .nvmrc, .editorconfig, .env.example
```

| Pasta | Responsabilidade |
|---|---|
| `packages/shared` | Fonte única de verdade para enums (redes, categorias, status, itens aceitos), esquemas de entrada e tipos de resposta. Quebra de contrato falha na compilação. |
| `apps/api/src/modules/*` | Um domínio por pasta; nada de pasta "utils" genérica. |
| `apps/api/src/db/migrations` | Alterações compatíveis com a versão anterior do código (adicionar antes de remover). |
| `apps/web/src/features/*` | Código por funcionalidade (componentes, hooks, chamadas), em vez de por tipo de arquivo. |
| `docs/adr` | Uma página por decisão D01–D27. |

---

## 8. Modelagem do banco de dados (PostgreSQL)

### 8.1 Convenções [Sug]
- Tabelas em plural e `snake_case`. A API usa os nomes camelCase da UML.
- Chaves primárias `uuid` com `gen_random_uuid()`.
- Enumerações como `text` + `CHECK` (mais fácil de migrar que ENUM nativo).
- Datas de criação e atualização em `timestamptz`. Um gatilho genérico atualiza `atualizado_em`.
- Dinheiro em `numeric(12,2)` (D25). Coordenadas em `numeric(9,6)`, que dá precisão de cerca de 0,1 m.
- Dia de contagem em `date`, calculado no fuso America/Sao_Paulo.

### 8.2 Tabelas

**`usuarios`**: contas de acesso.

| Coluna | Tipo | Restrições |
|---|---|---|
| id | uuid | PK |
| nome | varchar(120) | NOT NULL |
| email | varchar(254) | NOT NULL; único por `lower(email)` |
| senha_hash | text | NOT NULL (bcrypt) |
| perfil | text | CHECK ORGANIZACAO / DOADOR / ADMIN |
| ativo | boolean | NOT NULL, padrão true |
| criado_em, atualizado_em | timestamptz | NOT NULL |
| excluido_em | timestamptz | NULL (anonimização) |

**`organizacoes`**: instituição responsável pelas campanhas.

| Coluna | Tipo | Restrições |
|---|---|---|
| id | uuid | PK |
| usuario_id | uuid | FK → usuarios, **UNIQUE**, NOT NULL (responsável) |
| nome | varchar(150) | NOT NULL |
| documento | varchar(14) | NOT NULL; só dígitos; CPF (11) ou CNPJ (14); único entre não excluídas |
| descricao | text | até 1.000 caracteres |
| cidade, uf | varchar(80), char(2) | NOT NULL (`uf` é adição [Sug]) |
| tipo_chave_pix | text | CHECK CPF / CNPJ / EMAIL / TELEFONE / ALEATORIA |
| chave_pix | varchar(77) | NOT NULL; validada por tipo; nunca retornada em rotas públicas |
| verificada | boolean | NOT NULL, padrão false |
| verificada_em, verificada_por | timestamptz, uuid | FK → usuarios (admin); NULL |
| criado_em, atualizado_em, excluido_em | timestamptz | — |

Índices: `(cidade)`, parcial em `verificada`.

**`campanhas`**: ação de arrecadação.

| Coluna | Tipo | Restrições |
|---|---|---|
| id | uuid | PK |
| organizacao_id | uuid | FK → organizacoes (ON DELETE CASCADE, composição da UML) |
| slug | varchar(80) | NOT NULL, UNIQUE, imutável após publicar |
| titulo | varchar(120) | NOT NULL |
| descricao | text | NOT NULL, até 5.000 caracteres |
| categoria | text | CHECK FOME / SAUDE / CRIANCA / EMERGENCIA / ANIMAIS / OUTRA |
| meta | numeric(12,2) | CHECK > 0 |
| saldo_informado | numeric(12,2) | NOT NULL, padrão 0, CHECK ≥ 0 |
| saldo_atualizado_em | timestamptz | NULL (RNF12; adição [Sug]) |
| status | text | padrão RASCUNHO; CHECK RASCUNHO / ATIVA / ENCERRADA / SUSPENSA |
| imagem_url | text | NULL (Cloudinary) |
| data_inicio, data_fim | date | CHECK data_fim ≥ data_inicio |
| motivo_suspensao | text | NULL |
| criado_em, atualizado_em, excluido_em | timestamptz | — |

Índices:
- Parcial `(criado_em desc)` onde `status = 'ATIVA'` e não excluída (a lista da home).
- `(categoria)` e `(organizacao_id)`.

Visibilidade pública: `status = 'ATIVA'` e `data_fim ≥ hoje (America/Sao_Paulo)`. O encerramento por prazo é calculado na leitura, sem rotina agendada.

**`links_rastreaveis`**: um por campanha e rede.

| Coluna | Tipo | Restrições |
|---|---|---|
| id | uuid | PK |
| campanha_id | uuid | FK → campanhas (CASCADE) |
| rede_social | text | CHECK INSTAGRAM / WHATSAPP / FACEBOOK / TIKTOK / DIRETO |
| codigo | varchar(10) | NOT NULL (ig, wa, fb, tt, dir) |
| total_visitas | bigint | NOT NULL, padrão 0 (contador denormalizado) |
| criado_em | timestamptz | — |

Restrições: UNIQUE `(campanha_id, rede_social)` e UNIQUE `(campanha_id, codigo)`.
A regra "no mínimo 1 link" da UML (1..*) é garantida pelo serviço, que cria os 5 links na mesma transação da campanha.

**`visitas_diarias`** [Sug, nova]: contador diário por link, sem identificação.

| Coluna | Tipo | Restrições |
|---|---|---|
| link_id | uuid | FK → links_rastreaveis (CASCADE) |
| data | date | dia no fuso America/Sao_Paulo |
| visitas | integer | NOT NULL, padrão 0 |

PK `(link_id, data)`. A escrita é um upsert atômico, e `total_visitas` é incrementado na mesma instrução. Um teste verifica que `total_visitas` = soma das visitas diárias.

**`intencoes_doacao`**: cada Pix gerado, anônimo.

| Coluna | Tipo | Restrições |
|---|---|---|
| id | uuid | PK |
| link_id | uuid | FK → links_rastreaveis (CASCADE) |
| valor | numeric(12,2) | CHECK ≥ 1,00 |
| txid | varchar(25) | NOT NULL, UNIQUE (alfanumérico, gerado de forma aleatória) |
| repetida | boolean | NOT NULL, padrão false (D22; adição [Sug]) |
| criada_em | timestamptz | NOT NULL, padrão now() (equivale a `dataHora`) |

Índice `(link_id, criada_em)`. Esta tabela **não guarda** IP, agente de usuário, localização nem usuário.

**`atualizacoes`**: prestação de contas.

| Coluna | Tipo | Restrições |
|---|---|---|
| id | uuid | PK |
| campanha_id | uuid | FK → campanhas (CASCADE) |
| titulo | varchar(120) | NOT NULL (negrito do protótipo; adição [Sug]) |
| texto | text | NOT NULL, até 2.000 caracteres |
| valor_recebido | numeric(12,2) | NULL, CHECK > 0 |
| foto_url | text | NULL |
| publicada_em | timestamptz | NOT NULL, padrão now() |
| atualizado_em, excluido_em | timestamptz | — |

Índice parcial `(campanha_id, publicada_em desc)` onde `excluido_em` é nulo.

**`pontos_doacao`**: pontos físicos.

| Coluna | Tipo | Restrições |
|---|---|---|
| id | uuid | PK |
| organizacao_id | uuid | FK → organizacoes (CASCADE) |
| nome | varchar(120) | NOT NULL |
| endereco | varchar(200) | NOT NULL |
| cidade, uf | varchar(80), char(2) | NOT NULL (necessários ao fallback "informar cidade"; adição [Sug]) |
| latitude, longitude | numeric(9,6) | CHECK −90..90 e −180..180 |
| itens_aceitos | text[] | NOT NULL, ≥ 1 item, restrito ao vocabulário |
| horario | varchar(150) | texto livre (ex.: "Seg–Sex, 8h às 17h") |
| atualizado_em | timestamptz | NOT NULL (RNF12) |
| criado_em, excluido_em | timestamptz | — |

Índices: GIN em `itens_aceitos` e `(uf, cidade)`.

Vocabulário de itens (D-geral, [Sug]): ALIMENTOS, HIGIENE, ROUPAS, COBERTORES, BRINQUEDOS, LIVROS, RACAO_ANIMAIS, MOVEIS, OUTROS. Os chips do mapa vêm dele.

**`denuncias`**

| Coluna | Tipo | Restrições |
|---|---|---|
| id | uuid | PK |
| campanha_id | uuid | FK → campanhas (CASCADE) |
| usuario_id | uuid | FK → usuarios (ON DELETE SET NULL) |
| motivo | text | CHECK FRAUDE / INFORMACAO_FALSA / CONTEUDO_IMPROPRIO / OUTRO |
| descricao | text | até 1.000 caracteres |
| status | text | padrão ABERTA; CHECK ABERTA / EM_ANALISE / PROCEDENTE / IMPROCEDENTE |
| criada_em | timestamptz | — |
| analisada_em, analisada_por | timestamptz, uuid | FK → usuarios (admin); NULL |
| observacao_admin | text | NULL |

UNIQUE parcial `(campanha_id, usuario_id)` enquanto o status for ABERTA ou EM_ANALISE. Índice `(status, criada_em)`.

### 8.3 Diagrama ER

```mermaid
erDiagram
    USUARIOS ||--o| ORGANIZACOES : "responsavel"
    ORGANIZACOES ||--o{ CAMPANHAS : "possui"
    ORGANIZACOES ||--o{ PONTOS_DOACAO : "mantem"
    CAMPANHAS ||--|{ LINKS_RASTREAVEIS : "tem"
    CAMPANHAS ||--o{ ATUALIZACOES : "publica"
    CAMPANHAS ||--o{ DENUNCIAS : "recebe"
    USUARIOS ||--o{ DENUNCIAS : "registra"
    LINKS_RASTREAVEIS ||--o{ INTENCOES_DOACAO : "origina"
    LINKS_RASTREAVEIS ||--o{ VISITAS_DIARIAS : "acumula"

    USUARIOS {
        uuid id PK
        varchar nome
        varchar email UK
        text senha_hash
        text perfil
        boolean ativo
    }
    ORGANIZACOES {
        uuid id PK
        uuid usuario_id FK
        varchar nome
        varchar documento
        varchar chave_pix
        text tipo_chave_pix
        varchar cidade
        char uf
        boolean verificada
    }
    CAMPANHAS {
        uuid id PK
        uuid organizacao_id FK
        varchar slug UK
        varchar titulo
        text categoria
        numeric meta
        numeric saldo_informado
        timestamptz saldo_atualizado_em
        text status
        date data_fim
    }
    LINKS_RASTREAVEIS {
        uuid id PK
        uuid campanha_id FK
        text rede_social
        varchar codigo
        bigint total_visitas
    }
    VISITAS_DIARIAS {
        uuid link_id FK
        date data
        integer visitas
    }
    INTENCOES_DOACAO {
        uuid id PK
        uuid link_id FK
        numeric valor
        varchar txid UK
        boolean repetida
        timestamptz criada_em
    }
    ATUALIZACOES {
        uuid id PK
        uuid campanha_id FK
        varchar titulo
        text texto
        numeric valor_recebido
        text foto_url
        timestamptz publicada_em
    }
    PONTOS_DOACAO {
        uuid id PK
        uuid organizacao_id FK
        varchar nome
        varchar endereco
        numeric latitude
        numeric longitude
        text itens_aceitos
        timestamptz atualizado_em
    }
    DENUNCIAS {
        uuid id PK
        uuid campanha_id FK
        uuid usuario_id FK
        text motivo
        text status
    }
```

### 8.4 Correspondência UML → relacional

| UML | Implementação |
|---|---|
| Usuario 1 — 0..1 Organizacao | `organizacoes.usuario_id` NOT NULL e UNIQUE |
| Organizacao ◆— 0..* Campanha / PontoDoacao | FK com CASCADE (remoção física só por procedimento administrativo) |
| Campanha ◆— 1..* LinkRastreavel | FK; mínimo de 1 garantido pelo serviço |
| Campanha ◆— 0..* Atualizacao | FK com CASCADE |
| LinkRastreavel 1 — 0..* IntencaoDoacao | FK com CASCADE |
| Usuario 1 — 0..* Denuncia; Campanha 1 — 0..* Denuncia | duas FK |
| `GeradorPix` (serviço) | módulo `pix` no backend; sem tabela |
| Métodos (`percentualMeta`, `distanciaAte`, `calcularMetricas`) | cálculo no serviço, no SQL de métricas ou no cliente (distância) |

### 8.5 Decisões de modelagem
- **Exclusão:** exclusão lógica (`excluido_em`) em organização, campanha, atualização e ponto. Rascunhos nunca publicados podem ser removidos. Usuários que pedirem exclusão são **anonimizados** (nome e e-mail substituídos, conta inativa), e as denúncias passam a ter autor nulo. A remoção física existe só como procedimento administrativo.
- **Auditoria:** `criado_em`, `atualizado_em`, quem verificou, quem analisou a denúncia e o motivo de suspensão. Eventos sensíveis também vão para o log. Não há tabela de auditoria genérica no MVP.
- **Imagens:** só a URL no banco. O arquivo fica no Cloudinary.
- **Dinheiro:** `numeric(12,2)`, que o driver devolve como string, sem float. O percentual é calculado no servidor.
- **Coordenadas:** `numeric(9,6)` sem PostGIS. Para algumas centenas de pontos, a distância no cliente basta.
- **Integridade:** CHECK nas enumerações e faixas, UNIQUE onde a regra de negócio exige, transações para criar campanha + links e para gerar Pix + registrar intenção.

---

## 9. Planejamento da API REST

Base `/api/v1`. "Dono" significa a organização proprietária do recurso. "Autenticado" é qualquer perfil logado.

**Autenticação e usuários**

| Método | Endpoint | Objetivo | Autorização | Entrada | Resposta |
|---|---|---|---|---|---|
| POST | /auth/registro | Criar conta | Público | nome, email, senha, perfil (ORGANIZACAO ou DOADOR) | 201 usuário + cookie |
| POST | /auth/login | Entrar | Público | email, senha | 200 usuário (+ resumo da organização) + cookie |
| POST | /auth/logout | Sair | Autenticado | — | 204 |
| GET | /auth/me | Sessão atual | Autenticado | — | usuário e organização ou null |
| PATCH | /auth/senha | Trocar senha | Autenticado | senhaAtual, novaSenha | 204 |
| PATCH | /usuarios/me | Editar nome | Autenticado | nome | usuário |
| DELETE | /usuarios/me | Pedir exclusão (anonimiza) | Autenticado | senha | 204 |

**Organizações**

| Método | Endpoint | Objetivo | Autorização | Entrada | Resposta |
|---|---|---|---|---|---|
| POST | /organizacoes | Criar a própria (RF02) | ORGANIZACAO sem organização | nome, documento, descricao, cidade, uf, tipoChavePix, chavePix | 201 organização |
| GET | /organizacoes/me | Ver a própria | ORGANIZACAO | — | organização completa |
| PATCH | /organizacoes/me | Editar; trocar chave exige senha | ORGANIZACAO | campos, senhaAtual (se trocar chave) | organização |
| GET | /organizacoes | Listar (RF15) | Público | q, cidade, pagina | lista resumida |
| GET | /organizacoes/:id | Perfil público | Público | — | dados públicos + campanhas ativas (sem documento e sem chave) |

**Campanhas**

| Método | Endpoint | Objetivo | Autorização | Entrada | Resposta |
|---|---|---|---|---|---|
| GET | /campanhas | Listar ativas (RF06) | Público | categoria, organizacaoId, ordem, pagina, limite | cards + meta |
| GET | /campanhas/:slug | Página pública (RF07) | Público | — | campanha + organização resumida + flags de status |
| GET | /organizacoes/me/campanhas | Minhas campanhas | ORGANIZACAO | status, pagina | lista com status |
| GET | /organizacoes/me/campanhas/:id | Detalhe para edição | Dono | — | campanha completa |
| POST | /campanhas | Criar (rascunho + 5 links) | ORGANIZACAO com organização | titulo, descricao, categoria, meta, dataFim, imagemUrl? | 201 campanha + links |
| PATCH | /campanhas/:id | Editar | Dono | campos permitidos (slug imutável) | campanha |
| POST | /campanhas/:id/publicar | Rascunho → Ativa | Dono (organização verificada) | — | campanha |
| POST | /campanhas/:id/encerrar | Ativa → Encerrada | Dono | — | campanha |
| PATCH | /campanhas/:id/saldo | Atualizar saldo (RF12) | Dono | saldoInformado | saldo e data |
| DELETE | /campanhas/:id | Remover rascunho | Dono (só RASCUNHO) | — | 204 |

**Links, rastreamento, Pix e públicos**

| Método | Endpoint | Objetivo | Autorização | Entrada | Resposta |
|---|---|---|---|---|---|
| GET | /campanhas/:id/links | Links por rede (RF04) | Dono | — | rede, codigo, url, totalVisitas |
| POST | /public/campanhas/:slug/visitas | Contar visita (RF05) | Público | src | 204 |
| POST | /public/campanhas/:slug/pix | Gerar Pix (RF08, RF09) | Público | valor, src, repetida | 201: valor, payload, qrCodeSvg, txid, recebedor, geradoEm |
| GET | /public/estatisticas | Indicadores da home (S-03) | Público | — | campanhasAtivas, instituicoes, pontosNoMapa |
| GET | /health, /health/ready | Saúde (sem e com banco) | Público | — | 200 |

**Métricas, atualizações e uploads**

| Método | Endpoint | Objetivo | Autorização | Entrada | Resposta |
|---|---|---|---|---|---|
| GET | /campanhas/:id/metricas | Painel (RF10) | Dono | periodo: 7d, 30d, 90d ou total | totais, variação, porRede[] (visitas, cliques, taxa) |
| GET | /campanhas/:id/intencoes | Intenções por período (RF18, pós-MVP) | Dono | de, ate, pagina | valor, rede, criadaEm |
| GET | /campanhas/:slug/atualizacoes | Listar atualizações | Público | pagina | lista (mais recentes primeiro) |
| POST | /campanhas/:id/atualizacoes | Publicar (RF11) | Dono (ATIVA ou ENCERRADA) | titulo, texto, valorRecebido?, fotoUrl? | 201 |
| DELETE | /atualizacoes/:id | Remover (opcional) | Dono | — | 204 |
| POST | /uploads/assinatura | Assinatura de upload ao Cloudinary | ORGANIZACAO | tipo (campanha ou atualizacao) | parâmetros assinados |

**Pontos de doação**

| Método | Endpoint | Objetivo | Autorização | Entrada | Resposta |
|---|---|---|---|---|---|
| GET | /pontos-doacao | Listar pontos ativos (RF14) | Público | tipo[], cidade, uf | pontos com coordenadas, itens, horário, organização resumida |
| GET | /pontos-doacao/:id | Detalhe | Público | — | ponto |
| GET | /organizacoes/me/pontos-doacao | Meus pontos | ORGANIZACAO | — | lista |
| POST | /pontos-doacao | Cadastrar (RF13) | ORGANIZACAO | nome, endereco, cidade, uf, latitude, longitude, itensAceitos, horario | 201 |
| PATCH | /pontos-doacao/:id | Editar | Dono | campos | ponto |
| DELETE | /pontos-doacao/:id | Remover | Dono | — | 204 |
| GET | /geocodificacao | Endereço → coordenadas (S-07) | ORGANIZACAO | q | candidatos (rótulo, lat, lng) |

**Denúncias e administração**

| Método | Endpoint | Objetivo | Autorização | Entrada | Resposta |
|---|---|---|---|---|---|
| POST | /campanhas/:slug/denuncias | Denunciar (RF16) | Autenticado, não dono | motivo, descricao | 201 id e status |
| GET | /admin/denuncias | Fila | ADMIN | status, pagina | denúncias + resumo da campanha |
| PATCH | /admin/denuncias/:id | Analisar | ADMIN | status, observacao | denúncia |
| POST | /admin/campanhas/:id/suspender | Suspender (RF17) | ADMIN | motivo | campanha |
| POST | /admin/campanhas/:id/reativar | Reativar | ADMIN | — | campanha |
| GET | /admin/organizacoes | Fila de verificação | ADMIN | verificada, pagina | lista |
| POST | /admin/organizacoes/:id/verificar | Verificar (S-01) | ADMIN | — | organização |
| POST | /admin/organizacoes/:id/remover-verificacao | Remover selo | ADMIN | — | organização |
| POST | /admin/usuarios/:id/redefinir-senha | Reset assistido (S-08) | ADMIN | — | senha temporária (exibida uma vez; troca obrigatória) |

---

## 10. Planejamento detalhado das funcionalidades

### 10.1 Visão por requisito

| RF | Prio | Depende de | Módulo | Etapas | Critérios de aceite | Testes |
|---|---|---|---|---|---|---|
| RF01 | M | — | auth | Esquema `usuarios`; hash e JWT; registro/login/logout/me; middleware de perfil; telas e guardas | E-mail único; senha em bcrypt; cookie httpOnly; rota protegida redireciona; perfis restringem endpoints | U: hash, JWT, Zod · I: registro, login, 401/403 · E2E-02 |
| RF02 | M | RF01 | organizacoes | Validadores CPF/CNPJ e chave Pix; endpoint; formulário com aviso de exposição da chave | Uma organização por usuário; documento único; chave inválida rejeitada; cidade e UF obrigatórias | U: validadores · I: duplicidade, IDOR · E2E-01 |
| RF03 | M | RF02, S-01 | campanhas | Slug; CRUD; transições de estado; assinatura de upload; formulário e "Minhas campanhas" | Criar rascunho, editar, publicar (só org. verificada), encerrar; slug único e imutável | U: slug, transições · I: CRUD, propriedade · E2E-01 |
| RF04 | M | RF03 | links | Criar 5 links na transação; endpoint de links; tela "Links rastreáveis" com copiar | 5 URLs com `?src=`; UNIQUE por rede; copiar funciona | I: criação, unicidade · E2E-01 |
| RF05 | M | RF04, RF07 | links | `POST visitas`; upsert atômico; trava de 1×/sessão no cliente; ignorar campanha não ATIVA; src inválido vira DIRETO | Visita com `src=ig` incrementa Instagram; sem src vira Direto; recarregar na mesma sessão não conta | I: upsert concorrente, soma = total · E2E |
| RF06 | M | RF03 | campanhas | Endpoint com filtros e ordem; home, chips, skeleton, paginação | Só ATIVA e dentro do prazo; filtro por categoria; "Carregar mais" | I: visibilidade e filtros · E2E |
| RF07 | M | RF03, RF12 | campanhas | Endpoint de detalhe; página; lista de atualizações; estados encerrada e suspensa | Progresso = saldo ÷ meta; data do saldo visível; 404 para slug inexistente | I · E2E · Lighthouse |
| RF08 | M | RF02, RF03 | pix | `PixService`; endpoint; UI com seletor de valor e QR | Payload válido com CRC16; lido em 3 apps; valor correto; ≤ 3 cliques | U: vetores e payload de referência · I · M: 3 apps |
| RF09 | M | RF04, RF08 | pix, metricas | Registrar intenção na mesma transação; flag `repetida` | 1 linha por geração, vinculada ao link, sem identificador | I · E2E-01 |
| RF10 | M | RF05, RF09 | metricas | Consultas agregadas; endpoint; KPIs, gráfico e tabela | Números batem com fixtures; taxa = cliques ÷ visitas; visitas 0 → "—"; variação vs. período anterior | U: cálculo · I: fixtures determinísticas · E2E-01 |
| RF11 | M | RF03 | atualizacoes | Endpoint; formulário com foto; lista pública | Título, texto, valor e foto; aparece na página pública em ordem decrescente | I · E2E-06 |
| RF12 | S→M | RF03 | campanhas | Endpoint de saldo; diálogo; data exibida | Saldo ≥ 0; data atualizada; barra reflete | I · E2E-06 |
| RF13 | M | RF02 | pontos | CRUD; formulário com pin no mapa (+ S-07); vocabulário de itens | Ponto com coordenadas válidas e itens do vocabulário; só o dono edita | I: propriedade · E2E |
| RF14 | M | RF13 | pontos | Endpoint público; página; geolocalização sob demanda; fallback por cidade; filtro | Ordena por distância sem armazenar a posição; filtro por item; negada → cidade | U: haversine · E2E-03 · M: iOS Safari |
| RF15 | S | RF02, RF03 | organizacoes | Endpoints e páginas | Lista e perfil públicos | I |
| RF16 | S | RF01, RF07 | denuncias | Endpoint; diálogo; UNIQUE parcial | Só autenticado e não dono; uma aberta por usuário e campanha | I · E2E-04 |
| RF17 | S | RF16, S-01 | admin | Filas; suspender e reativar; página admin simples | Suspensa sai da home; Pix bloqueado; página mostra aviso | I · E2E-04 |
| RF18 | C | RF09 | metricas | Endpoint e tabela | Lista por período | — (pós-MVP) |

### 10.2 Pix estático BR Code (detalhe)

**Princípio.** O sistema monta um texto e uma imagem. Não consulta banco nem confirma pagamento. A intenção de doação é o único registro.

**Entradas.** Chave Pix, nome e cidade da organização (já salvos), valor escolhido, `txid` gerado e origem do acesso.

**Normalização dos dados do recebedor**
- Nome (≤ 25 caracteres) e cidade (≤ 15): maiúsculas, sem acentos, só A–Z, 0–9 e espaço, truncados. "São Gonçalo do Rio Abaixo" é truncado, e isso é aceito.
- Chave por tipo: CPF/CNPJ só dígitos; telefone no formato +55 + DDD + número; e-mail em minúsculas; aleatória em minúsculas (UUID).

**Campos do payload.** Cada campo é `ID` (2 caracteres) + tamanho (2 dígitos) + valor. Confirmar cada item contra o Manual de Padrões do BCB na A04.

| ID | Campo | Conteúdo |
|---|---|---|
| 00 | Indicador de formato | `01` |
| 01 | Método de iniciação | `11` (estático), confirmar no manual |
| 26 | Conta do recebedor | 00 = `br.gov.bcb.pix`; 01 = chave Pix (sem descrição opcional no MVP) |
| 52 | Categoria (MCC) | `0000` |
| 53 | Moeda | `986` |
| 54 | Valor | com ponto decimal e 2 casas (ex.: `50.00`) |
| 58 | País | `BR` |
| 59 | Nome do recebedor | normalizado (≤ 25) |
| 60 | Cidade | normalizada (≤ 15) |
| 62 | Dados adicionais | subcampo 05 = `txid` (≤ 25 alfanuméricos) |
| 63 | CRC16 | `6304` + 4 dígitos hexadecimais em maiúsculas |

**CRC16.** Variante CCITT-FALSE: polinômio 0x1021, valor inicial 0xFFFF, sem reflexão, sem XOR final. Calculado sobre todo o payload, **incluindo** `6304`. Vetor de teste padrão: a entrada "123456789" deve dar `29B1`.

**`txid`.** Gerado aleatoriamente com 25 caracteres alfanuméricos, único. Aparece em alguns apps de banco. Se algum dos 3 bancos de teste rejeitar, trocar por `***` (valor padrão para estático).

**Passos no servidor**
1. Validar slug e campanha ATIVA (organização não excluída).
2. Validar valor (R$ 1,00 a R$ 50.000,00, 2 casas).
3. Resolver o link pela origem; origem inexistente vira DIRETO.
4. Gerar `txid`, montar o payload e o CRC16.
5. Gerar o QR com a biblioteca `qrcode` (nível de correção M), entregue como SVG. No cliente, renderizar via `<img>` com data URI, não injetando o SVG no DOM.
6. Só depois de tudo gerado, inserir a intenção. Se o insert falhar, devolver erro, para nunca haver código sem registro nem registro sem código.
7. Responder com payload, QR, `txid` e dados do recebedor.

**No cliente**
- Copiar o código e mostrar "Código copiado" com `aria-live`.
- Se o doador gerar de novo na mesma sessão, enviar `repetida: true`.

**Erros e abuso**
- Campanha encerrada ou suspensa responde 409 sem gerar.
- O limite de 30 gerações por minuto por IP reduz a inflação dos números.
- Os números do painel são indicativos, não à prova de fraude.

**Testes específicos**
- Unitários: vetor do CRC, campos com tamanho correto, normalização de nome e cidade, os 5 tipos de chave, valores limites (R$ 1,00, R$ 0,99 rejeitado, valor sem casas decimais).
- Teste de ida e volta com um leitor TLV mínimo nos testes (decodificar o que foi gerado).
- Manual: leitura em 3 apps de bancos de perfis diferentes (por exemplo, banco digital, banco público, banco privado tradicional), com os 5 tipos de chave e 3 valores. Sem concluir o pagamento. Opcionalmente, uma transferência real de R$ 0,01 para conta da equipe.

### 10.3 Rastreamento de campanhas (detalhe)
- Formato do link: `/c/:slug?src=ig|wa|fb|tt`. O acesso direto não leva parâmetro.
- Os 5 links são criados junto com a campanha, sem ação do usuário.
- O cliente chama `POST visitas` quando a página carrega, 1× por sessão de aba e campanha, com `sendBeacon` ou `fetch` sem bloquear a tela. Crawlers de pré-visualização não executam JavaScript e, portanto, não contam.
- O servidor só aceita códigos conhecidos. Não armazena IP nem agente de usuário.
- Limitação conhecida: quem copia o link da barra de endereço mantém o `src` ao reencaminhar, e a contagem passa a ser da rede original.

### 10.4 Métricas (detalhe)
- **Visitas** do período vêm da soma de `visitas_diarias` por link. **Cliques** são as linhas de `intencoes_doacao` do período com `repetida = false` (D22).
- **Taxa** por rede e total: cliques ÷ visitas. O servidor devolve a razão numérica, e o cliente formata (gráfico com 0 casas, tabela com 1 casa).
- **Variação:** (atual − anterior) ÷ anterior. Se o anterior for 0, devolve nulo.
- **Fuso:** os limites de período são datas de America/Sao_Paulo.
- **Aceite numérico:** com o conjunto de fixtures do protótipo (520/73, 210/61, 260/21, 150/8, 100/11), o painel deve exibir 1.240 visitas, 174 cliques e 14,0% de taxa.

### 10.5 Atualizações e saldo (detalhe)
- Saldo e "valor recebido" da atualização são campos independentes. O saldo é um total acumulado, a atualização é um fato do período. Somar automaticamente causaria erro por duplicidade.
- (S) Depois de publicar uma atualização com valor recebido, mostrar a sugestão "Quer atualizar o saldo?".
- Atualizações e saldo podem ser editados em campanha ENCERRADA (a prestação de contas costuma vir depois). Não em SUSPENSA.

### 10.6 Mapa (detalhe)
- A API devolve todos os pontos ativos (filtráveis por item, cidade e UF). A distância (haversine), a ordenação e o raio ficam no cliente (D27). A posição do usuário não trafega e não é registrada.
- Cadastro de ponto: o dono clica no mapa para posicionar o pin (arrastável), com a busca opcional de endereço (S-07) via backend (agente de usuário identificado, 1 requisição/segundo, com cache). A política de uso do Nominatim e dos tiles do OSM exige atribuição e uso leve; adequado ao piloto, a reavaliar no crescimento.
- Se a escala crescer além de poucos milhares de pontos, passar a filtrar por área visível (bounding box).

### 10.7 Denúncias e moderação (detalhe)
- Fluxo da denúncia: autenticado, não dono → `POST denuncias` → ABERTA. Admin altera para EM_ANALISE, PROCEDENTE ou IMPROCEDENTE.
- Procedente permite suspender a campanha (motivo registrado).
- Suspensa: sai da home, bloqueia Pix e visita, e a página pública mostra aviso.
- **Versão mínima (A22):** uma tela de fila com 3 ações (analisar, suspender, reativar) e a fila de verificação de organizações. Se faltar tempo, usar um *runbook* de comandos de manutenção (Seção 12.9, corte C1).

### 10.8 Autenticação e organizações
- Cadastro como ORGANIZACAO leva ao passo "Dados da organização". Sem organização, o usuário não cria campanha.
- Administrador criado só por bootstrap. Reset de senha assistido (D21).
- Mudança de chave Pix: exige senha e gera evento de auditoria em log.

---

## 11. Segurança e LGPD

### 11.1 Plano por requisito não funcional

| RNF | Mecanismo | Critério de validação |
|---|---|---|
| RNF01 (≤ 3 cliques) | Valor pré-selecionado; Gerar → Copiar | Teste E2E conta 2 cliques com valor padrão e 3 com valor digitado |
| RNF02 (≥ 360 px) | Mobile-first; breakpoints da Seção 4.4 | E2E em 360×800 sem rolagem horizontal |
| RNF03 (≤ 3 s em 4G) | Code splitting; fonte própria; imagens redimensionadas; cache curto em listagens; só em plano pago | Lighthouse com 4G simulada; orçamento de JavaScript inicial ≈ 170 KB gzip nas páginas públicas |
| RNF04 (segurança) | bcrypt; HTTPS; JWT de validade curta; validação Zod; headers (helmet, CSP) | Checklist 11.2 aprovado |
| RNF05 (LGPD) | Dados agregados e anônimos; localização no cliente; política publicada | Revisão do inventário 11.3; auditoria dos logs |
| RNF06 (Pix) | PixService com CRC16 | Testes unitários + 3 apps de banco |
| RNF07 (99% disponibilidade) | Plano pago (D18); monitor externo no `/health` | Relatório do monitor |
| RNF08 (navegadores) | Sem recursos exclusivos; testes com Chromium, Firefox e WebKit; Edge por ser Chromium; navegadores embutidos de redes sociais | Playwright + teste manual em iOS Safari e nos navegadores embutidos |
| RNF09 (acessibilidade) | Seção 4.6 | axe sem violações graves; roteiro manual de teclado e leitor de tela |
| RNF10 (manutenibilidade) | Monorepo, PR com revisão, `.env.example`, README | Definition of Done |
| RNF11 (portabilidade) | Sem recursos exclusivos de provedor; migrações em SQL padrão | Subir em outro host em teste de papel |
| RNF12 (transparência) | `saldo_atualizado_em`, `publicada_em`, `atualizado_em` exibidos | Verificação visual |

### 11.2 Mecanismos de segurança

| Ameaça | Controle | Validação |
|---|---|---|
| SQL Injection | Consultas parametrizadas pelo ORM; proibido concatenar SQL | Revisão de PR; teste com entradas maliciosas |
| XSS | Texto puro; sem HTML do usuário; CSP restritiva (scripts, estilos, imagens do Cloudinary e tiles OSM, frame-ancestors none) | Teste com `<script>` nos campos; verificação de CSP |
| CSRF | SameSite=Lax; Content-Type JSON; checagem de Origin | Requisição forjada de outro site é recusada |
| Quebra de acesso (IDOR) | Perfil + propriedade em toda rota de dono | Suíte de testes que tenta acessar recursos de outra organização |
| Força bruta | Limite de taxa no login | Teste de 6ª tentativa → 429 |
| Upload | Assinatura no servidor; formatos e tamanho limitados; redimensionar no cliente (remove EXIF e GPS) | Upload de arquivo inválido é recusado |
| Segredos | Só em variáveis de ambiente; nunca em log | Varredura do repositório (secret scanning) |
| Dependências | `npm audit` e Dependabot no CI | CI sem falhas críticas |
| Desvio de doações | Verificação manual; chave sob senha; canal de denúncia; aviso "confira o recebedor" | Testes de fluxo e simulação de troca de chave |
| Fraude textual | Termos proíbem instruções de pagamento alternativas na descrição; denúncia disponível | Política de moderação |

### 11.3 LGPD

| Dado | Titular | Finalidade | Base legal (a validar com a UVV) | Retenção |
|---|---|---|---|---|
| Nome, e-mail, senha (hash) | Usuário | Conta e autenticação | Execução de contrato (art. 7º, V) | Enquanto a conta existir; anonimização na exclusão |
| Documento, chave Pix, cidade | Responsável (se CPF) | Cadastro e geração do Pix | Execução de contrato | Idem |
| Texto e fotos de campanha | Terceiros, inclusive menores | Divulgação | Responsabilidade da organização (Termos); remoção a pedido | Enquanto publicada |
| Visitas e cliques | Sem identificação | Métricas | Dado anônimo (art. 12) | Sem prazo (agregado) |
| Localização do visitante | Visitante | Mostrar pontos próximos | Consentimento (permissão do navegador) | **Não armazenada; nunca sai do navegador** |
| Denúncias | Denunciante | Moderação | Legítimo interesse | Enquanto necessário |
| Logs de infraestrutura | Visitante | Operação | Legítimo interesse | Conforme o provedor (informar na política) |

**Cookies:** só o de sessão, estritamente necessário. O "sessionStorage" guarda só uma marca de visita. Não há rastreadores de terceiros, então não precisa de banner. A política deve explicar isso.

**Direitos do titular:** acesso e correção na tela "Dados da organização". Exclusão por `DELETE /usuarios/me` ou e-mail do contato. A política deve listar o contato do encarregado (art. 41). Checar com a UVV se o Marco Civil (art. 15) se aplica ao projeto.

**Chave Pix visível:** o código Pix expõe a chave em texto legível. Orientar chave aleatória ou CNPJ e avisar no cadastro.

**Crianças e saúde (art. 11 e 14):** os Termos exigem que a organização tenha autorização para usar imagem e dados de menores e dados de saúde. Recomendar evitar nomes completos e detalhes clínicos. Manter canal de remoção rápida.

---

## 12. Cronograma de oito semanas

Segue as atividades, os recursos e as horas do documento (§11), que somam 320 h, 10 h por pessoa por semana. Verifiquei que as horas por integrante batem (80 h cada). A divisão de A15, A16, A27 e A28 entre as semanas é minha.

### 12.1 S1: Descoberta e fundações
- **Objetivos:** requisitos validados, telas ausentes desenhadas, decisões D01–D27 fechadas, riscos técnicos testados.
- **Atividades:**
  - A01 (CF 10 h, PB 4 h): validar requisitos e tipos de chave Pix das instituições.
  - A02 (PB 6 h): contato e termo de participação.
  - A03 (AM 10 h): extrair tokens do Figma, desenhar as telas ausentes (4.7) e antecipar o kit de componentes (A07).
  - A04 (TG 10 h): spike do Pix (gerador puro com testes e leitura em 1 app de banco), spike de rewrite Vercel → Render com cookie (Safari e Chrome, incluindo API "dormindo"), contas e branches no Neon.
- **Dependências:** nenhuma (A03 pode começar junto com A01).
- **Entregáveis:** decisões (ADRs), backlog (issues por RF), Figma completo, relatório dos spikes.
- **Conclusão:** decisões aprovadas; payload lido em ≥ 1 app; cookie funcionando em Safari e Chrome; ≥ 3 instituições confirmadas; domínio checado.

### 12.2 S2: Arquitetura, banco e ambientes (M1)
- **Atividades:**
  - A05 (TG 10 h, CF 4 h): esquema, migração inicial e seed (S-04); esqueleto da API (config, erros, logger, validação, middleware de auth, health). CF revisa o modelo e o dicionário de dados.
  - A06 (AM 4 h): monorepo, lint, CI, projetos na Vercel, no Render e na Neon, 1º deploy do esqueleto.
  - A07 (AM 6 h): componentes base e layouts, cliente de API e mocks (MSW).
  - A08 (CF 6 h): plano de testes e critérios de aceite nas issues.
  - A09 (PB 10 h): plano de gerenciamento.
- **Dependências:** A05 depende de A01 e A04.
- **Entregáveis:** pipeline verde, deploy automático do esqueleto, migração aplicada em dev e prod, contrato de API em `packages/shared`.
- **Conclusão (M1):** CI verde; `/health` em produção; home vazia publicada; schema aplicado.
- **Atenção:** A05 é a atividade mais carregada. Se estourar, o esqueleto de erros e logs passa para o início da S3.

### 12.3 S3: Contas, organizações e campanhas
- **Atividades:**
  - A10 (TG 6 h, AM 4 h): autenticação, organização, guardas de rota (primeiros dias de TG).
  - A11 (TG 4 h, AM 6 h): campanhas, links automáticos, upload, "Minhas campanhas".
  - A15 parte 1 (CF 6 h): testes de cadastro e campanhas.
  - A16 parte 1 (CF 4 h): coleta de pontos com as instituições.
  - A27 (PB 4 h): acompanhamento.
  - A28 (PB 6 h): documentação técnica.
- **Dependências:** A10 → A11 (na ordem dentro da semana).
- **Entregáveis:** fluxo cadastro → organização → campanha em rascunho → publicar (admin verifica via script) rodando em produção.
- **Conclusão:** testes de integração de auth e IDOR verdes; revisão da sprint feita.

### 12.4 S4: Página pública, rastreamento e Pix (M2)
- **Atividades:**
  - A12 (AM 4 h): home, página pública, atualizações (leitura).
  - A13 (TG 4 h, AM 2 h): visitas e tela de links.
  - A14 (TG 6 h, AM 4 h): endpoint do Pix e UI (o gerador puro já existe do spike).
  - A15 parte 2 (CF 6 h), A16 parte 2 (CF 4 h), A27 (PB 4 h), A28 (PB 6 h).
- **Dependências (caminho crítico):** A11 → A14.
- **Entregáveis:** RF04–RF09 prontos.
- **Conclusão (M2):** Pix lido por 3 apps; visita e clique aparecem nos contadores.
- **Atenção:** a carga de Alexandre (3 telas em 10 h) é alta. Começar A12 com mocks (MSW) na S3.

### 12.5 S5: Painel e transparência
- **Atividades:**
  - A17 (TG 6 h, AM 6 h): endpoint de métricas e painel (KPIs, gráfico, tabela, período).
  - A18 (TG 4 h, AM 4 h): atualizações e saldo.
  - A19 (PB 6 h, CF 4 h): termos de uso, privacidade e rodapé (S-02).
  - A20 (CF 6 h): testes do painel e das atualizações.
  - A27 (PB 4 h).
- **Dependências:** A17 depende de A13 e A14; A18 depende de A12.
- **Entregáveis:** RF10, RF11, RF12, páginas legais. A revisão da sprint inclui as instituições.
- **Conclusão:** números do painel batem com as fixtures; saldo e atualização visíveis na página pública.

### 12.6 S6: Mapa, denúncias e admin mínimo (M3)
- **Atividades:**
  - A21 (TG 4 h, AM 8 h): CRUD de pontos, mapa, geolocalização, fallback por cidade, filtros.
  - A22 (TG 6 h, AM 2 h): denúncias, suspensão e fila de verificação (versão mínima).
  - A23 (CF 10 h): testes do mapa e das denúncias.
  - A27 (PB 4 h), A28 (PB 6 h).
- **Dependências:** A21 depende de A05 e A16; A22 depende de A10 e A19.
- **Entregáveis:** RF13, RF14, RF16 e RF17 mínimo.
- **Conclusão (M3):** todas as funcionalidades do MVP funcionando. **Congelamento de funcionalidades.**

### 12.7 S7: Testes integrados e usabilidade
- **Atividades:**
  - A24 (TG 10 h, AM 4 h, CF 4 h): E2E, acessibilidade, desempenho, segurança, navegadores (Seção 13), correções.
  - A25 (CF 6 h, AM 6 h, PB 2 h): sessões de usabilidade com as instituições no ambiente de produção.
  - A27 (PB 4 h), A28 (PB 4 h).
- **Dependências:** A24 depende de A17, A18, A21 e A22; A25 pode começar junto com A24.
- **Entregáveis:** relatório de testes, lista de correções, questionário do painel respondido.
- **Conclusão:** zero defeitos bloqueantes; axe sem violações graves; Lighthouse dentro do orçamento (com plano pago).

### 12.8 S8: Produção, documentação e apresentação (M4)
- **Atividades:**
  - A26 (TG 6 h, AM 4 h): endurecimento de produção (domínio, variáveis, CSP, monitor, backup e teste de restauração).
  - A29 (PB 4 h, CF 4 h): documentação final.
  - A30 (PB 2 h, TG 4 h, AM 6 h, CF 6 h): seed de demonstração, ensaio do roteiro de 10 min, vídeo de reserva.
  - A27 (PB 4 h).
- **Dependências:** A26 depende de A24; A30 depende de A26 e A29.
- **Conclusão (M4):** o roteiro roda de ponta a ponta em produção; critérios de sucesso do MVP medidos.

### 12.9 Capacidade, pontos críticos e priorização

**Estimativa deste plano versus horas alocadas (A10–A22, backend e frontend)**

| Módulo | Alocado BE / FE | Estimado BE / FE |
|---|---|---|
| Auth e organizações | 6 / 4 | 10 / 10 |
| Campanhas | 4 / 6 | 8 / 12 |
| Página pública e lista | 0 / 4 | 4 / 10 |
| Links e visitas | 4 / 2 | 5 / 3 |
| Pix | 6 / 4 | 6 / 6 |
| Painel | 6 / 6 | 8 / 12 |
| Atualizações e saldo | 4 / 4 | 5 / 6 |
| Mapa | 4 / 8 | 5 / 12 |
| Denúncias e admin | 6 / 2 | 8 / 6 |
| **Total** | **40 / 40** | **~59 / ~77** |

A diferença é de cerca de 56 h (confiança média). Isso confirma o risco R01 e o alerta do próprio documento (2,46 h/PF).

**Estratégia para fechar a diferença**
1. **Reserva:** usar as 32 h do orçamento como horas extras reais (1 h por pessoa por semana a partir da S3, mais 8 h na S8).
2. **Contrato primeiro:** esquemas Zod em `packages/shared` e mocks (MSW) permitem frontend e backend avançarem em paralelo.
3. **Reuso:** formulários e componentes genéricos construídos na S2.
4. **Deploy contínuo** desde a S2.
5. **Cortes escalonados** (do menos ao mais dolorido):

| Corte | Economia aproximada |
|---|---|
| C1 Admin sem interface: verificar organização, analisar denúncia e suspender campanha por *runbook* de manutenção | ~6 h |
| C2 Painel só com KPIs e tabela; gráfico de barras depois | ~3 h |
| C3 Sem busca de endereço (S-07): só pin no mapa ou coordenadas fornecidas por Cainã | ~3 h |
| C4 Sem fallback "informar cidade": se a permissão for negada, mostrar a lista completa | ~2 h |
| C5 Sem ordenação e sem indicadores do hero (S-03) | ~2 h |
| C6 **Mapa-lite:** mapa somente leitura com pontos curados por Cainã (A16), sem CRUD pela organização | ~8–10 h |

O mapa-lite é uma alternativa legítima: os critérios de sucesso do MVP (§16.6) não mencionam o mapa. A decisão sobre o RF13 deve ser tomada com a professora.

**Portões de decisão**

| Portão | Quando | Se falhar |
|---|---|---|
| G1 | Fim da S2 (M1) | Mover esqueleto para o início da S3 e aplicar C5 |
| G2 | Fim da S4 (M2) | Aplicar C1, C2 e C3 imediatamente; congelar Tier 2 |
| G3 | Fim da S5 | Se o painel não estiver completo, aplicar C6 e C4 |
| G4 | Início da S7 | Congelar novas funcionalidades; só correções |

---

## 13. Estratégia de testes e qualidade

### 13.1 Níveis, ferramentas e escopo

| Nível | Ferramenta | Escopo |
|---|---|---|
| Unitários | Vitest | Regras puras: CRC16, payload, normalização, validadores (CPF, CNPJ, chave), slug, haversine, cálculo de métricas, transições de status |
| Integração e API | Vitest + Supertest, Postgres real (container no CI, branch Neon local) | Rotas, autenticação, autorização, IDOR, upsert concorrente, métricas com fixtures, contrato (respostas validadas pelos esquemas Zod) |
| Componentes | React Testing Library + MSW | PixCard, AmountSelector, formulários, estados |
| E2E | Playwright (Chromium, Firefox, WebKit) | Fluxos 13.3 |
| Acessibilidade | axe (via Playwright) + roteiro manual | Teclado, foco, contraste, leitor de tela (NVDA e VoiceOver) |
| Desempenho | Lighthouse (4G simulada) | Páginas públicas |
| Segurança | `npm audit`, Dependabot, checklist 11.2, verificação de headers | Antes do piloto |
| Usabilidade | Sessões com instituições | S7 |

### 13.2 Matriz requisito → teste

| Requisito | Unit | Integração | E2E | Manual |
|---|---|---|---|---|
| RF01 | U | I | E2E-02 | — |
| RF02 | U | I | E2E-01 | — |
| RF03 | U | I | E2E-01 | — |
| RF04 | — | I | E2E-01 | — |
| RF05 | — | I | E2E-01 | In-app browsers |
| RF06 | — | I | E2E-05 | — |
| RF07 | — | I | E2E-01 | — |
| RF08 | U | I | E2E-01 | 3 apps de banco |
| RF09 | — | I | E2E-01 | — |
| RF10 | U | I | E2E-01 | — |
| RF11 | — | I | E2E-06 | — |
| RF12 | — | I | E2E-06 | — |
| RF13 | — | I | E2E-03 | — |
| RF14 | U | I | E2E-03 | iOS Safari |
| RF15 | — | I | — | — |
| RF16 | — | I | E2E-04 | — |
| RF17 | — | I | E2E-04 | — |
| RF18 | — | — | — | pós-MVP |
| RNF01 | — | — | E2E-01 (contagem de cliques) | — |
| RNF02 | — | — | E2E-05 (360, 390, 768, 1280) | — |
| RNF03 | — | — | — | Lighthouse |
| RNF04 | U | I | — | Checklist 11.2 |
| RNF05 | — | I (sem IP e sem localização persistidos) | — | Revisão de logs |
| RNF06 | U | I | — | 3 apps de banco |
| RNF08 | — | — | Playwright em 3 motores | iOS Safari, in-app |
| RNF09 | — | — | axe | Teclado, leitor de tela |

### 13.3 Cenários E2E de fluxo completo
- **E2E-01 (fluxo principal):** organização se cadastra → admin verifica → organização cria e publica campanha (5 links) → doador abre o link do Instagram no celular → escolhe valor, gera Pix → organização vê no painel 1 visita, 1 clique e a taxa na origem Instagram.
- **E2E-02:** acesso sem login e com perfil errado a rotas protegidas e a recursos de outra organização.
- **E2E-03:** mapa com geolocalização simulada (permitida e negada), filtro por item, fallback por cidade, ordenação por distância.
- **E2E-04:** denúncia → fila do admin → suspensão → home sem a campanha e página com aviso.
- **E2E-05:** 360 px sem rolagem horizontal nas telas principais.
- **E2E-06:** atualização com foto e saldo; página pública reflete.

### 13.4 Usabilidade com as instituições (S7)

Tarefas da organização:
1. Cadastrar a organização e criar uma campanha.
2. Copiar o link do Instagram.
3. Publicar uma atualização.
4. Dizer qual rede converte melhor no painel.
5. Cadastrar um ponto de doação.

Tarefas do doador:
1. Achar uma campanha.
2. Gerar o Pix.
3. Achar um ponto de doação.

Medidas: taxa de conclusão, tempo, erros e um questionário curto de 3 perguntas. A meta do documento é ≥ 80% das organizações considerando o painel útil.

### 13.5 Definition of Done (estende o §12.5 do documento)
Um item só está pronto quando:
- O código foi revisado por outro integrante.
- Os critérios de aceite do RF foram testados.
- Funciona no celular e no computador.
- Não deixa erros no console.
- Publicado em produção (deploy contínuo).
- Tem testes automatizados correspondentes à Seção 13.2.
- Passa lint, tipagem e CI.
- Não há segredos nem dados pessoais em log.
- Se mexe em tela, passa no axe.
- Se mexe no banco, tem migração revisada e compatível com a versão anterior.
- Documentação (README, contrato de API, ADR) atualizada.

---

## 14. Plano de implantação e publicação

### 14.1 Ambientes

| Ambiente | Frontend | API | Banco |
|---|---|---|---|
| Local | Vite com proxy de `/api` | Node local | Branch Neon pessoal ou Postgres local |
| CI | — | — | Postgres em container |
| Produção | Vercel (branch `main`) | Render (branch `main`) | Neon, branch `main` |

Não há *staging* no MVP, por falta de horas. As pré-visualizações da Vercel ficam desativadas, porque o rewrite aponta para a API de produção.

### 14.2 Configuração
- **Variáveis:** conforme a Seção 6.9, cadastradas nos painéis. Segredos só no Render e no GitHub.
- **Conexão front → back:** a Vercel faz o rewrite de `/api/*` para a URL do serviço no Render. Não há CORS em uso. A lista `ALLOWED_ORIGINS` fica como camada de defesa.
- **Domínio:** registrar `elosocial.com.br` no Registro.br (R$ 40/ano), apontar o DNS conforme as instruções do painel da Vercel. HTTPS é automático. Sem domínio, usar o endereço `*.vercel.app`.
- **Headers de segurança e CSP:** definidos no frontend (Vercel) e com `helmet` na API.
- **Banco:** conexão com pool para a aplicação e conexão direta para migrações. SSL obrigatório.

### 14.3 Migrações
- Geradas a partir do esquema, revisadas em PR e aplicadas por um fluxo **manual** no GitHub Actions (com o segredo de produção), antes do deploy da versão que depende delas. O pré-deploy do Render não existe no plano gratuito.
- Mudanças compatíveis com a versão anterior (adicionar antes, remover depois).
- Mudança que tira coluna só vai em duas releases.

### 14.4 Estratégia de publicação
1. PR com CI verde (lint, tipos, testes, build) e revisão de outro integrante.
2. Merge em `main` publica o frontend na Vercel e a API no Render.
3. Se houver migração, rodar o fluxo manual antes do merge.
4. Verificação após deploy (*smoke test*): `/health` e `/health/ready`; home carrega; login; criar campanha; gerar Pix e ler o QR; ver o contador subir no painel; abrir o mapa.
5. **Reversão:** *rollback* instantâneo na Vercel; redeploy da versão anterior no Render; migrações compatíveis; em último caso, restaurar backup.

### 14.5 Monitoramento e logs
- Logs do Render (JSON com `requestId`).
- Monitor externo gratuito no `/health` (sem tocar no banco, para não consumir horas de computação da Neon e, no plano gratuito do Render, manter o serviço acordado). Verificar os limites vigentes.
- Alerta por e-mail da equipe.
- (Could) Sentry no plano gratuito, nas duas pontas.

### 14.6 Backup e recuperação
- Janela de restauração do Neon: curta no plano gratuito (verificar na página de preços).
- Complemento: `pg_dump` semanal por GitHub Actions, **criptografado**, guardado como artefato com retenção de 30 dias (contém e-mails e hashes).
- Realizar um teste de restauração na S8 em um branch de desenvolvimento.

---

## 15. Riscos e contingências

**Riscos do documento reavaliados (P e I de 1 a 5; exposição = P × I)**

| ID | Risco | P | I | P×I | Prevenção | Contingência |
|---|---|---|---|---|---|---|
| R01 | Escopo maior que a capacidade | 4 | 4 | 16 crítico | Tiers, portões G1–G4, reserva de 32 h, MSW, reuso | Cortes C1–C6 (Seção 12.9) |
| R02 | Poucas instituições no piloto | 3 | 5 | 15 alto | Contato na S1; protótipo na reunião | Dados de demonstração (S-04) |
| R03 | Atrasos por provas | 4 | 3 | 12 alto | Sprints curtas; folga nas semanas de prova | Redistribuir tarefas |
| R04 | Pix com erro | **3** | 5 | **15 alto** | Spike na S1; vetor de CRC; testes em 3 apps | Trocar `txid` por `***`; corrigir normalização |
| R05 | Fraude | 2 | 5 | 10 alto | Verificação manual; denúncia; aviso ao doador | Suspensão imediata |
| R06 | Clique não confirma doação | 5 | 2 | 10 alto | Limitação explícita; prestação de contas | Aceitar |
| R07 | Dados desatualizados | 3 | 3 | 9 médio | Datas visíveis | Lembrete às organizações |
| R08 | Curva de aprendizado | 3 | 3 | 9 médio | Spikes; programação em dupla | Reduzir escopo |
| R10 | Saída de integrante | 2 | 4 | 8 médio | ADRs, revisão por pares | Redistribuir |
| R11 | Incidente LGPD | 2 | 4 | 8 médio | Dados mínimos; logs sem pessoais | Plano de resposta |
| R12 | Mudança nos planos gratuitos | 2 | 3 | 6 médio | Código portável | Migrar de host |

**Riscos técnicos adicionais [Sug]**

| ID | Risco | P | I | P×I | Prevenção | Contingência |
|---|---|---|---|---|---|---|
| T01 | Gargalo de backend (Teo concentra o back) | 4 | 4 | 16 crítico | Esqueleto cedo; Cainã escreve testes de API; pares nas revisões | Alexandre assume endpoints simples |
| T02 | Cookie/rewrite falha (Safari, timeout) | 3 | 4 | 12 alto | Spike na S1 | Subdomínio `api.` do mesmo domínio |
| T03 | Servidor "dormindo" (Render e Neon) afeta demo e RNF03 | 4 | 3 | 12 alto | D18 (plano pago no piloto ou monitor) + estado "acordando" | Ensaiar com servidor aquecido |
| T04 | Links sem pré-visualização no WhatsApp e Instagram | 4 | 3 | 12 alto | S-05 (função OG) | Imagem OG padrão |
| T05 | Dificuldade com mapa e geolocalização (iOS, in-app) | 3 | 3 | 9 médio | Botão explícito; fallback por cidade; testes em iOS | Mapa-lite (C6) |
| T06 | Métricas inflacionadas ou enganosas | 3 | 3 | 9 médio | Contagem por sessão; `repetida`; limite de taxa; amostra mínima | Rotular como "indicativo" |
| T07 | Limites de gratuidade (Neon, Cloudinary, OSM, Vercel Hobby) | 2 | 3 | 6 médio | Monitorar uso; imagens leves | Trocar provedor de tiles; plano pago |
| T08 | Atraso na coleta de dados com parceiros | 3 | 3 | 9 médio | A16 desde a S3; formulário padrão | Seed curado por Cainã |
| T09 | Integração front-back desalinhada | 3 | 3 | 9 médio | Contrato compartilhado; MSW; TypeScript | Revisão diária de contrato |

---

## 16. Decisões técnicas pendentes

Todas devem ser fechadas até o fim da S1 (exceto D18, D20 e D21, que devem ser fechadas até o fim da S2).

| ID | Decisão | Alternativas | Recomendação e justificativa |
|---|---|---|---|
| D01 | Framework do backend | Express 5, Fastify | **Express 5**: ecossistema e conhecimento da equipe; tratamento nativo de erros assíncronos na v5; desempenho não é gargalo em 500 visitas/mês. Fastify tem validação e Pino embutidos, mas mais curva de aprendizado. |
| D02 | Linguagem | JavaScript, TypeScript | **TypeScript** nos dois lados: tipos compartilhados reduzem o risco de integração (T09). Se a equipe não tiver experiência, usar JS + Zod + JSDoc. |
| D03 | Repositório | Monorepo, dois repositórios | **Monorepo** com npm workspaces: um PR cobre front, back e contrato. |
| D04 | Acesso a dados e migrações | Drizzle, Prisma, SQL puro | **Drizzle + drizzle-kit**: leve, SQL gerado revisável (CHECK, índices parciais, GIN, upsert), tipos a partir do esquema. Prisma é mais popular, porém mais pesado. Confirmar versões na S1. |
| D05 | Validação | Zod, Joi, Ajv | **Zod**, compartilhado com o frontend. |
| D06 | Sessão | JWT em cookie, JWT em localStorage, sessão no banco | **JWT em cookie httpOnly** (8 h), mesma origem; sem refresh no MVP. localStorage seria exposto a XSS. |
| D07 | Roteamento | React Router, TanStack Router | **React Router**: padrão amplamente conhecido. |
| D08 | Estado do servidor e formulários | TanStack Query + RHF, Redux | **TanStack Query** (cache e estados de carregamento e erro) + **React Hook Form** com Zod. |
| D09 | Gráfico | Recharts, Chart.js, SVG próprio | **Componente SVG/CSS próprio**: um único gráfico simples; sem dependência; melhor desempenho. |
| D10 | Mapa e geocodificação | react-leaflet, Leaflet puro; Nominatim | **react-leaflet** + `divIcon`; **Nominatim via backend** com cache (uso leve). |
| D11 | QR Code | `qrcode` (servidor), biblioteca no cliente | **`qrcode` no servidor**, saída SVG: lógica de Pix em um só lugar, testável. |
| D12 | Imagens | Cloudinary, Supabase Storage, R2 | **Cloudinary** gratuito: upload assinado direto do navegador, redimensionamento por URL. Se optar por Supabase como banco, Supabase Storage é a alternativa. |
| D13 | Banco hospedado | Neon, Supabase | **Neon**: branches para dev e prod, retoma sozinho após suspensão. Supabase pausa por inatividade e agrega recursos não usados. |
| D14 | Testes | Vitest, Jest; Playwright, Cypress | **Vitest + Supertest + RTL + MSW + Playwright (+ axe, Lighthouse)**: mesma ferramenta nos dois lados; Playwright cobre WebKit (Safari). |
| D15 | Logs e segurança HTTP | Pino, Winston | **Pino/pino-http**, **helmet**, **express-rate-limit**. |
| D16 | UI | Tailwind v4, Radix, lucide, Inter | **Tailwind v4** com tokens no tema; **Radix** (diálogo, seleção, grupo de alternância, toast) para acessibilidade; **lucide**; **Inter** hospedada junto ao site. |
| D17 | Tooling | npm, pnpm; Node | **npm**; Node LTS vigente fixado em `.nvmrc`; ESLint + Prettier; GitHub Flow com revisão (RNF10). Confirmar suporte na Vercel e no Render. |
| D18 | Plano do Render no piloto | Starter (≈ US$ 7/mês ≈ R$ 37), gratuito + monitor | **Starter nas S7–S8** (impacto fora do orçamento de R$ 0: precisa de aprovação). Se não, gratuito com monitor e estado "acordando". |
| D19 | Domínio | Registrar, usar `*.vercel.app` | Conferir a disponibilidade de `elosocial.com.br` na S1. |
| D20 | Publicar exige organização verificada | Sim, não | **Sim** (R05; hero "campanhas verificadas"). Verificação manual de admin. |
| D21 | Redefinição de senha | Por e-mail, assistida | **Assistida por admin** no piloto (sem e-mail no escopo). |
| D22 | Cliques repetidos | Contar todos, contar o 1º por sessão | **Marcar `repetida`** e contar só a 1ª geração por sessão e campanha nos KPIs; custo ~1 h. Validar com o PO. |
| D23 | Pré-visualização OG | Função Vercel, SSR, nenhuma | **Função na Vercel** só para crawlers (Should). |
| D24 | Backup | Só Neon, Neon + dump semanal | **Neon + dump semanal criptografado** no GitHub Actions. |
| D25 | Valores monetários | numeric, centavos inteiros | **numeric(12,2)** com strings na API. |
| D26 | Formato do link rastreável | `?src=`, código opaco | **`/c/:slug?src=codigo`** (igual ao protótipo). |
| D27 | Localização do usuário | Calcular no cliente, enviar ao servidor | **No cliente**: nunca sai do navegador e não vai para logs. |

---

## 17. Checklist final de preparação para implementação

**Contas e acessos**
- [ ] Organização no GitHub; repositório e branch `main` protegida (PR e CI obrigatórios).
- [ ] Projetos criados: Vercel, Render, Neon (branches dev e prod), Cloudinary (preset de upload).
- [ ] Segredos cadastrados nos painéis; `.env.example` sem valores.
- [ ] Domínio verificado e, se aprovado, registrado (D19).

**Decisões e planejamento**
- [ ] D01–D27 aprovadas e registradas como ADRs.
- [ ] Backlog no GitHub Projects: uma issue por RF (com aceite da Seção 10) e por habilitador S-01 a S-08.
- [ ] Contrato da API aprovado (Seção 9) e esquemas Zod iniciais.
- [ ] Inconsistências da Seção 2.3 revistas com a professora e a PO (em especial #1, #2, #3, #9).

**Design**
- [ ] Tokens extraídos do Figma e ajustes de contraste aprovados.
- [ ] Telas ausentes (4.7) desenhadas e validadas com ≥ 2 instituições.

**Riscos técnicos**
- [ ] Spike do Pix concluído e lido em ≥ 1 app (S1).
- [ ] Spike de cookie e rewrite Vercel → Render funcionando em Safari e Chrome, incluindo API dormindo (S1).
- [ ] Decisão sobre plano do Render no piloto (D18).

**Parceiros e dados**
- [ ] ≥ 3 instituições confirmadas e termo assinado (A02).
- [ ] Tipos de chave Pix das instituições levantados.
- [ ] Formulário padrão de coleta de pontos de doação em uso (A16).

**Qualidade e conformidade**
- [ ] Plano de testes e matriz de rastreabilidade (A08) criados.
- [ ] Rascunho de Termos de uso e Política de privacidade com contato do encarregado.
- [ ] Definition of Done (13.5) afixada no quadro.
- [ ] Portões G1–G4 e cortes C1–C6 acordados com a equipe.

**Ritmo**
- [ ] Reserva de horas (1 h/pessoa/semana) acordada.
- [ ] Cadência de cerimônias do documento (§12.3) agendada para as 8 sprints.
