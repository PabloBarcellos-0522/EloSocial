# EloSocial

Uma plataforma que aproxima pessoas dispostas a ajudar de instituições e campanhas sociais. O EloSocial oferece campanhas verificadas, doações via Pix direto para a instituição e um mapa de pontos de coleta.

> **Transparência:** o EloSocial não recebe nem movimenta as doações. O Pix é gerado em nome da instituição, e os cliques no botão de doação indicam intenção — não confirmam o pagamento.

## Funcionalidades

- Busca de campanhas sociais e organizações.
- Doação via Pix com QR Code ou código copia e cola.
- Mapa de pontos de coleta de itens.
- Cadastro e painel para instituições gerenciarem campanhas.
- Links de divulgação e métricas agregadas de visitas e intenções de doação.
- Área administrativa para análise de organizações e denúncias.

## Comece por aqui

### Requisitos

- [Node.js](https://nodejs.org/) 20 ou superior.
- npm (incluído com o Node.js).

### Instalação e execução

No terminal, acesse a pasta do projeto e execute:

```bash
npm install
npm run dev
```

O comando `npm run dev` inicia a API e o site ao mesmo tempo:

- **Aplicação:** http://localhost:5173
- **API:** http://localhost:4000

Para encerrar os servidores, pressione `Ctrl + C` no terminal.

> Na primeira execução, o npm instala as dependências do projeto. É necessário estar conectado à internet durante a instalação.

## Acessos de demonstração

No modo de demonstração, você pode entrar com qualquer uma destas contas. A senha é a mesma para todas:

| Perfil | E-mail |
| --- | --- |
| Organização verificada | `maosunidas@elosocial.com.br` |
| Administrador | `admin@elosocial.com.br` |
| Doador | `doador@elosocial.com.br` |

**Senha:** `elosocial123`

O modo de demonstração usa dados em memória: alterações feitas durante a sessão não são mantidas quando a API é reiniciada.

## Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia API e aplicação web para desenvolvimento. |
| `npm run dev:web` | Inicia somente a aplicação web. |
| `npm run dev:api` | Inicia somente a API. |
| `npm run build` | Verifica os tipos e gera a versão de produção da aplicação web. |
| `npm run typecheck` | Verifica os tipos dos pacotes do projeto. |

## Estrutura do projeto

```text
apps/
  api/       API e regras de negócio
  web/       Aplicação web em React
packages/
  shared/    Tipos e validações compartilhados
```

Por padrão, a API inicia em modo de demonstração sem precisar de PostgreSQL. Para configurar um banco de dados ou integrações opcionais, consulte [.env.example](.env.example) para conhecer as variáveis disponíveis.
