/* MY PROGRESS : couche « téléphone » (menu du bas, ajout rapide, bouton Retour d'Android).
   Tout est dans ce fichier + css/phone.css. Sur grand écran, rien ne change. */
(function () {
  "use strict";
  const MP = window.MP, esc = MP.esc;
  const DEFAULT_FAVS = ["home", "agenda", "sport"];
  const LOCAL = {
    dots: '<circle cx="5" cy="12" r="1.9" fill="currentColor"/><circle cx="12" cy="12" r="1.9" fill="currentColor"/><circle cx="19" cy="12" r="1.9" fill="currentColor"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'
  };
  const ico = (n, sz) => LOCAL[n] ? '<svg class="ico" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + LOCAL[n] + "</svg>" : MP.icon(n, sz);

  /* ---------- Raccourcis du menu du bas ---------- */
  function favs() {
    const f = MP.db && MP.db.settings && MP.db.settings.navFav;
    const ok = Array.isArray(f) ? f.filter((id, i) => MP.pages[id] && id !== "settings" && f.indexOf(id) === i) : [];
    return ok.length === 3 ? ok : DEFAULT_FAVS.filter((id) => MP.pages[id]);
  }

  function tab(id) {
    const p = MP.pages[id]; if (!p) return "";
    return '<a class="tb" href="#/' + id + '" data-page="' + id + '" style="--nc:var(--c-' + (p.color || "agenda") + ')"><span class="tb-ico">' + MP.icon(p.icon, 22) + '</span><span class="tb-label">' + esc(p.label) + "</span></a>";
  }

  function bar() {
    let el = document.getElementById("tabbar");
    if (!el) {
      el = document.createElement("nav"); el.id = "tabbar"; el.setAttribute("aria-label", "Menu principal");
      document.body.appendChild(el);
    }
    const f = favs();
    el.innerHTML = tab(f[0]) + tab(f[1]) +
      '<button type="button" class="tb-add" data-act="phone-add" aria-label="Ajouter vite">' + MP.icon("plus", 28) + "</button>" +
      tab(f[2]) +
      '<button type="button" class="tb" data-act="phone-more" data-page="__more" aria-label="Toutes les pages"><span class="tb-ico">' + ico("dots", 22) + '</span><span class="tb-label">Plus</span></button>';
    const cur = MP.page || "home", inBar = f.indexOf(cur) >= 0;
    el.querySelectorAll(".tb").forEach((a) => {
      const on = a.dataset.page === cur || (a.dataset.page === "__more" && !inBar);
      a.classList.toggle("active", on);
      if (a.dataset.page === "__more" && !inBar) { const p = MP.pages[cur]; if (p) a.style.setProperty("--nc", "var(--c-" + (p.color || "agenda") + ")"); }
      if (a.tagName === "A") { if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }
    });
  }

  /* ---------- Feuilles « Plus » et « Ajouter » ---------- */
  MP.act("phone-more", () => {
    const cur = MP.page || "home";
    const items = MP.nav.map((p) => '<a class="sheet-item' + (p.id === cur ? " active" : "") + '" href="#/' + p.id + '" data-modal-close style="--nc:var(--c-' + (p.color || "agenda") + ')"><span class="si-ico">' + MP.icon(p.icon, 26) + "</span><b>" + esc(p.label) + "</b></a>").join("");
    MP.modal.open({ title: "Toutes les pages", cls: "sheet", html: '<div class="sheet-grid">' + items + "</div>", noFocus: true });
  });

  const QUICK = [
    { act: "fin-add", data: ' data-type="expense"', icon: "wallet", label: "Dépense", page: "finance" },
    { act: "fin-add", data: ' data-type="income"', icon: "plus", label: "Revenu", page: "finance" },
    { act: "task-add", data: "", icon: "check", label: "Tâche", page: "tasks" },
    { act: "agenda-add-event", data: "", icon: "calendar", label: "Événement", page: "agenda" },
    { act: "agenda-add-block", data: "", icon: "clock", label: "Bloc agenda", page: "agenda" },
    { act: "sport-free", data: "", icon: "dumbbell", label: "Séance libre", page: "sport" },
    { act: "hyg-add", data: "", icon: "sparkle", label: "Habitude", page: "hygiene" },
    { act: "search-open", data: "", icon: "search", label: "Chercher", page: "home" }
  ];
  MP.act("phone-add", () => {
    const items = QUICK.filter((q) => MP.actions[q.act]).map((q) => '<button type="button" class="sheet-item" data-act="' + q.act + '"' + q.data + ' data-modal-close style="--nc:var(--c-' + (MP.pages[q.page] ? MP.pages[q.page].color || "agenda" : "agenda") + ')"><span class="si-ico">' + ico(q.icon, 26) + "</span><b>" + esc(q.label) + "</b></button>").join("");
    MP.modal.open({ title: "Ajouter vite", cls: "sheet", html: '<div class="sheet-grid">' + items + "</div>", noFocus: true });
  });

  /* ---------- Bouton Retour d'Android : ferme la fenêtre ouverte au lieu de quitter la page ---------- */
  const touchy = () => window.matchMedia("(pointer: coarse), (max-width: 860px)").matches;
  const open0 = MP.modal.open, close0 = MP.modal.close;
  const onSentinel = () => { try { return !!(history.state && history.state.mpm); } catch (e) { return false; } };
  MP.modal.open = function (o) {
    const first = !MP.modal.top();
    const rec = open0.call(MP.modal, o); rec.sticky = !!(o && o.sticky);
    if (first && touchy() && !onSentinel()) { try { history.pushState({ mpm: 1 }, ""); } catch (e) { /* ignoré */ } }
    return rec;
  };
  /* Fermeture « normale » (✕, Enregistrer…) : on retire le jalon d'historique si rien d'autre ne s'est passé entre-temps. */
  MP.modal.close = function (rec) {
    close0.call(MP.modal, rec);
    const href = location.href;
    setTimeout(() => { if (!MP.modal.top() && onSentinel() && location.href === href) { try { history.back(); } catch (e) { /* ignoré */ } } }, 80);
  };
  window.addEventListener("popstate", () => {
    const top = MP.modal.top();
    if (top) {
      if (top.sticky) { try { history.pushState({ mpm: 1 }, ""); } catch (e) { /* ignoré */ } return; }
      close0.call(MP.modal, top);
      if (MP.modal.top()) { try { history.pushState({ mpm: 1 }, ""); } catch (e) { /* ignoré */ } }
    } else if (onSentinel() && touchy()) {
      /* entrée « jalon » restée en historique : on la saute pour ne pas demander deux fois Retour */
      try { history.back(); } catch (e) { /* ignoré */ }
    }
  });

  /* ---------- Tâches : menu « ⋯ » (6 petits boutons sans texte → une feuille avec des libellés) ---------- */
  MP.act("phone-row-menu", (_d, el) => {
    const row = el.closest(".task-row"); if (!row) return;
    const btns = Array.prototype.slice.call(row.querySelectorAll(".task-actions [data-act]"));
    if (!btns.length) return;
    const items = btns.map((b) => {
      const label = b.getAttribute("title") || b.getAttribute("aria-label") || "Action";
      const data = Object.keys(b.dataset).filter((k) => k !== "act").map((k) => " data-" + k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase()) + '="' + esc(b.dataset[k]) + '"').join("");
      const svg = b.querySelector("svg");
      return '<button type="button" class="sheet-item" data-act="' + esc(b.dataset.act) + '"' + data + ' data-modal-close style="--nc:var(--c-tasks)"><span class="si-ico">' + (svg ? svg.outerHTML.replace(/width="\d+"/, 'width="26"').replace(/height="\d+"/, 'height="26"') : "") + "</span><b>" + esc(label) + "</b></button>";
    }).join("");
    const t = row.querySelector(".task-main .item-title");
    MP.modal.open({ title: t ? t.textContent.trim().slice(0, 60) : "Actions de la tâche", cls: "sheet", html: '<div class="sheet-grid">' + items + "</div>", noFocus: true });
  });
  function rowMenus(main) {
    if (!main) return;
    main.querySelectorAll(".task-row > .row").forEach((r) => {
      if (r.querySelector(".row-more") || !r.querySelector(".task-actions [data-act]")) return;
      const b = document.createElement("button"); b.type = "button"; b.className = "row-more"; b.setAttribute("data-act", "phone-row-menu"); b.setAttribute("aria-label", "Plus d'actions"); b.innerHTML = ico("dots", 20);
      r.appendChild(b);
    });
  }

  /* ---------- Formulaires : les listes de suggestions (catégories…) deviennent des puces à toucher, comme dans Monefy ---------- */
  function usage() {
    const m = {};
    try { (MP.db.transactions || []).forEach((t) => { if (t && t.category) m[t.category] = (m[t.category] || 0) + 1; }); } catch (e) { /* ignoré */ }
    return m;
  }
  function enhanceChips(root) {
    if (!root || !root.querySelectorAll || !touchy()) return;
    root.querySelectorAll("input[list]").forEach((inp) => {
      if (inp.dataset.chips) return;
      const dl = document.getElementById(inp.getAttribute("list")); if (!dl) return;
      let opts = Array.prototype.map.call(dl.querySelectorAll("option"), (o) => o.value || o.textContent).filter(Boolean);
      if (!opts.length) return;
      inp.dataset.chips = "1";
      const u = usage();
      opts = opts.map((v, i) => ({ v, i })).sort((a, b) => (u[b.v] || 0) - (u[a.v] || 0) || a.i - b.i).map((o) => o.v);
      const wrap = document.createElement("div"); wrap.className = "cat-chips"; wrap.setAttribute("role", "group"); wrap.setAttribute("aria-label", "Suggestions");
      const sync = () => wrap.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === inp.value.trim()));
      opts.forEach((v) => { const b = document.createElement("button"); b.type = "button"; b.dataset.v = v; b.textContent = v; wrap.appendChild(b); });
      wrap.addEventListener("click", (e) => {
        const b = e.target.closest("button"); if (!b) return;
        e.preventDefault(); inp.value = b.dataset.v;
        inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new Event("change", { bubbles: true }));
        sync();
      });
      inp.addEventListener("input", sync);
      inp.parentNode.insertBefore(wrap, inp.nextSibling); sync();
    });
  }
  try {
    new MutationObserver((muts) => {
      muts.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1 && (n.classList.contains("overlay") || n.querySelector && n.querySelector("input[list]"))) enhanceChips(n); }));
    }).observe(document.body, { childList: true });
  } catch (e) { /* ignoré */ }

  /* ---------- Retour tactile léger (vibration courte) : seulement sur téléphone, désactivable dans Réglages ---------- */
  document.addEventListener("click", (e) => {
    try {
      if (!touchy() || !navigator.vibrate) return;
      if (MP.db && MP.db.settings && MP.db.settings.haptics === false) return;
      if (e.target.closest && e.target.closest(".check, .tb, .tb-add, .sheet-item, .cat-chips button, [data-act=run-validate]")) navigator.vibrate(12);
    } catch (err) { /* ignoré */ }
  }, true);

  /* ---------- Mise à jour à chaque affichage de page ---------- */
  const prev = MP.onRender;
  MP.onRender = function (p, main) {
    if (prev) prev(p, main);
    try { bar(); rowMenus(main); } catch (e) { console.error(e); }
  };
  document.addEventListener("DOMContentLoaded", () => { try { if (MP.page) bar(); } catch (e) { /* ignoré */ } });

  MP.phone = { favs, bar };
})();
