(function () {
  const USUARIO = localStorage.getItem("xpstore_usuario_logado") || "visitante";
  const CART_KEY = "xp_store_carrinho_" + USUARIO;

  // ===== CARROSSEL DE IMAGENS DO JOGO =====
  const carouselContainer = document.getElementById("game-carousel");
  const slideBox = document.getElementById("carrossel-slide");
  const dots = Array.from(document.querySelectorAll("#carousel-dots .dot"));
  const prevBtn = document.getElementById("carousel-prev");
  const nextBtn = document.getElementById("carousel-next");

  let slidesJogo = [];
  if (carouselContainer && carouselContainer.dataset.slides) {
    try {
      slidesJogo = JSON.parse(carouselContainer.dataset.slides);
    } catch {
      slidesJogo = [];
    }
  }

  let slideAtual = 0;
  let animando = false;

  function renderizarConteudoSlide(item) {
    if (!slideBox || !item) return;
    slideBox.innerHTML = "";
    const img = document.createElement("img");
    img.src = item.src;
    img.alt = item.alt || "Imagem do jogo";

    const legenda = document.createElement("div");
    legenda.className = "slide-legenda";

    const span = document.createElement("span");
    span.textContent = item.contador || "";

    const h3 = document.createElement("h3");
    h3.textContent = item.titulo || "";

    legenda.appendChild(span);
    legenda.appendChild(h3);
    slideBox.appendChild(img);
    slideBox.appendChild(legenda);
  }

  function mostrarSlide(indice, direcao = "prox") {
    if (!slidesJogo.length || !slideBox) return;
    const proximoIndice = (indice + slidesJogo.length) % slidesJogo.length;
    if (proximoIndice === slideAtual || animando) return;

    animando = true;
    const direcaoSaida = direcao === "ant" ? "saindo-dir" : "saindo-esq";
    slideBox.classList.add(direcaoSaida);

    setTimeout(() => {
      slideAtual = proximoIndice;
      renderizarConteudoSlide(slidesJogo[slideAtual]);

      dots.forEach((dot, i) => {
        const ativo = i === slideAtual;
        dot.classList.toggle("ativa", ativo);
        dot.setAttribute("aria-pressed", String(ativo));
      });

      slideBox.classList.remove("saindo-esq", "saindo-dir");
      slideBox.classList.add("entrando");

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          slideBox.classList.remove("entrando");
        });
      });

      setTimeout(() => {
        animando = false;
      }, 350);
    }, 180);
  }

  if (carouselContainer && slidesJogo.length > 0) {
    if (prevBtn) prevBtn.addEventListener("click", () => mostrarSlide(slideAtual - 1, "ant"));
    if (nextBtn) nextBtn.addEventListener("click", () => mostrarSlide(slideAtual + 1, "prox"));

    dots.forEach((dot, i) => {
      dot.addEventListener("click", () => {
        mostrarSlide(i, i < slideAtual ? "ant" : "prox");
      });
    });

    carouselContainer.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") mostrarSlide(slideAtual - 1, "ant");
      if (e.key === "ArrowRight") mostrarSlide(slideAtual + 1, "prox");
    });

    let toqueInicioX = 0;
    carouselContainer.addEventListener("touchstart", (e) => {
      toqueInicioX = e.changedTouches[0].screenX;
    }, { passive: true });

    carouselContainer.addEventListener("touchend", (e) => {
      const diferenca = e.changedTouches[0].screenX - toqueInicioX;
      if (Math.abs(diferenca) > 40) {
        if (diferenca < 0) mostrarSlide(slideAtual + 1, "prox");
        else mostrarSlide(slideAtual - 1, "ant");
      }
    }, { passive: true });
  }

  // ===== BOTÃO DE CARRINHO COM PERSISTÊNCIA EM localStorage =====
  const buyBtn = document.getElementById("buy");
  const actionStatus = document.getElementById("action-status");

  function lerCarrinho() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const lista = raw ? JSON.parse(raw) : [];
      return Array.isArray(lista) ? lista : [];
    } catch {
      return [];
    }
  }

  function salvarLista(chave, lista) {
    try {
      localStorage.setItem(chave, JSON.stringify(lista));
    } catch {}
  }

  function salvarCarrinho(lista) {
    salvarLista(CART_KEY, lista);
  }

  function obterDadosJogoAtual() {
    const file = window.location.pathname.split("/").pop() || "jogo.html";
    const id = file.replace(/\.html$/i, "");
    const titulo = (document.getElementById("game-title")?.textContent || id).trim();
    const precoTexto = (document.querySelector(".price-line strong")?.textContent || "R$ 0,00").trim();
    const precoNum = parseFloat(precoTexto.replace(/[^\d,]/g, "").replace(",", ".")) || 0;
    const imagem = slidesJogo[0]?.src || document.querySelector(".game-art img")?.getAttribute("src") || "";
    return { id, titulo, precoTexto, preco: precoNum, imagem, pagina: file };
  }

  if (buyBtn) {
    const jogoAtual = obterDadosJogoAtual();
    const carrinhoInicial = lerCarrinho();
    const jaExiste = carrinhoInicial.some((item) => item.id.toLowerCase() === jogoAtual.id.toLowerCase());

    if (jaExiste) {
      buyBtn.setAttribute("aria-pressed", "true");
      const label = buyBtn.querySelector("span");
      if (label) label.textContent = "No carrinho \u2713";
    }

    // a conta de apresentação já começa com estes jogos
    const jogosDemo = localStorage.getItem("xpstore_conta_demo") === USUARIO
      ? ["EmBuscaDoPrinceso", "2077", "HollowKnight", "TrucoMineiro"] : [];
    let comprado = jogosDemo.includes(jogoAtual.id);
    try {
      const biblioteca = JSON.parse(localStorage.getItem("xp_store_biblioteca_" + USUARIO) || "[]");
      comprado = comprado || biblioteca.some((item) => item.id.toLowerCase() === jogoAtual.id.toLowerCase());
    } catch {}
    if (comprado) {
      buyBtn.disabled = true;
      const label = buyBtn.querySelector("span");
      if (label) label.textContent = "Na sua biblioteca \u2713";
    }

    buyBtn.addEventListener("click", () => {
      if (USUARIO === "visitante") { location.href = "../Index.html"; return; }
      const lista = lerCarrinho();
      const idx = lista.findIndex((item) => item.id.toLowerCase() === jogoAtual.id.toLowerCase());
      const adicionando = idx === -1;

      if (adicionando) {
        lista.push(jogoAtual);
      } else {
        lista.splice(idx, 1);
      }

      salvarCarrinho(lista);
      buyBtn.setAttribute("aria-pressed", String(adicionando));
      const label = buyBtn.querySelector("span");
      if (label) label.textContent = adicionando ? "No carrinho \u2713" : "Adicionar ao carrinho";
      if (actionStatus) {
        actionStatus.textContent = adicionando
          ? "Jogo adicionado ao seu carrinho!"
          : "Jogo removido do carrinho.";
      }
    });
  }

  // ===== BOTÃO DA LISTA DE DESEJOS =====
  if (buyBtn) {
    const WISH_KEY = "xp_store_desejos_" + USUARIO;
    const jogo = obterDadosJogoAtual();
    jogo.dev = (document.querySelector(".developer strong")?.textContent || "").trim();
    const lerDesejos = () => {
      try {
        const lista = JSON.parse(localStorage.getItem(WISH_KEY) || "[]");
        return Array.isArray(lista) ? lista : [];
      } catch {
        return [];
      }
    };

    const wishBtn = document.createElement("button");
    wishBtn.type = "button";
    wishBtn.id = "wish";
    wishBtn.className = "button button-wish";
    const marcar = (ativo) => {
      wishBtn.setAttribute("aria-pressed", String(ativo));
      wishBtn.textContent = ativo ? "\u2665 Nos desejados" : "\u2661 Adicionar aos desejados";
    };
    marcar(lerDesejos().some((item) => item.id === jogo.id));

    wishBtn.addEventListener("click", () => {
      if (USUARIO === "visitante") { location.href = "../Index.html"; return; }
      const lista = lerDesejos();
      const adicionando = !lista.some((item) => item.id === jogo.id);
      const nova = adicionando ? lista.concat(jogo) : lista.filter((item) => item.id !== jogo.id);
      salvarLista(WISH_KEY, nova);
      marcar(adicionando);
      if (actionStatus) {
        actionStatus.textContent = adicionando
          ? "Jogo adicionado à lista de desejos!"
          : "Jogo removido da lista de desejos.";
      }
    });

    buyBtn.after(wishBtn);
    if (buyBtn.disabled) wishBtn.hidden = true; // já está na biblioteca
  }

  // ===== VER DESCRIÇÃO COMPLETA =====
  const descToggle = document.getElementById("description-toggle");
  const descExtra = document.getElementById("description-extra");

  if (descToggle && descExtra) {
    descToggle.addEventListener("click", () => {
      const aberto = descToggle.getAttribute("aria-expanded") === "true";
      descToggle.setAttribute("aria-expanded", String(!aberto));
      descExtra.hidden = aberto;
      descToggle.innerHTML = !aberto
        ? 'Ocultar descri\u00e7\u00e3o <span aria-hidden="true">\uFF0D</span>'
        : 'Ver descri\u00e7\u00e3o completa <span aria-hidden="true">\uFF0B</span>';
    });
  }

  // ===== VER MAIS COMENTÁRIOS =====
  const reviewsToggle = document.getElementById("reviews-toggle");
  const reviewExtra = document.getElementById("review-extra");

  if (reviewsToggle && reviewExtra) {
    reviewsToggle.addEventListener("click", () => {
      const aberto = reviewsToggle.getAttribute("aria-expanded") === "true";
      reviewsToggle.setAttribute("aria-expanded", String(!aberto));
      reviewExtra.hidden = aberto;
      reviewsToggle.textContent = !aberto ? "Ver menos coment\u00e1rios" : "Ver mais coment\u00e1rios";
    });
  }

  // ===== FUNDO DO HEADER AO ROLAR =====
  const headerInner = document.getElementById("header-inner");
  if (headerInner) {
    window.addEventListener("scroll", () => {
      headerInner.classList.toggle("is-scrolled", window.scrollY > 30);
    }, { passive: true });
  }
})();