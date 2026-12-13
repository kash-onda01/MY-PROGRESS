/* MY PROGRESS – noyau : données, stockage, migrations, utilitaires, fenêtres, navigation. */
(function () {
  "use strict";
  const MP = (window.MP = { VERSION: "1.9.0", SCHEMA: 1, KEY: "MY_PROGRESS_DATA", pages: {}, actions: {}, nav: [], ready: false });

  /* ---------- Utilitaires ---------- */
  MP.$ = (s, r) => (r || document).querySelector(s);
  MP.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  MP.esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  MP.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  MP.clone = (o) => JSON.parse(JSON.stringify(o));
  MP.num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  MP.sum = (arr, f) => arr.reduce((a, x) => a + (f ? f(x) : x), 0);

  const pad = (n) => String(n).padStart(2, "0");
  const D = (MP.d = {
    iso(d) { d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); },
    parse(s) { const p = String(s).split("-").map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1); },
    today() { return D.iso(new Date()); },
    add(s, n) { const d = D.parse(s); d.setDate(d.getDate() + n); return D.iso(d); },
    weekday(s) { return (D.parse(s).getDay() + 6) % 7; },
    startOfWeek(s) { return D.add(s, -D.weekday(s)); },
    diff(a, b) { const x = D.parse(a), y = D.parse(b); return Math.round((Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) - Date.UTC(y.getFullYear(), y.getMonth(), y.getDate())) / 864e5); },
    fmt(s, o) { return D.parse(s).toLocaleDateString("fr-FR", o || { weekday: "long", day: "numeric", month: "long" }); },
    short(s) { return D.parse(s).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }); },
    long(s) { return D.parse(s).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }); },
    month(s) { return s.slice(0, 7); },
    monthLabel(m) { return D.parse(m + "-01").toLocaleDateString("fr-FR", { month: "short", year: "2-digit" }); },
    nowHM() { const n = new Date(); return pad(n.getHours()) + ":" + pad(n.getMinutes()); },
    toMin(t) { if (!t) return null; const p = String(t).split(":"); return Number(p[0]) * 60 + Number(p[1] || 0); },
    fromMin(m) { m = Math.max(0, Math.min(1439, Math.round(m))); return pad(Math.floor(m / 60)) + ":" + pad(m % 60); },
    daysAgo(n) { return D.add(D.today(), -n); },
    DAYS: ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"],
    SHORT: ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]
  });
  MP.overlap = (a1, a2, b1, b2) => a1 < b2 && b1 < a2;
  MP.money = (n) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(MP.num(n))) + " FCFA";
  MP.pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);
  MP.plural = (n, one, many) => n + " " + (n > 1 ? many || one + "s" : one);

  /* ---------- Icônes ---------- */
  const ICONS = {
    home: '<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zM4 19a2 2 0 0 1 2-2h13"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v3M3 7v11a2 2 0 0 0 2 2h15V8H5a2 2 0 0 1-2-1zM16 14h2"/>',
    sparkle: '<path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4zM18 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    alert: '<path d="M12 4l9 16H3zM12 10v4M12 17v.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'
  };
  MP.icon = (n, s) => '<svg class="ico" width="' + (s || 20) + '" height="' + (s || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || "") + "</svg>";

  /* ---------- Couleurs de modules ---------- */
  MP.DEFAULT_COLORS = { agenda: "#a18eff", sport: "#4fd1a1", study: "#69a8ff", finance: "#eac46b", hygiene: "#ed91bd", tasks: "#54d0c8", home: "#ff9a5c", rewards: "#d46bff", stats: "#a3e45c", history: "#ff7a85", journal: "#9a8cff", settings: "#9db6d6" };
  MP.hexAlpha = (hex, a) => {
    const h = String(hex || "#888888").replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16) || 0;
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  };
  MP.color = (k) => (MP.db && MP.db.settings.colors[k]) || MP.DEFAULT_COLORS[k] || "#888";
  MP.applyTheme = () => {
    const r = document.documentElement.style;
    Object.keys(MP.DEFAULT_COLORS).forEach((k) => {
      const c = MP.color(k);
      r.setProperty("--c-" + k, c);
      r.setProperty("--c-" + k + "-soft", MP.hexAlpha(c, 0.14));
    });
  };

  /* ---------- Stockage ---------- */
  const mem = {};
  MP.persistent = true;
  MP.store = {
    get(k) { try { const v = localStorage.getItem(k); return v; } catch (e) { MP.persistent = false; return mem[k] == null ? null : mem[k]; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { MP.persistent = false; mem[k] = v; return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignoré */ } delete mem[k]; }
  };

  MP.defaults = () => ({
    meta: { app: "MY PROGRESS", schema: MP.SCHEMA, appVersion: MP.VERSION, createdAt: new Date().toISOString(), updatedAt: null, lastExport: null },
    settings: { userName: "", colors: Object.assign({}, MP.DEFAULT_COLORS), gridStart: 6, gridEnd: 22, sportStart: "17:00", sportDuration: 60, programStart: null, restSeconds: 60, cartoon: true, sportTimes: {}, fx: true, ringStudyMin: 30, theme: "auto", backupReminder: true, weeklyHours: {}, busyDay: "" },
    blocks: [], events: [], extras: [], occ: {},
    tasks: [],
    habits: [], habitLog: {},
    subjects: [], studyLog: [],
    accounts: { cash: 0, virtual: 0, savings: 0 }, transactions: [], goals: [],
    workouts: [],
    sport: { weekPlan: {}, draft: null, profiles: {}, subs: {} },
    game: { freezes: {}, medals: {}, claimed: {}, bonus: [], stickers: [], perfect: {}, reviews: {}, seen: null, petName: "Mipi" },
    journal: {}, focus: [], cards: [], envelopes: [], recurring: [], templates: [], nospend: null
  });

  /* Migrations : chaque entrée passe les données de la version N à N+1. */
  MP.migrations = { /* 1: (d) => d  – exemple pour les futures versions */ };

  MP.normalize = (raw) => {
    const base = MP.defaults();
    const d = Object.assign({}, base, raw || {});
    d.meta = Object.assign({}, base.meta, d.meta || {});
    d.settings = Object.assign({}, base.settings, d.settings || {});
    d.settings.colors = Object.assign({}, base.settings.colors, (d.settings && d.settings.colors) || {});
    d.accounts = Object.assign({}, base.accounts, d.accounts || {});
    ["blocks", "events", "extras", "tasks", "habits", "subjects", "studyLog", "transactions", "goals", "workouts", "focus", "cards", "envelopes", "recurring", "templates"].forEach((k) => { if (!Array.isArray(d[k])) d[k] = []; });
    if (["cartoon", "medieval", "plain"].indexOf(d.settings.skin) < 0) d.settings.skin = d.settings.cartoon === false ? "plain" : "cartoon";
    d.settings.cartoon = d.settings.skin === "cartoon";
    d.workouts = d.workouts.filter((w) => w && typeof w === "object" && typeof w.date === "string");
    d.workouts.forEach((w) => { if (!Array.isArray(w.exercises)) w.exercises = []; w.exercises = w.exercises.filter((e) => e && typeof e === "object"); w.exercises.forEach((e) => { if (!Array.isArray(e.sets)) e.sets = []; }); if (w.id == null) w.id = MP.uid(); });
    ["occ", "habitLog", "journal"].forEach((k) => { if (!d[k] || typeof d[k] !== "object" || Array.isArray(d[k])) d[k] = {}; });
    d.game = Object.assign({}, base.game, (d.game && typeof d.game === "object" && !Array.isArray(d.game)) ? d.game : {});
    ["freezes", "medals", "claimed", "perfect", "reviews"].forEach((k) => { if (!d.game[k] || typeof d.game[k] !== "object" || Array.isArray(d.game[k])) d.game[k] = {}; });
    ["bonus", "stickers"].forEach((k) => { if (!Array.isArray(d.game[k])) d.game[k] = []; });
    if (!d.settings.weeklyHours || typeof d.settings.weeklyHours !== "object") d.settings.weeklyHours = {};
    if (d.nospend && typeof d.nospend !== "object") d.nospend = null;
    d.sport = Object.assign({}, base.sport, (d.sport && typeof d.sport === "object" && !Array.isArray(d.sport)) ? d.sport : {});
    if (!d.sport.weekPlan || typeof d.sport.weekPlan !== "object" || Array.isArray(d.sport.weekPlan)) d.sport.weekPlan = {};
    if (!d.sport.profiles || typeof d.sport.profiles !== "object" || Array.isArray(d.sport.profiles)) d.sport.profiles = {};
    if (!d.sport.subs || typeof d.sport.subs !== "object" || Array.isArray(d.sport.subs)) d.sport.subs = {};
    return d;
  };

  MP.migrate = (raw) => {
    let schema = (raw && raw.meta && raw.meta.schema) || 1;
    if (schema > MP.SCHEMA) throw new Error("Ces données viennent d'une version plus récente de MY PROGRESS (schéma " + schema + ").");
    if (schema < MP.SCHEMA) MP.store.set(MP.KEY + "_BACKUP_SCHEMA_" + schema, JSON.stringify(raw));
    while (schema < MP.SCHEMA) { const f = MP.migrations[schema]; if (f) raw = f(raw) || raw; schema++; raw.meta = Object.assign({}, raw.meta, { schema }); }
    const d = MP.normalize(raw);
    d.meta.schema = MP.SCHEMA;
    d.meta.appVersion = MP.VERSION;
    return d;
  };

  MP.load = () => {
    const txt = MP.store.get(MP.KEY);
    if (!txt) { MP.db = MP.defaults(); return { fresh: true }; }
    try {
      MP.db = MP.migrate(JSON.parse(txt));
      return { fresh: false };
    } catch (e) {
      MP.store.set(MP.KEY + "_CORRUPT_" + Date.now(), txt);
      MP.db = MP.defaults();
      return { fresh: true, error: e.message || String(e) };
    }
  };

  MP.rev = 0;
  MP.save = () => {
    MP.rev++;
    MP.db.meta.updatedAt = new Date().toISOString();
    const ok = MP.store.set(MP.KEY, JSON.stringify(MP.db));
    if (!ok) MP.toast("Enregistrement local impossible : exporte une sauvegarde depuis Paramètres.", "error");
    return ok;
  };

  MP.exportData = () => JSON.stringify({ app: "MY PROGRESS", format: 1, exportedAt: new Date().toISOString(), data: MP.db }, null, 2);
  MP.parseImport = (text) => {
    const o = JSON.parse(text);
    const data = o && o.app === "MY PROGRESS" && o.data ? o.data : o;
    if (!data || typeof data !== "object" || !Array.isArray(data.tasks) && !data.meta) throw new Error("Ce fichier n'est pas une sauvegarde MY PROGRESS.");
    return MP.migrate(data);
  };

  /* ---------- Toasts ---------- */
  MP.toast = (msg, kind) => {
    const t = MP.$("#toast"); if (!t) return;
    t.textContent = msg; t.className = "toast show " + (kind || "");
    clearTimeout(MP._tt); MP._tt = setTimeout(() => (t.className = "toast"), kind === "error" || kind === "long" ? 5000 : 2400);
  };

  /* ---------- Fenêtres modales et formulaires ---------- */
  const stack = [];
  MP.modal = {
    open(o) {
      const ov = document.createElement("div");
      ov.className = "overlay";
      const id = "m" + MP.uid();
      ov.innerHTML = '<div class="modal ' + (o.cls || "") + '" role="dialog" aria-modal="true" aria-labelledby="' + id + '"><div class="modal-head"><h2 id="' + id + '">' + MP.esc(o.title || "") + '</h2><button type="button" class="icon-btn" data-modal-close aria-label="Fermer">' + MP.icon("x", 18) + '</button></div><div class="modal-body">' + (o.html || "") + "</div></div>";
      const rec = { el: ov, prev: document.activeElement, onClose: o.onClose };
      stack.push(rec);
      document.body.appendChild(ov);
      document.body.classList.add("has-modal");
      ov.addEventListener("mousedown", (e) => { if (e.target === ov && !o.sticky) MP.modal.close(rec); });
      ov.addEventListener("click", (e) => { if (e.target.closest("[data-modal-close]")) MP.modal.close(rec); });
      const f = ov.querySelector("input:not([type=hidden]),select,textarea,button.primary");
      if (f && !o.noFocus) setTimeout(() => { try { f.focus(); } catch (e) { /* ignoré */ } }, 30);
      if (o.onOpen) o.onOpen(ov, rec);
      return rec;
    },
    close(rec) {
      rec = rec || stack[stack.length - 1]; if (!rec) return;
      const i = stack.indexOf(rec); if (i < 0) return;
      stack.splice(i, 1); rec.el.remove();
      if (!stack.length) document.body.classList.remove("has-modal");
      if (rec.onClose) rec.onClose();
      try { if (rec.prev && document.contains(rec.prev)) rec.prev.focus(); } catch (e) { /* ignoré */ }
    },
    closeAll() { while (stack.length) MP.modal.close(); },
    top() { return stack[stack.length - 1]; }
  };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && stack.length && !stack[stack.length - 1].sticky) MP.modal.close(); });

  function fieldHTML(f, uid) {
    const id = uid + "_" + f.name, v = f.value == null ? "" : f.value;
    let ctl;
    if (f.type === "select") {
      const opts = (f.options || []).map((o) => (typeof o === "object" ? o : { value: o, label: o }));
      ctl = '<select id="' + id + '" name="' + f.name + '">' + opts.map((o) => '<option value="' + MP.esc(o.value) + '"' + (String(o.value) === String(v) ? " selected" : "") + ">" + MP.esc(o.label) + "</option>").join("") + "</select>";
    } else if (f.type === "textarea") {
      ctl = '<textarea id="' + id + '" name="' + f.name + '" rows="' + (f.rows || 3) + '" placeholder="' + MP.esc(f.placeholder || "") + '">' + MP.esc(v) + "</textarea>";
    } else if (f.type === "checkbox") {
      return '<div class="field field-check" data-field="' + f.name + '"><label><input type="checkbox" name="' + f.name + '"' + (v ? " checked" : "") + "> " + MP.esc(f.label) + "</label>" + (f.hint ? '<small class="hint">' + MP.esc(f.hint) + "</small>" : "") + "</div>";
    } else if (f.type === "note") {
      return '<div class="field" data-field="' + f.name + '"><p class="note">' + (f.html || "") + "</p></div>";
    } else {
      const t = f.type || "text";
      const list = f.list ? ' list="' + id + '_l"' : "";
      ctl = '<input id="' + id + '" name="' + f.name + '" type="' + t + '" value="' + MP.esc(v) + '" placeholder="' + MP.esc(f.placeholder || "") + '"' + list + (f.min != null ? ' min="' + f.min + '"' : "") + (f.max != null ? ' max="' + f.max + '"' : "") + (f.step != null ? ' step="' + f.step + '"' : "") + (f.maxlength ? ' maxlength="' + f.maxlength + '"' : "") + (t === "number" ? ' inputmode="decimal"' : "") + (t === "color" ? ' class="color-input"' : "") + ">" + (f.list ? '<datalist id="' + id + '_l">' + f.list.map((x) => '<option value="' + MP.esc(x) + '">').join("") + "</datalist>" : "");
    }
    return '<div class="field" data-field="' + f.name + '"><label for="' + id + '">' + MP.esc(f.label) + (f.required ? ' <span class="req">*</span>' : "") + "</label>" + ctl + (f.hint ? '<small class="hint">' + MP.esc(f.hint) + "</small>" : "") + "</div>";
  }

  /* Formulaire générique. onSubmit(valeurs) peut renvoyer une chaîne (erreur à afficher) ou false (rester ouvert). */
  MP.form = (o) => {
    const uid = "f" + MP.uid();
    const fields = o.fields || [];
    const extra = (o.extra || []).map((b, i) => '<button type="button" class="' + (b.cls || "secondary") + '" data-extra="' + i + '">' + MP.esc(b.label) + "</button>").join("");
    const html = '<form novalidate>' + (o.intro ? '<p class="muted small">' + o.intro + "</p>" : "") + '<div class="form-grid">' + fields.map((f) => fieldHTML(f, uid)).join("") + '</div><p class="form-error" role="alert" hidden></p><div class="actions">' + extra + '<span class="spacer"></span><button type="button" class="secondary" data-modal-close>' + MP.esc(o.cancel || "Annuler") + '</button><button type="submit" class="primary">' + MP.esc(o.submit || "Enregistrer") + "</button></div></form>";
    const rec = MP.modal.open({ title: o.title, html, cls: o.cls, onOpen(ov) {
      const form = ov.querySelector("form"), err = ov.querySelector(".form-error");
      const read = () => {
        const v = {};
        fields.forEach((f) => {
          if (f.type === "note") return;
          const el = form.elements[f.name]; if (!el) return;
          const wrap = form.querySelector('[data-field="' + f.name + '"]');
          if (wrap && wrap.hidden) { v[f.name] = null; return; }
          if (f.type === "checkbox") v[f.name] = el.checked;
          else if (f.type === "number") v[f.name] = el.value === "" ? null : Number(String(el.value).replace(",", "."));
          else v[f.name] = typeof el.value === "string" ? el.value.trim() : el.value;
        });
        return v;
      };
      const vis = () => {
        const v = read2();
        fields.forEach((f) => { if (f.visibleIf) { const w = form.querySelector('[data-field="' + f.name + '"]'); if (w) w.hidden = !f.visibleIf(v); } });
      };
      const read2 = () => { const v = {}; fields.forEach((f) => { if (f.type === "note") return; const el = form.elements[f.name]; if (el) v[f.name] = f.type === "checkbox" ? el.checked : el.value; }); return v; };
      vis();
      form.addEventListener("input", vis); form.addEventListener("change", () => { vis(); if (o.onChange) o.onChange(read(), form); });
      (o.extra || []).forEach((b, i) => form.querySelector('[data-extra="' + i + '"]').addEventListener("click", () => b.onClick(read(), rec)));
      form.addEventListener("submit", (e) => {
        e.preventDefault(); err.hidden = true;
        const v = read();
        for (const f of fields) {
          const w = form.querySelector('[data-field="' + f.name + '"]');
          if (f.required && !(w && w.hidden) && (v[f.name] == null || v[f.name] === "")) { err.textContent = "Renseigne le champ « " + f.label + " »."; err.hidden = false; const el = form.elements[f.name]; if (el) el.focus(); return; }
          if (f.type === "number" && v[f.name] != null && (!Number.isFinite(v[f.name]) )) { err.textContent = "« " + f.label + " » doit être un nombre."; err.hidden = false; return; }
          if (f.type === "number" && v[f.name] != null && f.min != null && v[f.name] < f.min) { err.textContent = "« " + f.label + " » doit être au moins " + f.min + "."; err.hidden = false; return; }
          if (f.type === "number" && v[f.name] != null && f.max != null && v[f.name] > f.max) { err.textContent = "« " + f.label + " » doit être au plus " + f.max + "."; err.hidden = false; return; }
        }
        const r = o.onSubmit ? o.onSubmit(v) : null;
        if (typeof r === "string") { err.textContent = r; err.hidden = false; return; }
        if (r === false) return;
        MP.modal.close(rec);
      });
    } });
    return rec;
  };

  MP.confirm = (o) => new Promise((res) => {
    let done = false;
    const rec = MP.modal.open({ title: o.title || "Confirmation", cls: "modal-sm", sticky: false,
      html: '<p>' + (o.html || MP.esc(o.message || "")) + '</p><div class="actions"><span class="spacer"></span><button type="button" class="secondary" data-c="0">' + MP.esc(o.cancel || "Annuler") + '</button><button type="button" class="' + (o.danger ? "danger" : "primary") + '" data-c="1">' + MP.esc(o.confirm || "Confirmer") + "</button></div>",
      onClose() { if (!done) { done = true; res(false); } },
      onOpen(ov) { ov.querySelectorAll("[data-c]").forEach((b) => b.addEventListener("click", () => { done = true; res(b.dataset.c === "1"); MP.modal.close(rec); })); }
    });
  });

  /* ---------- Actions déléguées, navigation et rendu ---------- */
  MP.act = (name, fn) => { MP.actions[name] = fn; };
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]"); if (!el || el.disabled) return;
    const fn = MP.actions[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el.dataset, el, e); }
  });
  document.addEventListener("change", (e) => { const el = e.target.closest("[data-change]"); if (el && MP.actions[el.dataset.change]) MP.actions[el.dataset.change](el.dataset, el, e); });
  document.addEventListener("input", (e) => { const el = e.target.closest("[data-input]"); if (el && MP.actions[el.dataset.input]) MP.actions[el.dataset.input](el.dataset, el, e); });

  MP.page = null;
  MP.registerPage = (p) => { MP.pages[p.id] = p; MP.nav.push(p); };

  MP.buildNav = () => {
    MP.nav.sort((a, b) => (a.order || 0) - (b.order || 0));
    MP.$("#nav").innerHTML = MP.nav.filter((p) => !p.bottom).map((p) => '<a href="#/' + p.id + '" class="nav-item" data-page="' + p.id + '" style="--nc:var(--c-' + (p.color || "agenda") + ')"><span class="nav-ico">' + MP.icon(p.icon, 20) + "</span><span class=\"nav-label\">" + MP.esc(p.label) + "</span></a>").join("");
    MP.$("#navBottom").innerHTML = MP.nav.filter((p) => p.bottom).map((p) => '<a href="#/' + p.id + '" class="nav-item" data-page="' + p.id + '" style="--nc:var(--c-' + (p.color || "agenda") + ')"><span class="nav-ico">' + MP.icon(p.icon, 20) + "</span><span class=\"nav-label\">" + MP.esc(p.label) + "</span></a>").join("");
  };

  MP.render = (keepScroll) => {
    const p = MP.pages[MP.page] || MP.pages.home; if (!p) return;
    const main = MP.$("#content"), y = keepScroll ? window.scrollY : 0;
    document.body.dataset.page = p.id;
    document.documentElement.style.setProperty("--page", "var(--c-" + (p.color || "agenda") + ")");
    document.documentElement.style.setProperty("--page-soft", "var(--c-" + (p.color || "agenda") + "-soft)");
    MP.$$(".nav-item").forEach((a) => a.classList.toggle("active", a.dataset.page === p.id));
    MP.$("#pageTitle").textContent = typeof p.title === "function" ? p.title() : p.title;
    MP.$("#pageSubtitle").textContent = typeof p.subtitle === "function" ? p.subtitle() : p.subtitle || "";
    MP.$("#dateLabel").textContent = D.fmt(D.today(), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    try { main.innerHTML = p.render(); } catch (err) { console.error(err); main.innerHTML = '<div class="card"><h2>Une erreur est survenue</h2><p class="muted">Impossible d\'afficher cette page : ' + MP.esc(err.message) + "</p></div>"; return; }
    if (p.after) { try { p.after(main); } catch (err) { console.error(err); } }
    if (MP.onRender) { try { MP.onRender(p, main); } catch (err) { console.error(err); } }
    if (keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
  };
  MP.refresh = () => MP.render(true);
  MP.go = (id) => { if (!MP.pages[id]) id = "home"; if (location.hash !== "#/" + id) location.hash = "#/" + id; else { MP.page = id; MP.render(); } };
  window.addEventListener("hashchange", () => { const id = (location.hash.match(/^#\/(\w+)/) || [])[1]; MP.page = MP.pages[id] ? id : "home"; MP.render(); });

  /* Réinitialisation / remplacement des données (utilisé par Paramètres). */
  MP.replaceData = (d) => { MP.db = d; MP.applyTheme(); MP.save(); MP.render(); };

  MP.start = () => {
    const r = MP.load();
    MP.applyTheme(); MP.buildNav();
    const id = (location.hash.match(/^#\/(\w+)/) || [])[1];
    MP.page = MP.pages[id] ? id : "home";
    MP.render();
    if (r.error) MP.toast("Données illisibles : une copie a été conservée et l'application a redémarré à vide.", "error");
    if (MP.persistent && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if (!MP.persistent) MP.$("#persistWarn").hidden = false;
    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener("controllerchange", () => { try { MP.toast("Nouvelle version installée : recharge la page (F5) pour la voir.", "long"); } catch (e) { /* sans effet */ } });
    MP.ready = true;
  };
})();
