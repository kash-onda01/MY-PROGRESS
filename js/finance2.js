/* Finance, suite : enveloppes de budget, dépenses récurrentes, tirelires illustrées, défi « sans dépense » et habitudes de dépense.
   Les soldes restent calculés par finance.js à partir des transactions : ce fichier ne stocke jamais de solde. Les opérations récurrentes
   deviennent de vraies transactions (avec recurId) le jour prévu, uniquement si le compte a assez d'argent. */
(function () {
  "use strict";
  const MP = window.MP, D = MP.d, esc = MP.esc, F = MP.finance;
  const F2 = (MP.finance2 = {});
  const money = (v) => MP.money(v);
  const CATS = ["Alimentation", "Transport", "Logement", "Téléphone et internet", "Santé", "Études", "Loisirs", "Vêtements", "Hygiène", "Famille", "Frais (retrait, transfert)", "Achats", "Autre"];
  const ESSENTIAL = ["Logement", "Santé", "Frais (retrait, transfert)", "Téléphone et internet"];
  const accOpts = () => F.ACCOUNTS.map((a) => ({ value: a, label: F.aname(a) }));
  const monthNow = () => D.month(D.today());
  const daysIn = (m) => { const [y, mo] = m.split("-").map(Number); return new Date(y, mo, 0).getDate(); };

  /* ===================== Enveloppes ===================== */
  const spentIn = (cat, month) => MP.sum(MP.db.transactions.filter((t) => t.type === "expense" && D.month(t.date) === month && (t.category || "Autre") === cat), (t) => MP.num(t.amount));
  function envelopeStats() {
    const m = monthNow(), left = daysIn(m) - Number(D.today().slice(8)) + 1;
    const list = MP.db.envelopes.map((e) => { const spent = spentIn(e.cat, m), remain = e.limit - spent; return Object.assign({}, e, { spent, remain, pct: Math.min(100, MP.pct(spent, e.limit)), over: spent > e.limit, perDay: remain > 0 ? Math.floor(remain / Math.max(1, left)) : 0 }); });
    const reserved = MP.sum(list, (e) => Math.max(0, e.remain)), usable = F.balances().usable;
    return { list, reserved, usable, free: usable - reserved, left };
  }
  F2.envelopeStats = envelopeStats;
  function envForm(e) {
    MP.form({ title: e ? "Modifier l'enveloppe" : "Nouvelle enveloppe de budget", intro: "Une enveloppe fixe le maximum à dépenser ce mois-ci dans une catégorie.", fields: [
      { name: "cat", label: "Catégorie de dépense", type: "select", options: CATS.map((c) => ({ value: c, label: c })), value: e ? e.cat : "Alimentation", required: true },
      { name: "limit", label: "Montant du mois (FCFA)", type: "number", min: 1, step: 1, value: e ? e.limit : "", required: true }
    ], onSubmit: (v) => {
      if (!e && MP.db.envelopes.some((x) => x.cat === v.cat)) { MP.toast("Il existe déjà une enveloppe pour cette catégorie.", "error"); return false; }
      if (e) { e.cat = v.cat; e.limit = Math.round(v.limit); } else MP.db.envelopes.push({ id: MP.uid(), cat: v.cat, limit: Math.round(v.limit) });
      MP.save(); MP.refresh();
    } });
  }
  MP.act("env-add", () => envForm(null));
  MP.act("env-edit", (d) => { const e = MP.db.envelopes.find((x) => x.id === d.id); if (e) envForm(e); });
  MP.act("env-del", (d) => MP.confirm({ title: "Supprimer l'enveloppe", message: "Tes transactions ne changent pas, seule l'enveloppe disparaît.", confirm: "Supprimer", danger: true }).then((y) => { if (y) { MP.db.envelopes = MP.db.envelopes.filter((x) => x.id !== d.id); MP.save(); MP.refresh(); } }));
  function envelopesCard() {
    const s = envelopeStats();
    const rows = s.list.map((e) => { const tone = e.over ? "neg" : e.pct >= 80 ? "warn" : "ok"; return '<div class="env ' + tone + '"><div class="row"><b>' + esc(e.cat) + '</b><span class="muted small">' + esc(money(e.spent)) + " / " + esc(money(e.limit)) + '</span></div><div class="env-bar"><i style="width:' + e.pct + '%"></i></div><div class="row"><small class="' + (e.over ? "neg" : "muted") + '">' + (e.over ? "Dépassé de " + esc(money(-e.remain)) : "Il reste " + esc(money(e.remain)) + (e.perDay ? " · environ " + esc(money(e.perDay)) + " par jour" : "")) + '</small><span class="btn-row"><button class="ghost mini" data-act="env-edit" data-id="' + e.id + '">Modifier</button><button class="ghost mini" data-act="env-del" data-id="' + e.id + '">Supprimer</button></span></div></div>'; }).join("");
    const role = s.list.length ? '<p class="small env-role ' + (s.free < 0 ? "neg" : "") + '">' + (s.free >= 0 ? "À répartir : <b>" + esc(money(s.free)) + "</b> de ton argent disponible n'a encore aucun rôle." : "Tes enveloppes dépassent ton argent disponible de <b>" + esc(money(-s.free)) + "</b>.") + "</p>" : "";
    return '<div class="card"><div class="card-head"><div><h2>Enveloppes du mois</h2><p class="muted small">Donne un rôle à chaque FCFA. Les enveloppes se remettent à zéro chaque mois.</p></div><button class="secondary mini" data-act="env-add">+ Enveloppe</button></div>' + (rows ? '<div class="stack">' + rows + "</div>" + role : '<div class="empty"><b>Aucune enveloppe</b>Crée-en une pour l\'alimentation ou le transport, et vois la jauge se vider au fil des dépenses.</div>') + "</div>";
  }

  /* ===================== Dépenses récurrentes ===================== */
  const sched = (r, m) => m + "-" + String(Math.min(r.day, daysIn(m))).padStart(2, "0");
  function monthsBetween(a, b) { const out = []; let [y, m] = a.split("-").map(Number); const [y2, m2] = b.split("-").map(Number); while (y < y2 || (y === y2 && m <= m2)) { out.push(y + "-" + String(m).padStart(2, "0")); m++; if (m > 12) { m = 1; y++; } } return out; }
  function runRecurring() {
    const today = D.today(); let made = 0;
    MP.db.recurring = MP.db.recurring.filter((r) => r && typeof r === "object" && /^\d{4}-\d{2}-\d{2}$/.test(r.start || "") && MP.num(r.amount) > 0 && F.ACCOUNTS.indexOf(r.account) >= 0 && (r.type === "income" || r.type === "expense"));
    MP.db.recurring.forEach((r) => { r.day = Math.min(28, Math.max(1, Math.round(MP.num(r.day)) || 1)); if (!r.done || typeof r.done !== "object") r.done = {}; });
    MP.db.recurring.filter((r) => r.active !== false).forEach((r) => {
      r.blocked = null;
      monthsBetween(D.month(r.start), monthNow()).forEach((m) => {
        const date = sched(r, m); if (date < r.start || date > today || r.done[m]) return;
        const tx = { id: "rec_" + r.id + "_" + m, date, type: r.type, amount: r.amount, description: r.name, category: r.category || "", recurId: r.id, at: new Date().toISOString() };
        if (r.type === "income") tx.to = r.account; else tx.from = r.account;
        if (r.type === "expense" && F.overdraft(tx)) { r.blocked = "Solde insuffisant sur « " + F.aname(r.account) + " »"; return; }
        MP.db.transactions.push(tx); r.done[m] = tx.id; made++;
      });
    });
    if (made) MP.save(); return made;
  }
  F2.runRecurring = runRecurring;
  function recForm(r) {
    MP.form({ title: r ? "Modifier l'opération récurrente" : "Nouvelle opération récurrente", intro: "Elle est enregistrée automatiquement chaque mois, le jour choisi, si le compte a assez d'argent.", fields: [
      { name: "type", label: "Type", type: "select", options: [{ value: "expense", label: "Dépense" }, { value: "income", label: "Revenu" }], value: r ? r.type : "expense" },
      { name: "name", label: "Nom (ex : Crédit téléphone)", type: "text", value: r ? r.name : "", required: true, maxlength: 60 },
      { name: "amount", label: "Montant (FCFA)", type: "number", min: 1, step: 1, value: r ? r.amount : "", required: true },
      { name: "account", label: "Compte", type: "select", options: accOpts(), value: r ? r.account : "cash" },
      { name: "category", label: "Catégorie", type: "select", options: CATS.map((c) => ({ value: c, label: c })).concat([{ value: "Salaire", label: "Salaire" }, { value: "Argent de poche", label: "Argent de poche" }]), value: r ? r.category : "Autre" },
      { name: "day", label: "Jour du mois (1 à 28)", type: "number", min: 1, max: 28, step: 1, value: r ? r.day : 1, required: true }
    ], onSubmit: (v) => {
      const o = { type: v.type, name: v.name, amount: Math.round(v.amount), account: v.account, category: v.category, day: Math.min(28, Math.max(1, Math.round(v.day))) };
      if (r) Object.assign(r, o); else MP.db.recurring.push(Object.assign({ id: MP.uid(), start: D.today(), active: true, done: {} }, o));
      runRecurring(); MP.save(); MP.refresh();
    } });
  }
  MP.act("rec-add", () => recForm(null));
  MP.act("rec-edit", (d) => { const r = MP.db.recurring.find((x) => x.id === d.id); if (r) recForm(r); });
  MP.act("rec-toggle", (d) => { const r = MP.db.recurring.find((x) => x.id === d.id); if (r) { r.active = r.active === false; MP.save(); MP.refresh(); } });
  MP.act("rec-del", (d) => MP.confirm({ title: "Supprimer l'opération récurrente", message: "Les transactions déjà créées restent dans ton historique.", confirm: "Supprimer", danger: true }).then((y) => { if (y) { MP.db.recurring = MP.db.recurring.filter((x) => x.id !== d.id); MP.save(); MP.refresh(); } }));
  function recurringCard() {
    const m = monthNow(), today = D.today(), list = MP.db.recurring;
    const upcoming = MP.sum(list.filter((r) => r.active !== false && r.type === "expense" && !(r.done || {})[m] && sched(r, m) > today), (r) => r.amount);
    const rows = list.map((r) => { const next = (r.done || {})[m] ? "Fait ce mois-ci" : sched(r, m) > today ? "Prévu le " + D.short(sched(r, m)) : "En attente"; return '<div class="item rec-item' + (r.active === false ? " off" : "") + '"><div><div class="item-title">' + esc(r.name) + '</div><div class="item-sub">' + (r.type === "income" ? "Revenu" : "Dépense") + " de " + esc(money(r.amount)) + " le " + r.day + " du mois · " + esc(F.aname(r.account)) + " · " + (r.active === false ? "en pause" : esc(next)) + (r.blocked ? ' · <span class="neg">' + esc(r.blocked) + "</span>" : "") + '</div></div><div class="btn-row"><button class="ghost mini" data-act="rec-toggle" data-id="' + r.id + '">' + (r.active === false ? "Reprendre" : "Pause") + '</button><button class="ghost mini" data-act="rec-edit" data-id="' + r.id + '">Modifier</button><button class="ghost mini" data-act="rec-del" data-id="' + r.id + '">Supprimer</button></div></div>'; }).join("");
    return '<div class="card"><div class="card-head"><div><h2>Opérations récurrentes</h2><p class="muted small">Abonnements, crédit téléphone, transport… créés tout seuls chaque mois.</p></div><button class="secondary mini" data-act="rec-add">+ Récurrente</button></div>' + (rows ? '<div class="stack">' + rows + "</div>" + (upcoming ? '<p class="small muted mt-s">À venir d\'ici la fin du mois : <b>' + esc(money(upcoming)) + "</b> de dépenses prévues.</p>" : "") : '<div class="empty"><b>Aucune opération récurrente</b>Ajoute ce qui revient chaque mois : tu verras aussi le total à venir.</div>') + "</div>";
  }

  /* ===================== Tirelires illustrées ===================== */
  function jarsCard() {
    const goals = MP.db.goals.filter((g) => g.status !== "done").slice(0, 3);
    if (!goals.length) return "";
    return '<div class="card"><div class="card-head"><div><h2>Mes tirelires</h2><p class="muted small">Chaque objectif se remplit au fil de ton épargne.</p></div></div><div class="jars">' + goals.map((g) => {
      const saved = Math.max(0, F.goalSaved(g)), p = Math.min(100, MP.pct(saved, g.target)), coins = Math.round(p / 100 * 14);
      return '<div class="jar-box' + (p >= 100 ? " full" : "") + '"><div class="jar-pig">' + MP.game.glyph("piggy", "🐷", 84, p >= 100 ? "ar-bob" : "") + '</div><div class="jar"><div class="jar-fill" style="--h:' + p + '%"><span class="jar-wave"></span>' + Array.from({ length: coins }, (_, i) => '<i class="jar-coin" style="left:' + (8 + ((i * 37) % 70)) + "%;bottom:" + (4 + Math.floor(i / 4) * 16 + ((i * 7) % 6)) + 'px;--r:' + ((i * 53) % 60 - 30) + 'deg">🪙</i>').join("") + '</div><span class="jar-pct">' + p + ' %</span></div><b>' + esc(g.name) + '</b><small class="muted">' + esc(money(saved)) + " / " + esc(money(g.target)) + "</small></div>";
    }).join("") + "</div></div>";
  }

  /* ===================== Défi « sans dépense » ===================== */
  function evalNospend() {
    const n = MP.db.nospend; if (!n || n.status !== "active") return n;
    const today = D.today();
    const bad = (d) => MP.db.transactions.some((t) => t.date === d && t.type === "expense" && !t.recurId && ESSENTIAL.indexOf(t.category || "") < 0);
    for (let i = 0; i < n.days; i++) { const d = D.add(n.start, i); if (d > today) break; if (bad(d)) { n.status = "failed"; n.failedOn = d; MP.save(); return n; } }
    if (D.add(n.start, n.days - 1) < today) { n.status = "done"; n.endedAt = today; MP.db.game.bonus.push({ date: today, xp: 20, label: "Défi sans dépense réussi" }); MP.save(); if (MP.fx) MP.fx.coins(18); MP.toast("🎉 Défi sans dépense réussi : +20 XP !"); }
    return n;
  }
  F2.evalNospend = evalNospend;
  MP.act("ns-start", () => MP.form({ title: "Défi sans dépense", intro: "Pendant le défi, aucune dépense « non essentielle » ne doit être enregistrée. Ne comptent pas : logement, santé, téléphone et internet, frais de retrait et opérations récurrentes.", submit: "Lancer le défi", fields: [{ name: "days", label: "Nombre de jours", type: "number", min: 2, max: 14, step: 1, value: 3, required: true }], onSubmit: (v) => { MP.db.nospend = { id: MP.uid(), start: D.today(), days: Math.round(v.days), status: "active" }; MP.save(); MP.refresh(); } }));
  MP.act("ns-stop", () => MP.confirm({ title: "Arrêter le défi", message: "Le défi en cours sera supprimé.", confirm: "Arrêter", danger: true }).then((y) => { if (y) { MP.db.nospend = null; MP.save(); MP.refresh(); } }));
  function nospendCard() {
    const n = evalNospend(), today = D.today();
    let body;
    if (!n) body = '<div class="empty"><b>Prêt à relever le défi ?</b>Choisis un nombre de jours sans dépense inutile et gagne 20 XP si tu tiens.</div><div class="btn-row mt-s"><button class="primary" data-act="ns-start">Lancer un défi</button></div>';
    else {
      const dots = Array.from({ length: n.days }, (_, i) => { const d = D.add(n.start, i), st = n.status === "failed" && d >= n.failedOn ? (d === n.failedOn ? "bad" : "") : d < today || n.status === "done" ? "ok" : d === today ? "now" : ""; return '<i class="ns-dot ' + st + '" title="' + esc(D.short(d)) + '">' + (st === "ok" ? "✓" : st === "bad" ? "✗" : i + 1) + "</i>"; }).join("");
      const head = n.status === "done" ? "Défi réussi : " + n.days + " jours sans dépense inutile !" : n.status === "failed" ? "Dépense enregistrée le " + D.short(n.failedOn) + " : le défi est perdu." : "Défi de " + n.days + " jours en cours";
      body = '<div class="ns-head"><b>' + esc(head) + '</b></div><div class="ns-dots">' + dots + '</div><div class="btn-row mt-s">' + (n.status === "active" ? '<button class="ghost mini" data-act="ns-stop">Arrêter</button>' : '<button class="primary mini" data-act="ns-start">Nouveau défi</button>') + "</div>";
    }
    return '<div class="card"><div class="card-head"><div><h2>Défi sans dépense</h2><p class="muted small">Tiens quelques jours sans achat inutile.</p></div></div>' + body + "</div>";
  }

  /* ===================== Habitudes de dépense ===================== */
  function habitsCard() {
    const m = monthNow(), ex = MP.db.transactions.filter((t) => t.type === "expense" && D.month(t.date) === m);
    if (!ex.length) return '<div class="card"><div class="card-head"><div><h2>Tes habitudes de dépense</h2><p class="muted small">Ce mois-ci</p></div></div><div class="empty"><b>Pas encore de dépense ce mois-ci</b>Dès que tu en enregistres, tu verras ce qui revient le plus souvent.</div></div>';
    const g = {}; ex.forEach((t) => { const k = (t.description || t.category || "Sans nom").trim().toLowerCase(); (g[k] = g[k] || { name: t.description || t.category || "Sans nom", n: 0, sum: 0 }); g[k].n++; g[k].sum += MP.num(t.amount); });
    const top = Object.values(g).sort((a, b) => b.n - a.n || b.sum - a.sum)[0], big = ex.slice().sort((a, b) => b.amount - a.amount)[0], total = MP.sum(ex, (t) => MP.num(t.amount));
    const day = Number(D.today().slice(8)), cats = {}; ex.forEach((t) => { const c = t.category || "Autre"; cats[c] = (cats[c] || 0) + MP.num(t.amount); }); const topCat = Object.keys(cats).sort((a, b) => cats[b] - cats[a])[0];
    return '<div class="card"><div class="card-head"><div><h2>Tes habitudes de dépense</h2><p class="muted small">Ce mois-ci, calculé depuis tes transactions</p></div></div><div class="habits"><div><small class="muted">Dépense la plus fréquente</small><b>' + esc(top.name) + '</b><span class="muted small">' + top.n + " fois · " + esc(money(top.sum)) + '</span></div><div><small class="muted">Plus gros poste</small><b>' + esc(topCat) + '</b><span class="muted small">' + esc(money(cats[topCat])) + '</span></div><div><small class="muted">Plus grosse dépense</small><b>' + esc(money(big.amount)) + '</b><span class="muted small">' + esc(big.description || big.category || "") + '</span></div><div><small class="muted">Moyenne par jour</small><b>' + esc(money(Math.round(total / day))) + '</b><span class="muted small">depuis le 1er du mois</span></div></div></div>';
  }

  /* ===================== Intégration à la page Finance ===================== */
  const page = MP.pages.finance, base = page.render;
  page.render = function () {
    runRecurring();
    const out = base(), extra = '<div class="grid cols2 mt">' + envelopesCard() + recurringCard() + "</div>" + (jarsCard() ? '<div class="mt">' + jarsCard() + "</div>" : "") + '<div class="grid cols2 mt">' + nospendCard() + habitsCard() + "</div>";
    const i = out.indexOf('<div class="card mt"><div class="card-head"><h2>Historique des transactions');
    return i < 0 ? out + extra : out.slice(0, i) + extra + out.slice(i);
  };
  /* Au démarrage et à chaque affichage : crée les opérations récurrentes arrivées à échéance et évalue le défi. */
  const prev = MP.onRender;
  MP.onRender = function (p, main) {
    if (prev) prev(p, main);
    if (p.id !== "finance") { const n = runRecurring(); evalNospend(); if (n) setTimeout(MP.refresh, 0); }
  };
})();
