/* MY PROGRESS – synchronisation PC <-> téléphone (facultative).
   Les données passent par UN fichier JSON dans un Gist PRIVÉ du compte GitHub de l'utilisateur (jeton personnel, droit « gist » seulement).
   - fusion à trois voies (état local, état du compte, dernier état synchronisé) : rien n'est écrasé, les ajouts des deux appareils sont gardés ;
   - chiffrement facultatif (mot de passe, AES-GCM) : GitHub ne voit alors que du texte chiffré ;
   - le jeton et le mot de passe restent dans une clé locale à part : jamais dans les données, jamais dans les sauvegardes JSON ni dans le Gist ;
   - réglages propres à l'appareil (style, menu du bas, animations, thème) et séance en cours ne sont pas synchronisés. */
(function () {
  "use strict";
  const MP = window.MP, esc = MP.esc;
  const CFG_KEY = "MY_PROGRESS_SYNC", BASE_KEY = "MY_PROGRESS_SYNC_BASE", PRE_KEY = "MY_PROGRESS_SYNC_PRE";
  const FILE = "my-progress-sync.json", DESC = "MY PROGRESS - synchronisation (ne pas supprimer)";
  const API = "https://api.github.com";
  const DEVICE_SETTINGS = ["skin", "cartoon", "navFav", "haptics", "fx", "theme"];
  const MULTISET = ["game.bonus", "game.stickers"];
  const COLLECTIONS = ["tasks", "events", "extras", "blocks", "habits", "subjects", "studyLog", "transactions", "goals", "workouts", "focus", "cards", "envelopes", "recurring", "templates"];

  let busy = false, applying = false, timer = null, lastRunAt = 0, authToasted = false;
  let state = { kind: "idle" };

  /* ---------- Outils ---------- */
  const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
  function canon(v) {
    if (v === undefined) return "u";
    if (v === null || typeof v !== "object") return JSON.stringify(v);
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}";
  }
  const mkErr = (code, msg) => { const e = new Error(msg); e.code = code; return e; };
  const deviceName = () => (/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || "") ? "téléphone" : "ordinateur");

  function cfg() { try { const t = MP.store.get(CFG_KEY); const c = t ? JSON.parse(t) : {}; return c && typeof c === "object" ? c : {}; } catch (e) { return {}; } }
  function setCfg(c) { MP.store.set(CFG_KEY, JSON.stringify(c)); }
  function loadBase() { try { const t = MP.store.get(BASE_KEY); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
  function saveBase(s) { return MP.store.set(BASE_KEY, JSON.stringify(s)); }

  /* Ce qui est synchronisé : toutes les données sauf meta, séance en cours et réglages d'affichage propres à l'appareil. */
  function strip(db) {
    const o = JSON.parse(JSON.stringify(db));
    delete o.meta;
    if (o.sport) delete o.sport.draft;
    if (o.settings) DEVICE_SETTINGS.forEach((k) => { delete o.settings[k]; });
    return o;
  }

  /* Éléments « comptables » (pour les résumés et la protection contre les suppressions massives). */
  function records(o) {
    const m = {};
    COLLECTIONS.forEach((k) => (Array.isArray(o[k]) ? o[k] : []).forEach((x) => { m[k + ":" + (x && x.id != null ? x.id : canon(x))] = canon(x); }));
    ["journal", "habitLog"].forEach((k) => Object.keys(isObj(o[k]) ? o[k] : {}).forEach((d) => { m[k + ":" + d] = canon(o[k][d]); }));
    return m;
  }
  function diffRecs(a, b) { const ra = records(a), rb = records(b); let n = 0; new Set(Object.keys(ra).concat(Object.keys(rb))).forEach((k) => { if (ra[k] !== rb[k]) n++; }); return n; }
  function isEmptyDb(s) {
    return !Object.keys(records(s)).length && !(s.settings && (s.settings.userName || s.settings.programStart));
  }

  /* ---------- Fusion à trois voies ---------- */
  function arrKeys(arr, mode) {
    const cnt = {}, keys = [], map = {};
    arr.forEach((x) => { let k = mode === "i" ? "i:" + x.id : "c:" + canon(x); const n = (cnt[k] = (cnt[k] || 0) + 1); if (n > 1) k += "#" + n; keys.push(k); map[k] = x; });
    return { keys, map };
  }
  const allIds = (a) => a.every((x) => isObj(x) && (typeof x.id === "string" || typeof x.id === "number"));

  function mergeNode(l, r, b, path, ctx) {
    const cl = canon(l), cr = canon(r);
    if (cl === cr) return l;
    const cb = canon(b);
    if (cl === cb) return r;
    if (cr === cb) return l;
    /* modifié des deux côtés */
    if (l === undefined) return r;           /* supprimé ici, modifié ailleurs : on garde la version modifiée */
    if (r === undefined) return l;
    if (path === "sport.profiles.*" && isObj(l) && isObj(r)) {   /* profil du coach : on garde le plus récent / le plus expérimenté */
      const ld = String(l.lastDate || ""), rd = String(r.lastDate || "");
      if (ld !== rd) return ld > rd ? l : r;
      const ls = Number(l.sessions) || 0, rs = Number(r.sessions) || 0;
      if (ls !== rs) return ls > rs ? l : r;
      ctx.conflicts++; return ctx.preferLocal ? l : r;
    }
    if (isObj(l) && isObj(r)) {
      const bb = isObj(b) ? b : {}, out = {};
      Object.keys(l).concat(Object.keys(r).filter((k) => !(k in l))).forEach((k) => {
        const cp = path === "sport.profiles" ? "sport.profiles.*" : (path ? path + "." + k : k);
        const v = mergeNode(l[k], r[k], bb[k], cp, ctx);
        if (v !== undefined) out[k] = v;
      });
      return out;
    }
    if (Array.isArray(l) && Array.isArray(r)) {
      const ba = Array.isArray(b) ? b : [];
      const mode = MULTISET.indexOf(path) >= 0 ? "c" : (allIds(l) && allIds(r) && allIds(ba) ? "i" : null);
      if (mode) {
        const L = arrKeys(l, mode), R = arrKeys(r, mode), B = arrKeys(ba, mode), out = [];
        L.keys.concat(R.keys.filter((k) => !(k in L.map))).forEach((k) => {
          const inL = k in L.map, inR = k in R.map, inB = k in B.map;
          if (inL && inR) { const v = mergeNode(L.map[k], R.map[k], B.map[k], path + "[]", ctx); if (v !== undefined) out.push(v); }
          else if (inL) { if (!(inB && canon(L.map[k]) === canon(B.map[k]))) out.push(L.map[k]); }      /* supprimé à distance seulement si inchangé ici */
          else if (!(inB && canon(R.map[k]) === canon(B.map[k]))) out.push(R.map[k]);
        });
        return out;
      }
    }
    ctx.conflicts++;
    return ctx.preferLocal ? l : r;
  }

  /* ---------- Chiffrement facultatif (AES-GCM, clé dérivée du mot de passe par PBKDF2) ---------- */
  const hasCrypto = () => !!(window.crypto && window.crypto.subtle && window.TextEncoder);
  function b64(buf) { const u = new Uint8Array(buf); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
  function unb64(s) { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; }
  async function deriveKey(pass, salt) {
    const km = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 150000, hash: "SHA-256" }, km, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function encrypt(text, pass) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await deriveKey(pass, salt), new TextEncoder().encode(text));
    return { salt: b64(salt), iv: b64(iv), ct: b64(ct) };
  }
  async function decrypt(o, pass) {
    try {
      const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(o.iv) }, await deriveKey(pass, unb64(o.salt)), unb64(o.ct));
      return new TextDecoder().decode(pt);
    } catch (e) { throw mkErr("pass", "Mot de passe de chiffrement incorrect (il doit être identique sur tous tes appareils)."); }
  }
  async function wrap(s, c) {
    const p = { app: "MY PROGRESS", syncFormat: 1, schema: MP.SCHEMA, appVersion: MP.VERSION, updatedAt: (MP.db.meta && MP.db.meta.updatedAt) || new Date().toISOString(), pushedAt: new Date().toISOString(), device: deviceName() };
    if (c.pass) {
      if (!hasCrypto()) throw mkErr("crypto", "Le chiffrement n'est pas disponible sur ce navigateur : retire le mot de passe de chiffrement.");
      p.enc = true; Object.assign(p, await encrypt(JSON.stringify(s), c.pass));
    } else p.data = s;
    return p;
  }
  async function unwrap(p, c) {
    if (p.enc) {
      if (!c.pass) throw mkErr("pass", "Les données du compte sont chiffrées : saisis le mot de passe de chiffrement.");
      if (!hasCrypto()) throw mkErr("crypto", "Le chiffrement n'est pas disponible sur ce navigateur.");
      return JSON.parse(await decrypt(p, c.pass));
    }
    return p.data;
  }

  /* ---------- API GitHub (Gist) ---------- */
  async function gh(c, method, path, body) {
    let res;
    try {
      res = await fetch(API + path, { method, cache: "no-store", headers: Object.assign({ Accept: "application/vnd.github+json", Authorization: "Bearer " + c.token }, body ? { "Content-Type": "application/json" } : {}), body: body ? JSON.stringify(body) : undefined });
    } catch (e) { throw mkErr("net", "Impossible de joindre GitHub (pas de connexion internet ?)."); }
    if (!res.ok) {
      let m = ""; try { m = (await res.json()).message || ""; } catch (e) { /* ignoré */ }
      if (res.status === 401) throw mkErr("auth", "GitHub refuse ce jeton (incorrect, expiré ou supprimé). Crée-en un nouveau.");
      if (res.status === 403 || res.status === 429) throw mkErr("rate", /rate limit|abuse|secondary/i.test(m) || res.status === 429 ? "Trop de requêtes vers GitHub : réessaie dans quelques minutes." : "GitHub refuse l'accès" + (m ? " : " + m : "") + ". Vérifie que le jeton a le droit « gist ».");
      if (res.status === 404) throw mkErr("404", "Élément introuvable sur GitHub.");
      throw mkErr("http", "GitHub a répondu " + res.status + (m ? " : " + m : "") + ".");
    }
    const scopes = res.headers.get("x-oauth-scopes");
    const j = res.status === 204 ? null : await res.json();
    if (j && typeof j === "object" && !Array.isArray(j) && scopes != null) j._scopes = scopes;
    return j;
  }
  async function findGist(c) {
    if (c.gistId) { try { const g = await gh(c, "GET", "/gists/" + encodeURIComponent(c.gistId)); if (g && g.files && g.files[FILE]) return c.gistId; } catch (e) { if (e.code !== "404") throw e; } }
    for (let p = 1; p <= 5; p++) {
      const list = await gh(c, "GET", "/gists?per_page=100&page=" + p);
      if (!Array.isArray(list)) break;
      const g = list.find((x) => x && x.files && x.files[FILE]);
      if (g) return g.id;
      if (list.length < 100) break;
    }
    return null;
  }
  async function readRemote(c, id) {
    const g = await gh(c, "GET", "/gists/" + encodeURIComponent(id));
    const f = g && g.files && g.files[FILE];
    if (!f) return null;
    let text = f.content;
    if (f.truncated && f.raw_url) {
      let r; try { r = await fetch(f.raw_url, { cache: "no-store" }); } catch (e) { throw mkErr("net", "Impossible de joindre GitHub (pas de connexion internet ?)."); }
      if (!r.ok) throw mkErr("http", "Lecture du fichier de synchronisation impossible (" + r.status + ").");
      text = await r.text();
    }
    if (!text || !String(text).trim()) return null;
    let p; try { p = JSON.parse(text); } catch (e) { throw mkErr("format", "Le fichier de synchronisation sur GitHub est illisible."); }
    if (!p || p.app !== "MY PROGRESS") throw mkErr("format", "Le fichier de synchronisation sur GitHub n'a pas le bon format.");
    if ((p.schema || 1) > MP.SCHEMA) throw mkErr("schema", "Les données du compte viennent d'une version plus récente de MY PROGRESS : mets cette application à jour.");
    const data = await unwrap(p, c);
    if (!isObj(data)) throw mkErr("format", "Le fichier de synchronisation sur GitHub est vide ou abîmé.");
    const clean = strip(Object.assign({ meta: {} }, data));
    return { data: clean, updatedAt: p.updatedAt || null, device: p.device || "" };
  }
  async function writeRemote(c, id, payload) {
    const files = {}; files[FILE] = { content: JSON.stringify(payload) };
    if (!id) { const g = await gh(c, "POST", "/gists", { description: DESC, public: false, files }); return g.id; }
    await gh(c, "PATCH", "/gists/" + encodeURIComponent(id), { files });
    return id;
  }

  /* ---------- Application du résultat de la fusion ---------- */
  function canApplyNow(manual) {
    if (document.querySelector("#run")) return false;                                   /* séance guidée en cours */
    if (manual) return true;
    const a = document.activeElement;
    return !MP.modal.top() && !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
  }
  function backupPre(reason) { try { MP.store.set(PRE_KEY, JSON.stringify({ at: new Date().toISOString(), reason, data: MP.db })); } catch (e) { /* ignoré */ } }
  function applyMerged(M, remoteAt) {
    const old = MP.db, nd = JSON.parse(JSON.stringify(M));
    nd.meta = Object.assign({}, old.meta);
    nd.sport = Object.assign({}, nd.sport || {}, { draft: old.sport ? old.sport.draft || null : null });
    nd.settings = Object.assign({}, nd.settings || {});
    DEVICE_SETTINGS.forEach((k) => { if (old.settings && old.settings[k] !== undefined) nd.settings[k] = old.settings[k]; });
    const t0 = Date.parse(old.meta && old.meta.updatedAt || "") || 0, t1 = Date.parse(remoteAt || "") || 0;
    applying = true;
    try {
      MP.db = MP.normalize(nd); MP.applyTheme();
      MP.db.meta.updatedAt = (t1 > t0 ? new Date(t1) : new Date(t0 || Date.now())).toISOString();   /* date de la dernière modification réelle */
      MP.rev++; if (!MP.store.set(MP.KEY, JSON.stringify(MP.db))) MP.toast("Enregistrement local impossible : exporte une sauvegarde depuis Paramètres.", "error");
    } finally { applying = false; }
    try { MP.refresh(); } catch (e) { /* ignoré */ }
  }

  function askFirst(remote, L) {
    return new Promise((res) => {
      let done = false;
      const nL = Object.keys(records(L)).length, nR = Object.keys(records(remote.data)).length;
      const rec = MP.modal.open({ title: "Première synchronisation", cls: "modal-sm", sticky: true,
        html: '<p class="small">Cet appareil (<b>' + nL + '</b> éléments) et ton compte (<b>' + nR + '</b> éléments' + (remote.device ? ", dernier envoi depuis le " + esc(remote.device) : "") + ') contiennent déjà des données. Que veux-tu faire ?</p><div class="btn-col">' +
          '<button type="button" class="primary" data-sync-choice="merge">Fusionner les deux (recommandé)<br><small>Garde tout ce qui existe sur les deux côtés.</small></button>' +
          '<button type="button" class="secondary" data-sync-choice="remote">Prendre les données du compte<br><small>Remplace les données de cet appareil (une copie de sécurité est gardée).</small></button>' +
          '<button type="button" class="secondary" data-sync-choice="local">Envoyer les données de cet appareil<br><small>Remplace celles du compte.</small></button>' +
          '<button type="button" class="ghost" data-sync-choice="">Annuler</button></div>',
        onClose() { if (!done) { done = true; res(null); } },
        onOpen(ov) { ov.querySelectorAll("[data-sync-choice]").forEach((b) => b.addEventListener("click", () => { done = true; res(b.dataset.syncChoice || null); MP.modal.close(rec); })); } });
    });
  }

  /* ---------- Synchronisation ---------- */
  async function core(c, o) {
    let id = await findGist(c);
    if (!id) {
      const s = strip(MP.db);
      id = await writeRemote(c, null, await wrap(s, c));
      c.gistId = id; saveBase(s);
      return done(c, { received: 0, sent: Object.keys(records(s)).length, conflicts: 0, created: true });
    }
    c.gistId = id;
    const remote = o.overwrite ? null : await readRemote(c, id);
    const base = loadBase();
    let mode = "merge";
    if (o.overwrite || !remote) mode = "local";
    else if (!base && (!c.lastSync || c.confirmFirst)) {
      const L0 = strip(MP.db);
      if (isEmptyDb(remote.data)) mode = "local";
      else if (canon(L0) === canon(remote.data)) mode = "merge";
      else if (isEmptyDb(L0) && !c.confirmFirst) mode = "remote";
      else if (o.choice) mode = o.choice;
      else if (o.silent) return { ok: false, kind: "choice" };
      else { const ch = await askFirst(remote, L0); if (!ch) return { ok: false, kind: "cancelled" }; mode = ch; }
    }
    const tsL = () => Date.parse((MP.db.meta && MP.db.meta.updatedAt) || "") || 0, tsR = remote ? Date.parse(remote.updatedAt || "") || 0 : 0;
    const compute = () => {
      const L = strip(MP.db), ctx = { preferLocal: tsL() >= tsR, conflicts: 0 };
      const M = mode === "local" ? L : mode === "remote" ? remote.data : mergeNode(L, remote.data, base || undefined, "", ctx);
      return { L, M, ctx };
    };
    let cur = compute();
    let received = 0;
    if (canon(cur.M) !== canon(cur.L)) {
      if (!canApplyNow(!o.silent)) return { ok: false, kind: "deferred" };
      if (remote && mode === "merge" && base) {
        const rl = records(cur.L), rm = records(cur.M);
        const lost = Object.keys(rl).filter((k) => !(k in rm)).length, total = Object.keys(rl).length;
        if (lost >= 10 && lost > 0.4 * total) {
          if (o.silent) return { ok: false, kind: "suspect" };
          const yes = await MP.confirm({ title: "Beaucoup de suppressions", html: "Cette synchronisation supprimerait <b>" + lost + "</b> éléments sur " + total + ". C'est inhabituel. Une copie de sécurité de cet appareil est gardée. Continuer ?", confirm: "Continuer", danger: true });
          if (!yes) return { ok: false, kind: "cancelled" };
          cur = compute();
        }
      }
      received = diffRecs(cur.L, cur.M);
      backupPre("Avant synchronisation");
      applyMerged(cur.M, remote && remote.updatedAt);
    }
    const final = strip(MP.db);
    let sent = 0;
    if (!remote || canon(final) !== canon(remote.data)) {
      sent = remote ? diffRecs(remote.data, final) : Object.keys(records(final)).length;
      await writeRemote(c, id, await wrap(final, c));
    }
    saveBase(final);
    return done(c, { received, sent, conflicts: cur.ctx.conflicts, mode });
  }
  function done(c, r) {
    c.lastSync = new Date().toISOString(); c.lastResult = r; c.lastError = null; c.blocked = null; c.confirmFirst = false;
    return Object.assign({ ok: true, kind: "ok" }, r);
  }

  async function run(o) {
    o = o || {};
    const c = cfg();
    if (!c.token) return { ok: false, kind: "off" };
    if (busy) return { ok: false, kind: "busy" };
    if (o.silent && (c.auto === false || c.blocked)) return { ok: false, kind: "paused" };
    if (navigator.onLine === false) { setState({ kind: "offline" }); return { ok: false, kind: "offline" }; }
    busy = true; lastRunAt = Date.now(); setState({ kind: "busy" });
    let out;
    try { out = await core(c, o); setCfg(c); }
    catch (e) {
      const kind = e && e.code ? e.code : "error";
      c.lastError = { kind, msg: (e && e.message) || String(e), at: new Date().toISOString() };
      if (kind === "auth") c.blocked = "auth";
      setCfg(c);
      out = { ok: false, kind, msg: c.lastError.msg };
      if (kind === "auth" && !authToasted) { authToasted = true; MP.toast("Synchronisation : jeton GitHub refusé (voir Paramètres).", "error"); }
    } finally { busy = false; }
    setState(out.kind === "ok" ? { kind: "ok" } : out.kind === "cancelled" ? { kind: "idle" } : { kind: out.kind, msg: out.msg });
    if (out.kind === "deferred") schedule(30000);
    if (out.ok && (out.received || out.sent) && o.silent) { if (out.received) MP.toast("Synchronisé : " + out.received + " nouveauté" + (out.received > 1 ? "s" : "") + " reçue" + (out.received > 1 ? "s" : ""), "long"); }
    return out;
  }

  function schedule(ms) {
    const c = cfg(); if (!c.token || c.auto === false) return;
    clearTimeout(timer); timer = setTimeout(() => run({ silent: true }), ms == null ? 15000 : ms);
  }

  /* ---------- Interface (Paramètres) ---------- */
  function when(iso) { try { return new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } }
  function statusHTML(c) {
    const s = state;
    if (s.kind === "busy") return '<p class="small sync-status">Synchronisation en cours…</p>';
    const err = (m) => '<p class="small sync-status err" role="alert">' + esc(m) + "</p>";
    if (s.kind === "offline") return err("Hors ligne : la synchronisation reprendra quand internet reviendra.");
    if (s.kind === "choice") return err("Cet appareil et ton compte contiennent déjà des données différentes : touche « Synchroniser maintenant » pour choisir.");
    if (s.kind === "deferred") return err("En attente : termine ta séance ou ferme la fenêtre ouverte, la synchronisation reprendra ensuite.");
    if (s.kind === "suspect") return err("Synchronisation suspendue : elle supprimerait beaucoup d'éléments. Touche « Synchroniser maintenant » pour vérifier.");
    if (c.lastError && s.kind !== "ok") return err(c.lastError.msg);
    if (s.msg) return err(s.msg);
    if (c.lastSync) { const r = c.lastResult || {}; return '<p class="small sync-status">Dernière synchronisation : <b>' + esc(when(c.lastSync)) + "</b>" + (r.received || r.sent ? " · " + (r.received || 0) + " reçu(s), " + (r.sent || 0) + " envoyé(s)" : " · tout était à jour") + (r.conflicts ? " · " + r.conflicts + " conflit(s) réglé(s) (version la plus récente gardée)" : "") + ".</p>"; }
    return '<p class="small sync-status muted">Pas encore synchronisé.</p>';
  }
  function cardInner() {
    const c = cfg(), pre = (() => { try { const t = MP.store.get(PRE_KEY); return t ? JSON.parse(t) : null; } catch (e) { return null; } })();
    let h = '<div class="card-head"><div><h2>Synchronisation PC ↔ téléphone</h2></div></div>';
    if (!c.token) {
      return h + '<p class="muted small">Garde ton ordinateur et ton téléphone à jour tout seuls. Tes données passent par un espace <b>privé</b> de ton compte GitHub (gratuit, 3 minutes à configurer). C\'est facultatif : sans cela, tout reste uniquement sur cet appareil.</p>' +
        '<div class="btn-row"><button class="primary" data-act="sync-setup">' + MP.icon("swap", 16) + " Configurer la synchronisation</button></div>";
    }
    h += '<p class="small">Compte GitHub : <b>' + esc(c.user || "connecté") + "</b> · Chiffrement : <b>" + (c.pass ? "activé" : "désactivé") + "</b></p>" + statusHTML(c) +
      '<label class="small sync-auto"><input type="checkbox" data-change="sync-auto"' + (c.auto === false ? "" : " checked") + "> Synchroniser automatiquement (à l'ouverture, après tes modifications)</label>" +
      '<div class="btn-row"><button class="primary" data-act="sync-now">' + MP.icon("swap", 16) + " Synchroniser maintenant</button><button class=\"secondary\" data-act=\"sync-setup\">Modifier la connexion</button><button class=\"ghost\" data-act=\"sync-off\">Déconnecter cet appareil</button></div>";
    if (state.kind === "pass") h += '<div class="btn-row"><button class="secondary mini" data-act="sync-overwrite">Remplacer le compte par cet appareil (nouveau mot de passe)</button></div>';
    h += '<p class="tiny muted">Propres à chaque appareil et non synchronisés : style, animations, thème, menu du bas, séance en cours.</p>';
    if (pre) h += '<p class="tiny muted">Copie de sécurité d\'avant la dernière fusion : ' + esc(when(pre.at)) + ' <button class="ghost mini" data-act="sync-restore-pre">Restaurer</button></p>';
    return h;
  }
  const card = () => '<div class="card" id="syncCard">' + cardInner() + "</div>";
  function setState(s) {
    state = s;
    const el = document.getElementById("syncCard");
    if (el && MP.page === "settings") { const a = document.activeElement; if (!(el.contains(a) && a && a.tagName === "INPUT" && a.type !== "checkbox")) el.innerHTML = cardInner(); }
  }

  function setup() {
    const c = cfg();
    const html = '<ol class="sync-steps">' +
      '<li><b>Crée un compte GitHub</b> gratuit si tu n\'en as pas : <a href="https://github.com/signup" target="_blank" rel="noopener">github.com/signup</a>.</li>' +
      '<li><b>Crée ton jeton</b> : ouvre <a href="https://github.com/settings/tokens/new?scopes=gist&description=MY%20PROGRESS" target="_blank" rel="noopener">cette page</a> (connecte-toi si besoin). Dans « Expiration », choisis <b>No expiration</b>. Vérifie que seule la case <b>gist</b> est cochée, puis clique <b>Generate token</b> en bas.</li>' +
      '<li><b>Copie le jeton</b> affiché (il commence par <code>ghp_</code>) et colle-le ci-dessous. Garde-le secret : il permet d\'accéder à ton espace de synchronisation.</li>' +
      '<li><b>Sur l\'autre appareil</b>, fais la même chose avec <b>le même jeton</b> (et le même mot de passe de chiffrement si tu en mets un).</li></ol>' +
      '<form id="syncForm" novalidate><div class="field"><label for="syncToken">Jeton GitHub</label><input id="syncToken" type="password" autocomplete="off" spellcheck="false" autocapitalize="off" value="' + esc(c.token || "") + '" placeholder="ghp_…"></div>' +
      '<div class="field"><label for="syncPass">Mot de passe de chiffrement (facultatif, recommandé)</label><input id="syncPass" type="password" autocomplete="off" spellcheck="false" value="' + esc(c.pass || "") + '"><small class="hint">Chiffre tes données avant l\'envoi : GitHub ne voit que du texte illisible. À saisir à l\'identique sur chaque appareil. Si tu l\'oublies, les données du compte sont perdues (celles de tes appareils restent).</small></div>' +
      '<p class="form-error" role="alert" hidden></p><div class="actions"><span class="spacer"></span><button type="button" class="secondary" data-modal-close>Annuler</button><button type="submit" class="primary">Tester et activer</button></div></form>';
    MP.modal.open({ title: "Synchroniser mon PC et mon téléphone", cls: "modal-lg", html, noFocus: true, onOpen(ov, rec) {
      const form = ov.querySelector("#syncForm"), err = ov.querySelector(".form-error"), btn = form.querySelector("button.primary");
      form.addEventListener("submit", async (e) => {
        e.preventDefault(); err.hidden = true;
        const token = form.querySelector("#syncToken").value.trim(), pass = form.querySelector("#syncPass").value;
        const fail = (m) => { err.textContent = m; err.hidden = false; btn.disabled = false; btn.textContent = "Tester et activer"; };
        if (!token) return fail("Colle d'abord ton jeton GitHub.");
        if (/\s/.test(token)) return fail("Le jeton ne doit pas contenir d'espace.");
        if (pass && !hasCrypto()) return fail("Le chiffrement n'est pas disponible sur ce navigateur : laisse le mot de passe vide.");
        btn.disabled = true; btn.textContent = "Vérification…";
        let u;
        try { u = await gh({ token }, "GET", "/user"); } catch (x) { return fail(x.code === "auth" ? "GitHub refuse ce jeton : vérifie que tu l'as copié en entier." : x.message); }
        if (u && u._scopes != null && u._scopes.split(",").map((x) => x.trim()).indexOf("gist") < 0) return fail("Ce jeton n'a pas le droit « gist ». Recrée-le en cochant « gist ».");
        const prev = cfg(), same = prev.user && prev.user === u.login;
        const n = { token, pass: pass || "", user: u.login, auto: prev.auto !== false, gistId: same ? prev.gistId : null, lastSync: same ? prev.lastSync : null, lastResult: same ? prev.lastResult : null };
        if (!same) MP.store.del(BASE_KEY);
        setCfg(n); authToasted = false; MP.modal.close(rec);
        MP.toast("Connecté à GitHub (" + u.login + ")");
        setState({ kind: "idle" });
        const r = await run({ manual: true });
        if (r.ok) MP.toast(r.created ? "Synchronisation activée : ton compte est prêt." : "Synchronisation terminée : " + (r.received || 0) + " reçu(s), " + (r.sent || 0) + " envoyé(s)", "long");
        else if (r.msg) MP.toast(r.msg, "error");
      });
      setTimeout(() => { try { form.querySelector("#syncToken").focus(); } catch (x) { /* ignoré */ } }, 50);
    } });
  }

  MP.act("sync-setup", () => setup());
  MP.act("sync-now", async () => {
    const r = await run({ manual: true });
    if (r.ok) MP.toast(r.created ? "Compte de synchronisation créé" : "Synchronisé : " + (r.received || 0) + " reçu(s), " + (r.sent || 0) + " envoyé(s)");
    else if (r.kind === "deferred") MP.toast("Termine d'abord ta séance en cours, puis réessaie.", "error");
    else if (r.msg) MP.toast(r.msg, "error");
  });
  MP.act("sync-overwrite", async () => {
    const yes = await MP.confirm({ title: "Remplacer le compte ?", message: "Les données du compte seront remplacées par celles de cet appareil, chiffrées avec le mot de passe actuel. Fais ensuite la même chose avec ce mot de passe sur tes autres appareils.", confirm: "Remplacer", danger: true });
    if (!yes) return;
    const r = await run({ manual: true, overwrite: true });
    if (r.ok) MP.toast("Compte mis à jour depuis cet appareil"); else if (r.msg) MP.toast(r.msg, "error");
  });
  MP.act("sync-off", async () => {
    const yes = await MP.confirm({ title: "Déconnecter cet appareil ?", html: "Le jeton est effacé de cet appareil et la synchronisation s'arrête ici. Tes données restent sur cet appareil et sur ton compte GitHub (tu peux supprimer le Gist « MY PROGRESS » sur gist.github.com).", confirm: "Déconnecter" });
    if (!yes) return;
    clearTimeout(timer); MP.store.del(CFG_KEY); MP.store.del(BASE_KEY); state = { kind: "idle" }; MP.toast("Cet appareil n'est plus synchronisé"); MP.refresh();
  });
  MP.actions["sync-auto"] = (d, el) => { const c = cfg(); c.auto = !!el.checked; setCfg(c); if (c.auto) schedule(2000); };
  MP.act("sync-restore-pre", async () => {
    let pre = null; try { pre = JSON.parse(MP.store.get(PRE_KEY)); } catch (e) { /* ignoré */ }
    if (!pre || !pre.data) return MP.toast("Aucune copie disponible.", "error");
    const yes = await MP.confirm({ title: "Restaurer la copie d'avant fusion ?", message: "Les données de cet appareil reviennent à leur état du " + when(pre.at) + ". La prochaine synchronisation te demandera comment réconcilier avec le compte.", confirm: "Restaurer", danger: true });
    if (!yes) return;
    MP.replaceData(MP.migrate(pre.data)); MP.toast("Copie restaurée");
  });

  /* ---------- Branchements ---------- */
  const saveOrig = MP.save;
  MP.save = function () { const r = saveOrig.apply(this, arguments); if (!applying) schedule(15000); return r; };
  const replOrig = MP.replaceData;
  MP.replaceData = function () {     /* importation / restauration / réinitialisation : on ne propage pas ça comme des « suppressions » */
    try { const c = cfg(); MP.store.del(BASE_KEY); if (c.token) { c.confirmFirst = true; c.lastSync = null; setCfg(c); } } catch (e) { /* ignoré */ }
    return replOrig.apply(this, arguments);
  };

  document.addEventListener("visibilitychange", () => {
    const c = cfg(); if (!c.token || c.auto === false) return;
    if (document.hidden) { clearTimeout(timer); run({ silent: true }); }
    else if (Date.now() - lastRunAt > 20000) run({ silent: true });
  });
  window.addEventListener("online", () => { const c = cfg(); if (c.token && c.auto !== false) run({ silent: true }); });
  setInterval(() => { if (!document.hidden && cfg().token) run({ silent: true }); }, 5 * 60 * 1000);
  setTimeout(() => { if (cfg().token) run({ silent: true }); }, 4000);

  MP.sync = { run, card, setup, cfg, status: () => state, _t: { canon, mergeNode, strip, records, FILE } };
})();
