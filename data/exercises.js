/* Bibliothèque d'exercices de MY PROGRESS.
   Images : free-exercise-db (domaine public, licence Unlicense) – https://github.com/yuhonas/free-exercise-db
   Les textes en français (consignes, erreurs, variantes) sont rédigés pour cette application à partir des fiches
   de cette base et de consignes de technique courantes. Les dosages sont des repères généraux, pas des prescriptions. */
(function () {
  "use strict";
  const GROUPS = ["Pectoraux", "Épaules", "Biceps", "Triceps", "Dos", "Quadriceps", "Ischio-jambiers", "Fessiers", "Adducteurs", "Mollets", "Abdominaux"];
  const BAR = "Barre de traction murale";
  const BAG = "Sac à dos chargé de livres";
  const L = [
    {
      id: "Incline_Push-Up", name: "Pompes inclinées", m: "Pectoraux", s: ["Triceps", "Épaules"], lvl: "Débutant",
      eq: "Support stable et fixe (chaise bloquée contre un mur, table robuste)", unit: "reps", reps: [8, 15], rest: 60,
      how: ["Place les mains sur le support, un peu plus larges que les épaules, bras tendus.", "Recule les pieds jusqu'à former une ligne droite de la tête aux talons.", "Fléchis les coudes pour amener la poitrine vers le support, en 2 à 3 secondes.", "Repousse jusqu'aux bras tendus sans verrouiller brutalement les coudes."],
      err: ["Bassin qui s'affaisse ou qui monte.", "Coudes complètement écartés à 90° du corps.", "Support qui glisse : vérifie-le avant chaque série."],
      easy: "Support plus haut (mur debout).", hard: "Support plus bas, puis pompes classiques.", alt: ["Pushups", "Push-Up_Wide"]
    },
    {
      id: "Pushups", name: "Pompes classiques", m: "Pectoraux", s: ["Triceps", "Épaules", "Abdominaux"], lvl: "Intermédiaire",
      eq: "Tapis", unit: "reps", reps: [6, 12], rest: 75,
      how: ["Mains au sol sous les épaules ou légèrement plus larges, corps gainé en planche.", "Descends en bloc, coudes à environ 45° du tronc, jusqu'à frôler le sol avec la poitrine.", "Repousse le sol jusqu'à l'extension des bras en gardant le ventre serré."],
      err: ["Cou qui plonge vers le sol : regarde un point devant tes mains.", "Amplitude trop courte.", "Hanches qui se creusent."],
      easy: "Pompes inclinées.", hard: "Pompes pieds surélevés.", alt: ["Incline_Push-Up", "Push-Up_Wide"]
    },
    {
      id: "Push-Ups_With_Feet_Elevated", name: "Pompes pieds surélevés", m: "Pectoraux", s: ["Épaules", "Triceps"], lvl: "Avancé",
      eq: "Chaise solide bloquée contre un mur, tapis", unit: "reps", reps: [5, 10], rest: 90,
      how: ["Pose les pieds sur une chaise stable, mains au sol sous les épaules.", "Gaine le tronc et descends sous contrôle jusqu'à frôler le sol.", "Repousse sans cambrer le bas du dos."],
      err: ["Chaise qui bouge : cale-la contre un mur.", "Lombaires creusées.", "Descente trop rapide."],
      easy: "Pompes classiques.", hard: "Pompes pause 2 s en bas, puis pompe à un bras (progression prudente).", alt: ["Pushups", "Push_Up_to_Side_Plank"]
    },
    {
      id: "Push-Up_Wide", name: "Pompes mains écartées", m: "Pectoraux", s: ["Épaules", "Triceps"], lvl: "Intermédiaire",
      eq: "Tapis", unit: "reps", reps: [6, 12], rest: 75,
      how: ["Place les mains nettement plus larges que les épaules, doigts vers l'avant.", "Descends la poitrine entre les mains en gardant le corps aligné.", "Repousse jusqu'à l'extension complète."],
      err: ["Mains trop écartées : l'épaule souffre, reste à environ 1,5 fois la largeur des épaules.", "Bassin qui se creuse."],
      easy: "Pompes inclinées mains écartées ou pompes classiques.", hard: "Pompes pieds surélevés mains écartées.", alt: ["Pushups", "Incline_Push-Up"]
    },
    {
      id: "Single-Arm_Push-Up", name: "Pompe à un bras", m: "Pectoraux", s: ["Épaules", "Triceps", "Abdominaux"], lvl: "Avancé",
      eq: "Tapis", unit: "reps", reps: [1, 5], rest: 120, per: true,
      how: ["Écarte largement les pieds pour l'équilibre, une main dans le dos ou sur la hanche.", "Descends de façon contrôlée en gardant les épaules et le bassin parallèles au sol.", "Repousse jusqu'à l'extension complète du bras.", "Ne tente cet exercice que si tu enchaînes plusieurs pompes classiques propres."],
      err: ["Torsion du tronc.", "Essayer trop tôt : passe par les pompes pieds surélevés et les pompes sur un support irrégulier."],
      easy: "Pompes pieds surélevés, pompes avec une main sur un support surélevé.", hard: "Pause en bas de 2 s.", alt: ["Push-Ups_With_Feet_Elevated", "Push_Up_to_Side_Plank"]
    },
    {
      id: "Push_Up_to_Side_Plank", name: "Pompe avec rotation en planche latérale", m: "Pectoraux", s: ["Épaules", "Triceps", "Abdominaux"], lvl: "Intermédiaire",
      eq: "Tapis", unit: "reps", reps: [5, 8], rest: 75, per: true,
      how: ["Réalise une pompe classique propre.", "En haut, tourne le corps d'un bloc et lève un bras vers le plafond pour former une planche latérale.", "Reviens en position de pompe puis alterne les côtés."],
      err: ["Rotation par à-coups.", "Pieds trop serrés : écarte-les légèrement pour l'équilibre."],
      easy: "Pompes classiques sans rotation.", hard: "Rotation avec bouteille en main.", alt: ["Pushups", "Side_Bridge"]
    },
    {
      id: "Bench_Dips", name: "Dips sur chaise", m: "Triceps", s: ["Pectoraux", "Épaules"], lvl: "Débutant",
      eq: "Chaise solide bloquée contre un mur", unit: "reps", reps: [8, 12], rest: 75,
      how: ["Assieds-toi au bord de la chaise, mains à côté des hanches, puis avance les fesses dans le vide.", "Jambes pliées (facile) ou tendues (plus dur). Fléchis les coudes vers l'arrière jusqu'à environ 90°.", "Repousse avec les triceps jusqu'à l'extension sans bloquer brutalement."],
      err: ["Épaules qui montent vers les oreilles.", "Descendre trop bas : l'épaule est sollicitée en position vulnérable.", "Chaise instable."],
      easy: "Pieds plus proches, genoux très pliés.", hard: "Jambes tendues, puis un pied surélevé.", alt: ["Push-Ups_-_Close_Triceps_Position", "Incline_Push-Up_Close-Grip"]
    },
    {
      id: "Push-Ups_-_Close_Triceps_Position", name: "Pompes serrées", m: "Triceps", s: ["Pectoraux", "Épaules"], lvl: "Intermédiaire",
      eq: "Tapis", unit: "reps", reps: [5, 10], rest: 75,
      how: ["Mains rapprochées sous la poitrine, un peu moins larges que les épaules.", "Descends en gardant les coudes le long du corps.", "Repousse en contractant les triceps."],
      err: ["Mains collées en diamant dès le début (poignets sous tension).", "Coudes qui s'écartent."],
      easy: "Pompes inclinées prise serrée.", hard: "Pieds surélevés.", alt: ["Incline_Push-Up_Close-Grip", "Bench_Dips"]
    },
    {
      id: "Incline_Push-Up_Close-Grip", name: "Pompes inclinées prise serrée", m: "Triceps", s: ["Pectoraux", "Épaules"], lvl: "Débutant",
      eq: "Support stable et fixe", unit: "reps", reps: [8, 15], rest: 60,
      how: ["Mains sur le support, rapprochées à la largeur des épaules ou un peu moins.", "Corps aligné, descends en gardant les coudes près du tronc.", "Repousse jusqu'à l'extension."],
      err: ["Bassin qui tombe.", "Support qui glisse."],
      easy: "Support plus haut.", hard: "Pompes serrées au sol.", alt: ["Push-Ups_-_Close_Triceps_Position", "Bench_Dips"]
    },
    {
      id: "Side_Lateral_Raise", name: "Élévations latérales (bouteilles)", m: "Épaules", s: [], lvl: "Débutant",
      eq: "Deux bouteilles d'eau (1,5 L ou plus selon ton niveau)", unit: "reps", reps: [10, 15], rest: 45,
      how: ["Debout, une bouteille dans chaque main, coudes légèrement fléchis.", "Lève les bras sur les côtés jusqu'à la hauteur des épaules, sans élan.", "Redescends en 2 à 3 secondes."],
      err: ["Charge trop lourde qui oblige à balancer le buste.", "Épaules qui haussent."],
      easy: "Bouteilles plus légères ou sans charge.", hard: "Bouteilles plus lourdes, pause 1 s en haut.", alt: ["Reverse_Flyes"]
    },
    {
      id: "Reverse_Flyes", name: "Oiseau buste penché (bouteilles)", m: "Épaules", s: ["Dos"], lvl: "Débutant",
      eq: "Deux bouteilles d'eau", unit: "reps", reps: [10, 15], rest: 45,
      how: ["Penche le buste depuis les hanches, dos plat, bras pendants avec une bouteille dans chaque main.", "Écarte les bras sur les côtés en rapprochant les omoplates, coudes légèrement fléchis.", "Redescends lentement."],
      err: ["Dos arrondi.", "Mouvement avec élan.", "Nuque cassée vers le haut."],
      easy: "Sans charge.", hard: "Bouteilles plus lourdes, pause 1 s.", alt: ["Side_Lateral_Raise", "Superman"]
    },
    {
      id: "Chin-Up", name: "Traction en supination", m: "Dos", s: ["Biceps"], lvl: "Intermédiaire",
      eq: BAR + " (prise supination)", unit: "reps", reps: [3, 8], rest: 120,
      how: ["Saisis la barre paumes vers toi, mains à la largeur des épaules, bras tendus.", "Tire en amenant le menton au niveau de la barre en abaissant les omoplates.", "Redescends en 3 secondes jusqu'à l'extension des bras.", "Si tu ne peux pas encore tirer : monte avec une chaise et fais seulement la descente lente (« négatives »)."],
      err: ["Balancement (kipping).", "Descente incomplète.", "Épaules relevées vers les oreilles."],
      easy: "Descentes lentes depuis une chaise, suspensions, rowing avec sac.", hard: "Pause de 1 s en haut, descente en 4 s, puis lest léger dans le sac fixé contre toi.", alt: ["One-Arm_Dumbbell_Row", "Bent_Over_Two-Dumbbell_Row"]
    },
    {
      id: "Dumbbell_Bicep_Curl", name: "Curl biceps (bouteilles ou sac)", m: "Biceps", s: [], lvl: "Débutant",
      eq: "Bouteilles d'eau, ou sac chargé tenu par la poignée", unit: "reps", reps: [8, 15], rest: 60,
      how: ["Debout, coudes le long du corps, paumes vers l'avant.", "Plie les coudes pour monter les bouteilles vers les épaules.", "Redescends lentement sans laisser tomber les bras."],
      err: ["Balancer le dos pour monter la charge.", "Coudes qui partent vers l'avant."],
      easy: "Charge plus légère.", hard: "Descente en 4 s, bouteilles plus lourdes.", alt: ["Hammer_Curls", "Chin-Up"]
    },
    {
      id: "Hammer_Curls", name: "Curl marteau", m: "Biceps", s: [], lvl: "Débutant",
      eq: "Bouteilles d'eau", unit: "reps", reps: [8, 12], rest: 60,
      how: ["Debout, bouteilles tenues paumes face à face (prise neutre).", "Plie les coudes sans bouger les épaules.", "Redescends en contrôlant."],
      err: ["Élan du buste.", "Poignets cassés."],
      easy: "Charge plus légère.", hard: "Alterne bras par bras avec pause.", alt: ["Dumbbell_Bicep_Curl", "Chin-Up"]
    },
    {
      id: "Pullups", name: "Traction en pronation", m: "Dos", s: ["Biceps"], lvl: "Avancé", unavailable: "Non réalisable avec ta barre actuelle (supination uniquement) : utilise la traction en supination.",
      eq: BAR, unit: "reps", reps: [3, 8], rest: 120,
      how: ["Saisis la barre paumes vers l'avant, un peu plus larges que les épaules.", "Abaisse d'abord les omoplates, puis tire jusqu'à passer le menton au-dessus de la barre.", "Redescends lentement jusqu'à l'extension des bras."],
      err: ["Élan avec les jambes.", "Tirer la tête en avant sans monter la poitrine.", "Ne jamais passer derrière la nuque."],
      easy: "Traction en supination ou négatives depuis une chaise.", hard: "Pause 1 s en haut, lest léger dans le sac.", alt: ["Chin-Up", "One-Arm_Dumbbell_Row"]
    },
    {
      id: "One-Arm_Dumbbell_Row", name: "Rowing à un bras (sac chargé)", m: "Dos", s: ["Biceps", "Épaules"], lvl: "Débutant",
      eq: BAG + ", chaise ou table solide pour l'appui", unit: "reps", reps: [8, 12], rest: 60, per: true,
      how: ["Appuie une main et un genou sur une chaise stable, dos plat.", "Prends le sac par la poignée, bras tendu.", "Tire le sac vers la hanche en rapprochant l'omoplate de la colonne.", "Redescends lentement en gardant le dos immobile."],
      err: ["Rotation du buste.", "Dos arrondi.", "Sac mal fermé ou poignée usée : vérifie-le avant."],
      easy: "Sac moins chargé.", hard: "Ajoute des livres, pause 1 s en haut.", alt: ["Bent_Over_Two-Dumbbell_Row", "Chin-Up"]
    },
    {
      id: "Bent_Over_Two-Dumbbell_Row", name: "Rowing buste penché (sac ou bouteilles)", m: "Dos", s: ["Biceps"], lvl: "Débutant",
      eq: BAG + " ou deux bouteilles", unit: "reps", reps: [8, 12], rest: 60,
      how: ["Pieds largeur des hanches, genoux souples, penche le buste à environ 45° avec le dos plat.", "Tire la charge vers le bas du ventre, coudes vers l'arrière.", "Redescends sous contrôle."],
      err: ["Dos qui s'arrondit.", "Charge tirée avec les épaules plutôt qu'avec le dos."],
      easy: "Appuie une main sur une chaise (rowing un bras).", hard: "Charge plus lourde, pause 1 s.", alt: ["One-Arm_Dumbbell_Row", "Reverse_Flyes"]
    },
    {
      id: "Superman", name: "Superman", m: "Dos", s: ["Fessiers", "Ischio-jambiers"], lvl: "Débutant",
      eq: "Tapis", unit: "reps", reps: [8, 12], rest: 45,
      how: ["Allongé sur le ventre, bras tendus devant toi.", "Lève en même temps bras, poitrine et jambes de quelques centimètres.", "Maintiens 2 secondes en contractant le dos et les fessiers, puis redescends."],
      err: ["Lever la tête trop haut.", "Cambrer fortement les lombaires."],
      easy: "Lever un bras et la jambe opposée.", hard: "Pause de 5 s.", alt: ["Reverse_Flyes", "Butt_Lift_Bridge"]
    },
    {
      id: "Bodyweight_Squat", name: "Squat au poids du corps", m: "Quadriceps", s: ["Fessiers", "Ischio-jambiers"], lvl: "Débutant",
      eq: "Aucun", unit: "reps", reps: [10, 15], rest: 60,
      how: ["Pieds à largeur d'épaules, pointes légèrement ouvertes.", "Pousse les hanches vers l'arrière et plie les genoux en gardant la poitrine haute.", "Descends jusqu'à une profondeur confortable (cuisses parallèles ou plus haut).", "Pousse dans les talons et le milieu du pied pour remonter."],
      err: ["Genoux qui rentrent vers l'intérieur.", "Talons qui décollent.", "Dos arrondi."],
      easy: "Assis-debout sur une chaise.", hard: "Goblet squat avec sac.", alt: ["Goblet_Squat", "Plie_Dumbbell_Squat"]
    },
    {
      id: "Goblet_Squat", name: "Squat goblet (sac devant la poitrine)", m: "Quadriceps", s: ["Fessiers", "Ischio-jambiers"], lvl: "Débutant",
      eq: BAG + " tenu contre la poitrine", unit: "reps", reps: [8, 12], rest: 75,
      how: ["Tiens le sac contre ta poitrine, coudes sous la charge.", "Descends en gardant le tronc droit, coudes entre les genoux.", "Remonte en poussant dans le sol."],
      err: ["Penchement du buste vers l'avant.", "Sac trop lourd qui fait arrondir le dos."],
      easy: "Squat sans charge.", hard: "Plus de livres, pause 2 s en bas.", alt: ["Bodyweight_Squat", "Split_Squat_with_Dumbbells"]
    },
    {
      id: "Split_Squat_with_Dumbbells", name: "Split squat", m: "Quadriceps", s: ["Fessiers", "Ischio-jambiers"], lvl: "Intermédiaire",
      eq: "Tapis ; sac ou bouteilles facultatifs ; mur ou chaise pour l'équilibre", unit: "reps", reps: [6, 10], rest: 75, per: true,
      how: ["Un pied devant, l'autre en arrière, pieds écartés comme sur deux rails.", "Descends verticalement jusqu'à ce que le genou arrière frôle le sol.", "Remonte en poussant dans le pied avant."],
      err: ["Pieds sur une seule ligne (instabilité).", "Genou avant qui s'effondre vers l'intérieur."],
      easy: "Amplitude réduite, main sur un mur.", hard: "Ajoute une charge, pied arrière surélevé sur une chaise.", alt: ["Dumbbell_Rear_Lunge", "Step-up_with_Knee_Raise"]
    },
    {
      id: "Dumbbell_Rear_Lunge", name: "Fente arrière", m: "Quadriceps", s: ["Fessiers", "Ischio-jambiers"], lvl: "Intermédiaire",
      eq: "Tapis ; sac ou bouteilles facultatifs", unit: "reps", reps: [6, 10], rest: 75, per: true,
      how: ["Debout, fais un pas en arrière et descends jusqu'à ce que le genou arrière frôle le sol.", "Garde le tronc droit et le talon avant au sol.", "Repousse dans le pied avant pour revenir debout."],
      err: ["Pas trop court ou trop long.", "Genou avant qui dépasse largement les orteils en avançant le buste."],
      easy: "Demi-fente avec appui d'une main sur un mur.", hard: "Fentes avec charge.", alt: ["Split_Squat_with_Dumbbells", "Step-up_with_Knee_Raise"]
    },
    {
      id: "Freehand_Jump_Squat", name: "Squat sauté", m: "Quadriceps", s: ["Fessiers", "Mollets"], lvl: "Intermédiaire",
      eq: "Sol stable, chaussures de sport", unit: "reps", reps: [5, 10], rest: 90,
      how: ["Descends en squat, bras en arrière.", "Saute en poussant fort dans le sol.", "Réceptionne sur la pointe puis le pied entier, genoux souples, et enchaîne après avoir retrouvé ton équilibre."],
      err: ["Réception genoux tendus ou rentrés.", "Séries trop longues quand la fatigue dégrade la technique."],
      easy: "Squat avec montée sur la pointe des pieds.", hard: "Squat sauté avec pause de 1 s en bas.", alt: ["Bodyweight_Squat", "Goblet_Squat"]
    },
    {
      id: "Step-up_with_Knee_Raise", name: "Montée sur chaise avec genou levé", m: "Fessiers", s: ["Quadriceps", "Ischio-jambiers"], lvl: "Débutant",
      eq: "Chaise ou marche très stable", unit: "reps", reps: [8, 12], rest: 60, per: true,
      how: ["Place un pied entier sur la chaise stable (bloquée contre un mur).", "Pousse dans ce pied pour monter, lève l'autre genou.", "Redescends lentement avec le même pied qui était sur la chaise."],
      err: ["Pousser avec le pied du sol.", "Chaise trop haute ou instable."],
      easy: "Marche plus basse.", hard: "Ajoute le sac chargé.", alt: ["Split_Squat_with_Dumbbells", "Butt_Lift_Bridge"]
    },
    {
      id: "Stiff-Legged_Dumbbell_Deadlift", name: "Soulevé de terre jambes tendues (sac)", m: "Ischio-jambiers", s: ["Fessiers", "Dos"], lvl: "Débutant",
      eq: BAG + " ou deux bouteilles", unit: "reps", reps: [8, 12], rest: 75,
      how: ["Debout, genoux légèrement fléchis, la charge devant les cuisses.", "Pousse les hanches vers l'arrière en inclinant le buste, dos plat, la charge glisse le long des jambes.", "Descends jusqu'à sentir l'étirement à l'arrière des cuisses.", "Remonte en poussant les hanches vers l'avant."],
      err: ["Dos arrondi.", "Charge loin des jambes.", "Flexion des genoux comme un squat."],
      easy: "Sans charge (bonjour).", hard: "Charge plus lourde, appui sur une jambe avec aide du mur.", alt: ["Butt_Lift_Bridge", "Inchworm"]
    },
    {
      id: "Inchworm", name: "Inchworm (marche de la chenille)", m: "Ischio-jambiers", s: ["Abdominaux", "Épaules"], lvl: "Débutant",
      eq: "Tapis", unit: "reps", reps: [5, 8], rest: 45,
      how: ["Debout, penche-toi et pose les mains au sol (genoux souples).", "Avance les mains pas à pas jusqu'à la planche.", "Rapproche les pieds des mains en gardant les jambes les plus tendues possible, puis recommence."],
      err: ["Aller trop vite.", "Cambrer en planche."],
      easy: "Marche des mains plus courte.", hard: "Ajoute une pompe en planche.", alt: ["Stiff-Legged_Dumbbell_Deadlift", "Plank"]
    },
    {
      id: "Butt_Lift_Bridge", name: "Pont fessier", m: "Fessiers", s: ["Ischio-jambiers"], lvl: "Débutant",
      eq: "Tapis", unit: "reps", reps: [10, 15], rest: 45,
      how: ["Allongé sur le dos, genoux pliés, pieds à plat près des fesses.", "Pousse dans les talons, contracte les fessiers et monte le bassin.", "Aligne épaules, hanches et genoux, pause 1 s, redescends lentement."],
      err: ["Cambrer le bas du dos au lieu de contracter les fessiers.", "Pieds trop éloignés."],
      easy: "Amplitude réduite.", hard: "Pont une jambe, sac posé sur les hanches.", alt: ["Single_Leg_Glute_Bridge", "Glute_Kickback"]
    },
    {
      id: "Single_Leg_Glute_Bridge", name: "Pont fessier une jambe", m: "Fessiers", s: ["Ischio-jambiers"], lvl: "Intermédiaire",
      eq: "Tapis", unit: "reps", reps: [6, 12], rest: 60, per: true,
      how: ["Comme le pont fessier, mais tends une jambe devant toi.", "Monte le bassin avec l'autre jambe en gardant les hanches horizontales.", "Redescends lentement."],
      err: ["Bassin qui bascule d'un côté.", "Poussée par le bas du dos."],
      easy: "Pont à deux jambes.", hard: "Pause de 2 s en haut.", alt: ["Butt_Lift_Bridge", "Glute_Kickback"]
    },
    {
      id: "Glute_Kickback", name: "Extension de hanche à quatre pattes", m: "Fessiers", s: ["Ischio-jambiers"], lvl: "Débutant",
      eq: "Tapis", unit: "reps", reps: [10, 15], rest: 45, per: true,
      how: ["À quatre pattes, mains sous les épaules, genoux sous les hanches.", "Pousse un talon vers le plafond, genou plié à 90°, sans cambrer.", "Redescends sans poser le genou, recommence."],
      err: ["Cambrure du dos.", "Rotation du bassin."],
      easy: "Amplitude réduite.", hard: "Pause de 2 s en haut.", alt: ["Butt_Lift_Bridge", "Side_Leg_Raises"]
    },
    {
      id: "Side_Leg_Raises", name: "Élévations latérales de jambe", m: "Adducteurs", s: [], lvl: "Débutant",
      eq: "Tapis", unit: "reps", reps: [10, 15], rest: 45, per: true,
      how: ["Allongé sur le côté, jambe du dessous légèrement pliée.", "Lève la jambe du dessus de façon contrôlée, sans bouger le bassin.", "Redescends lentement. (Pour cibler les adducteurs, passe le pied supérieur devant et lève la jambe du dessous.)"],
      err: ["Mouvement trop rapide.", "Bassin qui roule en arrière."],
      easy: "Amplitude courte.", hard: "Pause de 2 s en haut.", alt: ["Plie_Dumbbell_Squat", "Groiners"]
    },
    {
      id: "Plie_Dumbbell_Squat", name: "Squat sumo (sac)", m: "Adducteurs", s: ["Quadriceps", "Fessiers"], lvl: "Débutant",
      eq: BAG + " tenu entre les jambes", unit: "reps", reps: [8, 12], rest: 60,
      how: ["Pieds nettement plus larges que les épaules, pointes ouvertes à 30–45°.", "Tiens le sac entre les jambes, bras tendus.", "Descends en gardant le dos droit, genoux dans l'axe des pieds, puis remonte."],
      err: ["Genoux qui rentrent.", "Pointes trop ouvertes pour tes hanches."],
      easy: "Sans charge.", hard: "Pause 2 s en bas, plus de livres.", alt: ["Bodyweight_Squat", "Side_Leg_Raises"]
    },
    {
      id: "Groiners", name: "Groiners (grenouille dynamique)", m: "Adducteurs", s: ["Quadriceps", "Abdominaux"], lvl: "Intermédiaire",
      eq: "Tapis", unit: "reps", reps: [6, 10], rest: 60,
      how: ["Départ en position de pompe.", "Amène un pied vers l'extérieur de la main du même côté, genou ouvert.", "Reviens en planche et alterne les côtés en gardant un rythme contrôlé."],
      err: ["Aller trop vite.", "Dos qui s'arrondit."],
      easy: "Pas arrière plus lent avec pause.", hard: "Enchaînement plus rapide.", alt: ["Side_Leg_Raises", "Inchworm"]
    },
    {
      id: "Standing_Dumbbell_Calf_Raise", name: "Montées sur la pointe des pieds", m: "Mollets", s: [], lvl: "Débutant",
      eq: "Bouteilles ou sac ; marche ou livre épais pour l'amplitude ; mur pour l'équilibre", unit: "reps", reps: [12, 20], rest: 45,
      how: ["Debout, pieds largeur des hanches, main au mur.", "Monte sur la pointe des pieds le plus haut possible.", "Marque 1 s en haut, redescends lentement jusqu'à étirer le mollet."],
      err: ["Rebondir.", "Chevilles qui basculent vers l'extérieur."],
      easy: "Amplitude partielle.", hard: "Sur une jambe, avec charge.", alt: ["Dumbbell_Seated_One-Leg_Calf_Raise"]
    },
    {
      id: "Dumbbell_Seated_One-Leg_Calf_Raise", name: "Mollets assis une jambe", m: "Mollets", s: [], lvl: "Débutant",
      eq: "Chaise ; sac ou livres posés sur le genou", unit: "reps", reps: [12, 20], rest: 45, per: true,
      how: ["Assis, un pied au sol, charge posée sur le genou correspondant.", "Monte le talon le plus haut possible.", "Redescends lentement."],
      err: ["Charge qui glisse.", "Mouvement trop court."],
      easy: "Sans charge.", hard: "Plus de charge, pause 2 s en haut.", alt: ["Standing_Dumbbell_Calf_Raise"]
    },
    {
      id: "Plank", name: "Gainage (planche)", m: "Abdominaux", s: ["Épaules"], lvl: "Débutant",
      eq: "Tapis", unit: "s", reps: [20, 45], rest: 45,
      how: ["Avant-bras au sol, coudes sous les épaules, corps aligné des talons à la tête.", "Serre le ventre et les fessiers, respire normalement.", "Arrête la série dès que le bassin s'affaisse."],
      err: ["Bas du dos creusé.", "Bassin trop haut.", "Retenir sa respiration."],
      easy: "Planche sur les genoux ou mains sur un support.", hard: "Planche avec levée d'un bras.", alt: ["Side_Bridge", "Dead_Bug"]
    },
    {
      id: "Side_Bridge", name: "Gainage latéral", m: "Abdominaux", s: ["Épaules"], lvl: "Débutant",
      eq: "Tapis", unit: "s", reps: [15, 40], rest: 45, per: true,
      how: ["Allongé sur le côté, avant-bras sous l'épaule, jambes tendues (ou genoux pliés pour faciliter).", "Soulève les hanches pour former une ligne droite de la tête aux pieds.", "Tiens la position puis change de côté."],
      err: ["Hanches qui s'affaissent.", "Épaule qui s'enfonce."],
      easy: "Genoux pliés.", hard: "Lever la jambe supérieure.", alt: ["Plank", "Oblique_Crunches_-_On_The_Floor"]
    },
    {
      id: "Dead_Bug", name: "Dead bug", m: "Abdominaux", s: [], lvl: "Débutant",
      eq: "Tapis", unit: "reps", reps: [6, 10], rest: 45, per: true,
      how: ["Allongé sur le dos, bras tendus vers le plafond, genoux pliés à 90°.", "Étends lentement un bras derrière toi et la jambe opposée sans décoller le bas du dos.", "Reviens et alterne."],
      err: ["Lombaires qui se décollent du sol.", "Mouvement trop rapide."],
      easy: "Bouger seulement les jambes ou seulement les bras.", hard: "Mouvement plus lent, bouteille dans les mains.", alt: ["Reverse_Crunch", "Plank"]
    },
    {
      id: "Reverse_Crunch", name: "Relevé de bassin (reverse crunch)", m: "Abdominaux", s: [], lvl: "Débutant",
      eq: "Tapis", unit: "reps", reps: [8, 15], rest: 45,
      how: ["Allongé sur le dos, jambes pliées à 90°, mains le long du corps.", "Enroule le bassin pour décoller les fessiers du sol en rapprochant les genoux de la poitrine.", "Redescends sous contrôle."],
      err: ["Élan avec les jambes.", "Tirer sur les bras."],
      easy: "Amplitude réduite.", hard: "Jambes tendues (plus difficile).", alt: ["Crunches", "Hanging_Leg_Raise"]
    },
    {
      id: "Crunches", name: "Crunch", m: "Abdominaux", s: [], lvl: "Débutant",
      eq: "Tapis", unit: "reps", reps: [10, 20], rest: 45,
      how: ["Allongé, genoux pliés, mains près des tempes sans tirer sur la nuque.", "Enroule les épaules vers le bassin en contractant les abdominaux.", "Redescends sans relâcher complètement."],
      err: ["Tirer sur la tête.", "Monter le buste complètement comme un relevé de buste."],
      easy: "Bras croisés sur la poitrine.", hard: "Pause 2 s en haut.", alt: ["Reverse_Crunch", "Dead_Bug"]
    },
    {
      id: "Hanging_Leg_Raise", name: "Relevé de jambes suspendu", m: "Abdominaux", s: [], lvl: "Avancé",
      eq: BAR, unit: "reps", reps: [4, 10], rest: 90,
      how: ["Suspends-toi à la barre, épaules actives, corps immobile.", "Monte les jambes (tendues ou genoux pliés) en enroulant le bassin.", "Redescends lentement sans balancer."],
      err: ["Balancement du corps.", "Épaules relâchées."],
      easy: "Relevé de genoux.", hard: "Jambes tendues jusqu'à la barre.", alt: ["Reverse_Crunch", "Plank"]
    },
    {
      id: "Russian_Twist", name: "Rotations russes", m: "Abdominaux", s: ["Dos"], lvl: "Intermédiaire",
      eq: "Tapis ; bouteille ou sac léger facultatif", unit: "reps", reps: [10, 20], rest: 45,
      how: ["Assis, genoux pliés, buste incliné en arrière dos plat, pieds au sol ou levés.", "Tourne le buste d'un côté puis de l'autre en suivant les mains.", "Garde la poitrine ouverte."],
      err: ["Dos arrondi.", "Rotation uniquement des bras."],
      easy: "Pieds au sol.", hard: "Pieds levés et charge légère.", alt: ["Oblique_Crunches_-_On_The_Floor", "Side_Bridge"]
    },
    {
      id: "Oblique_Crunches_-_On_The_Floor", name: "Crunch oblique au sol", m: "Abdominaux", s: [], lvl: "Débutant",
      eq: "Tapis", unit: "reps", reps: [10, 15], rest: 45, per: true,
      how: ["Allongé, genoux pliés basculés sur un côté.", "Enroule le buste en amenant l'épaule vers la hanche opposée.", "Redescends lentement."],
      err: ["Tirer sur la nuque.", "Hanches qui roulent."],
      easy: "Amplitude réduite.", hard: "Pause 2 s en haut.", alt: ["Russian_Twist", "Side_Bridge"]
    }
  ];

  const byId = {};
  L.forEach((e) => { e.img = [e.id + "_0.jpg", e.id + "_1.jpg"]; byId[e.id] = e; });
  window.MP_EXERCISES = { list: L, byId: byId, groups: GROUPS };
})();
