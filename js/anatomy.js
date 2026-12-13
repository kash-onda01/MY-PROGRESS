/* Carte musculaire interactive : rendu SVG des régions du modèle @emmorts/body-muscles (Apache-2.0, d'après Ivan Vulović).
   Les tracés (data/anatomy.js) sont de vraies régions anatomiques ; ce fichier ajoute les noms français, le regroupement en
   groupes musculaires d'entraînement et la sélection (région cliquée + côté opposé en bleu soutenu, groupe en bleu clair). */
(function () {
  "use strict";
  const MP = window.MP, esc = MP.esc, A = window.MP_ANATOMY;

  const GROUPS = ["Pectoraux", "Épaules", "Biceps", "Triceps", "Dos", "Quadriceps", "Ischio-jambiers", "Fessiers", "Adducteurs", "Mollets", "Abdominaux"];

  /* Préfixe de l'identifiant de région → groupe d'entraînement (null = région non travaillée spécifiquement). */
  const GROUP_RULES = [
    ["chest-", "Pectoraux"], ["shoulder-", "Épaules"], ["deltoid-", "Épaules"], ["biceps-", "Biceps"], ["forearm", "Biceps"],
    ["triceps-", "Triceps"], ["abs-", "Abdominaux"], ["obliques-", "Abdominaux"], ["serratus-", "Abdominaux"],
    ["hip-flexor-", "Quadriceps"], ["quads-", "Quadriceps"], ["adductors-", "Adducteurs"], ["tibialis-", "Mollets"], ["calves-", "Mollets"],
    ["hamstrings-", "Ischio-jambiers"], ["gluteus-", "Fessiers"], ["traps-", "Dos"], ["lats-", "Dos"], ["spine", "Dos"], ["lower-back-", "Dos"]
  ];
  const NAMES = {
    "head-back": "Tête (arrière)", head: "Tête", face: "Visage", neck: "Cou", nape: "Nuque",
    "shoulder-front": "Épaule · faisceau antérieur", "shoulder-side": "Épaule · faisceau latéral", "deltoid-rear": "Épaule · faisceau postérieur",
    "chest-upper": "Pectoral · haut (claviculaire)", "chest-lower": "Pectoral · bas", biceps: "Biceps",
    "triceps-long": "Triceps · longue portion", "triceps-lateral": "Triceps · portion latérale",
    "forearm-flexors": "Avant-bras · fléchisseurs", "forearm-extensors": "Avant-bras · extenseurs", forearm: "Avant-bras",
    "abs-upper": "Abdominaux · haut", "abs-lower": "Abdominaux · bas", "serratus-anterior": "Dentelé antérieur", obliques: "Obliques",
    "hip-flexor": "Fléchisseur de la hanche", quads: "Quadriceps", adductors: "Adducteurs", "tibialis-anterior": "Tibial antérieur",
    "traps-upper": "Trapèze · haut", "traps-mid": "Trapèze · milieu", "traps-lower": "Trapèze · bas",
    "lats-upper": "Grand dorsal · haut", "lats-mid": "Grand dorsal · milieu", "lats-lower": "Grand dorsal · bas",
    spine: "Colonne vertébrale", "lower-back-erectors": "Lombaires (érecteurs du rachis)", "lower-back-ql": "Carré des lombes",
    "gluteus-medius": "Moyen fessier", "gluteus-maximus": "Grand fessier",
    "calves-gastroc-medial": "Mollet · jumeau interne", "calves-gastroc-lateral": "Mollet · jumeau externe", "calves-soleus": "Soléaire",
    "hamstrings-medial": "Ischio-jambiers · internes", "hamstrings-lateral": "Ischio-jambiers · externes",
    foot: "Pied", "foot-back": "Pied", knee: "Genou", "knee-back": "Genou", elbow: "Coude", hand: "Main", "hand-back": "Main"
  };
  const base = (id) => id.replace(/-(left|right)$/, "");
  const sideOf = (id) => (/-left$/.test(id) ? "gauche" : /-right$/.test(id) ? "droit" : "");
  const frName = (id) => (NAMES[base(id)] || base(id)) + (sideOf(id) ? " · côté " + sideOf(id) : "");
  const frBase = (id) => NAMES[base(id)] || base(id);
  const groupOf = (id) => { for (const r of GROUP_RULES) if (id.indexOf(r[0]) === 0) return r[1]; return null; };
  const pairOf = (id) => (/-left$/.test(id) ? id.replace(/-left$/, "-right") : /-right$/.test(id) ? id.replace(/-right$/, "-left") : null);

  const regions = A.front.concat(A.back);
  const exists = {}; regions.forEach((r) => (exists[r.id] = true));

  /* opts : { group: groupe en surbrillance, selected: [identifiants de régions sélectionnées] } */
  function svg(opts) {
    opts = opts || {};
    const sel = {}; (opts.selected || []).forEach((i) => (sel[i] = true));
    const path = (r) => {
      const g = groupOf(r.id), cls = "reg" + (g ? " act" : " off") + (g && g === opts.group ? " grp" : "") + (sel[r.id] ? " sel" : "");
      const name = frName(r.id);
      if (!g) return '<path class="' + cls + '" d="' + r.path + '"><title>' + esc(name) + "</title></path>";
      return '<path class="' + cls + '" d="' + r.path + '" tabindex="0" role="button" aria-pressed="' + (sel[r.id] ? "true" : "false") + '" aria-label="' + esc(name + " · " + g) + '" data-act="anat-region" data-id="' + r.id + '"><title>' + esc(name + " · " + g) + "</title></path>";
    };
    return '<svg class="anat" viewBox="-0.5 -0.5 70 94" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Carte musculaire : vue de face à gauche, vue de dos à droite"><g>' + A.front.map(path).join("") + "</g><g>" + A.back.map(path).join("") + "</g></svg>";
  }

  MP.anatomy = { GROUPS, groupOf, frName, frBase, pairOf, svg, exists: (id) => !!exists[id], regionCount: regions.length };
})();
