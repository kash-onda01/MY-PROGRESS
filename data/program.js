/* Programme de calisthénie de 100 jours : 4 phases de 25 jours (v1.6.0 : répartition PUSH / PULL / LEGS & ABS / REST / UPPER / SHOULDERS & ARMS / REST).
   Objectif : développement esthétique du haut du corps (épaules latérales, largeur du dos, pectoraux, biceps, triceps),
   jambes et abdominaux gardant leur séance dédiée.
   Matériel UNIQUEMENT : barre murale (tractions en supination seulement), sac à dos chargé de livres, bouteilles d'eau
   de 1,5 / 5 / 10 L, tapis de sol, poids du corps. Aucun élastique, haltère, machine, banc, ni traction en pronation, prise neutre ou large.
   Repères : ACSM 2009 (2 à 3 séances de force par semaine pour les débutants, 3 à 4 pour les intermédiaires) ; OMS (renforcement
   musculaire au moins 2 jours par semaine). La répartition en 5 séances, les jours de décharge, le dosage du samedi et le choix des
   variantes sont des choix de conception de l'application ; les justifications d'exercices (sources) sont dans la bibliothèque. */
(function () {
  "use strict";
  const PHASES = [
    {
      n: 1, name: "Fondations", from: 1, to: 25, perWeek: 5, color: "#4fd1a1",
      goal: "Apprendre les mouvements, installer l'habitude de 5 séances courtes et préparer les articulations (épaules, coudes, poignets).",
      rir: "3 à 4 répétitions en réserve", rirLo: 3, rirHi: 4, tempo: "Descente en 3 s, montée contrôlée", rest: "45 à 120 s selon l'exercice",
      tips: ["Lundi PUSH, mardi PULL, mercredi LEGS & ABS, vendredi UPPER BODY, samedi SHOULDERS & ARMS ; jeudi et dimanche : repos.", "2 séries par exercice les 10 premiers jours, puis 3. Les séances restent courtes (5 à 6 exercices).", "Priorité à la technique : ne cherche pas la fatigue maximale.", "Pas assez de force pour un exercice ? Ouvre sa fiche et prends la variante « plus facile »."]
    },
    {
      n: 2, name: "Hypertrophie", from: 26, to: 50, perWeek: 5, color: "#69a8ff",
      goal: "Augmenter le volume (3 à 4 séries) pour développer la masse, surtout épaules latérales, dos, pectoraux et bras.",
      rir: "2 à 3 répétitions en réserve", rirLo: 2, rirHi: 3, tempo: "Descente en 3 s ; plus lent ou avec pause seulement quand ton coach te le propose", rest: "45 à 120 s selon l'exercice",
      tips: ["Ton coach ne change qu'UN seul levier à la fois : d'abord les répétitions dans la fourchette, puis un tempo plus lent, puis une pause, puis un peu plus de charge ou une variante plus difficile.", "Quand tu atteins le haut de la fourchette sur toutes les séries, avec une technique maîtrisée et une difficulté adaptée, sur plusieurs séances, une variante plus difficile peut être envisagée (repère de r/bodyweightfitness : 3 × 8 propres). Jamais si la technique n'est pas maîtrisée.", "Le samedi : épaules latérales et postérieures, biceps, triceps léger — jamais de développé ni de pompes."]
    },
    {
      n: 3, name: "Intensification", from: 51, to: 75, perWeek: 5, color: "#a18eff",
      goal: "Variantes plus difficiles (lestées, unilatérales), pauses et tempos lents pour continuer à progresser sans simplement ajouter des répétitions.",
      rir: "1 à 2 répétitions en réserve", rirLo: 1, rirHi: 2, tempo: "Descente en 3 s ; plus lent ou avec pause seulement quand ton coach te le propose", rest: "60 à 150 s selon l'exercice",
      tips: ["Pompes lestées et archer, traction avec pause, rowing chargé : seulement avec la charge ou la variante que ta calibration et tes séances confirment.", "Les séries dégressives sont facultatives : seulement avec une technique parfaite.", "Les jours de repos sont obligatoires : la progression se fait pendant la récupération."]
    },
    {
      n: 4, name: "Définition", from: 76, to: 100, perWeek: 5, color: "#eac46b",
      goal: "Conserver la masse, gagner en densité (repos plus courts, séries d'isolation plus longues) et mesurer ta progression.",
      rir: "1 à 3 répétitions en réserve", rirLo: 1, rirHi: 3, tempo: "Descente en 3 s, montée contrôlée", rest: "45 à 90 s (tractions et pompes lourdes : 90 s)",
      tips: ["Garde les tractions et les pompes lourdes ; allonge les séries d'isolation (12 à 25 répétitions) et raccourcis les repos.", "La définition visible dépend surtout de l'alimentation (léger déficit calorique) : l'entraînement conserve la masse mais ne fait pas perdre la graisse d'une zone précise.", "Les jours 94 à 99 sont allégés ; le jour 100 est l'évaluation finale. Compare-la au test du jour 1 dans Statistiques."]
    }
  ];

  /* Semaines de décharge (7 jours à la fin de chaque phase) : mêmes mouvements, une série de moins, RIR 4. */
  const DELOAD = [[19, 25], [44, 50], [69, 75], [94, 99]];

  /* Gabarits de séance (communs aux 4 phases). */
  const KIND = {
    PUSH: {
      name: "PUSH", short: "PUSH", focus: "Pectoraux, épaules, triceps",
      muscles: { main: ["Pectoraux", "Épaules (deltoïdes antérieurs et latéraux)", "Triceps"], sec: ["Abdominaux (gainage)"] },
      warm: ["Mobilité 2 min : cercles de bras (10 avant, 10 arrière), rotations des poignets, rotations du tronc.", "Chat-vache × 8, puis pompes scapulaires × 8 (seulement les omoplates).", "10 pompes lentes contre un mur ou sur les genoux.", "1 série d'approche du premier exercice à environ 50 % de l'effort."],
      tips: ["Les pompes et les développés sollicitent déjà les triceps et l'avant de l'épaule : ne rajoute pas d'exercice de poussée en plus.", "Coudes à 45° du tronc, jamais à 90°.", "Les élévations latérales viennent en fin de séance : les épaules sont chaudes, les pectoraux déjà fatigués."]
    },
    PULL: {
      name: "PULL", short: "PULL", focus: "Dos, grand dorsal, biceps",
      muscles: { main: ["Dos (grand dorsal)", "Biceps"], sec: ["Deltoïdes postérieurs", "Avant-bras", "Trapèzes"] },
      warm: ["Suspension passive 15–20 s, puis active 10 s (omoplates basses).", "Tractions scapulaires × 8, cercles d'épaules × 10.", "Rowing sans charge × 10 et rotations du tronc × 10.", "1 série d'approche du premier exercice avec une charge légère."],
      tips: ["Commence par les tractions : c'est l'exercice le plus exigeant, fais-le frais.", "Pense « coudes vers les côtes » et omoplates vers le bas, pas « menton vers la barre ».", "Contrôle chaque descente (3 s) : c'est là que le dos travaille le plus longtemps."]
    },
    LEGS: {
      name: "LEGS & ABS", short: "LEGS", focus: "Quadriceps, ischio-jambiers, fessiers, mollets, abdominaux",
      muscles: { main: ["Quadriceps", "Ischio-jambiers", "Fessiers", "Mollets", "Abdominaux"], sec: ["Adducteurs", "Bas du dos"] },
      warm: ["2 min de marche sur place ou de montées de genoux.", "Squats au poids du corps × 10, fentes dynamiques × 6 par jambe.", "Pont fessier × 10, cercles de hanches et de chevilles × 8.", "1 série d'approche du squat avec le sac à moitié chargé."],
      tips: ["Genoux dans l'axe des pieds, talons au sol.", "Garde la séance d'abdominaux pour la fin : le gainage doit rester propre pendant les squats.", "Le jeudi est un vrai repos : ne rattrape pas une séance de jambes ratée ce jour-là."]
    },
    UPPER: {
      name: "UPPER BODY", short: "UPPER", focus: "Dos, pectoraux et épaules en composés ; les bras sont travaillés le samedi pour bien récupérer",
      muscles: { main: ["Dos", "Épaules", "Pectoraux"], sec: ["Biceps et triceps (exercices facultatifs selon la récupération)"] },
      warm: ["Cercles de bras × 10, rotations du tronc × 10.", "Suspension active 10 s, tractions scapulaires × 6.", "Pompes lentes × 8 et rowing sans charge × 10.", "Séries d'approche des tractions (négative) et du premier exercice de poussée."],
      tips: ["Le jeudi t'a laissé un jour de repos, mais lundi et mardi ont déjà travaillé : si les triceps ou les épaules sont encore douloureux, saute les exercices marqués « facultatif ».", "Volume volontairement plus bas que lundi et mardi : tu vas encore travailler les épaules demain.", "Commence par le dos (tractions), puis la poussée, puis les épaules."]
    },
    SHAR: {
      name: "SHOULDERS & ARMS", short: "S & A", focus: "Deltoïdes latéraux et postérieurs, biceps, triceps",
      muscles: { main: ["Deltoïdes latéraux", "Deltoïdes postérieurs", "Biceps", "Triceps (léger)"], sec: ["Coiffe des rotateurs"] },
      warm: ["Cercles d'épaules × 10, bras en croix puis rotations externes sans charge × 12.", "Y-T-W au sol sans charge × 6 cycles.", "Élévations latérales à vide × 10, puis 1 série d'approche avec 1,5 L."],
      tips: ["Aucun développé, aucune pompe aujourd'hui : les épaules et les triceps ont déjà travaillé vendredi.", "Triceps : seulement l'extension au-dessus de la tête (ou allongé), 2 séries à 2–3 répétitions de l'échec.", "Épaule irritée ? Ne garde que les rotations externes et les oiseaux, sans charge lourde, et consulte si la douleur dure."]
    }
  };

  const T = {};
  /* x(id, séries, [rép min, rép max], repos en s, consigne, facultatif) */
  const x = (id, sets, reps, rest, cue, opt) => ({ id: id, sets: sets || null, reps: reps || null, rest: rest || null, cue: cue || "", opt: !!opt });
  function mk(phase, kind, entries) {
    const K = KIND[kind];
    T["P" + phase + "_" + kind] = { name: K.name, short: K.short, kind: kind, focus: K.focus, muscles: K.muscles, warm: K.warm, tips: K.tips, ex: entries };
  }

  /* ---- Phase 1 : Fondations (technique, 2 à 3 séries, 3-4 répétitions en réserve) ---- */
  mk(1, "PUSH", [
    x("Pushups", null, [5, 12], 75, "Moins de 5 propres ? Les pompes sur les genoux sont une vraie progression (fiche)."),
    x("Floor_Press_Bottles", null, [10, 15], 75, "Deux bouteilles, coudes à 45–60°. La charge vient de ta calibration."),
    x("Overhead_Press_Bottles", null, [8, 12], 75, "Commence léger si tes épaules sont raides ; la charge vient de ta calibration."),
    x("Side_Lateral_Raise", null, [12, 20], 45, "Bras presque tendus, pouces vers l'avant. Reste à 3 répétitions de l'échec."),
    x("Overhead_Triceps_Extension", 2, [10, 15], 60, "Descente lente derrière la tête.")
  ]);
  mk(1, "PULL", [
    x("Dead_Hang", 2, [15, 30], 60, "Supination, omoplates basses, respire."),
    x("Chin-Up_Negative", null, [3, 6], 120, "Descente lente (4 à 5 s) : c'est le principe de l'exercice. Si tu fais déjà 5 tractions propres, ton coach te proposera la traction complète."),
    x("Bent_Over_Two-Dumbbell_Row", null, [8, 12], 75, "Sac ou deux bouteilles, dos plat."),
    x("One-Arm_Dumbbell_Row", null, [8, 12], 60, "Main libre sur la cuisse."),
    x("Reverse_Flyes", null, [12, 15], 45, "Paumes face à face."),
    x("Dumbbell_Bicep_Curl", 2, [10, 15], 45, "Coudes fixes.")
  ]);
  mk(1, "LEGS", [
    x("Bodyweight_Squat", null, [12, 20], 60, "Talons au sol."),
    x("Dumbbell_Rear_Lunge", null, [8, 12], 60, "Sans charge d'abord ; le sac viendra si ta calibration le permet."),
    x("Butt_Lift_Bridge", null, [12, 20], 45, "Serre les fessiers 1 s en haut."),
    x("Standing_Dumbbell_Calf_Raise", null, [12, 20], 45, "Main au mur, amplitude complète."),
    x("Dead_Bug", 2, [6, 10], 45, "Bas du dos collé au sol."),
    x("Plank", 2, [20, 40], 45, "Corps aligné, ventre serré.")
  ]);
  mk(1, "UPPER", [
    x("Pushups", 2, [5, 10], 75, "Même technique : corps gainé, amplitude complète."),
    x("Chin-Up_Negative", 2, [3, 6], 120, "Descente lente (4 à 5 s) : c'est le principe de l'exercice."),
    x("Bent_Over_Two-Dumbbell_Row", 2, [8, 12], 75, "Dos plat, coudes vers l'arrière."),
    x("Side_Lateral_Raise", 2, [12, 20], 45, "Bras presque tendus."),
  ]);
  mk(1, "SHAR", [
    x("Side_Lateral_Raise", null, [12, 20], 45, "Ta priorité : bras presque tendus, pouces vers l'avant."),
    x("Reverse_Flyes", null, [12, 15], 45, "Paumes face à face, serre les omoplates."),
    x("Prone_YTW", 2, [6, 10], 45, "Sans charge ou avec une charge très légère."),
    x("External_Rotation_Side_Lying", 2, [12, 15], 30, "Charge légère et contrôlable (bouteille de 1,5 L partiellement remplie), coude collé au flanc."),
    x("Dumbbell_Bicep_Curl", 2, [10, 15], 45, "Coudes fixes."),
    x("Overhead_Triceps_Extension", 2, [10, 15], 60, "Seulement 2 séries : triceps déjà travaillés lundi et vendredi.")
  ]);

  /* ---- Phase 2 : Hypertrophie (3 à 4 séries, tempo 3-1, 1 à 3 répétitions en réserve) ---- */
  mk(2, "PUSH", [
    x("Tempo_Push-Up", 3, [6, 12], 90, "Descente 4 s, pause 1 s : c'est le principe de l'exercice. Quand c'est facile et propre sur plusieurs séances, ton coach te proposera la suite."),
    x("Pike_Push-Up", 3, [6, 12], 90, "Pieds rapprochés des mains, tête entre les mains."),
    x("Floor_Press_Bottles", 3, [10, 15], 75, "Deux bouteilles ; la charge vient de ta calibration."),
    x("Floor_Fly_Bottles", 2, [12, 20], 60, "Arc ample, bras légèrement fléchis."),
    x("Side_Lateral_Raise", 3, [12, 20], 45, "En fin de séance, épaules chaudes."),
    x("Overhead_Triceps_Extension", 3, [10, 15], 75, "Étirement 3 s derrière la tête.")
  ]);
  mk(2, "PULL", [
    x("Chin-Up", 4, [3, 8], 120, "Moins de 3 propres ? Fais les négatives (fiche), sans te forcer."),
    x("Bent_Over_Two-Dumbbell_Row", 3, [8, 12], 75, "Sac ou bouteilles ; la charge vient de ta calibration."),
    x("One-Arm_Dumbbell_Row", 3, [8, 12], 60, "Main libre sur la cuisse."),
    x("Backpack_Pullover_Floor", 3, [8, 15], 75, "Étire bien le dos en haut, côtes basses."),
    x("Reverse_Flyes", 3, [12, 20], 45, "Paumes face à face."),
    x("Concentration_Curl", 3, [8, 12], 45, "Coude contre la cuisse.")
  ]);
  mk(2, "LEGS", [
    x("Backpack_Squat", 4, [10, 15], 90, "Sac sur le dos."),
    x("Walking_Lunge", 3, [8, 12], 75, "Grand pas, genou arrière proche du sol."),
    x("Stiff-Legged_Dumbbell_Deadlift", 3, [10, 15], 60, "Dos plat, sac tenu contre les cuisses."),
    x("Loaded_Glute_Bridge", 3, [10, 15], 60, "Sac sur le bassin."),
    x("Single_Leg_Calf_Raise_Loaded", 3, [10, 20], 45, "Amplitude complète."),
    x("Hanging_Knee_Raise", 3, [8, 15], 60, "Sans balancer. Impossible en supination ? Relevé de jambes au sol."),
    x("Weighted_Crunch", 3, [10, 20], 45, "Bouteille ou sac sur la poitrine.")
  ]);
  mk(2, "UPPER", [
    x("Chin-Up", 3, [3, 8], 120, "Un peu moins qu'au PULL : tes biceps sont déjà sollicités."),
    x("Pushups", 3, [8, 15], 90, "Même technique, amplitude complète."),
    x("Overhead_Press_Bottles", 3, [8, 12], 75, "Debout, sans cambrer."),
    x("One-Arm_Dumbbell_Row", 3, [8, 12], 60, "Main libre sur la cuisse."),
    x("Side_Lateral_Raise", 2, [12, 20], 45, "Séries propres, pas jusqu'à l'échec : demain tu y retournes."),
  ]);
  mk(2, "SHAR", [
    x("Side_Lateral_Raise", 4, [12, 20], 45, "Dernière série : 1 à 2 répétitions en réserve."),
    x("Lean-Away_Lateral_Raise", 3, [10, 15], 45, "Une main à la barre ou à l'encadrement de porte."),
    x("Single_Arm_Reverse_Fly", 3, [12, 20], 45, "Paume vers l'intérieur, serre l'omoplate."),
    x("External_Rotation_Side_Lying", 2, [12, 15], 30, "Charge légère et contrôlable (bouteille de 1,5 L partiellement remplie), coude collé au flanc."),
    x("Stretch_Curl_Bottles", 3, [8, 15], 60, "Coudes en arrière."),
    x("Cross-Body_Hammer_Curl", 2, [8, 15], 45, "Coude près du corps."),
    x("Overhead_Triceps_Extension", 2, [10, 15], 75, "Seulement 2 séries, à 2–3 répétitions de l'échec.")
  ]);

  /* ---- Phase 3 : Intensification (variantes lestées / unilatérales, 1 à 2 répétitions en réserve) ---- */
  mk(3, "PUSH", [
    x("Weighted_Push-Up", 4, [6, 10], 90, "Sac serré sur le dos."),
    x("Pike_Push-Up", 3, [6, 12], 90, "Contrôle la descente, tête entre les mains."),
    x("Archer_Push-Up", 3, [3, 8], 105, "Bras tendu bien droit. Trop dur ? Ton coach te proposera la version assistée."),
    x("Floor_Press_Bottles", 3, [10, 15], 75, "Bouteille(s) ou sac tenu à deux mains."),
    x("Side_Lateral_Raise", 3, [12, 20], 45, "Bras presque tendus. La charge vient de ta calibration (monte de 500 ml à la fois)."),
    x("Overhead_Triceps_Extension", 3, [8, 12], 75, "Bouteille ou sac tenu à deux mains.")
  ]);
  mk(3, "PULL", [
    x("Chin-Up", 4, [4, 10], 120, "Une traction lente et contrôlée vaut mieux qu'une de plus. La traction lestée n'arrive que si ton coach te la propose."),
    x("Chin-Up_Isometric_Hold", 2, [8, 15], 90, "Menton au-dessus de la barre, omoplates basses."),
    x("One-Arm_Dumbbell_Row", 4, [6, 10], 75, "Charge exigeante mais contrôlée (sac ou bouteille), dos plat."),
    x("Renegade_Row", 3, [4, 8], 90, "Bassin immobile, bouteilles stables."),
    x("Backpack_Pullover_Floor", 3, [8, 12], 75, "Sac chargé selon ta calibration."),
    x("Concentration_Curl", 3, [8, 12], 45, "Contrôle la montée.")
  ]);
  mk(3, "LEGS", [
    x("Backpack_Squat", 4, [8, 12], 105, "Descente contrôlée, genoux dans l'axe."),
    x("Pistol_Squat_Assisted", 3, [3, 8], 90, "Main sur un appui fixe, aide-toi le moins possible."),
    x("Single_Leg_RDL", 3, [8, 12], 75, "Dos plat, hanche qui recule."),
    x("Loaded_Glute_Bridge", 3, [8, 12], 60, "Sac sur le bassin, serre les fessiers en haut."),
    x("Single_Leg_Calf_Raise_Loaded", 4, [10, 20], 45, "Amplitude complète."),
    x("Bottle_Rollout", 3, [5, 10], 75, "Arrête-toi avant que le bas du dos s'affaisse."),
    x("Hanging_Leg_Raise", 3, [6, 12], 60, "Sans balancer. Gêne en supination ? Relevé de jambes au sol.")
  ]);
  mk(3, "UPPER", [
    x("Chin-Up", 3, [3, 8], 120, "Menton au-dessus de la barre, sans balancer."),
    x("Tempo_Push-Up", 3, [6, 10], 90, "Tempo lent : c'est le principe de l'exercice."),
    x("Overhead_Press_Bottles", 3, [8, 12], 90, "Debout, sans cambrer ; la charge vient de ta calibration."),
    x("One-Arm_Dumbbell_Row", 3, [6, 10], 75, "Sac chargé, dos plat."),
    x("Side_Lateral_Raise", 2, [12, 20], 45, "Séries propres, pas jusqu'à l'échec : demain tu y retournes."),
  ]);
  mk(3, "SHAR", [
    x("Side_Lateral_Raise", 4, [12, 20], 45, "Série dégressive facultative : seulement si ta technique est parfaite (vide un peu la bouteille et refais quelques répétitions)."),
    x("Lean-Away_Lateral_Raise", 3, [10, 15], 45, "La charge vient de ta calibration."),
    x("Single_Arm_Reverse_Fly", 3, [12, 20], 45, "Paume vers l'intérieur ; la charge vient de ta calibration."),
    x("External_Rotation_Side_Lying", 2, [12, 15], 30, "Charge légère et contrôlable, coude collé au flanc."),
    x("Stretch_Curl_Bottles", 3, [8, 12], 60, "Coudes en arrière."),
    x("Cross-Body_Hammer_Curl", 3, [8, 12], 45, "Coude près du corps."),
    x("Lying_Triceps_Extension", 2, [8, 12], 75, "Seulement 2 séries, à 2–3 répétitions de l'échec.")
  ]);

  /* ---- Phase 4 : Définition (densité : repos courts, isolations longues, force conservée) ---- */
  mk(4, "PUSH", [
    x("Pseudo_Planche_Push-Up", 3, [4, 10], 90, "Inclinaison progressive ; stop si l'avant de l'épaule tire."),
    x("Weighted_Push-Up", 3, [8, 12], 75, "Sac serré sur le dos."),
    x("Floor_Press_Bottles", 3, [12, 20], 60, "Charge selon ta calibration."),
    x("Floor_Fly_Bottles", 3, [12, 20], 45, "Enchaîne avec les élévations latérales (superset)."),
    x("Side_Lateral_Raise", 4, [15, 25], 45, "Superset avec l'écarté : repose-toi après les deux."),
    x("Overhead_Triceps_Extension", 3, [12, 20], 60, "Bouteille ou sac tenu à deux mains.")
  ]);
  mk(4, "PULL", [
    x("Chin-Up", 4, [4, 10], 90, "Menton au-dessus de la barre."),
    x("Close-Grip_Chin-Up", 2, [3, 8], 90, "Mains à la largeur des hanches environ."),
    x("Bent_Over_Two-Dumbbell_Row", 3, [12, 15], 60, "Sac ou bouteilles, dos plat."),
    x("One-Arm_Dumbbell_Row", 3, [10, 15], 45, "Main libre sur la cuisse."),
    x("Backpack_Pullover_Floor", 3, [10, 15], 60, "Bouteille ou sac, côtes basses."),
    x("Concentration_Curl", 3, [12, 15], 45, "Coude contre la cuisse.")
  ]);
  mk(4, "LEGS", [
    x("Backpack_Squat", 4, [12, 20], 75, "Sac chargé selon ta calibration."),
    x("Walking_Lunge", 3, [10, 14], 60, "Pas assez d'espace ? Fente arrière sur place."),
    x("Single_Leg_RDL", 3, [10, 12], 60, "Dos plat, la hanche recule."),
    x("Loaded_Glute_Bridge", 3, [12, 20], 45, "Sac sur le bassin."),
    x("Single_Leg_Calf_Raise_Loaded", 4, [15, 25], 45, "Amplitude complète."),
    x("Bottle_Rollout", 3, [8, 12], 60, "Dos plat."),
    x("Hanging_Leg_Raise", 3, [8, 15], 60, "Gêne en supination ? Relevé de jambes au sol.")
  ]);
  mk(4, "UPPER", [
    x("Chin-Up", 3, [4, 10], 90, "Menton au-dessus de la barre."),
    x("Tempo_Push-Up", 3, [8, 12], 75, "Tempo lent : c'est le principe de l'exercice."),
    x("Overhead_Press_Bottles", 3, [10, 15], 60, "Charge selon ta calibration."),
    x("One-Arm_Dumbbell_Row", 3, [10, 12], 60, "Sac chargé, dos plat."),
    x("Side_Lateral_Raise", 2, [15, 25], 45, "Séries propres, pas jusqu'à l'échec : demain tu y retournes."),
  ]);
  mk(4, "SHAR", [
    x("Side_Lateral_Raise", 4, [15, 25], 45, "Série dégressive facultative, seulement si la technique reste parfaite."),
    x("Lean-Away_Lateral_Raise", 3, [12, 20], 45, "Une main à la barre."),
    x("Single_Arm_Reverse_Fly", 3, [15, 25], 45, "Paume vers l'intérieur."),
    x("External_Rotation_Side_Lying", 2, [15, 20], 30, "Charge légère et contrôlable."),
    x("Stretch_Curl_Bottles", 3, [10, 15], 45, "Coudes en arrière."),
    x("Cross-Body_Hammer_Curl", 2, [12, 15], 45, "Coude près du corps."),
    x("Overhead_Triceps_Extension", 2, [12, 20], 60, "Seulement 2 séries, à 2–3 répétitions de l'échec.")
  ]);

  /* Évaluation (jours 1 et 100) : inchangée pour pouvoir comparer le jour 1 et le jour 100. */
  T.TEST = { name: "Évaluation de performance", short: "TEST", kind: "TEST", focus: "Un effort maximal propre par exercice", test: true, ex: ["Pushups", "Chin-Up", "Bodyweight_Squat", "Plank", "Side_Bridge"] };
  T.TEST.warm = ["Mobilité des épaules et des hanches 3 min.", "Quelques pompes lentes, une suspension active, quelques squats sans charge."];
  T.TEST.muscles = { main: ["Pectoraux", "Dos", "Quadriceps", "Abdominaux"], sec: ["Épaules", "Biceps", "Triceps"] };
  T.TEST.tips = ["Un seul effort maximal propre par exercice : arrête-toi quand la technique se dégrade.", "Repose-toi 2 à 3 minutes entre les exercices."];

  /* Jours d'entraînement (lundi = 0). Jeudi (3) et dimanche (6) : repos. */
  const SPLIT = { 0: "PUSH", 1: "PULL", 2: "LEGS", 4: "UPPER", 5: "SHAR" };
  const WEEK = {};
  [1, 2, 3, 4].forEach((p) => { WEEK[p] = {}; Object.keys(SPLIT).forEach((d) => { WEEK[p][d] = "P" + p + "_" + SPLIT[d]; }); });

  /* Ancienne répartition (v1.0 à v1.5) : conservée seulement pour les jours déjà passés d'un programme en cours,
     afin de ne pas modifier l'historique. Les séances enregistrées gardent de toute façon leurs propres données. */
  const T_OLD = {
    P1A: { name: "Corps entier A", focus: "Poussée, tirage, jambes et tronc", ex: ["Incline_Push-Up", "One-Arm_Dumbbell_Row", "Bodyweight_Squat", "Butt_Lift_Bridge", "Dead_Bug", "Standing_Dumbbell_Calf_Raise"] },
    P1B: { name: "Corps entier B", focus: "Triceps, tirage, jambes et gainage", ex: ["Bench_Dips", "Chin-Up", "Step-up_with_Knee_Raise", "Stiff-Legged_Dumbbell_Deadlift", "Plank", "Dumbbell_Bicep_Curl"] },
    P1C: { name: "Corps entier C", focus: "Poussée, dos, adducteurs et tronc", ex: ["Push-Up_Wide", "Bent_Over_Two-Dumbbell_Row", "Plie_Dumbbell_Squat", "Superman", "Reverse_Crunch", "Side_Lateral_Raise"] },

    P2H1: { name: "Haut du corps 1", focus: "Pectoraux, dos, épaules, bras", ex: ["Pushups", "Chin-Up", "Push-Ups_-_Close_Triceps_Position", "One-Arm_Dumbbell_Row", "Side_Lateral_Raise", "Dumbbell_Bicep_Curl"] },
    P2B1: { name: "Bas du corps 1", focus: "Quadriceps, ischio-jambiers, fessiers, mollets, tronc", ex: ["Goblet_Squat", "Stiff-Legged_Dumbbell_Deadlift", "Butt_Lift_Bridge", "Side_Leg_Raises", "Standing_Dumbbell_Calf_Raise", "Plank"] },
    P2H2: { name: "Haut du corps 2", focus: "Pectoraux, dos, triceps, épaules arrière", ex: ["Push-Up_Wide", "Chin-Up", "Bench_Dips", "Bent_Over_Two-Dumbbell_Row", "Reverse_Flyes", "Hammer_Curls"] },
    P2B2: { name: "Bas du corps 2", focus: "Unilatéral, fessiers, adducteurs, mollets, tronc", ex: ["Split_Squat_with_Dumbbells", "Single_Leg_Glute_Bridge", "Plie_Dumbbell_Squat", "Glute_Kickback", "Dumbbell_Seated_One-Leg_Calf_Raise", "Side_Bridge"] },

    P3PUSH: { name: "Poussée et tronc", focus: "Pectoraux, épaules, triceps, abdominaux", ex: ["Push-Ups_With_Feet_Elevated", "Push_Up_to_Side_Plank", "Push-Ups_-_Close_Triceps_Position", "Side_Lateral_Raise", "Reverse_Crunch", "Plank"] },
    P3LEGS: { name: "Jambes", focus: "Quadriceps, fessiers, adducteurs, mollets", ex: ["Dumbbell_Rear_Lunge", "Goblet_Squat", "Single_Leg_Glute_Bridge", "Step-up_with_Knee_Raise", "Side_Leg_Raises", "Dumbbell_Seated_One-Leg_Calf_Raise"] },
    P3PULL: { name: "Tirage et biceps", focus: "Dos, biceps, épaules arrière", ex: ["Chin-Up", "One-Arm_Dumbbell_Row", "Bent_Over_Two-Dumbbell_Row", "Reverse_Flyes", "Hammer_Curls", "Superman"] },
    P3POST: { name: "Chaîne postérieure et tronc", focus: "Ischio-jambiers, fessiers, adducteurs, abdominaux", ex: ["Stiff-Legged_Dumbbell_Deadlift", "Freehand_Jump_Squat", "Inchworm", "Groiners", "Russian_Twist", "Hanging_Leg_Raise"] },

    P4H1: { name: "Haut du corps A", focus: "Consolidation pectoraux, dos, épaules", ex: ["Pushups", "Chin-Up", "Bench_Dips", "One-Arm_Dumbbell_Row", "Side_Lateral_Raise", "Plank"] },
    P4B1: { name: "Bas du corps A", focus: "Consolidation jambes et fessiers", ex: ["Split_Squat_with_Dumbbells", "Stiff-Legged_Dumbbell_Deadlift", "Butt_Lift_Bridge", "Standing_Dumbbell_Calf_Raise", "Dead_Bug"] },
    P4H2: { name: "Haut du corps B", focus: "Consolidation pompes, tractions et bras", ex: ["Push_Up_to_Side_Plank", "Chin-Up", "Push-Ups_-_Close_Triceps_Position", "Bent_Over_Two-Dumbbell_Row", "Reverse_Flyes", "Hammer_Curls"] },
    P4B2: { name: "Bas du corps B", focus: "Consolidation unilatéral et tronc", ex: ["Dumbbell_Rear_Lunge", "Single_Leg_Glute_Bridge", "Plie_Dumbbell_Squat", "Glute_Kickback", "Dumbbell_Seated_One-Leg_Calf_Raise", "Side_Bridge", "Hanging_Leg_Raise"] },

    TEST: { name: "Évaluation de performance", focus: "Un effort maximal propre par exercice", test: true, ex: ["Pushups", "Chin-Up", "Bodyweight_Squat", "Plank", "Side_Bridge"] }
  };

  Object.keys(T_OLD).forEach((k) => { T_OLD[k].legacy = true; T_OLD[k].kind = "OLD"; T_OLD[k].short = T_OLD[k].name; T[k] = T_OLD[k]; });
  const WEEK_LEGACY = {
    1: { 0: "P1A", 2: "P1B", 4: "P1C" },
    2: { 0: "P2H1", 1: "P2B1", 3: "P2H2", 4: "P2B2" },
    3: { 0: "P3PUSH", 1: "P3LEGS", 3: "P3PULL", 4: "P3POST" },
    4: { 0: "P4H1", 1: "P4B1", 3: "P4H2", 4: "P4B2" }
  };


  const RECOVERY = {
    default: "Récupération active : marche tranquille de 20 à 30 minutes et 10 minutes de mobilité (épaules, hanches, chevilles).",
    3: "JOUR DE REPOS (jeudi) : laisse les épaules, les triceps et les jambes récupérer avant le vendredi. Marche tranquille et mobilité légère si tu veux bouger.",
    6: "JOUR DE REPOS COMPLET (dimanche) : le repos fait partie du programme. Mange suffisamment, dors bien, prépare ta semaine."
  };

  window.MP_PROGRAM = { days: 100, phases: PHASES, deload: DELOAD, templates: T, week: WEEK, weekLegacy: WEEK_LEGACY, recovery: RECOVERY, testDays: [1, 100], kinds: KIND, split: SPLIT };
})();
