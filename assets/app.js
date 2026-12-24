(() => {
  "use strict";
  const config = window.CARTAO_CONFIG || {};
  const body = document.body;
  const ready = body.dataset.view === "ready";
  const assets = body.dataset.assets || "assets/";
  const query = new URLSearchParams(location.search);
  const cleanName = value => Array.from(String(value || "").replace(/[\u0000-\u001f\u007f]/g, "").trim().replace(/\s+/g, " ").replace(/-+$/, "").trim()).slice(0, 50).join("");
  const name = cleanName(query.get("n")) || cleanName(config.defaultName) || "Nair";
  document.querySelectorAll("[data-name]").forEach(el => { el.textContent = name; });
  const audio = document.getElementById("audio");
  const soundButton = document.getElementById("sound-toggle");
  const status = document.getElementById("status");
  const announce = message => { if (status) status.textContent = message; };
  function syncSound() {
    if (soundButton) {
      soundButton.textContent = audio.paused ? "♫ Tocar música" : "Ⅱ Pausar música";
      soundButton.setAttribute("aria-pressed", String(!audio.paused));
    }
  }
  async function playMusic() {
    try { await audio.play(); } catch (_) { /* O navegador pode exigir outro toque. */ }
    syncSound();
  }
  audio.addEventListener("play", syncSound);
  audio.addEventListener("pause", syncSound);
  audio.addEventListener("error", () => announce("Não foi possível carregar a música. Verifique a pasta assets/audio."));
  soundButton.addEventListener("click", () => { if (audio.paused) playMusic(); else audio.pause(); });
  syncSound();

  // Duas faixas com as mesmas lâmpadas animadas usadas no original.
  document.querySelectorAll(".light-track").forEach(track => {
    for (let i = 0; i < 54; i++) {
      const img = document.createElement("img");
      img.src = assets + "img/" + (i % 2 ? "light2.gif" : "YkAw-min2.gif");
      img.width = 30; img.height = 40; img.alt = "";
      track.appendChild(img);
    }
  });
  const effects = document.querySelector(".pyro");
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    for (let i = 0; i < 36; i++) {
      const spark = document.createElement("span");
      spark.className = "spark";
      spark.style.left = (15 + i * 13 % 75) + "%";
      spark.style.top = (i * 17 % 80) + "%";
      spark.style.setProperty("--color", `hsl(${i * 47 % 360} 100% 55%)`);
      spark.style.setProperty("--dx", ((i * 67 % 250) - 125) + "px");
      spark.style.setProperty("--dy", ((i * 97 % 300) - 230) + "px");
      spark.style.setProperty("--delay", (-i * .13) + "s");
      effects.appendChild(spark);
    }
  }
  const curtain = document.getElementById("curtain");
  function openCard() {
    playMusic();
    curtain.classList.add("opening");
    const trigger = document.getElementById("open-card");
    trigger.disabled = true;
    document.getElementById("card-content").removeAttribute("inert");
    document.getElementById("card-content").removeAttribute("aria-hidden");
    document.getElementById("name-form").removeAttribute("inert");
    document.getElementById("name-form").removeAttribute("aria-hidden");
    setTimeout(() => {
      curtain.hidden = true;
      body.classList.remove("curtain-closed");
      document.getElementById("name").focus({preventScroll: true});
    }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 120 : 2050);
  }
  if (!ready) {
    document.getElementById("open-card").addEventListener("click", openCard, {once: true});
    const form = document.getElementById("name-form");
    const input = form.elements.n;
    input.addEventListener("input", () => input.setCustomValidity(""));
    form.addEventListener("submit", event => {
      event.preventDefault();
      const nextName = cleanName(input.value);
      if (!nextName) {
        input.setCustomValidity("Digite seu nome para criar a mensagem.");
        input.reportValidity();
        return;
      }
      input.setCustomValidity("");
      const url = new URL("ready.html", location.href);
      url.search = new URLSearchParams({n: nextName}).toString();
      location.assign(url.href);
    });
  }

  function publicCardUrl() {
    let url;
    const localHost = host => host === "localhost" || host === "::1" || host === "[::1]" || /^127\./.test(host) || host.endsWith(".localhost");
    if (config.publicBaseUrl) {
      try {
        const base = new URL(config.publicBaseUrl);
        if (!["https:", "http:"].includes(base.protocol) || localHost(base.hostname)) return null;
        if (!base.pathname.endsWith("/") && !base.pathname.endsWith(".html")) base.pathname += "/";
        url = new URL("index.html", base);
      } catch (_) { return null; }
    } else {
      if (!["https:", "http:"].includes(location.protocol) || localHost(location.hostname)) return null;
      url = new URL("index.html", location.href);
    }
    url.search = new URLSearchParams({n: name, v: "4"}).toString();
    url.hash = "";
    return url.href;
  }
  const cardUrl = publicCardUrl();
  const messages = [
    ["Que seu Natal seja cheio de amor e alegria.", "Desejo paz e felicidade para você e sua família!"],
    ["Que a magia do Natal ilumine seus dias.", "E que o Ano Novo traga muitas coisas boas!"],
    ["Passei para deixar um carinho neste Natal.", "Abra o cartão e receba meus melhores desejos!"],
    ["Que não faltem abraços, sorrisos e bons momentos.", "Feliz Natal para você e toda a sua família!"],
    ["Neste Natal, desejo paz para o seu coração.", "E muitos motivos para sorrir no ano que vem!"],
    ["Que sua casa se encha de alegria neste Natal.", "E que o amor esteja presente em cada momento!"],
    ["Tenho uma mensagem especial de Natal para você.", "Abra o cartão e veja com carinho!"],
    ["Que o Natal renove a esperança e aproxime as pessoas.", "Desejo um ano novo cheio de saúde e felicidade!"],
    ["Que os melhores presentes sejam amor, paz e união.", "Feliz Natal e um maravilhoso Ano Novo!"],
    ["Lembrei de você nesta época tão especial.", "Receba este cartão com meus votos de Feliz Natal!"]
  ];
  let previousMessage = -1;
  function nextMessage() {
    let index = Math.floor(Math.random() * (messages.length - (previousMessage < 0 ? 0 : 1)));
    if (previousMessage >= 0 && index >= previousMessage) index++;
    previousMessage = index;
    const [first, second] = messages[index];
    return `🎁 *${name}*\n*${first}*\n*${second}*\n🎄 🎅🏻\n${cardUrl || ""}`;
  }
  const device = {
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints
  };
  const share = document.getElementById("whatsapp-share");
  const webShare = document.getElementById("whatsapp-browser");
  const systemShare = document.getElementById("system-share");
  const dialog = document.getElementById("share-dialog");
  const fallbackInput = document.getElementById("copy-value");
  function showDialog(title, text, value) {
    document.getElementById("dialog-title").textContent = title;
    document.getElementById("dialog-text").textContent = text;
    fallbackInput.hidden = !value;
    fallbackInput.value = value || "";
    dialog.showModal();
    if (value) { fallbackInput.focus(); fallbackInput.select(); }
  }
  document.getElementById("close-dialog").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
  if (ready) {
    let message = nextMessage();
    function updateShareLinks() {
      const links = window.CARTAO_SHARING.whatsappLinks(message, device);
      share.href = cardUrl ? links.primaryUrl : "#";
      share.target = links.target;
      webShare.href = cardUrl ? links.webUrl : "#";
      webShare.target = "_top";
    }
    updateShareLinks();
    function onShareClick(event) {
      if (!cardUrl) {
        event.preventDefault();
        showDialog("Compartilhar pelo WhatsApp", "Para outras pessoas abrirem seu cartão, publique esta pasta em uma hospedagem. O link será gerado automaticamente no endereço publicado. Você também pode configurar publicBaseUrl em assets/config.js.", "");
        return;
      }
      message = nextMessage();
      updateShareLinks();
      document.getElementById("share-fallback").hidden = false;
      announce("Se o WhatsApp não abrir, use ‘Abrir pelo navegador’ ou ‘Outras opções’.");
    }
    share.addEventListener("click", onShareClick);
    webShare.addEventListener("click", onShareClick);
    systemShare.hidden = !cardUrl || typeof navigator.share !== "function";
    systemShare.addEventListener("click", async () => {
      message = nextMessage();
      updateShareLinks();
      try {
        // Chamado diretamente pelo toque para preservar a autorização do navegador.
        await navigator.share({text: message});
      } catch (error) {
        if (error.name === "AbortError") return;
        showDialog("Compartilhar cartão", "O compartilhamento deste navegador não está disponível. Você pode copiar o link abaixo ou usar ‘Abrir pelo navegador’.", cardUrl);
      }
    });
    document.getElementById("edit-name").href = "index.html?" + new URLSearchParams({n: name, v: "4"}).toString();
    document.getElementById("copy-link").addEventListener("click", async () => {
      if (!cardUrl) {
        showDialog("Seu cartão está no computador", "A prévia funciona sem internet. Para enviar um link que outras pessoas possam abrir, publique o site ou preencha publicBaseUrl em assets/config.js com o endereço da sua hospedagem.", "");
        return;
      }
      try {
        if (!navigator.clipboard?.writeText) throw new Error("clipboard unavailable");
        await navigator.clipboard.writeText(cardUrl);
        announce("Link copiado!");
      } catch (_) {
        showDialog("Copie o link do cartão", "Selecione e copie o endereço abaixo.", cardUrl);
      }
    });
  }
})();
