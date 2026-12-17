
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORTA = process.env.PORT || 3000;
const BASE = __dirname;

function lerArquivo(nome) {
    return fs.readFileSync(
        path.join(BASE, nome),
        "utf8"
    );
}

function enviar(res, status, conteudo, tipo = "text/html; charset=utf-8") {
    res.writeHead(status, {
        "Content-Type": tipo,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
    });

    res.end(conteudo);
}

function enviarArquivo(res, nome, tipo, status = 200) {
    try {
        enviar(res, status, lerArquivo(nome), tipo);
    } catch (erro) {
        console.error(erro.message);
        enviar(res, 500, "Erro ao carregar arquivo.");
    }
}

function carregarEstudantes() {
    return JSON.parse(
        lerArquivo("dados/estudantes.json")
    );
}

function autenticar(matricula, senha) {
    const estudantes = carregarEstudantes();

    return estudantes.find(estudante =>
        estudante.matricula === matricula &&
        estudante.senha === senha
    ) || null;
}

function escaparHTML(valor) {
    return String(valor).replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caractere]);
}

function gerarPortal(estudante) {
    const tarefas = estudante.tarefas || [];

    const concluidas = tarefas.filter(
        tarefa => tarefa.concluida
    ).length;

    const pendentes = tarefas.length - concluidas;

    const linhas = tarefas.map(tarefa => {
        const prioridade = escaparHTML(tarefa.prioridade);

        return `
            <tr>
                <td>${escaparHTML(tarefa.titulo)}</td>
                <td>${prioridade}</td>
                <td class="${tarefa.concluida ? "ok" : "alerta"}">
                    ${tarefa.concluida ? "Concluída" : "Pendente"}
                </td>
            </tr>
        `;
    }).join("");

    let html = lerArquivo("paginas/portal.html");

    const dados = {
        "{{NOME}}": escaparHTML(estudante.nome),
        "{{MATRICULA}}": escaparHTML(estudante.matricula),
        "{{TOTAL}}": tarefas.length,
        "{{CONCLUIDAS}}": concluidas,
        "{{PENDENTES}}": pendentes,
        "{{TAREFAS}}": linhas
    };

    for (const [chave, valor] of Object.entries(dados)) {
        html = html.replaceAll(chave, String(valor));
    }

    return html;
}

function processarLogin(req, res) {
    let dados = "";

    req.setEncoding("utf8");

    req.on("data", parte => {
        dados += parte;

        if (dados.length > 10000) {
            enviar(res, 413, "Formulário muito grande.");
            req.destroy();
        }
    });

    req.on("end", () => {
        try {
            const formulario = new URLSearchParams(dados);

            const matricula = (
                formulario.get("matricula") || ""
            ).trim();

            const senha = formulario.get("senha") || "";

            const estudante = autenticar(matricula, senha);

            if (!estudante) {
                enviarArquivo(
                    res,
                    "paginas/erro.html",
                    "text/html; charset=utf-8",
                    401
                );
                return;
            }

            console.log("Acesso autorizado:", estudante.matricula);

            enviar(res, 200, gerarPortal(estudante));

        } catch (erro) {
            console.error(erro.message);

            enviar(
                res,
                500,
                "Erro interno do servidor.",
                "text/plain; charset=utf-8"
            );
        }
    });
}

const servidor = http.createServer((req, res) => {
    const url = new URL(
        req.url,
        `http://${req.headers.host || "localhost"}`
    );

    if (req.method === "GET") {
        const paginas = {
            "/": ["paginas/index.html", "text/html; charset=utf-8"],
            "/index.html": ["paginas/index.html", "text/html; charset=utf-8"],
            "/estilo.css": ["paginas/estilo.css", "text/css; charset=utf-8"],
            "/app.js": ["paginas/app.js", "text/javascript; charset=utf-8"]
        };

        if (paginas[url.pathname]) {
            const [arquivo, tipo] = paginas[url.pathname];

            enviarArquivo(res, arquivo, tipo);
            return;
        }
    }

    if (req.method === "POST" && url.pathname === "/login") {
        processarLogin(req, res);
        return;
    }

    enviar(res, 404, "Página não encontrada.", "text/plain; charset=utf-8");
});

servidor.listen(PORTA, "0.0.0.0", () => {
    console.log("Servidor iniciado na porta " + PORTA);
    console.log("Acesse http://localhost:" + PORTA);
});
