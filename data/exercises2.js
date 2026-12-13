/* MY PROGRESS v1.6.0 — bibliothèque étendue du Sport Center.
   - Ajoute ~50 exercices à window.MP_EXERCISES (équipement autorisé uniquement :
     barre murale en supination, sac chargé de livres, bouteilles 1,5 / 5 / 10 L, tapis, poids du corps).
   - Corrige quelques anciens exercices qui demandaient une chaise, un banc ou un support.
   - Chaque exercice peut porter : why (pourquoi), proof (niveau de preuve), ev (sources), photo, fig.
   Les sources ne sont citées que si je les ai réellement lues ; sinon, proof = "usage". */
(function () {
  "use strict";
  const E = window.MP_EXERCISES;
  if (!E) return;

  const BAR = "Barre de traction murale (prise supination)";
  const BAG = "Sac à dos chargé de livres";

  /* ---------- Sources réellement consultées ---------- */
  E.sources = {
    COR20: { t: "Coratella et al., 2020 — EMG des élévations latérales (10 bodybuilders de compétition)", u: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7503819/" },
    FRO25: { t: "Frontiers in Physiology, 2025 — élévations latérales haltère vs câble (24 sujets, 8 semaines)", u: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12277279/" },
    KIK17: { t: "Kikuchi & Nakazato, 2017 — pompes vs développé couché à faible charge (8 semaines)", u: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5812864" },
    MAE22: { t: "Maeo et al., 2022 — triceps au-dessus de la tête vs poulie (résumé BarBend)", u: "https://barbend.com/overhead-triceps-extensions-vs-pushdowns-muscle-growth-study" },
    KAS25: { t: "Kassiano et al., 2025 — curl incliné vs curl pupitre (résumé BarBend, peu de détails)", u: "https://barbend.com/news/preacher-vs-incline-biceps-curls/" },
    GRG20: { t: "Grgic, 2020 — charges légères vs lourdes jusqu'à l'échec (méta-analyse, fibres musculaires)", u: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7706639" },
    SNA17: { t: "Snarr et al., 2017 — EMG de tractions (grand dorsal ≈ 80–85 % de la contraction maximale)", u: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5548150" },
    YOU08: { t: "Youdas et al., 2008 — EMG d'exercices abdominaux", u: "https://www.stmarys.ac.uk/document-library/pdfs/emg-of-trunk-exercises-and-implications.pdf" },
    SCH13: { t: "Schoenfeld et al., 2013 — « reverse fly » : prise neutre vs pronation", u: "https://scholars.nova.edu/en/publications/effect-of-hand-position-on-emg-activity-of-the-posterior-shoulder/" },
    PLO23: { t: "Plotkin et al., 2023 — hip thrust vs squat (fessiers, quadriceps)", u: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10593473/" },
    MAC21: { t: "Mackey & Riemann, 2021 — split squat bulgare vs squat", u: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8136570" },
    BWF: { t: "r/bodyweightfitness — Recommended Routine (copie du wiki du forum)", u: "https://redditbwf.github.io/wiki/recommended_routine.html" }
  };
  E.proofLabels = {
    direct: "Étude directe sur ce mouvement (ou presque)",
    indirect: "Étude sur un mouvement proche — adapté à ton matériel",
    usage: "Usage courant (coachs, forums) — pas d'étude trouvée"
  };

  /* ---------- Corrections des anciens exercices (matériel autorisé) ---------- */
  const NOCHAIR = "Exclu de ton programme : nécessite une chaise, un banc ou un support surélevé qui ne fait pas partie de ton matériel (barre, sac, bouteilles, tapis).";
  const PATCH = {
    "Incline_Push-Up": {
      eq: "Mur (appui très stable)",
      how: ["Place les mains contre un mur, un peu plus larges que les épaules, bras tendus.", "Recule les pieds jusqu'à former une ligne droite de la tête aux talons.", "Fléchis les coudes pour amener la poitrine vers le mur en 2–3 secondes.", "Repousse jusqu'aux bras tendus."],
      err: ["Bassin qui s'affaisse.", "Pieds qui glissent : sol antidérapant.", "Coudes écartés à 90°."],
      easy: "Pieds plus proches du mur.", hard: "Pieds plus loin du mur, puis pompes sur les genoux.", alt: ["Knee_Push-Up", "Pushups"]
    },
    "Incline_Push-Up_Close-Grip": { eq: "Mur", how: ["Mains contre un mur, rapprochées à la largeur des épaules ou un peu moins.", "Corps aligné, descends en gardant les coudes près du tronc.", "Repousse jusqu'à l'extension."], err: ["Bassin qui tombe.", "Pieds qui glissent."], easy: "Pieds plus proches du mur.", hard: "Pompes serrées au sol.", alt: ["Push-Ups_-_Close_Triceps_Position", "Diamond_Push-Up"] },
    "Push-Ups_With_Feet_Elevated": { unavailable: NOCHAIR + " Utilise les pompes tempo, archer ou pseudo-planche pour progresser.", alt: ["Tempo_Push-Up", "Archer_Push-Up"] },
    Bench_Dips: { unavailable: NOCHAIR + " Utilise les pompes diamant ou l'extension au-dessus de la tête.", alt: ["Diamond_Push-Up", "Overhead_Triceps_Extension"] },
    "Step-up_with_Knee_Raise": { unavailable: NOCHAIR + " Utilise les fentes ou le pont fessier lesté.", alt: ["Dumbbell_Rear_Lunge", "Loaded_Glute_Bridge"] },
    "Dumbbell_Seated_One-Leg_Calf_Raise": { unavailable: NOCHAIR + " Utilise les mollets debout (une jambe).", alt: ["Standing_Dumbbell_Calf_Raise", "Single_Leg_Calf_Raise_Loaded"] },
    Pullups: { unavailable: "Exclu : ta barre n'autorise que la traction en supination (pas de pronation, prise neutre ni prise large). Utilise la traction en supination.", easy: "Traction en supination ou négatives.", hard: "Traction en supination lestée.", alt: ["Chin-Up", "Weighted_Chin-Up"] },
    "Chin-Up": {
      how: ["Saisis la barre paumes vers toi, mains à la largeur des épaules, bras tendus.", "Abaisse d'abord les omoplates, puis tire en amenant le menton au niveau de la barre, coudes vers les côtes.", "Redescends en 3 secondes jusqu'à l'extension des bras.", "Si tu ne peux pas encore tirer : fais les négatives (descente lente) et les suspensions."],
      easy: "Négatives lentes, suspension active, rowing avec sac.", hard: "Pause 1 s en haut, descente en 4 s, puis lest dans le sac.", alt: ["Chin-Up_Negative", "Weighted_Chin-Up"],
      why: "Les tractions sollicitent très fortement le grand dorsal (≈ 80–85 % de la contraction maximale dans l'étude de Snarr 2017). Cette étude utilisait des tractions en pronation : je n'ai pas trouvé d'étude qui compare directement ta traction en supination. C'est la seule traction autorisée par ta barre, donc elle reste la base du dos.", ev: ["SNA17", "BWF"], proof: "indirect"
    },
    "One-Arm_Dumbbell_Row": {
      eq: BAG + " ou bouteille de 5 / 10 L ; une main libre sur la cuisse (pas besoin de chaise)",
      how: ["Un pied devant, l'autre derrière, genoux souples, buste penché à 45°, main libre appuyée sur la cuisse avant, dos plat.", "Prends le sac par la poignée (ou une bouteille), bras tendu.", "Tire vers la hanche en rapprochant l'omoplate de la colonne.", "Redescends lentement sans tourner le buste."],
      easy: "Sac moins chargé.", hard: "Plus de livres, pause 1 s en haut, descente 3 s.",
      why: "Rowing unilatéral : charge réglable avec le sac, travail du grand dorsal et du haut du dos que la traction seule ne couvre pas. Usage courant ; pas d'étude citée.", proof: "usage"
    },
    "Bent_Over_Two-Dumbbell_Row": { easy: "Rowing un bras avec la main sur la cuisse.", hard: "Charge plus lourde, pause 1 s, descente 3 s." },
    Bodyweight_Squat: { easy: "Squat à amplitude réduite, mains contre un mur.", hard: "Squat avec sac (Backpack_Squat) ou tempo 4 s." },
    Split_Squat_with_Dumbbells: { eq: "Tapis ; sac ou bouteilles facultatifs ; mur pour l'équilibre", easy: "Amplitude réduite, main sur un mur.", hard: "Charge dans le sac, descente en 4 s, pause 1 s en bas.", alt: ["Dumbbell_Rear_Lunge", "Walking_Lunge"], why: "La variante bulgare (pied arrière surélevé) demande un support que tu n'as pas. Le split squat classique garde l'extension de hanche unilatérale (étude de Mackey & Riemann 2021 sur la version bulgare).", ev: ["MAC21"], proof: "indirect" },
    Pushups: { why: "À charge relative égale (40 % du max), 8 semaines à 2 séances par semaine, les pompes ont donné une croissance du pectoral comparable au développé couché (≈ +18 % contre +19 % d'épaisseur) chez 18 hommes non entraînés (Kikuchi & Nakazato 2017).", ev: ["KIK17", "BWF"], proof: "direct" },
    Side_Lateral_Raise: {
      how: ["Debout, une bouteille dans chaque main, bras presque tendus (coudes très légèrement fléchis), pouces vers l'avant.", "Lève les bras sur les côtés jusqu'à la hauteur des épaules, sans élan ni haussement d'épaules.", "Redescends en 2 à 3 secondes et garde la tension en bas.", "Si tu ne sens plus le côté de l'épaule : charge plus légère, plus de répétitions."],
      err: ["Charge trop lourde qui oblige à balancer le buste.", "Épaules qui haussent.", "Coudes fléchis à 90° : l'EMG de Coratella 2020 montre moins d'activation du deltoïde moyen."],
      easy: "Bouteilles de 1,5 L ou sans charge.", hard: "Un peu plus de charge par petits paliers (+500 ml d'eau), puis pause 1 s en haut et descente en 4 s.",
      why: "Bras tendus, pouces vers l'avant (rotation neutre) = l'une des activations du deltoïde moyen les plus élevées, alors que coude fléchi à 90° et élévation frontale sont les plus basses (Coratella 2020, 10 bodybuilders). L'étude de 2025 (24 sujets, 8 semaines, ~5 séries par bras et par séance jusqu'à l'échec, 12–16 rép.) donne ≈ +3 à +5 % d'épaisseur du deltoïde latéral avec haltère comme avec câble : une charge légère portée près de l'échec suffit, d'où les bouteilles.", ev: ["COR20", "FRO25", "GRG20"], proof: "direct"
    },
    Reverse_Flyes: {
      how: ["Penche le buste depuis les hanches, dos plat, bras pendants, une bouteille dans chaque main, paumes face à face (prise neutre).", "Écarte les bras sur les côtés en rapprochant les omoplates, coudes légèrement fléchis.", "Marque 1 s en haut, redescends lentement."],
      why: "En « reverse fly » à la machine (19 hommes entraînés), la prise neutre a activé davantage le deltoïde postérieur et l'infra-épineux que la pronation (Schoenfeld 2013) : garde les paumes face à face.", ev: ["SCH13"], proof: "direct"
    },
    Butt_Lift_Bridge: { why: "Le hip thrust avec barre a donné des gains de fessiers comparables au squat dans une étude de 2023 (Plotkin et al.) ; le pont fessier lesté au sol en est la version à la maison, avec moins d'amplitude.", ev: ["PLO23"], proof: "indirect" },
    Crunches: { why: "Dans l'étude d'EMG de Youdas 2008, le crunch active bien le droit de l'abdomen mais moins que le roll-out ; à garder pour la variété, pas comme exercice principal.", ev: ["YOU08"], proof: "indirect" },
    Side_Bridge: { why: "Planche latérale : activation modérée des obliques et stabilité du tronc avec peu de contrainte sur le dos (Youdas 2008).", ev: ["YOU08"], proof: "indirect" },
    Hanging_Leg_Raise: { eq: BAR + " — suspension comme pour tes tractions", why: "Non mesuré dans mes sources ; le relevé de jambes suspendu est un standard du travail des abdominaux bas. Si la suspension en supination te fait mal aux coudes ou aux épaules, fais le relevé de jambes au sol.", proof: "usage" }
  };
  Object.keys(PATCH).forEach((id) => { if (E.byId[id]) Object.assign(E.byId[id], PATCH[id]); });
  const DEF_FIG = "Photos d'une base libre : l'haltère, le banc ou le support de la photo est remplacé chez toi par une bouteille, le sac ou le sol.";
  E.list.forEach((e) => { if (!e.fig && /Dumbbell|Bench|Feet_Elevated|Step-up/.test(e.id)) e.fig = DEF_FIG; });

  /* ---------- Nouveaux exercices ---------- */
  const N = [
    /* ===== PECTORAUX ===== */
    { id: "Knee_Push-Up", name: "Pompes sur les genoux", m: "Pectoraux", s: ["Triceps", "Épaules", "Abdominaux"], lvl: "Débutant", eq: "Tapis", unit: "reps", reps: [8, 15], rest: 60,
      how: ["Genoux sur le tapis, mains sous les épaules, corps en ligne des genoux à la tête.", "Descends la poitrine vers le sol en 3 secondes, coudes à 45° du tronc.", "Repousse jusqu'aux bras tendus sans cambrer."],
      err: ["Fesses qui montent ou bassin qui s'affaisse.", "Amplitude trop courte."], easy: "Pompes contre un mur.", hard: "Pompes classiques.", alt: ["Incline_Push-Up", "Pushups"],
      why: "Même mouvement que la pompe classique avec une charge réduite : tu construis la technique et la force pour passer à la pompe complète (règle du forum r/bodyweightfitness : on passe à la variante suivante à 3 × 8 propres).", ev: ["KIK17", "BWF"], proof: "indirect" },
    { id: "Tempo_Push-Up", name: "Pompes tempo (descente 4 s, pause 1 s)", m: "Pectoraux", s: ["Triceps", "Épaules", "Abdominaux"], lvl: "Intermédiaire", eq: "Tapis", unit: "reps", reps: [5, 10], rest: 90, photo: "Pushups",
      how: ["Position de pompe, corps gainé de la tête aux talons.", "Descends en comptant 4 secondes jusqu'à frôler le sol.", "Marque 1 seconde sans te poser, puis repousse en 1 seconde."],
      err: ["Se laisser tomber sur la fin de la descente.", "Hanches qui se creusent avec la fatigue."], easy: "Même tempo sur les genoux.", hard: "Pompes lestées ou pompes archer.", alt: ["Pushups", "Weighted_Push-Up"],
      why: "Sans charge supplémentaire, ralentir la descente augmente le temps sous tension. Les pompes donnent une croissance comparable au développé couché à charge relative égale (Kikuchi & Nakazato 2017). Ralentir le tempo est un levier de progression courant, en plus du changement de variante.", ev: ["KIK17", "BWF"], proof: "indirect" },
    { id: "Archer_Push-Up", name: "Pompes archer", m: "Pectoraux", s: ["Triceps", "Épaules", "Abdominaux"], lvl: "Avancé", eq: "Tapis", unit: "reps", reps: [3, 8], rest: 105, per: true,
      how: ["Mains très écartées, bras tendus.", "Fléchis le coude d'un côté et décale le buste vers cette main : l'autre bras reste tendu et sert d'appui.", "Repousse puis passe de l'autre côté."],
      err: ["Bras « tendu » qui plie.", "Buste qui tourne au lieu de se déplacer sur le côté."], easy: "Pompes mains écartées ou archer à amplitude réduite.", hard: "Pause 2 s en bas, puis pompe à un bras.", alt: ["Push-Up_Wide", "Single-Arm_Push-Up"],
      why: "Variante unilatérale : charge plus élevée sur un bras sans matériel, pour continuer à progresser quand les pompes simples sont trop faciles.", ev: ["BWF"], proof: "usage" },
    { id: "Weighted_Push-Up", name: "Pompes lestées (sac sur le dos)", m: "Pectoraux", s: ["Triceps", "Épaules", "Abdominaux"], lvl: "Avancé", eq: BAG + " porté sur le dos, bretelles serrées", unit: "reps", reps: [6, 12], rest: 90, photo: "Pushups",
      how: ["Cale les livres contre le dos du sac, mets-le sur le dos et serre les deux bretelles.", "Pompe classique : coudes à 45°, la poitrine frôle le sol.", "Descends en 2–3 secondes, repousse sans que le sac glisse vers la nuque."],
      err: ["Sac qui glisse : serre-le davantage.", "Nuque qui plonge, bassin qui s'affaisse."], easy: "Pompes classiques ou tempo.", hard: "Ajoute des livres, pause 2 s en bas.", alt: ["Tempo_Push-Up", "Pushups"],
      why: "Quand les pompes dépassent 12–15 répétitions, charger le sac te remet dans une plage efficace. Des charges légères menées près de l'échec donnent des gains d'hypertrophie des fibres sans différence significative avec des charges lourdes (méta-analyse de Grgic 2020, mesurée sur le quadriceps).", ev: ["KIK17", "GRG20"], proof: "indirect" },
    { id: "Pseudo_Planche_Push-Up", name: "Pompes pseudo-planche (mains vers les hanches)", m: "Pectoraux", s: ["Épaules", "Triceps", "Abdominaux"], lvl: "Avancé", eq: "Tapis", unit: "reps", reps: [4, 10], rest: 90,
      how: ["Mains au sol à hauteur des côtes basses, doigts vers l'extérieur, épaules avancées au-dessus des mains.", "Gaine fort le ventre et incline le corps vers l'avant.", "Descends en gardant les coudes près du corps, puis repousse."],
      err: ["Poignets douloureux : réduis l'inclinaison.", "Douleur à l'avant de l'épaule : arrête et reviens aux pompes classiques."], easy: "Pompes classiques avec un léger déplacement vers l'avant.", hard: "Pause 2 s en bas, inclinaison plus forte.", alt: ["Pushups", "Archer_Push-Up"],
      why: "Déplace la charge vers l'avant : plus de travail du haut du pectoral et de l'avant de l'épaule. Choix de calisthénie, à doser : réservé au lundi, jamais le samedi.", proof: "usage" },
    { id: "Floor_Press_Bottles", name: "Développé au sol (bouteilles ou sac)", m: "Pectoraux", s: ["Triceps", "Épaules"], lvl: "Débutant", eq: "Tapis ; deux bouteilles de 5 L (ou sac tenu à deux mains)", unit: "reps", reps: [10, 20], rest: 75, photo: "own",
      how: ["Allongé sur le dos, genoux pliés, une bouteille dans chaque main au niveau de la poitrine, coudes à 45–60° du tronc.", "Pousse les bouteilles vers le plafond jusqu'aux bras tendus.", "Redescends en 2–3 s jusqu'à ce que l'arrière des bras touche le sol, marque 1 s sans te relâcher."],
      err: ["Coudes à 90° (épaules vulnérables).", "Rebond sur le sol."], easy: "Bouteilles de 1,5 L.", hard: "Une bouteille de 10 L à deux mains, descente 4 s.", alt: ["Pushups", "Floor_Fly_Bottles"],
      why: "Mouvement de développé avec charge réglable, utile quand les pompes deviennent trop faciles ou pour finir un pectoral fatigué. L'amplitude est limitée par le sol. Pas d'étude avec bouteilles ; principe : séries proches de l'échec avec charge légère (Grgic 2020).", ev: ["GRG20"], proof: "indirect" },
    { id: "Floor_Fly_Bottles", name: "Écarté au sol (bouteilles)", m: "Pectoraux", s: ["Épaules"], lvl: "Débutant", eq: "Tapis ; bouteilles de 1,5 L à 5 L", unit: "reps", reps: [10, 20], rest: 60,
      how: ["Allongé, bras tendus au-dessus de la poitrine, coudes légèrement fléchis, paumes face à face.", "Ouvre les bras en arc jusqu'à ce que l'arrière des bras touche le sol.", "Ramène les bouteilles en serrant la poitrine, comme pour enlacer un arbre."],
      err: ["Bras trop tendus ou trop pliés (ça devient un développé).", "Charge trop lourde : l'épaule paie."], easy: "Bouteilles de 1,5 L.", hard: "Bouteilles de 5 L, descente en 4 s.", alt: ["Floor_Press_Bottles", "Push-Up_Wide"],
      why: "Exercice d'isolation du pectoral, usage courant ; le sol limite l'amplitude, donc travail modéré.", proof: "usage" },

    /* ===== TRICEPS ===== */
    { id: "Overhead_Triceps_Extension", name: "Extension triceps au-dessus de la tête (bouteille ou sac)", m: "Triceps", s: [], lvl: "Débutant", eq: "Bouteille de 5 ou 10 L, ou sac chargé tenu à deux mains", unit: "reps", reps: [8, 15], rest: 75, photo: "own",
      how: ["Debout, pieds largeur des hanches, tiens la charge à deux mains derrière la tête, bras tendus au-dessus de toi.", "Garde les coudes pointés vers le plafond, proches de la tête.", "Fléchis les coudes pour descendre la charge derrière la tête en 3 secondes (étirement du triceps).", "Étends les bras sans cambrer."],
      err: ["Coudes qui s'écartent.", "Dos cambré : gaine les abdominaux."], easy: "Bouteille de 1,5 L ou 5 L.", hard: "Descente en 4 s, bouteille de 10 L.", alt: ["Lying_Triceps_Extension", "Push-Ups_-_Close_Triceps_Position"],
      why: "Étude de Maeo et al. (2022, 21 personnes, 12 semaines, 5 × 10 deux fois par semaine, un bras par exercice) : le triceps a grossi environ 1,4 fois plus avec l'extension au-dessus de la tête qu'avec l'extension à la poulie, malgré des charges plus légères (câble, un bras à la fois).", ev: ["MAE22"], proof: "direct" },
    { id: "Lying_Triceps_Extension", name: "Extension triceps allongé (bouteilles)", m: "Triceps", s: [], lvl: "Intermédiaire", eq: "Tapis ; deux bouteilles de 1,5 à 5 L", unit: "reps", reps: [8, 15], rest: 75, photo: "own",
      how: ["Allongé sur le dos, genoux pliés, bras verticaux au-dessus des épaules.", "Fléchis uniquement les coudes pour amener les bouteilles vers les tempes puis derrière la tête.", "Étends les bras sans bouger les coudes."],
      err: ["Coudes qui s'ouvrent ou qui avancent.", "Descente trop rapide vers le visage : reste léger et contrôlé."], easy: "Bouteilles de 1,5 L.", hard: "Bouteille de 5 L à deux mains, descente 4 s.", alt: ["Overhead_Triceps_Extension", "Diamond_Push-Up"],
      why: "Même logique d'étirement du chef long que l'extension au-dessus de la tête, mais à plat au sol. Pas d'étude directe sur cette version.", ev: ["MAE22"], proof: "indirect" },
    { id: "Diamond_Push-Up", name: "Pompes diamant", m: "Triceps", s: ["Pectoraux", "Épaules"], lvl: "Intermédiaire", eq: "Tapis", unit: "reps", reps: [5, 12], rest: 75,
      how: ["Mains rapprochées sous la poitrine, pouces et index formant un losange.", "Descends sous contrôle, coudes le long du corps.", "Repousse en serrant les triceps."],
      err: ["Coudes ou poignets douloureux : écarte légèrement les mains.", "Coudes qui s'écartent."], easy: "Pompes serrées ou pompes diamant sur les genoux.", hard: "Pause 2 s en bas ou pompes serrées lestées.", alt: ["Push-Ups_-_Close_Triceps_Position", "Overhead_Triceps_Extension"],
      why: "Les pompes entraînent aussi le triceps (il a progressé dans l'étude de Kikuchi & Nakazato 2017) ; la prise serrée le sollicite davantage. Pas d'étude citée sur la prise diamant précisément.", ev: ["KIK17"], proof: "indirect" },
    { id: "Triceps_Kickback_Bottles", name: "Kickback triceps buste penché (bouteille)", m: "Triceps", s: [], lvl: "Débutant", eq: "Bouteille de 1,5 L ou 5 L", unit: "reps", reps: [10, 20], rest: 45, per: true, photo: "own",
      how: ["Buste penché à 45°, dos plat, coude collé au flanc et plié à 90°, bouteille en main.", "Étends l'avant-bras vers l'arrière jusqu'au bras tendu.", "Marque 1 s, puis reviens lentement."],
      err: ["Coude qui descend.", "Élan avec le buste."], easy: "Sans charge, lentement.", hard: "Bouteille de 5 L, pause 2 s.", alt: ["Overhead_Triceps_Extension", "Diamond_Push-Up"],
      why: "Travail du triceps en position raccourcie, pratique pour finir une séance (peu de fatigue articulaire). Usage courant ; pas d'étude citée.", proof: "usage" },

    /* ===== ÉPAULES ===== */
    { id: "Pike_Push-Up", name: "Pompes pike (épaules)", m: "Épaules", s: ["Triceps", "Pectoraux"], lvl: "Intermédiaire", eq: "Tapis", unit: "reps", reps: [5, 12], rest: 90,
      how: ["Mains au sol, hanches hautes en V inversé, jambes presque tendues.", "Fléchis les coudes pour amener la tête vers le sol entre les mains, coudes à 45°.", "Repousse jusqu'à l'extension des bras."],
      err: ["Coudes très écartés.", "Pas assez de poids sur les épaules : rapproche les pieds des mains."], easy: "Pieds plus écartés, amplitude réduite.", hard: "Pieds rapprochés, descente 4 s, pause 1 s.", alt: ["Overhead_Press_Bottles", "Pushups"],
      why: "Poussée verticale au poids du corps pour les épaules (équivalent d'un développé militaire sans matériel). Usage courant en calisthénie ; pas d'étude citée.", proof: "usage" },
    { id: "Overhead_Press_Bottles", name: "Développé épaules debout (bouteilles)", m: "Épaules", s: ["Triceps"], lvl: "Débutant", eq: "Deux bouteilles de 5 L (1,5 L au début)", unit: "reps", reps: [8, 15], rest: 75,
      how: ["Debout, bouteilles à hauteur des épaules, paumes face à face ou vers l'avant, abdominaux serrés.", "Pousse les bouteilles vers le haut jusqu'aux bras tendus, sans cambrer.", "Redescends en 2–3 secondes jusqu'aux épaules."],
      err: ["Dos cambré : gaine et serre les fessiers.", "Charge qui part vers l'avant."], easy: "Bouteilles de 1,5 L.", hard: "Une bouteille de 10 L à deux mains, descente 4 s.", alt: ["Pike_Push-Up", "Side_Lateral_Raise"],
      why: "Poussée verticale avec charge réglable, qui complète les pompes pike. Pas d'étude avec bouteilles ; principe : séries proches de l'échec avec charge légère (Grgic 2020).", ev: ["GRG20"], proof: "indirect" },
    { id: "Lean-Away_Lateral_Raise", name: "Élévation latérale penchée (une main à la barre)", m: "Épaules", s: [], lvl: "Intermédiaire", eq: "Bouteille de 1,5 ou 5 L ; appui fixe : barre murale ou encadrement de porte", unit: "reps", reps: [10, 20], rest: 45, per: true,
      how: ["Tiens un appui fixe d'une main (barre, encadrement) et penche-toi à l'opposé, bras libre le long du corps.", "Bras presque tendu, pouce vers l'avant, lève la bouteille sur le côté jusqu'à l'horizontale.", "Redescends en 3 s en gardant la tension en bas."],
      err: ["Élan du buste.", "Coude plié à 90°."], easy: "Debout sans penchement.", hard: "Bouteille de 5 L, pause 1 s en haut.", alt: ["Side_Lateral_Raise", "Single_Arm_Reverse_Fly"],
      why: "Le penchement augmente la tension en bas du mouvement. L'étude de 2025 ne montre pas de différence de croissance entre haltère et câble (profil de résistance différent) : n'en fais pas une obligation, garde la version que tu fais le plus proprement.", ev: ["COR20", "FRO25"], proof: "indirect" },
    { id: "Prone_YTW", name: "Y-T-W au sol (1 cycle = Y + T + W)", m: "Épaules", s: ["Dos"], lvl: "Débutant", eq: "Tapis ; sans charge ou bouteilles de 1,5 L", unit: "reps", reps: [6, 10], rest: 45,
      how: ["Allongé sur le ventre, front au sol, bras tendus en Y devant toi, pouces vers le plafond.", "Lève les bras sans décoller le menton, serre les omoplates, 1 s en haut, repose.", "Enchaîne Y, puis T (bras en croix), puis W (coudes pliés collés aux côtes). Un cycle = les 3 positions."],
      err: ["Cambrer le bas du dos.", "Haussement d'épaules vers les oreilles."], easy: "Sans charge, amplitude réduite.", hard: "Bouteilles de 1,5 L, pause 2 s.", alt: ["Reverse_Flyes", "Superman"],
      why: "Renforce le haut du dos, les deltoïdes postérieurs et les trapèzes inférieurs, utilisé en préparation d'épaule. Pas d'étude d'hypertrophie trouvée : sert surtout à équilibrer les épaules après les poussées.", proof: "usage" },
    { id: "Single_Arm_Reverse_Fly", name: "Oiseau à un bras, buste penché (bouteille)", m: "Épaules", s: ["Dos"], lvl: "Intermédiaire", eq: "Bouteille de 1,5 L ou 5 L ; une main sur la cuisse", unit: "reps", reps: [10, 20], rest: 45, per: true,
      how: ["Pieds largeur des hanches, buste penché à 45°, main libre sur la cuisse, dos plat.", "Bouteille dans l'autre main, paume vers l'intérieur, coude légèrement plié.", "Ouvre le bras sur le côté jusqu'à l'horizontale en serrant l'omoplate.", "Redescends en 3 s."],
      err: ["Tirer avec le dos plutôt qu'avec l'arrière de l'épaule.", "Élan."], easy: "Sans charge.", hard: "Bouteille de 5 L, pause 1 s.", alt: ["Reverse_Flyes", "Prone_YTW"],
      why: "Prise neutre (paume vers l'intérieur) : plus d'activation du deltoïde postérieur qu'en pronation dans l'étude de Schoenfeld 2013 (machine, 19 hommes entraînés).", ev: ["SCH13"], proof: "direct" },
    { id: "External_Rotation_Side_Lying", name: "Rotation externe couché sur le côté (bouteille)", m: "Épaules", s: [], lvl: "Débutant", eq: "Tapis ; bouteille de 1,5 L", unit: "reps", reps: [12, 20], rest: 30, per: true, photo: "own",
      how: ["Couché sur le côté, coude plié à 90° collé au flanc, bouteille de 1,5 L en main.", "Fais pivoter l'avant-bras vers le plafond sans décoller le coude du flanc.", "Redescends en 3 secondes."],
      err: ["Coude qui décolle.", "Charge trop lourde : 1,5 L suffit."], easy: "Sans charge.", hard: "Pause 2 s en haut.", alt: ["Prone_YTW"],
      why: "Travaille les rotateurs externes de l'épaule (infra-épineux, petit rond), utile pour équilibrer les séances de poussée. Choix de prévention courant ; pas d'étude d'hypertrophie trouvée.", proof: "usage" },

    /* ===== DOS ===== */
    { id: "Chin-Up_Negative", name: "Traction en supination : descente lente (négative)", m: "Dos", s: ["Biceps"], lvl: "Débutant", eq: BAR, unit: "reps", reps: [3, 6], rest: 120, photo: "Chin-Up",
      how: ["Place-toi en position haute, menton au-dessus de la barre (saute ou monte sur la pointe des pieds si la barre est basse).", "Descends en 4 à 5 secondes jusqu'aux bras tendus, omoplates actives.", "Pose les pieds au sol et recommence : ne remonte pas en tirant à fond."],
      err: ["Descente trop rapide.", "Relâcher brutalement les épaules en bas."], easy: "Suspension active + rowing avec sac.", hard: "Traction complète (Chin-Up).", alt: ["Chin-Up", "Dead_Hang"],
      why: "Les négatives construisent la force pour la traction complète quand tu n'y arrives pas encore. Les tractions sollicitent fortement le grand dorsal (≈ 80–85 % de la contraction maximale, Snarr 2017, en pronation). Si ta barre est trop haute pour atteindre la position haute sans aide, fais plutôt les suspensions et les tractions scapulaires.", ev: ["SNA17", "BWF"], proof: "indirect" },
    { id: "Weighted_Chin-Up", name: "Traction en supination lestée (sac)", m: "Dos", s: ["Biceps"], lvl: "Avancé", eq: BAR + " ; sac chargé porté sur le dos, bretelles serrées", unit: "reps", reps: [3, 8], rest: 150, photo: "Chin-Up",
      how: ["Cale les livres contre le dos du sac, serre les deux bretelles.", "Suspendu en supination, mains largeur d'épaules, omoplates abaissées.", "Tire jusqu'au menton au-dessus de la barre, redescends en 3 s."],
      err: ["Sac qui balance.", "Trop de poids : la technique d'abord."], easy: "Chin-Up sans charge.", hard: "Plus de livres, pause 1 s en haut.", alt: ["Chin-Up", "Chin-Up_Isometric_Hold"],
      why: "Règle du forum r/bodyweightfitness : quand tu atteins 3 × 8 propres, tu passes à une variante plus difficile et tu repars à 5 répétitions. Le sac lesté permet de rester dans la plage 3–8 répétitions.", ev: ["BWF"], proof: "usage" },
    { id: "Chin-Up_Isometric_Hold", name: "Maintien en haut de traction (menton au-dessus de la barre)", m: "Dos", s: ["Biceps"], lvl: "Intermédiaire", eq: BAR, unit: "s", reps: [5, 15], rest: 90, photo: "Chin-Up",
      how: ["Saute ou monte en position haute, menton au-dessus de la barre.", "Maintiens en serrant les omoplates vers le bas et les coudes vers les côtes.", "Descends lentement quand tu ne peux plus tenir."],
      err: ["Menton sous la barre.", "Épaules relevées vers les oreilles."], easy: "Maintien à mi-hauteur (coudes à 90°).", hard: "Maintien lesté ou négative lente à la suite.", alt: ["Chin-Up_Negative", "Chin-Up"],
      why: "Isométrie de la position haute pour renforcer grand dorsal et biceps au point où tu bloques. Progression courante ; pas d'étude citée.", proof: "usage" },
    { id: "Dead_Hang", name: "Suspension active à la barre (supination)", m: "Dos", s: ["Biceps"], lvl: "Débutant", eq: BAR, unit: "s", reps: [15, 45], rest: 60,
      how: ["Suspends-toi en supination, mains largeur d'épaules.", "Abaisse légèrement les omoplates (épaules loin des oreilles) sans plier les coudes.", "Respire calmement et tiens la durée prévue."],
      err: ["Épaules « relâchées » dans les oreilles.", "Lâcher brutalement."], easy: "Pieds au sol, poids partiel sur les orteils.", hard: "Ajoute des tractions scapulaires ou lève les genoux.", alt: ["Scapular_Pull-Up", "Chin-Up_Negative"],
      why: "Prépare les épaules, les avant-bras et la prise avant les tractions. Usage courant des programmes de calisthénie pour débutants ; pas d'étude citée.", proof: "usage" },
    { id: "Scapular_Pull-Up", name: "Tractions scapulaires (omoplates seulement)", m: "Dos", s: ["Épaules"], lvl: "Débutant", eq: BAR, unit: "reps", reps: [6, 12], rest: 60,
      how: ["Suspendu en supination, bras tendus.", "Sans plier les coudes, abaisse les omoplates pour te hisser de quelques centimètres.", "Relâche lentement."],
      err: ["Plier les coudes.", "Balancement."], easy: "Suspension seule.", hard: "Maintien 2 s en haut.", alt: ["Dead_Hang", "Chin-Up_Negative"],
      why: "Apprendre à abaisser les omoplates, c'est le geste de départ de la traction. Usage courant ; pas d'étude citée.", proof: "usage" },
    { id: "Backpack_Pullover_Floor", name: "Pull-over au sol (sac chargé)", m: "Dos", s: ["Pectoraux", "Triceps"], lvl: "Intermédiaire", eq: "Tapis ; sac chargé tenu à deux mains ou bouteille de 5 L", unit: "reps", reps: [8, 15], rest: 75, photo: "own",
      how: ["Allongé sur le dos, genoux pliés, sac tenu à deux mains au-dessus de la poitrine, coudes légèrement fléchis.", "Fais passer le sac derrière la tête en arc de cercle jusqu'à sentir l'étirement du dos.", "Ramène-le au-dessus de la poitrine en tirant avec le dos."],
      err: ["Cambrer le bas du dos : garde les côtes basses.", "Charge trop lourde pour tes épaules."], easy: "Bouteille de 1,5 L.", hard: "Sac plus chargé ou descente en 4 s.", alt: ["One-Arm_Dumbbell_Row", "Chin-Up"],
      why: "Exercice classique pour le grand dorsal en position étirée, adapté au sol sans banc. Pas d'étude trouvée sur cette version : usage courant.", proof: "usage" },
    { id: "Renegade_Row", name: "Rowing renégat (pompe + rowing)", m: "Dos", s: ["Abdominaux", "Épaules", "Pectoraux"], lvl: "Avancé", eq: "Tapis ; deux bouteilles de 5 L bien fermées", unit: "reps", reps: [4, 8], rest: 90, per: true, photo: "own",
      how: ["Position de pompe, mains sur deux bouteilles de 5 L stables, pieds écartés pour l'équilibre.", "Gaine le tronc et tire une bouteille vers la hanche sans pivoter le bassin.", "Repose-la, puis alterne."],
      err: ["Bassin qui tourne.", "Bouteille qui roule : pose-la sur une surface antidérapante, bouchon bien fermé."], easy: "Rowing un bras (sac) avec la main sur la cuisse.", hard: "Ajoute une pompe entre chaque rowing.", alt: ["One-Arm_Dumbbell_Row", "Plank"],
      why: "Combine gainage et tirage unilatéral. Usage courant ; pas d'étude dans mes sources.", proof: "usage" },

    /* ===== BICEPS ===== */
    { id: "Concentration_Curl", name: "Curl concentré (coude contre la cuisse)", m: "Biceps", s: [], lvl: "Débutant", eq: "Bouteille de 5 L ou sac ; assis au sol", unit: "reps", reps: [8, 15], rest: 45, per: true, photo: "own",
      how: ["Assis au sol, genoux pliés, coude contre l'intérieur de la cuisse, bras tendu vers le bas.", "Fléchis le coude pour amener la bouteille vers l'épaule en 1 s.", "Marque 1 s en haut, redescends en 3 s jusqu'à l'extension."],
      err: ["Épaule qui avance.", "Élan."], easy: "Bouteille de 1,5 L.", hard: "Bouteille de 5 L, pause 2 s en haut.", alt: ["Dumbbell_Bicep_Curl", "Stretch_Curl_Bottles"],
      why: "Le curl pupitre (bras soutenu devant le corps) a davantage épaissi le biceps côté coude (distal) que le curl incliné dans Kassiano et al. 2025 (résumé BarBend, détails non fournis) ; le curl concentré en est l'équivalent à la maison.", ev: ["KAS25"], proof: "indirect" },
    { id: "Stretch_Curl_Bottles", name: "Curl biceps en étirement (coudes derrière le buste)", m: "Biceps", s: [], lvl: "Intermédiaire", eq: "Deux bouteilles de 1,5 à 5 L", unit: "reps", reps: [8, 15], rest: 60,
      how: ["Debout, dos contre un mur, coudes légèrement derrière le buste.", "Fléchis les coudes sans les avancer pour monter les bouteilles.", "Descends en 3 s jusqu'à l'extension complète en gardant les coudes en arrière."],
      err: ["Coudes qui avancent (le biceps est moins étiré).", "Balancement."], easy: "Curl classique.", hard: "Bouteilles de 5 L, pause 1 s en bas.", alt: ["Dumbbell_Bicep_Curl", "Concentration_Curl"],
      why: "Le curl incliné (bras étiré derrière le corps) a davantage épaissi le biceps côté épaule (proximal) dans Kassiano et al. 2025. Sans banc incliné, garder les coudes derrière le buste en est une approximation (pas d'étude sur cette version).", ev: ["KAS25"], proof: "indirect" },
    { id: "Cross-Body_Hammer_Curl", name: "Curl marteau croisé", m: "Biceps", s: [], lvl: "Débutant", eq: "Bouteille de 1,5 L ou 5 L", unit: "reps", reps: [8, 15], rest: 45, per: true, photo: "own",
      how: ["Debout, bouteille en prise neutre (paume vers l'intérieur).", "Monte la bouteille vers l'épaule opposée en gardant le coude près du corps.", "Redescends en 3 secondes."],
      err: ["Coude qui avance.", "Dos qui se cambre."], easy: "Bouteille de 1,5 L.", hard: "Bouteille de 5 L, pause 1 s en haut.", alt: ["Hammer_Curls", "Dumbbell_Bicep_Curl"],
      why: "Cible aussi le brachial et le brachio-radial (épaisseur du bras). Usage courant ; pas d'étude citée. (La prise neutre n'est exclue que pour les tractions, pas pour les curls.)", proof: "usage" },
    { id: "Close-Grip_Chin-Up", name: "Traction en supination mains rapprochées", m: "Biceps", s: ["Dos"], lvl: "Avancé", eq: BAR, unit: "reps", reps: [3, 8], rest: 120,
      how: ["Saisis la barre en supination, mains à la largeur des hanches environ (pas plus étroit).", "Abaisse les omoplates, tire le menton au-dessus de la barre, coudes vers l'avant du corps.", "Redescends en 3 secondes jusqu'à l'extension."],
      err: ["Balancement.", "Mains trop serrées qui gênent les poignets."], easy: "Chin-Up ou négatives.", hard: "Pause 1 s en haut, descente 4 s.", alt: ["Chin-Up", "Weighted_Chin-Up"],
      why: "Place davantage le biceps dans le mouvement. Usage courant ; pas d'étude trouvée sur la largeur de prise en supination.", proof: "usage" },

    /* ===== JAMBES ===== */
    { id: "Backpack_Squat", name: "Squat avec sac sur le dos", m: "Quadriceps", s: ["Fessiers", "Adducteurs"], lvl: "Intermédiaire", eq: BAG + " porté sur le dos, bretelles serrées", unit: "reps", reps: [10, 20], rest: 90, photo: "Bodyweight_Squat",
      how: ["Sac chargé sur le dos, bretelles serrées (ou tenu contre la poitrine s'il est trop lourd).", "Pieds largeur d'épaules, descends cuisses parallèles ou plus bas, buste gainé.", "Remonte en poussant dans le sol."],
      err: ["Talons qui décollent.", "Genoux qui rentrent."], easy: "Squat au poids du corps.", hard: "Plus de livres, descente en 4 s, pause 1 s en bas.", alt: ["Bodyweight_Squat", "Goblet_Squat"],
      why: "Le squat a plus développé les quadriceps que le hip thrust dans l'étude de Plotkin et al. 2023 (en salle, avec barre) : il reste la base pour les cuisses. Charge légère portée près de l'échec : Grgic 2020.", ev: ["PLO23", "GRG20"], proof: "indirect" },
    { id: "Walking_Lunge", name: "Fentes marchées (sac)", m: "Quadriceps", s: ["Fessiers", "Ischio-jambiers"], lvl: "Intermédiaire", eq: "Sol dégagé sur 3–4 m ; sac ou bouteilles", unit: "reps", reps: [8, 12], rest: 75, per: true, photo: "own",
      how: ["Debout, charge tenue contre toi ou bouteilles le long du corps.", "Fais un grand pas, descends jusqu'à frôler le sol avec le genou arrière.", "Pousse dans le pied avant pour avancer sur l'autre jambe."],
      err: ["Pas trop court.", "Genou avant qui s'effondre vers l'intérieur."], easy: "Fente arrière sur place.", hard: "Plus de charge, pause 1 s en bas.", alt: ["Dumbbell_Rear_Lunge", "Split_Squat_with_Dumbbells"],
      why: "Mouvement unilatéral complet (cuisses, fessiers), sans support. Usage courant ; pas d'étude citée.", proof: "usage" },
    { id: "Cossack_Squat", name: "Squat cosaque (latéral)", m: "Adducteurs", s: ["Quadriceps", "Fessiers"], lvl: "Intermédiaire", eq: "Tapis", unit: "reps", reps: [5, 10], rest: 60, per: true,
      how: ["Pieds très écartés, pointes légèrement ouvertes.", "Plie un genou et déplace tout le poids de ce côté en gardant l'autre jambe tendue, talon au sol.", "Remonte en poussant dans le pied plié."],
      err: ["Talon qui décolle du côté plié.", "Buste qui s'effondre."], easy: "Amplitude réduite.", hard: "Sac tenu contre la poitrine.", alt: ["Plie_Dumbbell_Squat", "Side_Leg_Raises"],
      why: "Travail des adducteurs et des fessiers en mobilité latérale. Usage courant ; pas d'étude citée.", proof: "usage" },
    { id: "Wall_Sit_Loaded", name: "Chaise murale lestée", m: "Quadriceps", s: ["Fessiers"], lvl: "Débutant", eq: "Mur ; sac posé sur les cuisses", unit: "s", reps: [20, 60], rest: 60,
      how: ["Dos contre le mur, descends jusqu'à avoir les cuisses parallèles au sol, genoux au-dessus des chevilles.", "Pose le sac sur les cuisses si c'est trop facile.", "Respire normalement et tiens la durée."],
      err: ["Genoux trop en avant.", "Mains qui poussent sur les cuisses."], easy: "Angle moins profond.", hard: "Sac plus lourd ou une jambe.", alt: ["Bodyweight_Squat", "Backpack_Squat"],
      why: "Isométrique pour les quadriceps, sans impact. Usage courant ; pas d'étude citée.", proof: "usage" },
    { id: "Pistol_Squat_Assisted", name: "Squat pistolet assisté", m: "Quadriceps", s: ["Fessiers"], lvl: "Avancé", eq: "Mur ou encadrement de porte pour t'aider", unit: "reps", reps: [3, 8], rest: 90, per: true,
      how: ["Debout sur une jambe, l'autre jambe tendue devant, une main tenant un appui fixe.", "Descends en contrôlant sur la jambe d'appui.", "Remonte en t'aidant le moins possible de la main."],
      err: ["Talon qui décolle.", "Genou qui rentre."], easy: "Squat sur une jambe à amplitude réduite.", hard: "Moins d'aide de la main, descente 4 s.", alt: ["Split_Squat_with_Dumbbells", "Walking_Lunge"],
      why: "Progression du squat unilatéral sans matériel. Usage courant ; pas d'étude citée.", proof: "usage" },
    { id: "Single_Leg_RDL", name: "Soulevé de terre roumain à une jambe", m: "Ischio-jambiers", s: ["Fessiers", "Dos"], lvl: "Intermédiaire", eq: "Bouteille de 5 L ou sac ; mur pour l'équilibre", unit: "reps", reps: [8, 12], rest: 60, per: true,
      how: ["Debout sur une jambe légèrement fléchie, charge devant toi.", "Pousse les hanches en arrière en inclinant le buste, dos plat, l'autre jambe part en arrière.", "Remonte en poussant les hanches vers l'avant."],
      err: ["Dos arrondi.", "Bassin qui s'ouvre vers le côté."], easy: "Sans charge, main au mur.", hard: "Bouteille de 10 L, descente 4 s.", alt: ["Stiff-Legged_Dumbbell_Deadlift", "Good_Morning_Bag"],
      why: "Charnière de hanche unilatérale pour ischio-jambiers et fessiers. Usage courant ; pas d'étude citée.", proof: "usage" },
    { id: "Good_Morning_Bag", name: "Good morning (sac sur les épaules)", m: "Ischio-jambiers", s: ["Fessiers", "Dos"], lvl: "Débutant", eq: BAG + " sur les épaules ou tenu contre la poitrine", unit: "reps", reps: [10, 15], rest: 60,
      how: ["Pieds largeur d'épaules, genoux souples, sac sur le haut du dos.", "Pousse les hanches en arrière, buste incliné, dos plat.", "Remonte en serrant les fessiers."],
      err: ["Dos qui s'arrondit.", "Genoux qui se plient trop (ça devient un squat)."], easy: "Sans charge.", hard: "Sac plus chargé.", alt: ["Stiff-Legged_Dumbbell_Deadlift", "Single_Leg_RDL"],
      why: "Charnière de hanche pour l'arrière des cuisses. Usage courant ; pas d'étude citée.", proof: "usage" },
    { id: "Hamstring_Bridge", name: "Pont ischio-jambiers (talons loin des fesses)", m: "Ischio-jambiers", s: ["Fessiers"], lvl: "Débutant", eq: "Tapis", unit: "reps", reps: [8, 15], rest: 60,
      how: ["Allongé sur le dos, talons posés loin des fesses, jambes presque tendues.", "Pousse dans les talons pour monter le bassin.", "Redescends lentement."],
      err: ["Cambrer le bas du dos.", "Pousser avec les orteils."], easy: "Talons plus près des fesses.", hard: "Une jambe, sac sur le bassin.", alt: ["Butt_Lift_Bridge", "Sliding_Leg_Curl"],
      why: "Cible l'arrière des cuisses sans matériel. Usage courant ; pas d'étude citée.", proof: "usage" },
    { id: "Sliding_Leg_Curl", name: "Curl ischio glissé (chaussettes sur sol lisse)", m: "Ischio-jambiers", s: ["Fessiers"], lvl: "Avancé", eq: "Sol lisse + chaussettes ou serviette sous les talons ; tapis sous le dos", unit: "reps", reps: [5, 10], rest: 75,
      how: ["Allongé sur le dos, talons sur le sol lisse (chaussettes), bassin en pont.", "Fais glisser les talons loin de toi en gardant le bassin haut.", "Ramène les talons vers les fesses en tirant avec l'arrière des cuisses."],
      err: ["Bassin qui retombe.", "Mouvement trop rapide."], easy: "Amplitude réduite.", hard: "Une jambe à la fois.", alt: ["Hamstring_Bridge", "Single_Leg_RDL"],
      why: "Exercice d'ischio-jambiers sans machine. Usage courant ; pas d'étude citée.", proof: "usage" },
    { id: "Loaded_Glute_Bridge", name: "Pont fessier lesté (sac sur le bassin)", m: "Fessiers", s: ["Ischio-jambiers"], lvl: "Débutant", eq: "Tapis ; sac ou bouteille de 10 L sur le bassin", unit: "reps", reps: [8, 15], rest: 60, photo: "Butt_Lift_Bridge",
      how: ["Allongé sur le dos, genoux pliés, sac posé sur le bassin (tenu à deux mains).", "Pousse dans les talons pour monter le bassin jusqu'à l'alignement épaules-genoux.", "Serre les fessiers 1 s en haut, redescends en 2–3 s."],
      err: ["Cambrer le bas du dos.", "Genoux qui s'écartent ou rentrent."], easy: "Sans charge.", hard: "Une jambe, ou pause 3 s en haut.", alt: ["Butt_Lift_Bridge", "Single_Leg_Glute_Bridge"],
      why: "Le hip thrust a donné des gains de fessiers comparables au squat (Plotkin et al. 2023, avec barre en salle) ; le pont lesté au sol en est la version à la maison, avec moins d'amplitude.", ev: ["PLO23"], proof: "indirect" },
    { id: "Frog_Pump", name: "Pont grenouille (plantes de pieds jointes)", m: "Fessiers", s: [], lvl: "Débutant", eq: "Tapis", unit: "reps", reps: [15, 30], rest: 45,
      how: ["Allongé sur le dos, plantes des pieds jointes, genoux écartés.", "Pousse dans les pieds pour monter le bassin.", "Serre les fessiers en haut et redescends lentement."],
      err: ["Cambrer le bas du dos.", "Se servir de l'élan."], easy: "Amplitude réduite.", hard: "Sac sur le bassin.", alt: ["Butt_Lift_Bridge", "Loaded_Glute_Bridge"],
      why: "Isolation des fessiers en séries longues, usage courant ; pas d'étude citée.", proof: "usage" },
    { id: "Curtsy_Lunge", name: "Fente croisée", m: "Fessiers", s: ["Quadriceps", "Adducteurs"], lvl: "Intermédiaire", eq: "Tapis ; sac ou bouteille facultatifs", unit: "reps", reps: [8, 12], rest: 60, per: true,
      how: ["Debout, croise une jambe derrière l'autre en descendant en diagonale.", "Le genou arrière frôle le sol, le buste reste haut.", "Remonte en poussant dans le pied avant."],
      err: ["Genou avant qui rentre.", "Bassin qui tourne."], easy: "Amplitude réduite.", hard: "Charge devant la poitrine.", alt: ["Dumbbell_Rear_Lunge", "Cossack_Squat"],
      why: "Mouvement unilatéral qui sollicite les fessiers sous un autre angle. Usage courant ; pas d'étude citée.", proof: "usage" },
    { id: "Single_Leg_Calf_Raise_Loaded", name: "Mollets debout une jambe (sac)", m: "Mollets", s: [], lvl: "Intermédiaire", eq: "Sac ou bouteille ; livre épais ou marche pour l'amplitude ; mur pour l'équilibre", unit: "reps", reps: [10, 20], rest: 45, per: true,
      how: ["Debout sur une jambe, main au mur, charge dans l'autre main.", "Monte le plus haut possible sur la pointe du pied.", "Marque 1 s en haut, redescends en 3 s en étirant bien le mollet."],
      err: ["Amplitude trop courte.", "Genou plié."], easy: "Deux jambes.", hard: "Plus de charge, pause 2 s en haut.", alt: ["Standing_Dumbbell_Calf_Raise"],
      why: "Mollets chargés sur une jambe, amplitude complète. Usage courant ; pas d'étude citée.", proof: "usage" },

    /* ===== ABDOMINAUX ===== */
    { id: "Hollow_Body_Hold", name: "Gainage creux (hollow body)", m: "Abdominaux", s: [], lvl: "Intermédiaire", eq: "Tapis", unit: "s", reps: [15, 40], rest: 45,
      how: ["Allongé sur le dos, bas du dos plaqué au sol.", "Lève les épaules et les jambes tendues à quelques centimètres du sol, bras le long du corps ou au-dessus de la tête.", "Garde le bas du dos collé au sol et respire."],
      err: ["Bas du dos qui décolle.", "Nuque tendue."], easy: "Genoux pliés.", hard: "Bras tendus au-dessus de la tête.", alt: ["Dead_Bug", "Plank"],
      why: "Gainage anti-extension, usage courant de la gymnastique ; pas d'étude citée.", proof: "usage" },
    { id: "Hanging_Knee_Raise", name: "Relevé de genoux suspendu", m: "Abdominaux", s: ["Biceps"], lvl: "Intermédiaire", eq: BAR + " — suspension", unit: "reps", reps: [6, 15], rest: 60,
      how: ["Suspendu à la barre, omoplates actives.", "Monte les genoux vers la poitrine en enroulant le bassin.", "Redescends lentement sans balancer."],
      err: ["Balancement.", "Mouvement uniquement des cuisses sans enrouler le bassin."], easy: "Relevé de jambes au sol.", hard: "Jambes tendues (Hanging_Leg_Raise).", alt: ["Hanging_Leg_Raise", "Reverse_Crunch"],
      why: "Non mesuré dans mes sources. Si la suspension en supination te gêne aux coudes ou aux épaules, passe aux relevés au sol.", proof: "usage" },
    { id: "Bottle_Rollout", name: "Roll-out au sol (bouteilles)", m: "Abdominaux", s: ["Épaules", "Dos"], lvl: "Avancé", eq: "Tapis ; deux bouteilles de 1,5 L couchées, bouchons fermés", unit: "reps", reps: [5, 12], rest: 75, photo: "own",
      how: ["À genoux sur le tapis, mains sur les bouteilles couchées devant toi.", "Gaine le ventre et fais rouler les bouteilles vers l'avant en gardant le dos plat.", "Reviens en contractant les abdominaux, sans plier les hanches."],
      err: ["Dos creusé.", "Aller trop loin pour ton niveau : arrête-toi avant que le bas du dos s'affaisse.", "Bouteilles qui s'échappent : sol non glissant."], easy: "Amplitude réduite ou planche.", hard: "Amplitude plus grande, pause 1 s tendu.", alt: ["Plank", "Dead_Bug"],
      why: "Dans l'EMG de Youdas 2008, le roll-out (glissement d'une roue) a donné parmi les plus fortes activations du droit de l'abdomen et des obliques. Cette version avec bouteilles n'a pas été mesurée.", ev: ["YOU08"], proof: "indirect" },
    { id: "Plank_Loaded", name: "Planche lestée (sac sur le dos)", m: "Abdominaux", s: ["Épaules"], lvl: "Intermédiaire", eq: "Tapis ; sac chargé sur le dos", unit: "s", reps: [20, 60], rest: 60, photo: "Plank",
      how: ["Avant-bras au sol, coudes sous les épaules, corps aligné.", "Fais poser le sac sur le haut du dos (ou demande qu'on te l'ajoute).", "Serre ventre et fessiers, respire."],
      err: ["Bassin qui s'affaisse.", "Sac trop lourd : la technique d'abord."], easy: "Planche sans charge.", hard: "Plus de livres.", alt: ["Plank", "Hollow_Body_Hold"],
      why: "Gainage anti-extension progressif. Usage courant ; pas d'étude citée sur la version lestée.", ev: ["YOU08"], proof: "usage" },
    { id: "Mountain_Climber", name: "Mountain climbers (lents)", m: "Abdominaux", s: ["Quadriceps", "Épaules"], lvl: "Débutant", eq: "Tapis", unit: "s", reps: [20, 40], rest: 45, photo: "own",
      how: ["Position de pompe, mains sous les épaules.", "Ramène un genou vers la poitrine, puis l'autre, de façon contrôlée.", "Garde le bassin bas et le ventre serré."],
      err: ["Bassin qui monte.", "Vitesse excessive qui fait perdre la technique."], easy: "Sur les mains inclinées contre un mur.", hard: "Vitesse plus élevée ou pause genou en haut.", alt: ["Plank", "Reverse_Crunch"],
      why: "Gainage dynamique et dépense d'énergie, utile en fin de séance. Usage courant ; pas d'étude citée.", proof: "usage" },
    { id: "Leg_Raise_Floor", name: "Relevé de jambes au sol", m: "Abdominaux", s: [], lvl: "Débutant", eq: "Tapis", unit: "reps", reps: [8, 15], rest: 45,
      how: ["Allongé sur le dos, mains sous les fessiers, bas du dos collé au sol.", "Monte les jambes tendues à la verticale.", "Redescends lentement sans cambrer."],
      err: ["Bas du dos qui se creuse.", "Descente trop rapide."], easy: "Genoux pliés.", hard: "Descente en 4 s, pause 1 s au-dessus du sol.", alt: ["Reverse_Crunch", "Hanging_Knee_Raise"],
      why: "Travail des abdominaux bas, usage courant ; pas d'étude citée.", proof: "usage" },
    { id: "Bicycle_Crunch", name: "Crunch vélo", m: "Abdominaux", s: [], lvl: "Débutant", eq: "Tapis", unit: "reps", reps: [12, 24], rest: 45,
      how: ["Allongé, mains derrière la tête sans tirer sur la nuque.", "Amène un coude vers le genou opposé pendant que l'autre jambe se tend.", "Alterne lentement."],
      err: ["Tirer sur la nuque.", "Aller vite sans tourner le buste."], easy: "Genoux plus hauts, amplitude réduite.", hard: "Pause 1 s à chaque côté.", alt: ["Oblique_Crunches_-_On_The_Floor", "Russian_Twist"],
      why: "Travail du droit de l'abdomen et des obliques, usage courant ; pas d'étude citée dans mes sources.", proof: "usage" },
    { id: "Weighted_Crunch", name: "Crunch lesté (bouteille sur la poitrine)", m: "Abdominaux", s: [], lvl: "Intermédiaire", eq: "Tapis ; bouteille de 5 L sur la poitrine", unit: "reps", reps: [10, 20], rest: 45, photo: "own",
      how: ["Allongé, genoux pliés, bouteille tenue contre la poitrine.", "Enroule le buste en décollant les omoplates.", "Redescends lentement."],
      err: ["Tirer sur la nuque.", "Se relever entièrement."], easy: "Sans charge.", hard: "Bouteille tenue au-dessus de la tête.", alt: ["Crunches", "Cross-Body_Crunch"],
      why: "Le crunch active bien le droit de l'abdomen (Youdas 2008) mais moins que le roll-out ; la charge permet de progresser sans changer de mouvement.", ev: ["YOU08"], proof: "indirect" },
    { id: "Woodchop_Bottle", name: "Bûcheron (bouteille de 5 L)", m: "Abdominaux", s: ["Épaules"], lvl: "Débutant", eq: "Bouteille de 5 L", unit: "reps", reps: [10, 15], rest: 45, per: true,
      how: ["Debout, bouteille tenue à deux mains au-dessus d'une épaule.", "Descends en diagonale vers la hanche opposée en pivotant le buste et les pieds.", "Remonte en contrôlant."],
      err: ["Dos qui s'arrondit.", "Rotation uniquement des bras."], easy: "Bouteille de 1,5 L.", hard: "Bouteille de 10 L.", alt: ["Russian_Twist", "Oblique_Crunches_-_On_The_Floor"],
      why: "Travail des obliques en rotation, usage courant ; pas d'étude citée.", proof: "usage" },
    { id: "V-Up", name: "V-up", m: "Abdominaux", s: [], lvl: "Avancé", eq: "Tapis", unit: "reps", reps: [6, 15], rest: 60,
      how: ["Allongé, bras tendus au-dessus de la tête, jambes tendues.", "Monte les jambes et le buste en même temps pour toucher les pieds.", "Redescends lentement."],
      err: ["Élan.", "Dos qui s'arrondit trop."], easy: "Genoux pliés (tuck-up).", hard: "Pause 1 s en haut.", alt: ["Hollow_Body_Hold", "Reverse_Crunch"],
      why: "Mouvement complet pour le tronc, usage courant ; pas d'étude citée.", proof: "usage" },
    { id: "Archer_Push-Up_Assisted", name: "Pompes archer assistées", m: "Pectoraux", s: ["Triceps", "Épaules"], lvl: "Intermédiaire", eq: "Tapis ; un tissu ou une serviette pour faire glisser la main d'aide (facultatif)", unit: "reps", reps: [4, 10], rest: 90, per: true,
      how: ["Pose les mains plus larges que les épaules, doigts vers l'avant, corps gainé.", "Descends vers une main en gardant l'autre bras presque tendu : la main d'aide reste légère sur le sol (ou glisse sur le tissu).", "Pousse surtout avec le bras fléchi, puis change de côté."],
      err: ["Bras d'aide qui pousse autant que l'autre : l'intérêt disparaît.", "Bassin qui tourne.", "Épaule qui monte vers l'oreille."], easy: "Pompes mains écartées.", hard: "Pompes archer (bras d'aide tendu sans pousser).", alt: ["Push-Up_Wide", "Archer_Push-Up"],
      why: "Étape intermédiaire vers la pompe archer : mêmes appuis, avec moins de charge sur le bras fléchi. C'est un choix de progression courant en calisthénie ; je n'ai pas d'étude précise à citer.", proof: "usage" },
    { id: "Pseudo_Planche_Push-Up_Light", name: "Pompes pseudo-planche légères (inclinaison réduite)", m: "Pectoraux", s: ["Épaules", "Triceps", "Abdominaux"], lvl: "Intermédiaire", eq: "Tapis", unit: "reps", reps: [5, 12], rest: 90,
      how: ["Pose les mains à hauteur du bas de la poitrine, corps gainé.", "Penche les épaules vers l'avant des mains de quelques centimètres seulement.", "Descends sous contrôle, remonte sans cambrer le bas du dos."],
      err: ["Pencher trop tôt : l'avant de l'épaule ou le poignet tire.", "Bassin qui plonge.", "Descente trop rapide."], easy: "Pompes classiques.", hard: "Pompes pseudo-planche (inclinaison plus forte).", alt: ["Pushups", "Pseudo_Planche_Push-Up"],
      why: "Sollicite davantage l'avant de l'épaule que la pompe classique ; une inclinaison légère laisse le temps à l'épaule et au poignet de s'adapter. Choix de progression courant, pas d'étude citée.", proof: "usage" },
    { id: "Pseudo_Planche_Lean", name: "Planche penchée (maintien, mains vers les hanches)", m: "Épaules", s: ["Pectoraux", "Abdominaux", "Triceps"], lvl: "Intermédiaire", eq: "Tapis", unit: "s", reps: [10, 30], rest: 60,
      how: ["Place-toi en planche, mains tournées légèrement vers l'extérieur, à hauteur des hanches.", "Penche les épaules vers l'avant des mains, bras tendus, ventre serré.", "Tiens la position sans cambrer, respire."],
      err: ["Bassin qui monte ou plonge.", "Coudes verrouillés brutalement : garde-les tendus mais souples.", "Douleur au poignet : réduis l'inclinaison."], easy: "Planche classique.", hard: "Pompes pseudo-planche légères.", alt: ["Plank", "Pseudo_Planche_Push-Up_Light"],
      why: "Maintien statique qui prépare l'épaule et le poignet aux pompes pseudo-planche. Choix de progression courant, pas d'étude citée.", proof: "usage" }
  ];

  N.forEach((o) => {
    if (E.byId[o.id]) return;
    o.s = o.s || [];
    o.per = !!o.per;
    o.alt = (o.alt || []).filter(Boolean);
    if (o.photo === "own") o.img = [o.id + "_0.jpg", o.id + "_1.jpg"];
    else if (o.photo) o.img = [o.photo + "_0.jpg", o.photo + "_1.jpg"];
    else o.img = [];
    if (o.photo === "own" || (o.photo && o.photo !== "own")) {
      o.fig = o.fig || (/Dumbbell|Bench/.test(o.id) ? DEF_FIG : "Photo d'une base libre, parfois avec un autre matériel (haltère, banc, roue) : chez toi, utilise tes bouteilles, ton sac ou le sol.");
    }
    E.list.push(o);
    E.byId[o.id] = o;
  });
  /* Les photos des exercices existants gardent leur nom ; les alt qui pointent vers des ids inconnus sont nettoyés */
  E.list.forEach((e) => { e.alt = (e.alt || []).filter((a) => E.byId[a]); });
})();
