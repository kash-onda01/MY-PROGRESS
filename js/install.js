/* MY PROGRESS : installation comme « vraie application » (PWA).
   Fonctionne seulement quand l'appli est ouverte depuis une adresse https:// (ou localhost). */
(function () {
  "use strict";
  const MP = window.MP, esc = MP.esc;
  let deferred = null;

  const standalone = () => {
    try { return window.matchMedia("(display-mode: standalone)").matches || window.matchMedia("(display-mode: fullscreen)").matches || window.navigator.standalone === true; } catch (e) { return false; }
  };
  const secure = () => location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1";
  const status = () => (standalone() ? "app" : deferred ? "ready" : secure() ? "manual" : "host");

  function calm() {
    const a = document.activeElement;
    return !MP.modal.top() && !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); deferred = e;
    try { if ((MP.page === "home" || MP.page === "settings") && calm()) MP.refresh(); } catch (er) { /* ignoré */ }
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    try { MP.toast("Application installée : cherche l'icône MY PROGRESS sur ton écran d'accueil.", "long"); if (calm()) MP.refresh(); } catch (e) { /* ignoré */ }
  });

  MP.act("pwa-install", async () => {
    if (!deferred) { MP.toast("Ouvre le menu du navigateur (⋮) puis « Installer l'application ».", "long"); return; }
    const d = deferred; deferred = null;
    try { d.prompt(); const r = await d.userChoice; if (r && r.outcome === "accepted") MP.toast("Installation en cours…"); } catch (e) { /* ignoré */ }
    MP.refresh();
  });
  MP.act("pwa-hide", () => { MP.db.settings.installHint = true; MP.save(); MP.refresh(); });

  function settingsCard() {
    const s = status(); let body;
    if (s === "app") body = '<p class="ok-line">✓ Tu utilises déjà MY PROGRESS comme application installée.</p>';
    else if (s === "ready") body = '<p class="muted small">Installe MY PROGRESS comme une vraie application : icône sur l\'écran d\'accueil, plein écran sans barre du navigateur, et fonctionne hors ligne.</p><div class="btn-row"><button class="primary" data-act="pwa-install">Installer l\'application</button></div>';
    else if (s === "manual") body = '<p class="muted small">Ton navigateur n\'a pas proposé l\'installation automatique. Ouvre son menu (⋮ sur Android) puis « Installer l\'application » ou « Ajouter à l\'écran d\'accueil ». Sur iPhone : Partager › Sur l\'écran d\'accueil.</p>';
    else body = '<p class="muted small">Pour installer MY PROGRESS comme une vraie application (icône, plein écran, hors ligne), il faut l\'ouvrir depuis une adresse <b>https://</b>, en la mettant une fois sur un hébergement gratuit. Le guide est dans LISEZ-MOI.txt, partie « Vraie application ». Tes données sont liées à l\'adresse d\'ouverture : exporte-les ici, puis importe-les là-bas.</p>';
    return '<div class="card"><div class="card-head"><h2>Application</h2></div>' + body + "</div>";
  }

  const st = MP.pages.settings;
  if (st && st.render) {
    const base = st.render, anchor = '<div class="card"><div class="card-head"><h2>Sauvegarde et restauration</h2>';
    st.render = function () { const html = base(); return html.indexOf(anchor) >= 0 ? html.replace(anchor, settingsCard() + anchor) : html; };
  }
  const hm = MP.pages.home;
  if (hm && hm.render) {
    const base = hm.render;
    hm.render = function () {
      const out = base();
      if (status() !== "ready" || MP.db.settings.installHint || !window.matchMedia("(max-width: 860px)").matches) return out;
      return '<div class="card mb install-news"><div class="row wrap"><div><span class="eyebrow">Astuce</span><h2>Installer l\'application</h2><p class="muted small">Une icône sur ton écran d\'accueil, plein écran, et ça marche hors ligne.</p></div><div class="btn-row"><button class="primary" data-act="pwa-install">Installer</button><button class="secondary" data-act="pwa-hide">Plus tard</button></div></div></div>' + out;
    };
  }
  MP.install = { status };
})();
