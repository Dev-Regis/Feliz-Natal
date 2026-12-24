(() => {
  "use strict";
  const KEY = "felizNatalVisitsV1";
  const VISITOR = "felizNatalVisitorV1";
  const GEO = "felizNatalGeoV1";

  function randomId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, n => n.toString(16).padStart(2, "0")).join("");
  }
  function readVisits() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch (_) { return []; }
  }
  try {
    let visitorId = localStorage.getItem(VISITOR);
    if (!visitorId) {
      visitorId = randomId();
      localStorage.setItem(VISITOR, visitorId);
    }
    const visits = readVisits();
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Não informado";
    let referrer = "Direto";
    try { if (document.referrer) referrer = new URL(document.referrer).hostname; } catch (_) {}
    const entryId = randomId();
    visits.push({
      id: entryId,
      visitorId,
      at: Date.now(),
      path: location.pathname, // Não salva o nome contido em ?n=.
      timezone,
      city: "",
      region: "",
      regionCode: "",
      country: "",
      device: /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ? "Celular" : "Computador",
      referrer
    });
    localStorage.setItem(KEY, JSON.stringify(visits));
    async function addApproximateCity() {
      try {
        let cached;
        try { cached = JSON.parse(localStorage.getItem(GEO) || "null"); } catch (_) {}
        let geo = cached?.at > Date.now() - 6 * 60 * 60 * 1000 ? cached.value : null;
        if (!geo) {
          // Consulta só cidade/estado; IP e nome do cartão não são salvos no projeto.
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 4000);
          let response;
          try {
            response = await fetch("https://ipwho.is/?fields=success,city,region,region_code,country_code&lang=pt-BR", {
              credentials: "omit", referrerPolicy: "no-referrer", signal: controller.signal
            });
          } finally { clearTimeout(timer); }
          if (!response.ok) return;
          const result = await response.json();
          if (result.success !== true) return;
          const clean = value => typeof value === "string" ? value.trim().slice(0, 80) : "";
          geo = { city: clean(result.city), region: clean(result.region), regionCode: clean(result.region_code), country: clean(result.country_code) };
          localStorage.setItem(GEO, JSON.stringify({ at: Date.now(), value: geo }));
        }
        const latest = readVisits(), item = latest.find(v => v.id === entryId);
        if (!item) return;
        Object.assign(item, geo);
        localStorage.setItem(KEY, JSON.stringify(latest));
      } catch (_) { /* A estimativa continua indisponível quando a consulta falha. */ }
    }
    addApproximateCity();
  } catch (error) {
    // Navegação privada, armazenamento cheio ou configuração do navegador podem impedir a gravação.
    console.warn("Visita local não registrada:", error);
  }
})();
