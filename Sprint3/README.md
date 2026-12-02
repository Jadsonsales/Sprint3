# Desafio Sprint 3 - Desenvolvimento de APIs .NET

## Sobre o Projeto
Aplicação Full Stack desenvolvida em **.NET 10** para gerenciamento de produtos, composta por uma API REST protegida por **JWT (JSON Web Token)**, persistência em banco de dados relacional **MySQL**, geração de relatório de estoque em **PDF**, documentação interativa via **Swagger** e interface web responsiva.

## Tecnologias Utilizadas
- **Back-end:** ASP.NET Core Web API (.NET 10)
- **ORM & Banco de Dados:** Entity Framework Core 9 (`Pomelo.EntityFrameworkCore.MySql` & `MySqlConnector`) + MySQL
- **Segurança:** Autenticação e Autorização via JWT (`Microsoft.AspNetCore.Authentication.JwtBearer`) e hash de senhas
- **Geração de Relatórios:** QuestPDF
- **Documentação:** Swagger / OpenAPI (`Swashbuckle.AspNetCore`)
- **Front-end:** HTML5, CSS3, JavaScript (Fetch API) e Bootstrap 5 / Bootstrap Icons

## Arquitetura do Projeto
O projeto segue o padrão de arquitetura em camadas para garantir separação de responsabilidades, manutenibilidade e segurança:
- **`Models`**: Entidades do domínio (`Usuario` e `Produto`) mapeadas para o banco de dados.
- **`DTOs`**: Objetos de transferência de dados (`UsuarioRegistroDto`, `UsuarioLoginDto`, `ProdutoRegistroDto`, `ProdutoResponseDto`) com validações via *Data Annotations*.
- **`Data`**: Contexto do Entity Framework (`AppDbContext`) e configurações de acesso ao MySQL.
- **`Migrations`**: Histórico de versionamento e criação das tabelas no banco de dados.
- **`Repositories`**: Interfaces e implementações responsáveis pelas operações de persistência.
- **`Services`**: Interfaces e implementações contendo regras de negócio, criptografia de senhas, geração de tokens JWT e emissão de PDF.
- **`Controllers`**: Endpoints REST (`AuthController` e `ProdutosController`) com proteção de rotas via `[Authorize]`.
- **`wwwroot`**: Interface web estática dividida em `index.html` (Login e Cadastro) e `produtos.html` (Painel de Produtos protegido).

## Endpoints Principais
### Autenticação (`/api/Auth`)
- `POST /api/Auth/registrar` — Cadastro de novo usuário.
- `POST /api/Auth/login` — Autenticação e geração do token JWT.

### Produtos (`/api/Produtos`) — *Requer Bearer Token*
- `GET /api/Produtos` — Lista todos os produtos cadastrados.
- `GET /api/Produtos/{id}` — Busca um produto específico por ID.
- `POST /api/Produtos` — Cadastra um novo produto.
- `PUT /api/Produtos/{id}` — Atualiza os dados de um produto existente.
- `DELETE /api/Produtos/{id}` — Remove um produto pelo ID.
- `GET /api/Produtos/relatorio-pdf` — Gera e baixa o relatório de estoque em PDF.

## Como Rodar o Projeto
1. Clone o repositório e acesse a pasta do projeto:
   ```bash
   git clone [https://github.com/Jadsonsales/Sprint3.git](https://github.com/Jadsonsales/Sprint3.git)
   cd Sprint3/Sprint3