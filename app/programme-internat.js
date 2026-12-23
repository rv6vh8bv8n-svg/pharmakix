"use strict";
/* Programme officiel du concours de l'internat en pharmacie.
   Source : annexe de l'arrêté du 12 avril 2012, relevée sur Légifrance.
   Les numéros et le contenu de chaque item suivent le texte ; les intitulés sont
   parfois resserrés, et le regroupement en matières est notre fait, pour qu'une
   discipline se retrouve par son nom usuel plutôt que par son numéro. */

const SECTIONS_INTERNAT = [
  {
    cle: "sciences-exactes",
    romain: "I",
    nom: "Sciences mathématiques, physiques et chimiques",
    court: "Sciences exactes",
    emoji: "📐",
    teinte: "indigo",
    resume: "L'analyse et les statistiques : séparer, doser, mesurer, et savoir ce que vaut le résultat.",
    matieres: [
      { cle: "methodes-separatives", nom: "Méthodes séparatives", items: [
        [1, "Méthodes de séparation fondées sur l'extraction (solide-liquide et liquide-liquide)"],
        [5, "Méthodes chromatographiques : chromatographie en phase gazeuse ; chromatographie liquide (exclusion-diffusion, échange d'ions, partage)"],
        [6, "Méthodes électrophorétiques, y compris les principes des détections"]] },
      { cle: "spectroscopies", nom: "Spectroscopies", items: [
        [2, "Spectrophotométries d'émission et d'absorption atomiques"],
        [3, "Spectrophotométrie d'absorption moléculaire UV-visible"],
        [4, "Spectrofluorimétrie moléculaire"]] },
      { cle: "electrochimie-solutions", nom: "Électrochimie et solutions", items: [
        [7, "Méthodes redox électrochimiques d'analyse, y compris les principes des détections : potentiométrie, ampérométrie"],
        [8, "Pression osmotique : osmolarité, osmolalité"],
        [12, "Les ions en solution : équilibre acide-base en solution aqueuse, pH, pK, solutions tampons ; réactions et équilibres de complexation"],
        [13, "Protométrie en milieu non aqueux"]] },
      { cle: "chimie-analytique", nom: "Chimie organique et analytique", items: [
        [9, "Analyse des composés chiraux"],
        [10, "Principales propriétés structurales et physico-chimiques des fonctions organiques : alcool, phénol, amine, thiol, aldéhyde, cétone, acide carboxylique, dérivatisation, stéréo-isoméries"],
        [14, "Critères de validité d'une méthode d'analyse : précision, exactitude, linéarité, spécificité, limites de détection et de quantification"],
        [15, "Méthodes utilisant la réaction antigène-anticorps"]] },
      { cle: "radioactivite", nom: "Radioactivité et rayonnements", items: [
        [11, "Rayons X et rayonnements émis par les principaux radio-isotopes utilisés in vivo et in vitro"]] },
      { cle: "statistiques", nom: "Statistiques", items: [
        [16, "Statistique descriptive : estimation des paramètres d'une population, intervalle de confiance d'une moyenne et d'une proportion"],
        [17, "Tests paramétriques de comparaison : comparaisons unilatérales ou bilatérales de variances, moyennes et proportions, pour petits et grands échantillons"],
        [18, "Tests de liaison : régression linéaire, corrélation linéaire et test du chi-deux d'indépendance"]] }
    ]
  },
  {
    cle: "sciences-vie",
    romain: "II",
    nom: "Sciences de la vie",
    court: "Sciences de la vie",
    emoji: "🧬",
    teinte: "vert",
    resume: "Le fonctionnement normal de l'organisme, pathologie exclue : génétique, métabolismes, physiologie, immunologie.",
    matieres: [
      { cle: "genetique-moleculaire", nom: "Génétique moléculaire", items: [
        [1, "Structure, organisation, dynamique et polymorphisme du génome humain"],
        [2, "Régulation de l'expression des gènes codant les protéines chez les eucaryotes"],
        [3, "Les différents modes de transmission des maladies héréditaires mendéliennes monogéniques"],
        [4, "Méthodes d'identification des mutations délétères à l'origine des maladies héréditaires mendéliennes monogéniques"],
        [5, "Mécanismes et conséquences des mutations délétères à l'origine des maladies héréditaires mendéliennes monogéniques"],
        [6, "Le caryotype et les anomalies chromosomiques constitutionnelles"]] },
      { cle: "enzymologie-metabolismes", nom: "Enzymologie et métabolismes", items: [
        [7, "Mesure d'une activité enzymatique, applications"],
        [8, "Ammoniogenèse et uréogenèse"],
        [9, "Structure, biosynthèse et catabolisme des hémoglobines"],
        [10, "Structure et propriétés des acides nucléiques, des lipoprotéines"],
        [11, "Régulation de la glycémie"],
        [12, "Métabolisme des lipides : acides gras, triglycérides, cholestérol, lipoprotéines"],
        [13, "Cétogenèse"]] },
      { cle: "neurotransmetteurs", nom: "Neurotransmetteurs", items: [
        [14, "Les principaux neurotransmetteurs"]] },
      { cle: "physiologie", nom: "Physiologie", items: [
        [15, "Physiologie cardiovasculaire"],
        [16, "Physiologie respiratoire"],
        [17, "Physiologie digestive"],
        [18, "Physiologie rénale"],
        [19, "Physiologie des glandes surrénales"],
        [20, "Physiologie de la thyroïde"],
        [21, "Cycle menstruel et grossesse"],
        [22, "Physiologie de la douleur"],
        [23, "Métabolisme osseux, régulation du calcium et du phosphate"]] },
      { cle: "sang-hemostase", nom: "Sang et hémostase", items: [
        [24, "Lignées myéloïdes"],
        [25, "Groupes sanguins : ABO, Rhésus, Kell"],
        [26, "Hémostase"]] },
      { cle: "immunologie-fondamentale", nom: "Immunologie fondamentale", items: [
        [27, "Immunoglobulines"],
        [28, "Immunité innée et inflammation"],
        [29, "Complexe majeur d'histocompatibilité"],
        [30, "Organes et cellules de la réponse immunitaire"],
        [31, "Réponses immunitaires humorales et cellulaires"]] }
    ]
  },
  {
    cle: "sante-publique",
    romain: "III",
    nom: "Sciences de la santé publique et de l'environnement",
    court: "Santé publique",
    emoji: "🏛️",
    teinte: "ambre",
    resume: "L'épidémiologie, le droit de la santé et la toxicologie de l'environnement.",
    matieres: [
      { cle: "sante-publique-prevention", nom: "Santé publique et prévention", items: [
        [1, "Surveillance sanitaire et vigilances"],
        [2, "Prévention et promotion de la santé"],
        [3, "Politique vaccinale"],
        [4, "Conduites addictives : prévention et prise en charge"]] },
      { cle: "epidemiologie", nom: "Épidémiologie", items: [
        [5, "Méthodologie épidémiologique : épidémiologie descriptive, étiologique, évaluative et dépistage"]] },
      { cle: "droit-organisation", nom: "Droit et organisation sanitaire", items: [
        [6, "Médicaments et dispositifs médicaux : statuts et aspects socio-économiques à l'hôpital"],
        [7, "Établissements de santé, structures de tutelle et pharmacies à usage intérieur"],
        [8, "Droits des patients"]] },
      { cle: "risques-sanitaires", nom: "Risques sanitaires", items: [
        [9, "Risque iatrogène et risque nosocomial"],
        [10, "Risques sanitaires liés aux caractéristiques des eaux"]] },
      { cle: "toxicologie-environnement", nom: "Toxicologie de l'environnement", items: [
        [11, "Toxicologie de l'éthanol, du méthanol, de l'éthylène-glycol et des éthers de glycols"],
        [12, "Toxicologie des hydrocarbures aromatiques, des solvants chlorés et des dioxines"],
        [13, "Toxicologie des produits phytosanitaires : organophosphorés, carbamates"],
        [14, "Poisons hémolytiques et poisons de l'hémoglobine : oxyde de carbone, plomb, méthémoglobinisants"],
        [15, "Toxicologie des radioéléments"]] },
      { cle: "toxicomanies", nom: "Toxicomanies", items: [
        [16, "Toxicomanies : opiacés, LSD, cocaïne, amphétaminiques, cannabis"]] }
    ]
  },
  {
    cle: "semiologie-pathologie",
    romain: "IV",
    nom: "Éléments de séméiologie et de pathologie — Biologie appliquée à la clinique",
    court: "Séméiologie et pathologie",
    emoji: "🩺",
    teinte: "rouge",
    resume: "La clinique et la biologie qui l'explore : infections, hématologie, et les grandes défaillances d'organe.",
    matieres: [
      { cle: "infectiologie", nom: "Infections bactériennes et virales", plage: "items 1 à 11", items: [
        [1, "Infections du système nerveux central"],
        [2, "Bactériémies et endocardites"],
        [3, "Infections urinaires"],
        [4, "Infections du tube digestif"],
        [5, "Infections ORL et bronchopulmonaires"],
        [6, "Infections sexuellement transmissibles"],
        [7, "Infections et grossesse"],
        [8, "Infections virales hépatiques"],
        [9, "Infections de l'immunodéprimé"],
        [10, "Détermination de la sensibilité et de la résistance aux anti-infectieux"],
        [11, "Mécanismes de résistance aux anti-infectieux"]] },
      { cle: "parasitologie-mycologie", nom: "Parasitoses et mycoses", plage: "items 12 à 21", items: [
        [12, "Protozooses intestinales : amibiase, giardiose"],
        [13, "Trichomonose urogénitale"],
        [14, "Paludisme"],
        [15, "Toxoplasmose"],
        [16, "Leishmaniose à Leishmania infantum"],
        [17, "Helminthoses intestinales et hépatiques"],
        [18, "Infections à levures : Candida albicans, Cryptococcus neoformans"],
        [19, "Infections à Aspergillus fumigatus"],
        [20, "Infections à dermatophytes"],
        [21, "Pneumocystose à Pneumocystis jirovecii"]] },
      { cle: "hematologie-immunologie", nom: "Hématologie et immunologie cliniques", plage: "items 22 à 38", items: [
        [22, "Anémies carentielles et anémies hémolytiques"],
        [23, "Polyglobulies"],
        [24, "Leucémie myéloïde chronique"],
        [25, "Hémophilies et maladie de Willebrand"],
        [26, "Hémoglobinopathies : drépanocytose, thalassémies"],
        [27, "Myélome et dysglobulinémies monoclonales de signification indéterminée"],
        [28, "Leucémies aiguës et syndromes myélodysplasiques"],
        [29, "Hyperlymphocytoses : syndromes mononucléosiques, leucémie lymphoïde chronique, lymphomes"],
        [30, "Cytopénies médicamenteuses"],
        [31, "Thrombopénies"],
        [32, "Asthme et allergies"],
        [33, "Maladies auto-immunes : polyarthrite rhumatoïde, lupus systémique"],
        [34, "Déficits immunitaires congénitaux"],
        [35, "Exploration des réactions inflammatoires"],
        [36, "Allongement du temps de Quick et du temps de céphaline avec activateur"],
        [37, "Surveillance biologique des traitements par héparines et antivitamines K"],
        [38, "Produits sanguins labiles : définition, indications, conduite prétransfusionnelle"]] },
      { cle: "pathologies-organes", nom: "Métabolisme et défaillances d'organe", plage: "items 39 à 53", items: [
        [39, "Diabètes de types 1 et 2"],
        [40, "Hyperlipoprotéinémies"],
        [41, "Troubles de l'équilibre hydro-électrolytique"],
        [42, "Troubles de l'équilibre acido-basique"],
        [43, "Troubles du métabolisme osseux"],
        [44, "Cholestase, cytolyse hépatique, insuffisance hépatocellulaire"],
        [45, "Troubles du métabolisme du fer"],
        [46, "Insuffisances rénales, syndrome néphrotique"],
        [47, "Accidents coronariens aigus, insuffisance cardiaque"],
        [48, "Hyperuricémies"],
        [49, "Pancréatite aiguë"],
        [50, "Dysfonctionnements corticosurrénaliens"],
        [51, "Dysfonctionnements thyroïdiens"],
        [52, "Dénutrition protéino-énergétique"],
        [53, "Affections neurologiques et neurodégénératives : épilepsie, migraines, algies faciales, maladies d'Alzheimer et de Parkinson, sclérose en plaques"]] },
      { cle: "genetique-medicale", nom: "Génétique médicale", plage: "items 54 et 55", items: [
        [54, "Examen des caractéristiques génétiques d'une personne à des fins médicales"],
        [55, "Diagnostic prénatal des maladies génétiques"]] }
    ]
  },
  {
    cle: "medicament",
    romain: "V",
    nom: "Sciences du médicament",
    court: "Le médicament",
    emoji: "💊",
    teinte: "bleu",
    resume: "La plus large des cinq : devenir du médicament, classes thérapeutiques, toxicologie et galénique.",
    matieres: [
      { cle: "pharmacocinetique", nom: "Pharmacocinétique et pharmacodynamie", items: [
        [1, "Principales étapes du devenir du médicament dans l'organisme : résorption, distribution, biotransformation, excrétion"],
        [2, "Facteurs influençant le sort des principes actifs"],
        [3, "Biodisponibilité"],
        [4, "Principaux paramètres pharmacocinétiques"],
        [5, "Cibles des médicaments et caractéristiques de leurs liaisons aux récepteurs"],
        [6, "Courbe effet-dose et marge thérapeutique"]] },
      { cle: "neuro-psychiatrie", nom: "Neurologie et psychiatrie", items: [
        [7, "Médicaments des affections neurologiques et neurodégénératives"],
        [8, "Antalgiques"],
        [9, "Antipsychotiques"],
        [10, "Anxiolytiques et médicaments des troubles du sommeil"],
        [11, "Antidépresseurs et normothymiques"]] },
      { cle: "cardiologie", nom: "Cardiologie et hémostase", items: [
        [12, "Médicaments de l'insuffisance cardiaque"],
        [13, "Anti-angoreux"],
        [14, "Antihypertenseurs"],
        [15, "Diurétiques"],
        [16, "Médicaments des troubles de l'hémostase : anticoagulants, antiagrégants plaquettaires, thrombolytiques"],
        [17, "Solutés de remplissage vasculaire"],
        [18, "Médicaments des troubles du rythme cardiaque"]] },
      { cle: "pneumo-inflammation", nom: "Pneumologie et inflammation", items: [
        [19, "Antiasthmatiques et antiallergiques"],
        [20, "Anti-inflammatoires"],
        [21, "Médicaments de la goutte"],
        [43, "Médicaments de l'ostéoporose"]] },
      { cle: "diabetologie", nom: "Diabétologie", items: [
        [22, "Antidiabétiques : antidiabétiques oraux et insulines"]] },
      { cle: "anti-infectieux", nom: "Anti-infectieux", items: [
        [23, "Sulfamides antibactériens et associations"],
        [24, "Lactames (bêta-lactamines)"],
        [25, "Macrolides et apparentés"],
        [26, "Cyclines"],
        [27, "Aminosides"],
        [28, "Glycopeptides"],
        [29, "Quinolones"],
        [30, "Antituberculeux"],
        [31, "Antirétroviraux"],
        [32, "Antiviraux : hépatites, grippe, virus herpès"],
        [33, "Antifongiques par voie générale"],
        [34, "Antiprotozoaires et anthelminthiques intestinaux"],
        [35, "Antipaludiques"]] },
      { cle: "digestif", nom: "Appareil digestif", items: [
        [36, "Médicaments de l'ulcère gastro-duodénal"],
        [37, "Antiémétiques"]] },
      { cle: "immuno-hemato", nom: "Immunologie et hématopoïèse", items: [
        [38, "Immunosuppresseurs"],
        [39, "Facteurs de croissance hématopoïétiques, cytokines et antagonistes"]] },
      { cle: "endocrino-lipides", nom: "Endocrinologie et lipides", items: [
        [40, "Médicaments des dysfonctionnements thyroïdiens"],
        [41, "Normolipémiants"]] },
      { cle: "cancerologie", nom: "Cancérologie", items: [
        [42, "Anticancéreux : classification, mécanismes et principes d'utilisation"]] },
      { cle: "toxicologie-medicament", nom: "Toxicologie du médicament", items: [
        [44, "Méthodes d'évaluation de la toxicité d'un médicament"],
        [45, "Toxicologie systémique : hématologique, hépatique, rénale, cardiovasculaire, pulmonaire"],
        [46, "Toxicologie des psychotropes"],
        [47, "Toxicologie des antalgiques"],
        [48, "Médicaments cardiotoxiques"],
        [49, "Traitement des intoxications et antidotes"]] },
      { cle: "galenique", nom: "Galénique et production", items: [
        [50, "Stérilisation et conditionnement aseptique"],
        [51, "Formes à libération conventionnelle : voies orale et parentérale"],
        [52, "Formes à libération modifiée : voies orale et parentérale"],
        [53, "Préparations de nutrition parentérale"],
        [54, "Formes destinées aux voies nasale et pulmonaire"],
        [55, "Formes destinées aux voies cutanée et oculaire"]] },
      { cle: "biomedicaments", nom: "Biomédicaments", items: [
        [56, "Médicaments dérivés du plasma"],
        [57, "Vaccins : hépatite B, ROR, tétanos, grippe"],
        [58, "Anticorps monoclonaux"],
        [59, "Cellules souches hématopoïétiques"]] }
    ]
  }
];

const sectionInternat = (cle) => SECTIONS_INTERNAT.find((s) => s.cle === cle);
const matiereInternat = (s, cle) => (s ? s.matieres.find((m) => m.cle === cle) : null);
const compterItems = (s) => s.matieres.reduce((n, m) => n + m.items.length, 0);
