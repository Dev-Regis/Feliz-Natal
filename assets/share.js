/* Rotas de compartilhamento: o texto é idêntico no app e no navegador. */
(() => {
  "use strict";
  function whatsappLinks(message, device = {}) {
    const mobile = /Android|iPhone|iPad|iPod/i.test(device.userAgent || "") ||
      (device.platform === "MacIntel" && Number(device.maxTouchPoints) > 1);
    const text = encodeURIComponent(message);
    const appUrl = "whatsapp://send?text=" + text;
    const webUrl = "https://wa.me/?text=" + text;
    return {
      appUrl,
      webUrl,
      // Usa o toque no próprio link; não depende de pop-up ou window.open.
      primaryUrl: webUrl,
      target: mobile ? "_self" : "_top"
    };
  }
  window.CARTAO_SHARING = Object.freeze({whatsappLinks});
})();
