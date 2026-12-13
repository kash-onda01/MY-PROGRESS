/* Settings : préférences, couleurs, exportation / importation JSON, version, réinitialisation avec confirmation. */
(function () {
  "use strict";
  const MP = window.MP, D = MP.d, esc = MP.esc;
  const MODS = [["agenda", "Agenda"], ["sport", "Sport"], ["study", "Études"], ["finance", "Finance"], ["hygiene", "Hygiène"], ["tasks", "Tâches"], ["home", "Accueil"], ["stats", "Statistiques"], ["history", "Historique"], ["settings", "Paramètres"], ["rewards", "Récompenses"]];
  const BACKUP = () => MP.KEY + "_BACKUP_LAST";
  let persisted = null;

  const counts = (d) => ({ tâches: d.tasks.length, "transactions": d.transactions.length, "séances de sport": d.workouts.length, habitudes: d.habits.length, matières: d.subjects.length, "événements": d.events.length });
  const countText = (d) => Object.entries(counts(d)).map(([k, v]) => v + " " + k).join(" · ");

  /* Copie de sécurité unique, conservée dans ce navigateur avant une importation ou une réinitialisation. */
  function saveBackup(reason) {
    try { MP.store.set(BACKUP(), JSON.stringify({ reason, at: new Date().toISOString(), data: MP.db })); return true; } catch (e) { return false; }
  }
  function readBackup() { try { const t = MP.store.get(BACKUP()); return t ? JSON.parse(t) : null; } catch (e) { return null; } }

  function download(name, text, type) {
    const blob = new Blob([text], { type: type || "application/json" }), url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function exportData() {
    MP.db.meta.lastExport = new Date().toISOString(); MP.save();
    download("MY_PROGRESS_sauvegarde_" + D.today() + ".json", MP.exportData());
    MP.toast("Sauvegarde exportée"); MP.refresh();
  }

  function importFile(file) {
    const rd = new FileReader();
    rd.onerror = () => MP.toast("Impossible de lire ce fichier.", "error");
    rd.onload = () => {
      let d; try { d = MP.parseImport(String(rd.result)); } catch (e) { MP.toast(e.message || "Fichier de sauvegarde invalide.", "error"); return; }
      MP.confirm({ title: "Restaurer cette sauvegarde ?", html: "Le fichier contient : <b>" + esc(countText(d)) + "</b>.<br>Toutes tes données actuelles seront remplacées. Une copie de sécurité de tes données actuelles est conservée dans ce navigateur.", confirm: "Remplacer mes données", danger: true }).then((ok) => {
        if (!ok) return;
        saveBackup("Avant importation"); MP.replaceData(d); MP.toast("Sauvegarde restaurée");
      });
    };
    rd.readAsText(file);
  }

  function prefsForm() {
    const s = MP.db.settings;
    MP.form({ title: "Préférences", submit: "Enregistrer",
      fields: [
        { name: "userName", label: "Ton prénom (pour l'accueil)", type: "text", value: s.userName || "", maxlength: 30 },
        { name: "gridStart", label: "Début de la grille de l'agenda (heure)", type: "number", min: 0, max: 22, step: 1, value: s.gridStart },
        { name: "gridEnd", label: "Fin de la grille de l'agenda (heure)", type: "number", min: 1, max: 24, step: 1, value: s.gridEnd },
        { name: "sportStart", label: "Heure habituelle des séances de sport", type: "time", value: s.sportStart },
        { name: "sportDuration", label: "Durée prévue d'une séance (min)", type: "number", min: 15, max: 240, step: 5, value: s.sportDuration },
        { name: "sportTimesNote", type: "note", html: "<b>Heure du sport selon le jour</b> (facultatif) : laisse vide pour garder l'heure habituelle. Tu peux aussi poser un créneau « Sport » où tu veux dans l'Agenda." },
        ...D.DAYS.map((d, i) => ({ name: "sportT" + i, label: "Séance le " + d.toLowerCase(), type: "time", value: (s.sportTimes || {})[i] || "" })),
        { name: "skin", label: "Style de l'application", type: "select", options: [{ value: "cartoon", label: "Cartoon : personnages rigolos" }, { value: "medieval", label: "Médiéval : bois, parchemin et dragons" }, { value: "plain", label: "Sobre : sans décor" }], value: MP.skin ? MP.skin() : s.cartoon === false ? "plain" : "cartoon" },
        { name: "navNote", type: "note", html: "<b>Menu du bas (téléphone)</b> : choisis les 3 pages que tu veux sous le pouce. Le bouton « + » (ajout rapide) et « Plus » (toutes les pages) sont toujours là." },
        ...[0, 1, 2].map((i) => ({ name: "nav" + (i + 1), label: "Raccourci " + (i + 1), type: "select", options: MP.nav.filter((q) => q.id !== "settings").map((q) => ({ value: q.id, label: q.label })), value: (MP.phone ? MP.phone.favs() : ["home", "agenda", "sport"])[i] })),
        { name: "fx", label: "Animations de célébration (confettis, niveau, médailles, records…)", type: "checkbox", value: s.fx !== false },
        { name: "haptics", label: "Petite vibration au toucher (téléphone, si ton appareil le permet)", type: "checkbox", value: s.haptics !== false },
        { name: "ringStudyMin", label: "Objectif d'étude du jour (minutes, anneau Études)", type: "number", min: 5, max: 600, value: s.ringStudyMin || 30 },
        { name: "theme", label: "Thème de saison (décor discret)", type: "select", options: [{ value: "auto", label: "Automatique selon la date" }, { value: "none", label: "Aucun" }, { value: "fetes", label: "Fêtes de fin d'année" }, { value: "seche", label: "Saison sèche" }, { value: "pluie", label: "Saison des pluies" }], value: s.theme || "auto", hint: "Seulement des petites particules qui flottent, désactivées si les animations sont coupées." },
        { name: "backupReminder", label: "Me rappeler d'exporter une sauvegarde chaque semaine", type: "checkbox", value: s.backupReminder !== false }
      ],
      onSubmit(v) {
        if (v.gridEnd <= v.gridStart) return "La fin de la grille doit être après le début.";
        const navFav = [v.nav1, v.nav2, v.nav3]; if (new Set(navFav).size < 3) return "Choisis trois pages différentes pour le menu du bas.";
        Object.assign(s, { userName: v.userName || "", gridStart: Math.round(v.gridStart), gridEnd: Math.round(v.gridEnd), sportStart: v.sportStart || "17:00", sportDuration: Math.round(v.sportDuration || 60), skinNotice: true, navFav: navFav, skin: ["cartoon", "medieval", "plain"].indexOf(v.skin) >= 0 ? v.skin : "cartoon", cartoon: v.skin !== "medieval" && v.skin !== "plain", fx: !!v.fx, haptics: !!v.haptics, ringStudyMin: Math.round(v.ringStudyMin || 30), backupReminder: !!v.backupReminder, theme: v.theme || "auto", sportTimes: D.DAYS.reduce((m, _, i) => { if (v["sportT" + i]) m[i] = v["sportT" + i]; return m; }, {}) });
        MP.save(); MP.toast("Préférences enregistrées"); MP.refresh();
      } });
  }

  function resetForm() {
    MP.form({ title: "Réinitialiser l'application", submit: "Tout effacer", cancel: "Garder mes données",
      intro: "Cette action efface <b>toutes</b> tes données (agenda, séances, tâches, habitudes, études, finances, préférences). Une copie de sécurité reste dans ce navigateur, mais exporte d'abord une sauvegarde par précaution.",
      fields: [{ name: "word", label: "Tape RÉINITIALISER pour confirmer", type: "text", required: true }],
      onSubmit(v) {
        if (String(v.word).trim().toUpperCase() !== "RÉINITIALISER" && String(v.word).trim().toUpperCase() !== "REINITIALISER") return "Le mot de confirmation ne correspond pas.";
        saveBackup("Avant réinitialisation"); MP.replaceData(MP.defaults()); MP.toast("Application réinitialisée"); MP.go("home");
      } });
  }

  function size() { try { return Math.round((MP.store.get(MP.KEY) || "").length / 1024); } catch (e) { return 0; } }

  function render() {
    const db = MP.db, m = db.meta, bk = readBackup();
    if (persisted === null && navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then((p) => { persisted = p; if (MP.page === "settings") MP.refresh(); }).catch(() => { persisted = false; });
    const sw = "serviceWorker" in navigator && /^https?:$/.test(location.protocol) ? "Disponible (mode hors ligne actif après la première visite)" : "Non utilisé : l'application s'ouvre directement depuis tes fichiers, tout fonctionne hors ligne";
    return '<div class="grid cols2">' +
      '<div class="card"><div class="card-head"><h2>Préférences</h2><button class="secondary mini" data-act="set-prefs">Modifier</button></div><dl class="ex-facts"><dt>Prénom</dt><dd>' + (esc(db.settings.userName) || '<span class="muted">non renseigné</span>') + "</dd><dt>Grille d'agenda</dt><dd>" + db.settings.gridStart + " h – " + db.settings.gridEnd + " h</dd><dt>Style</dt><dd>" + ({ cartoon: "Cartoon", medieval: "Médiéval", plain: "Sobre" }[db.settings.skin] || "Cartoon") + "</dd><dt>Séance de sport</dt><dd>" + esc(db.settings.sportStart) + " · " + db.settings.sportDuration + " min</dd></dl></div>" +
      '<div class="card"><div class="card-head"><h2>Couleurs des modules</h2><button class="ghost mini" data-act="set-colors-reset">Valeurs par défaut</button></div><div class="color-grid">' + MODS.map((x) => '<label class="color-pick"><input type="color" value="' + esc(MP.color(x[0])) + '" data-change="set-color" data-k="' + x[0] + '" aria-label="Couleur ' + x[1] + '"><span>' + x[1] + "</span></label>").join("") + "</div></div>" +
      '<div class="card"><div class="card-head"><h2>Sauvegarde et restauration</h2></div><p class="muted small">Tes données vivent uniquement dans ce navigateur, sur cet appareil. Exporte une sauvegarde régulièrement : c\'est ta protection si le navigateur efface ses données.</p><p class="small">Contenu actuel : ' + esc(countText(db)) + ' · ' + size() + ' Ko.<br>Dernière exportation : <b>' + (m.lastExport ? esc(D.long(D.iso(new Date(m.lastExport)))) : "jamais") + '</b></p><div class="btn-row"><button class="primary" data-act="set-export">' + MP.icon("download", 16) + ' Exporter (JSON)</button><button class="secondary" data-act="set-import">' + MP.icon("upload", 16) + ' Importer…</button></div><input type="file" id="importFile" accept=".json,application/json" hidden>' + (bk ? '<hr class="sep"><p class="small muted">Copie de sécurité du ' + esc(D.long(D.iso(new Date(bk.at)))) + " (" + esc(bk.reason) + ").</p><button class=\"secondary mini\" data-act=\"set-restore-backup\">Restaurer cette copie</button>" : "") + "</div>" +
      (MP.sync ? MP.sync.card() : "") +
      '<div class="card"><div class="card-head"><h2>Informations de version</h2></div><dl class="ex-facts"><dt>Application</dt><dd>MY PROGRESS ' + esc(MP.VERSION) + "</dd><dt>Format des données</dt><dd>version " + m.schema + " (migrations automatiques)</dd><dt>Créée le</dt><dd>" + esc(m.createdAt ? D.long(D.iso(new Date(m.createdAt))) : "—") + "</dd><dt>Dernier enregistrement</dt><dd>" + esc(m.updatedAt ? new Date(m.updatedAt).toLocaleString("fr-FR") : "—") + "</dd><dt>Stockage</dt><dd>" + (MP.persistent ? "Local, actif" + (persisted === true ? " (protégé contre l'effacement automatique)" : "") : '<span class="neg">Indisponible</span>') + "</dd><dt>Hors ligne</dt><dd>" + esc(sw) + "</dd></dl></div></div>" +
      '<div class="card mt"><h2>Crédits et licences</h2><p class="small muted">Carte musculaire : <a href="https://github.com/emmorts/body-muscles" target="_blank" rel="noopener">@emmorts/body-muscles</a>, d\'après Body Muscles d\'Ivan Vulović (Apache License 2.0). Images d\'exercices : <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener">free-exercise-db</a> (domaine public, Unlicense). Les textes de la bibliothèque et du programme sont rédigés pour cette application ; les dosages sont des repères généraux, pas des prescriptions médicales. Les textes complets des licences sont dans le dossier « licenses ».</p></div>' +
      '<div class="card mt danger-zone"><div class="card-head"><div><h2>Zone sensible</h2><p class="muted small">Efface toutes les données de l\'application, après confirmation.</p></div><button class="danger" data-act="set-reset">Réinitialiser l\'application</button></div></div>';
  }

  MP.act("set-prefs", () => prefsForm());
  MP.act("set-export", () => exportData());
  MP.act("set-import", () => { const f = MP.$("#importFile"); if (f) f.click(); });
  MP.act("set-reset", () => resetForm());
  MP.act("set-colors-reset", () => { MP.db.settings.colors = Object.assign({}, MP.DEFAULT_COLORS); MP.applyTheme(); MP.save(); MP.refresh(); });
  MP.act("set-restore-backup", () => { const bk = readBackup(); if (!bk) return; MP.confirm({ title: "Restaurer la copie de sécurité", message: "Remplacer les données actuelles par la copie du " + D.long(D.iso(new Date(bk.at))) + " ?", danger: true, confirm: "Restaurer" }).then((ok) => { if (!ok) return; try { const d = MP.migrate(bk.data); saveBackup("Avant restauration de la copie"); MP.replaceData(d); MP.toast("Copie restaurée"); } catch (e) { MP.toast("Copie illisible.", "error"); } }); });
  MP.actions["set-color"] = (d, el) => { MP.db.settings.colors[d.k] = el.value; MP.applyTheme(); MP.save(); };
  document.addEventListener("change", (e) => { if (e.target && e.target.id === "importFile" && e.target.files && e.target.files[0]) { importFile(e.target.files[0]); e.target.value = ""; } });

  MP.registerPage({ id: "settings", order: 99, bottom: true, label: "Paramètres", icon: "gear", color: "settings", title: "Paramètres", subtitle: "Préférences, couleurs, sauvegarde et informations.", render });
})();
