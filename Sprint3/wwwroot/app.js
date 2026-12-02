// Define o prefixo base das rotas da API no Back-end (ex: /api/Produtos, /api/Auth)
const API_URL = "/api";

// Evento disparado assim que todo o HTML da página termina de carregar no navegador
document.addEventListener("DOMContentLoaded", () => {
    // Recupera o token JWT armazenado no navegador (se o usuário já tiver feito login)
    const token = localStorage.getItem("jwt_token");
    
    // Verifica se o usuário está na página do painel de produtos procurando pelo elemento "app-section"
    const isPaginaProdutos = Boolean(document.getElementById("app-section"));

    if (isPaginaProdutos) {
        if (token) {
            // Se existir token salvo, carrega o nome do usuário no topo e busca os produtos
            mostrarPainel();
        } else {
            // Mantém a tela visível mesmo sem login para permitir o teste de rota protegida
            const userNomeEl = document.getElementById("user-nome");
            if (userNomeEl) userNomeEl.textContent = "Não autenticado";
            carregarProdutos();
        }
    } else if (token) {
        // Se estiver na tela de login (index.html) e já tiver token, redireciona direto para /produtos.html
        window.location.href = "/produtos.html";
    }
});

// Alterna a visualização entre a aba "Login" e a aba "Criar Conta" na tela inicial
function alternarAba(aba) {
    // Limpa mensagens de erro ou sucesso anteriores
    const authMsg = document.getElementById("auth-msg");
    if (authMsg) authMsg.textContent = "";

    if (aba === "login") {
        // Mostra o formulário de login e esconde o de registro
        document.getElementById("form-login").classList.remove("hidden");
        document.getElementById("form-registro").classList.add("hidden");
        document.getElementById("tab-login").classList.add("active");
        document.getElementById("tab-registro").classList.remove("active");
    } else {
        // Mostra o formulário de registro e esconde o de login
        document.getElementById("form-login").classList.add("hidden");
        document.getElementById("form-registro").classList.remove("hidden");
        document.getElementById("tab-login").classList.remove("active");
        document.getElementById("tab-registro").classList.add("active");
    }
}

// Decodifica o meio (payload) do token JWT para extrair o nome ou e-mail do usuário logado
function obterUsuarioDoToken(token) {
    try {
        // Divide o token nos pontos (header.payload.signature), pega a parte [1] e converte de Base64Url para JSON
        const payloadBase64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        const payloadJson = JSON.parse(atob(payloadBase64));
        
        // Tenta ler as claims padrão geradas pelo ASP.NET Core Identity ou valores salvos no localStorage
        return (
            payloadJson["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"] ||
            payloadJson["unique_name"] ||
            payloadJson["name"] ||
            payloadJson["email"] ||
            payloadJson["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress"] ||
            localStorage.getItem("user_nome") ||
            localStorage.getItem("user_email") ||
            "Usuário"
        );
    } catch {
        // Caso o token não possa ser decodificado, usa o fallback salvo no navegador
        return localStorage.getItem("user_nome") || localStorage.getItem("user_email") || "Usuário";
    }
}

// Envia os dados de cadastro de um novo usuário para a API (POST /api/Auth/registrar)
async function fazerRegistro(event) {
    // Evita que o formulário recarregue a página ao ser enviado
    event.preventDefault();
    
    const msg = document.getElementById("auth-msg");
    const nomeDigitado = document.getElementById("reg-nome").value.trim();
    const emailDigitado = document.getElementById("reg-email").value.trim();

    // Objeto JSON que será enviado no corpo da requisição
    const payload = {
        nome: nomeDigitado,
        email: emailDigitado,
        senha: document.getElementById("reg-senha").value
    };

    try {
        const res = await fetch(`${API_URL}/Auth/registrar`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        // Lê a resposta da API e converte para JSON se houver conteúdo
        const texto = await res.text();
        const data = texto ? JSON.parse(texto) : {};
        
        // Se o status HTTP não for de sucesso (200-299), lança um erro com a mensagem da API
        if (!res.ok) throw new Error(data.mensagem || data.message || "Erro ao registrar.");

        // Salva o nome para exibição futura e limpa o formulário
        localStorage.setItem("user_nome", nomeDigitado);
        msg.style.color = "green";
        msg.textContent = "Conta criada com sucesso! Faça login agora.";
        document.getElementById("form-registro").reset();

        // Aguarda 1,2 segundos e muda automaticamente para a aba de login já com o e-mail preenchido
        setTimeout(() => {
            alternarAba("login");
            document.getElementById("login-email").value = emailDigitado;
        }, 1200);
    } catch (err) {
        msg.style.color = "#dc2626";
        msg.textContent = err.message;
    }
}

// Realiza a autenticação do usuário na API (POST /api/Auth/login) e salva o token JWT
async function fazerLogin(event) {
    event.preventDefault();
    const msg = document.getElementById("auth-msg");
    const emailInput = document.getElementById("login-email");
    const emailDigitado = emailInput.value.trim();
    const senhaDigitada = document.getElementById("login-senha").value;

    msg.textContent = "";

    // Validação simples de formato de e-mail antes de chamar o servidor
    const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailDigitado);
    if (!emailValido) {
        msg.style.color = "#dc2626";
        msg.textContent = "Digite um endereço de e-mail válido.";
        emailInput.focus();
        return;
    }

    try {
        const res = await fetch(`${API_URL}/Auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                email: emailDigitado,
                senha: senhaDigitada
            })
        });

        const texto = await res.text();
        let data = {};
        try {
            data = texto ? JSON.parse(texto) : {};
        } catch {
            data = { mensagem: texto };
        }

        if (!res.ok) {
            const erroApi = data.mensagem || data.message || data.title;
            throw new Error(erroApi || "E-mail não cadastrado ou senha incorreta.");
        }

        // Extrai o token JWT da resposta (aceita diferentes nomes de propriedade)
        const tokenRecebido = data.token || data.Token || data.accessToken;
        if (!tokenRecebido) {
            throw new Error("A API não retornou o token de acesso.");
        }

        // Armazena o token JWT no navegador para autenticar as próximas requisições protegidas
        localStorage.setItem("jwt_token", tokenRecebido);
        localStorage.setItem("user_email", emailDigitado);
        document.getElementById("form-login").reset();

        // Redireciona automaticamente para a página de produtos
        window.location.href = "/produtos.html";
    } catch (err) {
        msg.style.color = "#dc2626";
        msg.textContent = err.message === "Failed to fetch"
            ? "Não foi possível conectar ao servidor."
            : err.message;
    }
}

// Encerra a sessão apagando o token JWT e os dados do usuário do navegador
function logout() {
    localStorage.removeItem("jwt_token");
    localStorage.removeItem("user_email");
    localStorage.removeItem("user_nome");

    // Volta automaticamente para a tela de login
    window.location.href = "/index.html";
}

// Atualiza o cabeçalho com o nome do usuário logado e carrega a lista de produtos
function mostrarPainel() {
    const token = localStorage.getItem("jwt_token");
    const usuarioLogado = obterUsuarioDoToken(token);

    const userNomeEl = document.getElementById("user-nome");
    const userInfoEl = document.getElementById("user-info");
    const btnLogoutEl = document.getElementById("btn-logout");

    if (userNomeEl) userNomeEl.textContent = usuarioLogado;
    if (userInfoEl) userInfoEl.classList.remove("hidden");
    if (btnLogoutEl) btnLogoutEl.classList.remove("hidden");

    carregarProdutos();
}

// Monta os cabeçalhos HTTP das requisições, anexando o token JWT no formato "Bearer <token>"
function getHeadersAutenticados() {
    const token = localStorage.getItem("jwt_token");
    const headers = {
        "Content-Type": "application/json"
    };

    // Só inclui o cabeçalho Authorization se o usuário tiver um token salvo
    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    return headers;
}

// Busca todos os produtos na API (GET /api/Produtos) e preenche a tabela HTML
async function carregarProdutos() {
    const tbody = document.getElementById("tabela-produtos");
    if (!tbody) return;

    tbody.innerHTML = "<tr><td colspan='6'>Carregando...</td></tr>";

    try {
        const res = await fetch(`${API_URL}/Produtos`, {
            headers: getHeadersAutenticados()
        });

        // Se a API bloquear por falta de autenticação (status 401), exibe aviso na tabela
        if (res.status === 401) {
            tbody.innerHTML = "<tr><td colspan='6' style='color:#dc2626; font-weight:600;'>Acesso negado (401): Faça login para visualizar os produtos.</td></tr>";
            return;
        }

        const produtos = await res.json();
        tbody.innerHTML = "";

        if (produtos.length === 0) {
            tbody.innerHTML = "<tr><td colspan='6'>Nenhum produto cadastrado.</td></tr>";
            return;
        }

        // Percorre a lista de produtos e cria uma linha (<tr>) para cada item
        produtos.forEach(p => {
            // Formata o número para moeda brasileira (R$ 0,00)
            const precoFormatado = Number(p.preco).toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL"
            });

            tbody.innerHTML += `
                <tr>
                    <td>${p.id}</td>
                    <td>${p.nome}</td>
                    <td>${p.descricao}</td>
                    <td>${precoFormatado}</td>
                    <td>${p.estoque}</td>
                    <td>
                        <button class="btn-edit" onclick='prepararEdicao(${JSON.stringify(p)})'>
                            <i class="bi bi-pencil-square"></i> Editar
                        </button>
                        <button class="btn-del" onclick="deletarProduto(${p.id})">
                            <i class="bi bi-trash"></i> Excluir
                        </button>
                    </td>
                </tr>
            `;
        });
    } catch (err) {
        tbody.innerHTML = "<tr><td colspan='6'>Erro ao conectar com a API.</td></tr>";
    }
}

// Cadastra um novo produto (POST) ou atualiza um existente (PUT) na rota protegida
async function salvarProduto(event) {
    event.preventDefault();
    const msg = document.getElementById("prod-msg");
    
    // Se o campo oculto "produto-id" estiver preenchido, significa que é uma edição (PUT)
    const id = document.getElementById("produto-id").value;

    // Coleta e converte os valores digitados nos inputs do formulário
    const payload = {
        nome: document.getElementById("prod-nome").value,
        descricao: document.getElementById("prod-descricao").value,
        preco: parseFloat(document.getElementById("prod-preco").value),
        estoque: parseInt(document.getElementById("prod-estoque").value)
    };

    const url = id ? `${API_URL}/Produtos/${id}` : `${API_URL}/Produtos`;
    const method = id ? "PUT" : "POST";

    try {
        const res = await fetch(url, {
            method: method,
            headers: getHeadersAutenticados(),
            body: JSON.stringify(payload)
        });

        // Se tentar cadastrar/editar sem estar logado, a API retorna 401 Unauthorized
        if (res.status === 401) {
            throw new Error("Acesso negado (401 Unauthorized): Você precisa estar logado para cadastrar ou editar produtos.");
        }

        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.title || errData.mensagem || "Erro ao salvar produto.");
        }

        msg.style.color = "green";
        msg.textContent = id ? "Produto atualizado com sucesso!" : "Produto cadastrado com sucesso!";
        cancelarEdicao();
        carregarProdutos();
    } catch (err) {
        msg.style.color = "#dc2626";
        msg.textContent = err.message;
    }
}

// Preenche o formulário com os dados de um produto existente para permitir sua edição
function prepararEdicao(produto) {
    document.getElementById("form-produto-titulo").innerHTML = `<i class="bi bi-pencil-square me-2"></i>Editando Produto #${produto.id}`;
    document.getElementById("produto-id").value = produto.id;
    document.getElementById("prod-nome").value = produto.nome;
    document.getElementById("prod-descricao").value = produto.descricao;
    document.getElementById("prod-preco").value = produto.preco;
    document.getElementById("prod-estoque").value = produto.estoque;
    document.getElementById("btn-salvar-produto").innerHTML = `<i class="bi bi-floppy me-1"></i> Atualizar Produto`;
    document.getElementById("btn-cancelar-edicao").classList.remove("hidden");
}

// Limpa o formulário e restaura o título e botão para o modo "Cadastrar Novo Produto"
function cancelarEdicao() {
    document.getElementById("form-produto-titulo").innerHTML = `<i class="bi bi-plus-circle me-2"></i>Cadastrar Novo Produto`;
    document.getElementById("form-produto").reset();
    document.getElementById("produto-id").value = "";
    document.getElementById("btn-salvar-produto").innerHTML = `<i class="bi bi-floppy me-1"></i> Salvar Produto`;
    document.getElementById("btn-cancelar-edicao").classList.add("hidden");
}

// Exclui um produto pelo seu ID na rota protegida (DELETE /api/Produtos/{id})
async function deletarProduto(id) {
    // Pede confirmação do usuário antes de remover definitivamente
    if (!confirm(`Deseja realmente excluir o produto #${id}?`)) return;

    try {
        const res = await fetch(`${API_URL}/Produtos/${id}`, {
            method: "DELETE",
            headers: getHeadersAutenticados()
        });

        if (res.status === 401) {
            throw new Error("Acesso negado (401 Unauthorized): Faça login para excluir produtos.");
        }

        if (!res.ok) throw new Error("Erro ao excluir produto.");
        carregarProdutos();
    } catch (err) {
        alert(err.message);
    }
}

// Solicita o relatório em PDF na API protegida e dispara o download no navegador
async function baixarPdfEstoque() {
    try {
        const res = await fetch(`${API_URL}/Produtos/relatorio-pdf`, {
            method: "GET",
            headers: getHeadersAutenticados()
        });

        if (res.status === 401) {
            throw new Error("Acesso negado (401 Unauthorized): Faça login para gerar o PDF.");
        }

        if (!res.ok) throw new Error("Erro ao gerar o PDF.");

        // Converte a resposta binária em um arquivo baixável (Blob) e simula o clique em um link
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "Relatorio_Estoque.pdf";
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
    } catch (err) {
        alert(err.message);
    }
}