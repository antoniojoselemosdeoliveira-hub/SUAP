
const formulario = document.querySelector("#formulario");
const senha = document.querySelector("#senha");
const alternar = document.querySelector("#alternar-senha");
const mensagem = document.querySelector("#mensagem");

alternar.addEventListener("click", () => {

    const mostrar = senha.type === "password";

    senha.type = mostrar ? "text" : "password";

    alternar.textContent = mostrar ? "Ocultar" : "Mostrar";

});

formulario.addEventListener("submit", () => {

    mensagem.textContent = "Verificando seus dados...";

});
