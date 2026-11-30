# Pendências do EloSocial

Revisão feita em 30/11/2026, comparando o código atual com o `Plano.md` e o PDF de entrega.

## Visão rápida

| Área | Situação atual |
|---|---|
| Frontend público | Implementado (home, campanha, mapa, organizações, legais, 404, auth) |
| Painel da organização | Implementado (campanhas, links, métricas, saldo, atualizações, pontos, dados) |
| Admin | Implementado (denúncias, suspensão/reativação, verificação, reset de senha) |
| API | Endpoints principais implementados, typecheck ok |
| Banco de dados | **Não implementado**: tudo em memória, zera ao reiniciar |
| Uploads/Cloudinary | **Não implementado**: só aceita URL de imagem |
| Testes | **Não implementados** |
| CI/CD e deploy | **Não implementados** |
| Documentação | **Não implementada** (sem README, ADRs, contrato de API ou runbooks) |
| Segurança de produção | Parcial: faltam helmet/CSP, CSRF/Origin, limites globais e validação de env |
| Pronto para produção | **Não** |

O que já está verde:

- `npm run typecheck` passa em shared, API e web.
- `npm run build` gera o frontend.
- Smoke test manual da API validado: health, campanhas, detalhe, login admin/organização, denúncias, organizações admin, minhas campanhas e pontos.
- Fluxos principais de UI implementados.

---

## 1. Esclarecimento sobre `npm run start` e o 404 em `/`

O log mostrado é esperado:

- `npm run start` na raiz executa **apenas a API** (`package.json`, script `start`).
- A API monta `/health` e `/api/v1`; não existe rota em `/`, por isso `GET /` retorna 404.
- O frontend não é servido pela API.

Para abrir a aplicação:

```powershell
npm run dev
# web: http://localhost:5173
# api: http://localhost:4000
```

Ou, para testar o build:

```powershell
npm run build
npm run preview --workspace @elosocial/web
```

Pendências relacionadas:

- [ ] Documentar isso no README.
- [ ] Opcional: criar `GET /` na API com JSON de identificação/links ou redirecionar para a documentação.
- [ ] Opcional: fazer o `start` da raiz subir API + frontend, ou servir `apps/web/dist` pela API.
- [ ] Corrigir a exibição de acentos nos logs no Windows (terminal em CP1252). Sugestão: `chcp 65001` ou remover acentos das mensagens de log. Os arquivos estão em UTF-8; o problema é só do console.

---

## 2. Bloqueadores (P0) — necessários para sair do modo demonstração

### 2.1 Persistência real

- [ ] Trocar `apps/api/src/store/db.ts` e `seed.ts` (em memória) por PostgreSQL + Drizzle ORM.
- [ ] Criar `apps/api/src/db/` com client, schema, migrations e seeds.
- [ ] Implementar as tabelas do `Plano.md` (seção 8): `usuarios`, `organizacoes`, `campanhas`, `links_rastreaveis`, `visitas_diarias`, `intencoes_doacao`, `atualizacoes`, `pontos_doacao`, `denuncias`.
- [ ] Criar repositórios/serviços por domínio e manter rotas finas.
- [ ] Implementar transações para: criar campanha + 5 links; gerar Pix + registrar intenção.
- [ ] Validar `DATABASE_URL` e `DATABASE_URL_DIRECT`; hoje `DATABASE_URL` é opcional e ignorada.
- [ ] Criar seed de demonstração idempotente e bootstrap do admin via variável de ambiente.
- [ ] Migrar a lógica de métricas para SQL agregado (`visitas_diarias` + `intencoes_doacao`).
- [ ] Garantir que reiniciar a API não apague dados.

**Evidência:** `apps/api/src/server.ts` chama `seedDatabase()`; `apps/api/src/config/env.ts` não usa `DATABASE_URL`; não existe `apps/api/src/db/`.

### 2.2 Deploy, ambientes e CI

- [ ] Inicializar repositório Git e proteger a branch `main` (hoje a pasta não é um repositório Git).
- [ ] Criar `.github/workflows/ci.yml` com instalação, typecheck, build, testes e lint.
- [ ] Criar `vercel.json` com rewrite de `/api/*` para a API no Render.
- [ ] Criar configuração do Render (`render.yaml` ou documentação equivalente).
- [ ] Configurar Neon (branches dev/prod), Cloudinary e domínios.
- [ ] Configurar variáveis de ambiente nos painéis; nunca commitar segredos.
- [ ] Adicionar Dependabot e `npm audit` no CI.
- [ ] Criar smoke test pós-deploy (`/health`, `/health/ready`, home, login, Pix, mapa).

### 2.3 Upload de imagens

- [ ] Implementar `POST /uploads/assinatura` (Cloudinary) no backend.
- [ ] Implementar uploader no frontend com redimensionamento e remoção de EXIF/GPS.
- [ ] Usar upload real na capa da campanha e na foto da atualização.
- [ ] Validar tipos e tamanho no servidor e restringir URLs ao domínio do Cloudinary.
- [ ] Atualizar `.env.example` e a validação de env com as variáveis do Cloudinary.

**Evidência:** `.env.example` lista Cloudinary, mas não existe `apps/api/src/modules/uploads`; `CampanhaForm.tsx` pede “URL da imagem” e `CampanhaPainelPage.tsx` pede “URL de foto”.

### 2.4 Admin de produção e troca de senha

- [ ] Criar script/bootstrap de admin por variável de ambiente (não por cadastro).
- [ ] Marcar senha temporária como “troca obrigatória” e bloquear o uso até a troca.
- [ ] Exibir a senha temporária apenas uma vez e nunca registrá-la em log.
- [ ] Registrar eventos de auditoria: troca de chave Pix, verificação/remoção de selo, suspensão/reativação, exclusão de conta e reset de senha.

**Evidência:** `apps/api/src/modules/admin/routes.ts` retorna `senhaTemporaria`, mas não há flag de troca obrigatória nem bootstrap de admin fora do seed.

### 2.5 Testes automatizados

- [ ] Adicionar Vitest e script `test` nos workspaces.
- [ ] Unitários: CRC16 (vetor `123456789` → `29B1`), TLV, normalização Pix, CPF/CNPJ/chave Pix, slug, haversine, métricas e transições de status.
- [ ] Integração com Supertest: auth, autorização, IDOR, unicidade, visitas concorrentes, Pix, métricas com fixtures e denúncias.
- [ ] Componentes com React Testing Library + MSW.
- [ ] E2E com Playwright: E2E-01 a E2E-06 do plano.
- [ ] axe para acessibilidade e Lighthouse para desempenho.
- [ ] Manual: leitura do Pix em 3 apps de bancos diferentes.

Hoje não existe pasta `apps/api/tests`, nem dependências/scripts de teste.

### 2.6 Endurecimento mínimo de segurança

- [ ] Adicionar `helmet` e CSP na API.
- [ ] Criar CSP/headers também no frontend (Vercel).
- [ ] Validar `Origin` nas mutações (CSRF) e exigir `Content-Type: application/json`.
- [ ] Adicionar limite global de 300 req/min por IP.
- [ ] Adicionar limite de 1 req/s na geocodificação e cache de resultados.
- [ ] Exigir `JWT_SECRET` com pelo menos 32 bytes em produção (hoje valida apenas presença e `min(1)`).
- [ ] Tornar `trust proxy` configurável (`TRUST_PROXY_HOPS`) e validar a cadeia Vercel → Render.
- [ ] Revisar redaction de logs para não vazar cookies, senhas, chave Pix, coordenadas ou e-mail.
- [ ] Substituir o SVG do Pix via `dangerouslySetInnerHTML` por `<img src="data:image/svg+xml...">` ou sanitização explícita.

**Evidência:** `apps/api/src/app.ts` define apenas headers manuais; `limiteTaxa.ts` cobre login, registro, visita, Pix e denúncia, mas não geocodificação nem limite global; `PixDialog.tsx` injeta SVG no DOM.

---

## 3. Funcionalidades incompletas (P1)

| Item | O que falta |
|---|---|
| RF03 — Campanhas | Upload real de capa; hoje só URL externa. Validar slug imutável após publicação nos testes. |
| RF05 — Visitas | Contagem por sessão existe; falta teste de concorrência e soma `total_visitas = visitas_diarias`. |
| RF06 — Home | Sem “Carregar mais”/paginação real (busca só 30); filtro de categoria não vai para a URL (`?categoria=`); busca textual é local, não usa `q` no servidor. |
| RF07 — Página pública | **Não trata campanha SUSPENSA na página pública**: mostra conteúdo e só o Pix falha com 409. Falta aviso de suspensão e ocultar CTA de Pix. `CampanhaPublica` nem devolve `motivoSuspensao`. |
| RF07 — Mobile | Falta barra fixa “Doar via Pix” no celular; cartão lateral é `sticky` apenas no desktop. |
| RF08/RF09 — Pix | `PixDialog` sempre envia `repetida: false`; falta marcar gerações repetidas na mesma sessão. Falta foco no título “Pix gerado” após sucesso. Falta estado “valor alterado, gere novamente”. |
| RF10 — Métricas | KPIs/gráfico/tabela implementados, mas sem testes com a fixture 520/73, 210/61, 260/21, 150/8, 100/11 (1.240 visitas, 174 cliques, 14,0%). |
| RF11 — Atualizações | Foto só por URL; falta upload. Falta sugestão “Quer atualizar o saldo?” após informar valor recebido. |
| RF13 — Pontos | Cadastro usa latitude/longitude + geocodificação, mas não tem pin clicável/arrastável no mapa. |
| RF14 — Mapa | Sem alternância mobile “Mapa | Lista”; hoje empilha mapa e lista. Falta testar permissão negada, timeout e iOS Safari. |
| RF15 — Organizações | Páginas existem; falta cobertura de testes. |
| RF16 — Denúncias | Fluxo existe; falta teste de unicidade parcial e de “não denunciar a própria campanha”. |
| RF17 — Admin | Fluxos existem; faltam auditoria, testes e bootstrap de admin. |
| RF18 — Intenções | Endpoint existe, mas não há UI. É pós-MVP; decidir se remove ou documenta como opcional. |
| S-03 — Indicadores | A API devolve `taxaPlataforma`, mas a home mostra só 3 indicadores; o 4º (“R$ 0 de taxa”) não aparece. |
| S-05 — OG | `index.html` tem OG estático; não há OG dinâmico por campanha/organização nem `og-image.png`. |
| S-07 — Geocodificação | Funciona via Nominatim, mas sem cache nem limite de 1 req/s. |
| S-08 — Reset de senha | Reset existe, mas sem troca obrigatória. |

Observações de UX/consistência:

- [ ] Revisar página pública para estados `ENCERRADA` e `SUSPENSA` de forma explícita.
- [ ] Garantir que o Pix não seja gerado para campanha suspensa/encerrada (API já bloqueia; UI precisa refletir antes).
- [ ] Garantir foco e `aria-live` em “código copiado” e erros.
- [ ] Revisar contraste dos textos pequenos e áreas de toque de 44 px.
- [ ] Testar navegadores embutidos (Instagram, WhatsApp, Facebook, TikTok).

---

## 4. Qualidade, acessibilidade e desempenho (P2)

### 4.1 Código e documentação

- [ ] Criar `README.md` com visão geral, arquitetura, como rodar, variáveis, scripts, credenciais demo e deploy.
- [ ] Criar `.editorconfig`.
- [ ] Adicionar ESLint + Prettier e scripts `lint`/`format`.
- [ ] Criar `docs/adr/` com as decisões D01–D27.
- [ ] Criar `docs/api/` com o contrato real da API.
- [ ] Criar `docs/runbooks/` (suspender campanha, verificar organização, resetar senha, restaurar backup).
- [ ] Adicionar `ErrorBoundary` por rota.
- [ ] Remover/ajustar `chunkSizeWarningLimit` depois do code splitting.

### 4.2 Desempenho

- [ ] Implementar code splitting por rota com `React.lazy`/`Suspense`.
- [ ] Carregar Leaflet e o painel sob demanda.
- [ ] Reduzir o bundle inicial: hoje o build gera **um único JS de ~821 kB (235 kB gzip)**, acima da meta de ~170 kB gzip do plano.
- [ ] Declarar largura/altura das imagens para evitar CLS.
- [ ] Adicionar `sitemap.xml` (o `robots.txt` já aponta para `/sitemap.xml`, mas o arquivo não existe).
- [ ] Configurar cache curto nas listagens e cache de assets no deploy.

### 4.3 Acessibilidade

- [ ] Rodar axe nas páginas principais.
- [ ] Teste manual de teclado e leitor de tela (NVDA/VoiceOver).
- [ ] Revisar `aria-describedby` nos campos com erro.
- [ ] Revisar rádio/grupo do seletor de valores Pix.
- [ ] Garantir foco visível em todos os fluxos.
- [ ] Validar `role="progressbar"` nas barras.
- [ ] Garantir informação nunca só por cor.

### 4.4 LGPD e conteúdo legal

- [ ] Revisar Termos e Política com a UVV/encarregado; hoje o contato é genérico (`contato@elosocial.com.br`).
- [ ] Confirmar base legal, retenção e cookies.
- [ ] Incluir aviso sobre uso de imagem/dados de menores e dados de saúde.
- [ ] Criar UI para exclusão/anonimização de conta (a API tem `DELETE /usuarios/me`, mas não há tela).
- [ ] Criar UI para edição de nome do usuário (`PATCH /usuarios/me` existe, sem tela).
- [ ] Garantir que a localização do usuário nunca seja enviada ao servidor (hoje o cálculo é no cliente).
- [ ] Não registrar IP em logs de aplicação.

---

## 5. Operação e produção (P2)

- [ ] Monitor externo no `/health`.
- [ ] Alerta por e-mail para queda.
- [ ] Backup semanal criptografado (`pg_dump` via GitHub Actions, retenção de 30 dias).
- [ ] Teste de restauração do backup.
- [ ] Revisar limites dos planos gratuitos (Render, Neon, Cloudinary, OSM/Nominatim).
- [ ] Definir plano do Render no piloto (starter vs. gratuito com keep-alive).
- [ ] Implementar estado “Acordando o servidor…” após 4 s de espera.
- [ ] Configurar domínio e HTTPS (verificar `elosocial.com.br`).
- [ ] Configurar headers de segurança no host do frontend.
- [ ] Documentar rollback e redeploy.

---

## 6. Checklist de testes que ainda precisa existir

- [ ] Unitários de CRC16/TLV/Pix (incluindo `123456789` → `29B1`).
- [ ] Unitários de validadores (CPF/CNPJ/chave Pix), slug, haversine, métricas e transições.
- [ ] Integração de auth e autorização (401/403).
- [ ] Integração de IDOR em todas as rotas de dono.
- [ ] Integração de visitas concorrentes e igualdade com `total_visitas`.
- [ ] Integração de Pix + intenção na mesma transação.
- [ ] Integração de métricas com fixtures determinísticas.
- [ ] Integração de denúncia única por usuário/campanha.
- [ ] E2E-01: cadastro → verificação → campanha → link Instagram → Pix → métricas.
- [ ] E2E-02: rotas protegidas e recursos de outra organização.
- [ ] E2E-03: mapa com geolocalização permitida/negada e filtro por cidade/item.
- [ ] E2E-04: denúncia → admin → suspensão → home sem campanha, página com aviso.
- [ ] E2E-05: 360 px sem rolagem horizontal.
- [ ] E2E-06: atualização com foto + saldo refletidos na página pública.
- [ ] axe sem violações graves.
- [ ] Lighthouse dentro do orçamento.
- [ ] Teste manual do Pix em 3 apps de bancos.
- [ ] Teste manual em iOS Safari e navegadores embutidos.

---

## 7. Variáveis de ambiente e configuração pendentes

Hoje `.env.example` tem só parte do necessário.

- [ ] `DATABASE_URL`
- [ ] `DATABASE_URL_DIRECT`
- [ ] `JWT_SECRET` (mínimo 32 bytes em produção)
- [ ] `JWT_EXPIRES_IN`
- [ ] `ALLOWED_ORIGINS`
- [ ] `PUBLIC_APP_URL`
- [ ] `TRUST_PROXY_HOPS`
- [ ] `LOG_LEVEL`
- [ ] `CLOUDINARY_CLOUD_NAME`
- [ ] `CLOUDINARY_API_KEY`
- [ ] `CLOUDINARY_API_SECRET`
- [ ] `CLOUDINARY_UPLOAD_PRESET`
- [ ] `NOMINATIM_USER_AGENT`
- [ ] `VITE_API_BASE`
- [ ] `VITE_CLOUDINARY_CLOUD_NAME`
- [ ] Validação Zod de todas as variáveis no start da API.

---

## 8. Ordem sugerida de execução

1. **Fundação real:** PostgreSQL + Drizzle + migrations + repositórios + seed + bootstrap de admin.
2. **Deploy mínimo:** Git, CI, Vercel/Render/Neon, README, envs e smoke test.
3. **Uploads e OG:** Cloudinary, capa/atualização, metadados dinâmicos e `og-image`.
4. **Completar RFs:** SUSPENSA na página pública, paginação/URL na home, pin no mapa, mobile do mapa, `repetida` no Pix, troca obrigatória de senha.
5. **Qualidade:** testes unitários/integração/E2E, axe, Lighthouse, code splitting e ErrorBoundary.
6. **Segurança e LGPD:** helmet/CSP, CSRF/Origin, limites, auditoria, revisão legal e exclusão de conta.
7. **Operação:** monitor, backup/restauração, alertas e runbooks.

---

## 9. Critério de “pronto”

Considerar o MVP concluído apenas quando:

- [ ] Typecheck, lint, testes e build passam no CI.
- [ ] Dados persistem em PostgreSQL e as migrations foram aplicadas.
- [ ] Upload de imagens funciona.
- [ ] Fluxos E2E-01 a E2E-06 passam.
- [ ] Página pública trata ATIVA, ENCERRADA e SUSPENSA.
- [ ] Pix foi lido em 3 apps de bancos.
- [ ] axe sem violações graves e Lighthouse dentro da meta.
- [ ] Deploy contínuo em produção com `/health` monitorado.
- [ ] README, contrato de API, ADRs e runbooks atualizados.
- [ ] Nenhum segredo ou dado pessoal em log/repositório.
- [ ] LGPD revisada com contato real do encarregado.
