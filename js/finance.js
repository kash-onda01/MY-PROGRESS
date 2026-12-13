/* Finance Center (FCFA).
   Source de vérité unique : la liste des transactions + les soldes de départ (db.accounts).
   Chaque transaction a un compte d'origine (from) et/ou de destination (to) :
     revenu = to · dépense = from · transfert / dépôt / retrait = from + to.
   Les soldes sont toujours calculés : solde = départ + entrées (to) − sorties (from).
   Un transfert déplace de l'argent entre comptes sans changer le total : il n'est jamais compté comme revenu ni dépense. */
(function () {
  "use strict";
  const MP = window.MP, D = MP.d, esc = MP.esc;
  const ACCOUNTS = ["cash", "virtual", "savings"];
  const ANAME = { cash: "Argent liquide", virtual: "Argent virtuel", savings: "Épargne" };
  const TYPES = { income: "Revenu", expense: "Dépense", transfer: "Transfert", deposit: "Dépôt", withdrawal: "Retrait" };
  const EXP_CATS = ["Alimentation", "Transport", "Logement", "Téléphone et internet", "Santé", "Études", "Loisirs", "Vêtements", "Hygiène", "Famille", "Frais (retrait, transfert)", "Achats", "Autre"];
  const INC_CATS = ["Salaire", "Argent de poche", "Cadeau", "Vente", "Remboursement", "Autre"];
  const st = { month: D.month(D.today()), all: false, type: "", q: "", limit: 60 };

  const aname = (a) => ANAME[a] || a;
  const isTransfer = (t) => t.type === "transfer" || t.type === "deposit" || t.type === "withdrawal";

  /* ---------- Calculs ---------- */
  function balances(upTo) {
    const b = Object.assign({}, MP.db.accounts);
    ACCOUNTS.forEach((a) => (b[a] = MP.num(b[a])));
    MP.db.transactions.forEach((t) => {
      if (upTo && t.date > upTo) return;
      if (t.to && b[t.to] != null) b[t.to] += MP.num(t.amount);
      if (t.from && b[t.from] != null) b[t.from] -= MP.num(t.amount);
    });
    b.total = b.cash + b.virtual + b.savings;
    b.usable = b.cash + b.virtual;
    return b;
  }

  function summary(month) {
    let income = 0, expense = 0, saved = 0, count = 0;
    MP.db.transactions.forEach((t) => {
      if (month && D.month(t.date) !== month) return;
      count++;
      if (t.type === "income") income += MP.num(t.amount);
      else if (t.type === "expense") expense += MP.num(t.amount);
      else if (isTransfer(t)) { if (t.to === "savings" && t.from !== "savings") saved += MP.num(t.amount); if (t.from === "savings" && t.to !== "savings") saved -= MP.num(t.amount); }
    });
    return { income, expense, net: income - expense, saved, count };
  }

  const monthsList = () => Array.from(new Set(MP.db.transactions.map((t) => D.month(t.date)))).sort();

  /* Soldes cumulés à la fin de chaque jour comportant au moins une transaction. */
  function series() {
    const tx = MP.db.transactions.slice().sort((a, b) => a.date.localeCompare(b.date) || String(a.at).localeCompare(String(b.at)));
    const b = {}; ACCOUNTS.forEach((a) => (b[a] = MP.num(MP.db.accounts[a])));
    const out = [];
    tx.forEach((t, i) => {
      if (t.to && b[t.to] != null) b[t.to] += MP.num(t.amount);
      if (t.from && b[t.from] != null) b[t.from] -= MP.num(t.amount);
      const last = i === tx.length - 1 || tx[i + 1].date !== t.date;
      if (last) out.push({ date: t.date, cash: b.cash, virtual: b.virtual, savings: b.savings, total: b.cash + b.virtual + b.savings });
    });
    return out;
  }

  function expenseByCategory(month) {
    const m = {};
    MP.db.transactions.forEach((t) => { if (t.type === "expense" && (!month || D.month(t.date) === month)) { const c = t.category || "Sans catégorie"; m[c] = (m[c] || 0) + MP.num(t.amount); } });
    return m;
  }

  const goalSaved = (g) => MP.db.transactions.reduce((a, t) => t.goalId === g.id ? a + (t.to === "savings" ? MP.num(t.amount) : 0) - (t.from === "savings" ? MP.num(t.amount) : 0) : a, 0);
  const savedFree = () => balances().savings - MP.db.goals.filter((g) => g.status !== "abandoned").reduce((a, g) => a + Math.max(0, goalSaved(g)), 0);

  /* ---------- Formulaires ---------- */
  const accOpts = (list) => (list || ACCOUNTS).map((a) => ({ value: a, label: aname(a) }));
  const fmtMoney = (n) => MP.money(n);

  /* Vérifie que les comptes débités restent positifs, sinon demande confirmation. */
  function overdraft(t, ignoreId) {
    if (!t.from) return null;
    const b = {}; ACCOUNTS.forEach((a) => (b[a] = MP.num(MP.db.accounts[a])));
    MP.db.transactions.forEach((x) => { if (x.id === ignoreId) return; if (x.to && b[x.to] != null) b[x.to] += MP.num(x.amount); if (x.from && b[x.from] != null) b[x.from] -= MP.num(x.amount); });
    const after = b[t.from] - MP.num(t.amount);
    return after < 0 ? { account: t.from, after } : null;
  }

  function txForm(type, tx, goal) {
    const edit = !!tx, t = edit ? tx.type : type;
    const fields = [
      { name: "amount", label: "Montant (FCFA)", type: "number", min: 1, step: 1, value: edit ? tx.amount : "", required: true },
      { name: "date", label: "Date", type: "date", value: edit ? tx.date : D.today(), max: D.today(), required: true }
    ];
    let intro = "";
    if (t === "income") fields.push({ name: "to", label: "Reçu sur", type: "select", options: accOpts(), value: edit ? tx.to : "cash" }, { name: "category", label: "Catégorie", type: "text", list: INC_CATS, value: edit ? tx.category || "" : "", required: true, maxlength: 40 });
    if (t === "expense") fields.push({ name: "from", label: "Payé avec", type: "select", options: accOpts(), value: edit ? tx.from : "cash" }, { name: "category", label: "Catégorie", type: "text", list: EXP_CATS, value: edit ? tx.category || "" : "", required: true, maxlength: 40 });
    if (t === "transfer") fields.push({ name: "from", label: "De", type: "select", options: accOpts(), value: edit ? tx.from : "cash" }, { name: "to", label: "Vers", type: "select", options: accOpts(), value: edit ? tx.to : "savings" });
    if (t === "deposit") intro = "Dépôt : tu transformes de l'argent liquide en argent virtuel (ex. dépôt Mobile Money). Le total ne change pas.";
    if (t === "withdrawal") intro = "Retrait : tu transformes de l'argent virtuel en argent liquide. Le total ne change pas. Les frais éventuels s'enregistrent à part, en dépense.";
    if (t === "transfer") intro = "Un transfert déplace de l'argent d'un compte à un autre : il n'est compté ni comme revenu ni comme dépense.";
    fields.push({ name: "description", label: "Description", type: "text", value: edit ? tx.description || "" : "", maxlength: 120, placeholder: "Facultatif" });
    MP.form({ title: (edit ? "Modifier · " : "") + TYPES[t], submit: edit ? "Enregistrer" : "Ajouter", intro, fields,
      onSubmit(v) {
        const amount = Math.round(v.amount);
        if (!(amount > 0)) return "Le montant doit être supérieur à 0.";
        if (v.date > D.today()) return "La date ne peut pas être dans le futur.";
        const o = { type: t, amount, date: v.date, description: v.description || "", category: v.category || "", from: null, to: null };
        if (t === "income") o.to = v.to;
        if (t === "expense") o.from = v.from;
        if (t === "transfer") { o.from = v.from; o.to = v.to; if (o.from === o.to) return "Choisis deux comptes différents."; o.category = o.category || "Transfert"; }
        if (t === "deposit") { o.from = "cash"; o.to = "virtual"; o.category = "Dépôt"; }
        if (t === "withdrawal") { o.from = "virtual"; o.to = "cash"; o.category = "Retrait"; }
        if (edit && tx.goalId) o.goalId = tx.goalId;
        const save = () => {
          if (edit) Object.assign(tx, o); else MP.db.transactions.push(Object.assign({ id: MP.uid(), at: new Date().toISOString() }, o));
          MP.save(); MP.modal.closeAll(); MP.toast("Enregistré"); MP.refresh();
        };
        const od = overdraft(o, edit ? tx.id : null);
        if (od) { MP.confirm({ title: "Solde insuffisant", message: aname(od.account) + " passerait à " + fmtMoney(od.after) + ". L'enregistrer quand même ?", confirm: "Enregistrer quand même" }).then((ok) => { if (ok) save(); }); return false; }
        save(); return false;
      } });
  }

  function openingForm() {
    const a = MP.db.accounts;
    MP.form({ title: "Soldes de départ", submit: "Enregistrer",
      intro: "Ce que tu avais dans chaque compte avant ta première opération. Les soldes actuels sont ensuite calculés à partir de tes transactions.",
      fields: ACCOUNTS.map((k) => ({ name: k, label: aname(k) + " (FCFA)", type: "number", min: 0, step: 1, value: MP.num(a[k]) })),
      onSubmit(v) { ACCOUNTS.forEach((k) => (MP.db.accounts[k] = Math.max(0, Math.round(v[k] || 0)))); MP.save(); MP.toast("Soldes de départ enregistrés"); MP.refresh(); } });
  }

  function goalForm(kind, g) {
    const edit = !!g, purchase = (edit ? g.kind : kind) === "purchase";
    MP.form({ title: edit ? "Modifier" : purchase ? "Nouveau projet d'achat" : "Nouvel objectif d'épargne", submit: edit ? "Enregistrer" : "Créer",
      fields: [
        { name: "name", label: purchase ? "Article ou projet" : "Nom de l'objectif", type: "text", value: edit ? g.name : "", required: true, maxlength: 80 },
        { name: "target", label: purchase ? "Prix visé (FCFA)" : "Montant à atteindre (FCFA)", type: "number", min: 1, step: 1, value: edit ? g.target : "", required: true },
        { name: "deadline", label: "Date souhaitée (facultative)", type: "date", value: edit ? g.deadline || "" : "" },
        { name: "color", label: "Couleur", type: "color", value: edit ? g.color || MP.color("finance") : MP.color("finance") },
        { name: "notes", label: "Notes", type: "textarea", value: edit ? g.notes || "" : "" }
      ],
      onSubmit(v) {
        const o = { name: v.name, target: Math.round(v.target), deadline: v.deadline || "", color: v.color, notes: v.notes };
        if (edit) Object.assign(g, o); else MP.db.goals.push(Object.assign({ id: MP.uid(), kind: kind, status: "active", createdAt: new Date().toISOString() }, o));
        MP.save(); MP.toast("Enregistré"); MP.refresh();
      } });
  }

  function contributeForm(g, withdraw) {
    const saved = goalSaved(g);
    MP.form({ title: (withdraw ? "Retirer de « " : "Épargner pour « ") + g.name + " »", submit: withdraw ? "Retirer" : "Épargner",
      intro: withdraw ? "Déjà épargné pour ce projet : " + esc(fmtMoney(saved)) + ". L'argent retourne sur le compte choisi." : "L'argent est déplacé vers ton compte Épargne et affecté à ce projet. Ce n'est pas une dépense.",
      fields: [
        { name: "amount", label: "Montant (FCFA)", type: "number", min: 1, step: 1, required: true },
        { name: "acc", label: withdraw ? "Remettre sur" : "Prélevé sur", type: "select", options: accOpts(["cash", "virtual"]), value: "virtual" },
        { name: "date", label: "Date", type: "date", value: D.today(), max: D.today(), required: true }
      ],
      onSubmit(v) {
        const amount = Math.round(v.amount);
        if (!(amount > 0)) return "Le montant doit être supérieur à 0.";
        if (withdraw && amount > saved) return "Tu ne peux pas retirer plus que ce qui est épargné pour ce projet (" + fmtMoney(saved) + ").";
        const o = withdraw ? { from: "savings", to: v.acc, category: "Retrait d'épargne" } : { from: v.acc, to: "savings", category: "Épargne" };
        const t = Object.assign({ id: MP.uid(), at: new Date().toISOString(), type: "transfer", amount, date: v.date, description: (withdraw ? "Retrait · " : "Épargne · ") + g.name, goalId: g.id }, o);
        const save = () => { MP.db.transactions.push(t); MP.save(); MP.modal.closeAll(); MP.toast(withdraw ? "Retiré" : "Épargné"); MP.refresh(); };
        const od = overdraft(t);
        if (od) { MP.confirm({ title: "Solde insuffisant", message: aname(od.account) + " passerait à " + fmtMoney(od.after) + ". Continuer ?", confirm: "Continuer" }).then((ok) => { if (ok) save(); }); return false; }
        save(); return false;
      } });
  }

  function buyForm(g) {
    const saved = goalSaved(g);
    MP.form({ title: "Acheter « " + g.name + " »", submit: "Enregistrer l'achat",
      intro: "L'achat est enregistré comme une dépense." + (saved > 0 ? " Épargne affectée à ce projet : " + esc(fmtMoney(saved)) + ". Choisis « Épargne » pour la dépenser." : ""),
      fields: [
        { name: "amount", label: "Prix payé (FCFA)", type: "number", min: 1, step: 1, value: g.target, required: true },
        { name: "acc", label: "Payé avec", type: "select", options: accOpts(), value: saved > 0 ? "savings" : "virtual" },
        { name: "date", label: "Date", type: "date", value: D.today(), max: D.today(), required: true }
      ],
      onSubmit(v) {
        const amount = Math.round(v.amount);
        if (!(amount > 0)) return "Le montant doit être supérieur à 0.";
        const t = { id: MP.uid(), at: new Date().toISOString(), type: "expense", amount, date: v.date, from: v.acc, to: null, category: "Achats", description: g.name, goalId: g.id };
        const save = () => { MP.db.transactions.push(t); g.status = "done"; g.boughtAt = v.date; MP.save(); MP.modal.closeAll(); MP.toast("Achat enregistré"); MP.refresh(); };
        const od = overdraft(t);
        if (od) { MP.confirm({ title: "Solde insuffisant", message: aname(od.account) + " passerait à " + fmtMoney(od.after) + ". Continuer ?", confirm: "Continuer" }).then((ok) => { if (ok) save(); }); return false; }
        save(); return false;
      } });
  }

  /* ---------- Rendu ---------- */
  function visibleTx() {
    let list = MP.db.transactions.slice();
    if (!st.all) list = list.filter((t) => D.month(t.date) === st.month);
    if (st.type) list = list.filter((t) => st.type === "transfer" ? isTransfer(t) : t.type === st.type);
    if (st.q) { const q = st.q.toLowerCase(); list = list.filter((t) => ((t.description || "") + " " + (t.category || "")).toLowerCase().indexOf(q) >= 0); }
    return list.sort((a, b) => b.date.localeCompare(a.date) || String(b.at).localeCompare(String(a.at)));
  }

  function txRow(t) {
    const tr = isTransfer(t), sign = t.type === "income" ? "+" : t.type === "expense" ? "−" : "";
    const cls = t.type === "income" ? "pos" : t.type === "expense" ? "neg" : "";
    const acc = tr ? esc(aname(t.from)) + " → " + esc(aname(t.to)) : esc(aname(t.to || t.from));
    return '<tr><td class="nowrap">' + esc(D.fmt(t.date, { day: "numeric", month: "short", year: "numeric" })) + '</td><td><div class="item-title">' + esc(t.description || t.category || TYPES[t.type]) + '</div><div class="item-sub">' + esc(t.category || "") + '</div></td><td><span class="pill ' + (tr ? "" : t.type === "income" ? "pos-pill" : "neg-pill") + '">' + TYPES[t.type] + '</span></td><td class="small muted">' + acc + '</td><td class="right nowrap ' + cls + '"><b>' + sign + " " + esc(fmtMoney(t.amount)) + '</b></td><td class="right nowrap"><button class="icon-btn" data-act="fin-edit" data-id="' + t.id + '" aria-label="Modifier cette opération">' + MP.icon("edit", 15) + '</button><button class="icon-btn" data-act="fin-del" data-id="' + t.id + '" aria-label="Supprimer cette opération">' + MP.icon("trash", 15) + "</button></td></tr>";
  }

  function goalCard(g) {
    const saved = Math.max(0, goalSaved(g)), pct = Math.min(100, MP.pct(saved, g.target)), done = g.status === "done", purchase = g.kind === "purchase";
    let hint = "";
    if (!done && g.deadline) {
      const days = D.diff(g.deadline, D.today()), left = Math.max(0, g.target - saved);
      if (left === 0) hint = "Objectif atteint.";
      else if (days < 0) hint = "Date dépassée de " + MP.plural(-days, "jour") + ".";
      else { const months = Math.max(1, Math.ceil(days / 30)); hint = "Il reste " + MP.plural(days, "jour") + " : environ " + fmtMoney(Math.ceil(left / months)) + " par mois pour y arriver."; }
    }
    return '<div class="card goal-card" style="--gc:' + esc(g.color || MP.color("finance")) + '"><div class="card-head"><div><h3>' + esc(g.name) + '</h3><div class="item-sub">' + (purchase ? "Projet d'achat" : "Objectif d'épargne") + (g.deadline ? " · pour le " + esc(D.fmt(g.deadline, { day: "numeric", month: "short", year: "numeric" })) : "") + '</div></div>' + (done ? '<span class="status st-Terminée">Acheté' + (g.boughtAt ? " le " + esc(D.short(g.boughtAt)) : "") + "</span>" : saved >= g.target ? '<span class="status st-Terminée">Atteint</span>' : "") + '</div><div class="row"><b>' + esc(fmtMoney(saved)) + '</b><span class="muted small">sur ' + esc(fmtMoney(g.target)) + " · " + pct + ' %</span></div><div class="progress mt-s"><span style="width:' + pct + "%;background:" + esc(g.color || "var(--page)") + '"></span></div>' + (hint ? '<p class="small muted mt-s">' + esc(hint) + "</p>" : "") + (g.notes ? '<p class="small muted">' + esc(g.notes) + "</p>" : "") +
      '<div class="btn-row mt-s">' + (done ? "" : '<button class="primary mini" data-act="fin-contrib" data-id="' + g.id + '">Épargner</button>' + (saved > 0 ? '<button class="secondary mini" data-act="fin-withdraw-goal" data-id="' + g.id + '">Retirer</button>' : "") + (purchase ? '<button class="secondary mini" data-act="fin-buy" data-id="' + g.id + '">Marquer acheté</button>' : "")) + '<button class="icon-btn" data-act="fin-edit-goal" data-id="' + g.id + '" aria-label="Modifier ' + esc(g.name) + '">' + MP.icon("edit", 15) + '</button><button class="icon-btn" data-act="fin-del-goal" data-id="' + g.id + '" aria-label="Supprimer ' + esc(g.name) + '">' + MP.icon("trash", 15) + "</button></div></div>";
  }

  function render() {
    const b = balances(), month = st.all ? null : st.month, sm = summary(month);
    const kpi = (label, v, sub, cls) => '<div class="card kpi-card ' + (cls || "") + '"><div class="kpi"><span class="label">' + label + '</span><span class="value ' + (v < 0 ? "neg" : "") + '">' + esc(fmtMoney(v)) + "</span>" + (sub ? '<span class="sub">' + sub + "</span>" : "") + "</div></div>";
    const top = '<div class="grid cols4">' + kpi("Argent liquide", b.cash, "Dans ta poche ou à la maison") + kpi("Argent virtuel", b.virtual, "Mobile Money, compte bancaire") + kpi("Épargne", b.savings, "Mis de côté (" + esc(fmtMoney(Math.max(0, savedFree()))) + " non affecté)") + kpi("Total disponible", b.total, "dont " + esc(fmtMoney(b.usable)) + " utilisable tout de suite", "accent") + "</div>";
    const acts = '<div class="card mt"><div class="row wrap"><div class="btn-row"><button class="primary" data-act="fin-add" data-type="income">' + MP.icon("plus", 16) + ' Revenu</button><button class="primary" data-act="fin-add" data-type="expense">' + MP.icon("plus", 16) + ' Dépense</button><button class="secondary" data-act="fin-add" data-type="transfer">' + MP.icon("swap", 16) + ' Transfert</button><button class="secondary" data-act="fin-add" data-type="deposit">Dépôt</button><button class="secondary" data-act="fin-add" data-type="withdrawal">Retrait</button></div><button class="ghost mini" data-act="fin-opening">Soldes de départ</button></div></div>';
    const months = monthsList(), cur = st.month;
    const nav = '<div class="card mt"><div class="row wrap"><div class="btn-row"><button class="icon-btn" data-act="fin-month" data-d="-1" aria-label="Mois précédent"' + (st.all ? " disabled" : "") + ">" + MP.icon("left", 18) + '</button><h2 class="agenda-title">' + (st.all ? "Toutes les périodes" : esc(D.parse(cur + "-01").toLocaleDateString("fr-FR", { month: "long", year: "numeric" }))) + '</h2><button class="icon-btn" data-act="fin-month" data-d="1" aria-label="Mois suivant"' + (st.all || cur >= D.month(D.today()) ? " disabled" : "") + ">" + MP.icon("right", 18) + '</button></div><div class="chips"><button class="chip ' + (st.all ? "active" : "") + '" data-act="fin-all">Tout afficher</button></div></div>' +
      '<div class="grid cols4 mt-s"><div class="kpi"><span class="label">Revenus</span><span class="value pos">' + esc(fmtMoney(sm.income)) + '</span></div><div class="kpi"><span class="label">Dépenses</span><span class="value neg">' + esc(fmtMoney(sm.expense)) + '</span></div><div class="kpi"><span class="label">Revenus − dépenses</span><span class="value ' + (sm.net < 0 ? "neg" : "pos") + '">' + esc(fmtMoney(sm.net)) + '</span></div><div class="kpi"><span class="label">Mis en épargne</span><span class="value">' + esc(fmtMoney(sm.saved)) + '</span><span class="sub">Les transferts ne sont pas des dépenses</span></div></div></div>';
    const list = visibleTx(), shown = list.slice(0, st.limit);
    const tfilters = [["", "Toutes"], ["income", "Revenus"], ["expense", "Dépenses"], ["transfer", "Transferts"]];
    const txCard = '<div class="card mt"><div class="card-head"><h2>Historique des transactions</h2><div class="chips">' + tfilters.map((f) => '<button class="chip ' + (st.type === f[0] ? "active" : "") + '" data-act="fin-type" data-type="' + f[0] + '">' + f[1] + "</button>").join("") + '</div></div><input class="search" type="search" placeholder="Rechercher (description, catégorie)" value="' + esc(st.q) + '" data-input="fin-search" aria-label="Rechercher une transaction">' +
      (shown.length ? '<div class="tablewrap mt-s"><table class="tx-table"><thead><tr><th>Date</th><th>Détail</th><th>Type</th><th>Compte</th><th class="right">Montant</th><th></th></tr></thead><tbody>' + shown.map(txRow).join("") + "</tbody></table></div>" + (list.length > shown.length ? '<button class="secondary mt-s" data-act="fin-more">Afficher plus (' + (list.length - shown.length) + " restantes)</button>" : "") : '<div class="empty mt-s"><b>' + (MP.db.transactions.length ? "Aucune transaction pour ce filtre" : "Aucune transaction") + "</b>" + (MP.db.transactions.length ? "Change de mois ou de filtre." : "Commence par renseigner tes soldes de départ, puis ajoute un revenu ou une dépense.") + "</div>") + "</div>";
    const savingsG = MP.db.goals.filter((g) => g.kind === "saving"), purchases = MP.db.goals.filter((g) => g.kind === "purchase");
    const goals = '<div class="grid cols2 mt"><div class="stack"><div class="card-head"><h2>Objectifs d\'épargne</h2><button class="secondary mini" data-act="fin-goal" data-kind="saving">' + MP.icon("plus", 14) + " Objectif</button></div>" + (savingsG.length ? savingsG.map(goalCard).join("") : '<div class="empty"><b>Aucun objectif d\'épargne</b>Un montant à atteindre, à ton rythme.</div>') + '</div><div class="stack"><div class="card-head"><h2>Projets d\'achat</h2><button class="secondary mini" data-act="fin-goal" data-kind="purchase">' + MP.icon("plus", 14) + " Projet</button></div>" + (purchases.length ? purchases.map(goalCard).join("") : '<div class="empty"><b>Aucun projet d\'achat</b>Un téléphone, des chaussures… suis ce que tu as déjà mis de côté.</div>') + "</div></div>";
    return top + acts + nav + txCard + goals;
  }

  MP.finance = { overdraft, balances, summary, series, expenseByCategory, monthsList, goalSaved, isTransfer, TYPES, ACCOUNTS, aname };

  const txById = (id) => MP.db.transactions.find((t) => t.id === id);
  const goalById = (id) => MP.db.goals.find((g) => g.id === id);
  MP.act("fin-add", (d) => txForm(d.type, null));
  MP.act("fin-edit", (d) => { const t = txById(d.id); if (t) txForm(t.type, t); });
  MP.act("fin-del", (d) => { const t = txById(d.id); if (!t) return; MP.confirm({ title: "Supprimer l'opération", message: TYPES[t.type] + " de " + fmtMoney(t.amount) + " du " + D.long(t.date) + " ? Les soldes seront recalculés.", danger: true, confirm: "Supprimer" }).then((ok) => { if (!ok) return; MP.db.transactions = MP.db.transactions.filter((x) => x.id !== t.id); MP.save(); MP.toast("Opération supprimée"); MP.refresh(); }); });
  MP.act("fin-opening", () => openingForm());
  MP.act("fin-month", (d) => { const m = D.parse(st.month + "-01"); m.setMonth(m.getMonth() + Number(d.d)); st.month = D.month(D.iso(m)); st.limit = 60; MP.refresh(); });
  MP.act("fin-all", () => { st.all = !st.all; st.limit = 60; MP.refresh(); });
  MP.act("fin-type", (d) => { st.type = d.type; st.limit = 60; MP.refresh(); });
  MP.act("fin-more", () => { st.limit += 60; MP.refresh(); });
  MP.act("fin-search", (_d, el) => { st.q = el.value; st.limit = 60; const pos = el.selectionStart; MP.refresh(); const n = MP.$(".search"); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* ignoré */ } } });
  MP.act("fin-goal", (d) => goalForm(d.kind, null));
  MP.act("fin-edit-goal", (d) => { const g = goalById(d.id); if (g) goalForm(g.kind, g); });
  MP.act("fin-contrib", (d) => { const g = goalById(d.id); if (g) contributeForm(g, false); });
  MP.act("fin-withdraw-goal", (d) => { const g = goalById(d.id); if (g) contributeForm(g, true); });
  MP.act("fin-buy", (d) => { const g = goalById(d.id); if (g) buyForm(g); });
  MP.act("fin-del-goal", (d) => { const g = goalById(d.id); if (!g) return; MP.confirm({ title: "Supprimer", message: "Supprimer « " + g.name + " » ? L'argent déjà épargné reste dans ton compte Épargne, sans affectation.", danger: true, confirm: "Supprimer" }).then((ok) => { if (!ok) return; MP.db.transactions.forEach((t) => { if (t.goalId === g.id) delete t.goalId; }); MP.db.goals = MP.db.goals.filter((x) => x.id !== g.id); MP.save(); MP.toast("Supprimé"); MP.refresh(); }); });

  MP.registerPage({ id: "finance", order: 5, label: "Finance", icon: "wallet", color: "finance", title: "Finance Center", subtitle: "Ton argent en FCFA : liquide, virtuel et épargne.", render });
})();
