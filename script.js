// script.js — versão final integrada com todas as regras solicitadas

let perguntas = [];
let perguntasSelecionadas = [];
let perguntaAtual = 0;
let alternativaSelecionada = null;
let pontos = 0;
let answeredCount = 0; // quantas perguntas válidas já foram respondidas corretamente/erradas (apenas respondidas)
let pulosRestantes = 1;
let cartasRestantes = 1;
let consultaRestante = 1;

let bloqueado = false;

// controle do timer da consulta
let timerConsultaAtivo = false;
let timerConsultaInterval = null;
let timerConsultaElemento = null;

// ---------------------
// Carrega JSON
// ---------------------
async function carregarPerguntas() {
  try {
    const resposta = await fetch("perguntas.json");
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    perguntas = await resposta.json();
    mostrarTelaInicial();
  } catch (e) {
    console.error("Erro ao carregar perguntas.json:", e);
    alert("Erro ao carregar perguntas.json. Verifique nome/rota/servidor.");
  }
}

// ---------------------
// Tela inicial "Show de Notão"
// ---------------------
function mostrarTelaInicial() {
  document.body.innerHTML = `
    <div id="telaInicial" style="
      background:black;
      width:100%;
      height:100vh;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:center;
      color:white;
      font-family:sans-serif;
    ">
      <h1 id="tituloNotao" style="font-size:64px; font-weight:900;">Show de Notão</h1>
      <button id="btnIniciar" style="
        margin-top:30px;
        padding:12px 24px;
        font-size:24px;
        cursor:pointer;
        border:none;
        border-radius:8px;
        background:#0a74da;
        color:white;
      ">Iniciar</button>
    </div>
  `;

  // Piscar título
  setInterval(() => {
    const titulo = document.getElementById("tituloNotao");
    if (titulo) titulo.style.visibility = titulo.style.visibility === "hidden" ? "visible" : "hidden";
  }, 500);

  document.getElementById("btnIniciar").addEventListener("click", () => {
    iniciarJogo();
  });
}

// ---------------------
// Inicia jogo
// ---------------------
function iniciarJogo() {
  // cria estrutura do jogo
  document.body.innerHTML = `
    <div id="container">
      <div id="painelInfo"></div>
      <div id="perguntaTexto" style="font-size:24px; margin-bottom:16px;"></div>
      <div id="alternativas" style="margin-bottom:16px;"></div>
      <div style="margin-bottom:12px;">
        <button id="puloBtn">Pular</button>
        <button id="cartasBtn">Cartas</button>
        <button id="consultaBtn">Consulta</button>
        <button id="confirmarBtn" disabled>Confirmar</button>
        <button id="pararBtn">Parar</button>
      </div>
      <div id="resultadoArea" class="hidden"></div>
    </div>
  `;

  // copia aleatória sem mutar o array original
  perguntasSelecionadas = [...perguntas].sort(() => Math.random() - 0.5).slice(0, 7);
  perguntaAtual = 0;
  alternativaSelecionada = null;
  pontos = 0;
  answeredCount = 0;
  pulosRestantes = 1;
  cartasRestantes = 1;
  consultaRestante = 1;
  bloqueado = false;

  // habilita botões
  document.getElementById("puloBtn").disabled = false;
  document.getElementById("cartasBtn").disabled = false;
  document.getElementById("consultaBtn").disabled = false;
  document.getElementById("confirmarBtn").disabled = true;

  atualizarPainel();
  renderizarPergunta();
}

// ---------------------
// Painel
// ---------------------
function atualizarPainel() {
  let painel = document.getElementById("painelInfo");
  if (!painel) {
    painel = document.createElement("div");
    painel.id = "painelInfo";
    painel.style.fontSize = "18px";
    painel.style.fontWeight = "700";
    painel.style.marginBottom = "12px";
    document.getElementById("container").prepend(painel);
  }
  const prox = Math.min(answeredCount + 1, 6);
  painel.innerText = `Pontuação: ${pontos.toFixed(1)}    |    Pergunta: ${prox}/6`;
}

// ---------------------
// Renderizar pergunta
// ---------------------
function renderizarPergunta() {
  if (perguntaAtual < 0) perguntaAtual = 0;
  if (perguntaAtual >= perguntasSelecionadas.length) perguntaAtual = Math.max(0, perguntasSelecionadas.length - 1);

  const p = perguntasSelecionadas[perguntaAtual];
  document.getElementById("perguntaTexto").innerText = p.q;

  const altDiv = document.getElementById("alternativas");
  altDiv.innerHTML = "";
  alternativaSelecionada = null;
  document.getElementById("confirmarBtn").disabled = true;

  // cria alternativas
  p.a.forEach((texto, i) => {
    const div = document.createElement("div");
    div.className = "alternativa";
    div.dataset.index = i;
    div.innerText = `${String.fromCharCode(65 + i)}) ${texto}`;
    div.addEventListener("click", selecionarAlternativa);
    altDiv.appendChild(div);
  });

  atualizarPainel();
}

// ---------------------
// Seleção alternativa
// ---------------------
function selecionarAlternativa() {
  if (bloqueado) return;
  document.querySelectorAll(".alternativa").forEach(a => a.classList.remove("selecionada"));
  this.classList.add("selecionada");
  alternativaSelecionada = Number(this.dataset.index);
  document.getElementById("confirmarBtn").disabled = false;
}

// ---------------------
// Bloquear timer consulta
// ---------------------
function bloquearTimerConsulta() {
  if (timerConsultaAtivo) {
    timerConsultaAtivo = false;
    if (timerConsultaInterval) {
      clearInterval(timerConsultaInterval);
      timerConsultaInterval = null;
    }
    if (timerConsultaElemento) {
      timerConsultaElemento.remove();
      timerConsultaElemento = null;
    }
  }
}

// ---------------------
// Fade overlay curto
// ---------------------
function fadeNext(callback) {
  bloquearTimerConsulta();
  bloqueado = true;

  const overlay = document.createElement("div");
  overlay.style.position = "fixed";
  overlay.style.top = "0";
  overlay.style.left = "0";
  overlay.style.width = "100%";
  overlay.style.height = "100%";
  overlay.style.background = "rgba(0,0,0,0.85)";
  overlay.style.color = "white";
  overlay.style.display = "flex";
  overlay.style.justifyContent = "center";
  overlay.style.alignItems = "center";
  overlay.style.fontSize = "36px";
  overlay.style.zIndex = "9999";
  overlay.innerText = "Próxima pergunta...";
  document.body.appendChild(overlay);

  setTimeout(() => {
    callback();
    overlay.remove();
    bloqueado = false;
  }, 2000);
}

// ---------------------
// Confirmar resposta
// ---------------------
document.addEventListener("click", e => {
  if (e.target && e.target.id === "confirmarBtn") {
    if (alternativaSelecionada === null || bloqueado) return;

    const p = perguntasSelecionadas[perguntaAtual];
    const correta = p.c;

    const alternativas = document.querySelectorAll(".alternativa");
    alternativas.forEach(a => {
      const idx = Number(a.dataset.index);
      if (idx === correta) a.classList.add("correta");
      if (idx === alternativaSelecionada && idx !== correta) a.classList.add("incorreta");
    });

    bloqueado = true;
    bloquearTimerConsulta();

    setTimeout(() => {
      answeredCount++;

      if (alternativaSelecionada === correta) {
        pontos += (answeredCount === 6 ? 0.5 : 0.1); // última pergunta vale 0,5

        atualizarPainel();

        // Entre a 5ª e 6ª pergunta
        if (answeredCount === 5) {
          mostrarTelaContinuarParar(
            () => {
              // Continuar para a 6ª pergunta
              pulosRestantes = 0;
              cartasRestantes = 0;
              consultaRestante = 0;
              document.getElementById("puloBtn").disabled = true;
              document.getElementById("cartasBtn").disabled = true;
              document.getElementById("consultaBtn").disabled = true;

              perguntaAtual++;
              renderizarPergunta();
            },
            () => {
              // Parar: finaliza o jogo
              bloquearTimerConsulta();
              const area = document.getElementById("resultadoArea");
              document.getElementById("jogo").classList.add("hidden");
              area.classList.remove("hidden");
              area.innerHTML = `
                <h2>Você parou!</h2>
                <p>Sua pontuação final foi: <strong>${pontos.toFixed(1)}</strong></p>
              `;
            }
          );
        } else {
          // Fluxo normal fadeNext
          fadeNext(() => {
            if (perguntaAtual < perguntasSelecionadas.length - 1) perguntaAtual++;
            if (answeredCount >= 6) ganhouNotao();
            else renderizarPergunta();
          });
        }

      } else {
        // resposta errada
        setTimeout(() => mostrarPerdeuTudoTela(), 0);
      }
    }, 2000);
  }
});

// ---------------------
// Tela Continuar / Parar
// ---------------------
function mostrarTelaContinuarParar(callbackContinuar, callbackParar) {
  bloqueado = true;
  const overlay = document.createElement("div");
  overlay.style.position = "fixed";
  overlay.style.top = "0";
  overlay.style.left = "0";
  overlay.style.width = "100%";
  overlay.style.height = "100%";
  overlay.style.background = "rgba(0,0,0,0.9)";
  overlay.style.display = "flex";
  overlay.style.flexDirection = "column";
  overlay.style.justifyContent = "center";
  overlay.style.alignItems = "center";
  overlay.style.zIndex = "9999";
  overlay.style.color = "white";

  overlay.innerHTML = `
    <h2 style="font-size:48px; margin-bottom:24px;">Última Pergunta</h2>
    <p style="font-size:24px; margin-bottom:36px;">Deseja continuar ou parar?</p>
    <div>
      <button id="btnContinuar" style="font-size:24px; margin-right:16px; padding:8px 16px;">Continuar</button>
      <button id="btnParar" style="font-size:24px; padding:8px 16px;">Parar</button>
    </div>
  `;

  document.body.appendChild(overlay);

  document.getElementById("btnContinuar").addEventListener("click", () => {
    overlay.remove();
    bloqueado = false;
    callbackContinuar();
  });

  document.getElementById("btnParar").addEventListener("click", () => {
    overlay.remove();
    bloqueado = false;
    callbackParar();
  });
}

// ---------------------
// Pular
// ---------------------
document.addEventListener("click", e => {
  if (e.target && e.target.id === "puloBtn") {
    if (pulosRestantes <= 0 || bloqueado) return;

    pulosRestantes--;
    document.getElementById("puloBtn").disabled = true;
    bloquearTimerConsulta();

    const removida = perguntasSelecionadas.splice(perguntaAtual, 1)[0];
    const disponiveis = perguntas.filter(p => !perguntasSelecionadas.includes(p));
    if (disponiveis.length > 0) {
      const nova = disponiveis[Math.floor(Math.random() * disponiveis.length)];
      perguntasSelecionadas.push(nova);
    }
    if (perguntaAtual >= perguntasSelecionadas.length) perguntaAtual = perguntasSelecionadas.length - 1;

    fadeNext(() => renderizarPergunta());
  }
});

// ---------------------
// Cartas
// ---------------------
document.addEventListener("click", e => {
  if (e.target && e.target.id === "cartasBtn") {
    if (cartasRestantes <= 0 || bloqueado) return;

    let removerQt = prompt("Quantas alternativas deseja eliminar? (0 a 3)");
    if (removerQt === null) return;
    removerQt = Number(removerQt);
    if (isNaN(removerQt) || removerQt < 0 || removerQt > 3) {
      alert("Digite um número válido entre 0 e 3.");
      return;
    }

    cartasRestantes--;
    document.getElementById("cartasBtn").disabled = true;

    const p = perguntasSelecionadas[perguntaAtual];
    const alternativas = [...document.querySelectorAll(".alternativa")];
    const erradas = alternativas.filter(a => Number(a.dataset.index) !== p.c);

    removerQt = Math.min(removerQt, erradas.length);
    erradas.sort(() => Math.random() - 0.5);
    erradas.slice(0, removerQt).forEach(a => {
      a.style.opacity = "0.25";
      a.style.pointerEvents = "none";
    });
  }
});

// ---------------------
// Consulta
// ---------------------
document.addEventListener("click", e => {
  if (e.target && e.target.id === "consultaBtn") {
    if (consultaRestante <= 0 || bloqueado) return;

    consultaRestante--;
    document.getElementById("consultaBtn").disabled = true;
    iniciarTimerConsulta(90);
  }
});

function iniciarTimerConsulta(segundos) {
  bloquearTimerConsulta();
  timerConsultaAtivo = true;
  let tempo = segundos;

  timerConsultaElemento = document.getElementById("timerConsulta");
  if (!timerConsultaElemento) {
    timerConsultaElemento = document.createElement("div");
    timerConsultaElemento.id = "timerConsulta";
    timerConsultaElemento.style.position = "fixed";
    timerConsultaElemento.style.top = "12px";
    timerConsultaElemento.style.right = "16px";
    timerConsultaElemento.style.padding = "8px 12px";
    timerConsultaElemento.style.background = "#111";
    timerConsultaElemento.style.color = "white";
    timerConsultaElemento.style.borderRadius = "8px";
    timerConsultaElemento.style.fontWeight = "700";
    timerConsultaElemento.style.zIndex = "9999";
    document.body.appendChild(timerConsultaElemento);
  }
  timerConsultaElemento.style.display = "block";

  function atualizar() {
    const min = Math.floor(tempo / 60);
    const sec = tempo % 60;
    timerConsultaElemento.innerText = `Consulta: ${min}:${sec.toString().padStart(2, "0")}`;
    tempo--;
    if (tempo < 0) {
      bloquearTimerConsulta();
      return;
    }
  }

  atualizar();
  timerConsultaInterval = setInterval(() => {
    if (!timerConsultaAtivo) {
      clearInterval(timerConsultaInterval);
      timerConsultaInterval = null;
      return;
    }
    atualizar();
  }, 1000);
}

// ---------------------
// Perdeu tudo
// ---------------------
function mostrarPerdeuTudoTela() {
  bloquearTimerConsulta();
  bloqueado = true;

  document.body.innerHTML = `
    <div style="
      background:black;
      width:100%;
      height:100vh;
      display:flex;
      align-items:center;
      justify-content:center;
    ">
      <div style="text-align:center;">
        <div style="
           color:red;
           font-size:64px;
           font-weight:900;
           -webkit-text-stroke: 3px white;
           text-shadow: 0 0 6px rgba(255,255,255,0.6);
        ">Perdeu tudo</div>
      </div>
    </div>
  `;
}

// ---------------------
// Botão Parar
// ---------------------
document.addEventListener("click", e => {
  if (e.target && e.target.id === "pararBtn") {
    bloquearTimerConsulta();
    const area = document.getElementById("resultadoArea");
    document.getElementById("jogo").classList.add("hidden");
    area.classList.remove("hidden");
    area.innerHTML = `
      <h2>Você parou!</h2>
      <p>Sua pontuação final foi: <strong>${pontos.toFixed(1)}</strong></p>
    `;
  }
});

// ---------------------
// Vitória Notão
// ---------------------
function ganhouNotao() {
  bloquearTimerConsulta();
  const area = document.getElementById("resultadoArea");
  document.getElementById("jogo").classList.add("hidden");
  area.classList.remove("hidden");
  area.innerHTML = `
    <div class="notao">Notão!</div>
    <p>Parabéns, você ganhou 1 ponto na média!</p>
  `;
}

// Inicializa
carregarPerguntas();
