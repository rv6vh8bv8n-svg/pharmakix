"use strict";
/* Programme officiel du concours de l'internat en pharmacie.
   Source : annexe de l'arrêté du 12 avril 2012 (sections I à V et leurs items).
   Les items gardent la numérotation de l'arrêté ; ils sont regroupés en matières
   pour que l'étudiant retrouve une discipline par son nom usuel plutôt que par
   son numéro. Le regroupement est notre fait, la liste est celle du texte. */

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
        [5, "Méthodes chromatographiques : phase gazeuse, phase liquide"],
        [6, "Méthodes électrophorétiques"]] },
      { cle: "spectroscopies", nom: "Spectroscopies", items: [
        [2, "Spectrophotométries d'émission et d'absorption atomiques"],
        [3, "Spectrophotométrie d'absorption moléculaire UV-visible"],
        [4, "Spectrofluorimétrie moléculaire"]] },
      { cle: "electrochimie-solutions", nom: "Électrochimie et solutions", items: [
        [7, "Méthodes électrochimiques d'oxydoréduction : potentiométrie, ampérométrie"],
        [8, "Pression osmotique"],
        [12, "Ions en solution : équilibres acide-base, complexation"],
        [13, "Protométrie en milieu non aqueux"]] },
      { cle: "chimie-analytique", nom: "Chimie organique et analytique", items: [
        [9, "Analyse des composés chiraux"],
        [10, "Propriétés des fonctions organiques et dérivatisation"],
        [14, "Critères de validité d'une méthode d'analyse"],
        [15, "Méthodes antigène-anticorps"]] },
      { cle: "radioactivite", nom: "Radioactivité et rayonnements", items: [
        [11, "Rayons X et rayonnements émis par les radio-isotopes"]] },
      { cle: "statistiques", nom: "Statistiques", items: [
        [16, "Statistique descriptive et intervalles de confiance"],
        [17, "Tests paramétriques de comparaison"],
        [18, "Tests de liaison : régression, corrélation, khi-deux"]] }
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
        [1, "Structure et dynamique du génome humain"],
        [2, "Régulation de l'expression des gènes chez les eucaryotes"],
        [3, "Modes de transmission des maladies mendéliennes monogéniques"],
        [4, "Méthodes d'identification des mutations délétères"],
        [5, "Mécanismes et conséquences de ces mutations"],
        [6, "Caryotype et anomalies chromosomiques constitutionnelles"]] },
      { cle: "enzymologie-metabolismes", nom: "Enzymologie et métabolismes", items: [
        [7, "Mesure d'une activité enzymatique"],
        [8, "Ammoniogenèse et uréogenèse"],
        [9, "Hémoglobines : structure, biosynthèse, catabolisme"],
        [10, "Acides nucléiques et lipoprotéines"],
        [11, "Régulation de la glycémie"],
        [12, "Métabolisme lipidique"],
        [13, "Cétogenèse"]] },
      { cle: "neurotransmetteurs", nom: "Neurotransmetteurs", items: [
        [14, "Neurotransmetteurs"]] },
      { cle: "physiologie", nom: "Physiologie", items: [
        [15, "Physiologie cardiovasculaire"],
        [16, "Physiologie respiratoire"],
        [17, "Physiologie digestive"],
        [18, "Physiologie rénale"],
        [19, "Physiologie des corticosurrénales"],
        [20, "Physiologie de la thyroïde"],
        [21, "Cycle menstruel et physiologie de la grossesse"],
        [22, "Physiologie de la douleur"],
        [23, "Physiologie osseuse, régulation de la calcémie et de la phosphatémie"],
        [24, "Physiologie des lignées myéloïdes"]] },
      { cle: "sang-hemostase", nom: "Sang et hémostase", items: [
        [25, "Groupes sanguins ABO, Rhésus et Kell"],
        [26, "Hémostase primaire, coagulation plasmatique et fibrinolyse"]] },
      { cle: "immunologie-fondamentale", nom: "Immunologie fondamentale", items: [
        [27, "Structure des immunoglobulines"],
        [28, "Immunité innée et inflammation"],
        [29, "Complexe majeur d'histocompatibilité"],
        [30, "Organes et cellules de la réponse immunitaire"],
        [31, "Réponses immunitaires humorales et cellulaires et leur régulation"]] }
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
        [1, "Surveillance sanitaire et vigilances : définition, objectifs, organisation"],
        [2, "Prévention et promotion de la santé"],
        [3, "Politique vaccinale : élaboration, recommandations, évaluation"],
        [4, "Conduites addictives : prévention et prise en charge"]] },
      { cle: "epidemiologie", nom: "Épidémiologie", items: [
        [5, "Méthodes épidémiologiques : épidémiologie descriptive, étiologique, évaluative, et dépistage"]] },
      { cle: "droit-organisation", nom: "Droit et organisation sanitaire", items: [
        [6, "Médicaments et dispositifs médicaux : définitions, statuts, aspects socio-économiques à l'hôpital"],
        [7, "Établissements de santé, organismes de tutelle, pharmacies à usage intérieur"],
        [8, "Droits des patients"]] },
      { cle: "risques-sanitaires", nom: "Risques sanitaires", items: [
        [9, "Risque iatrogène et risque nosocomial"],
        [10, "Risques sanitaires liés aux propriétés physico-chimiques et microbiologiques de l'eau"]] },
      { cle: "toxicologie-environnement", nom: "Toxicologie de l'environnement", items: [
        [11, "Toxicologie de l'éthanol, du méthanol, de l'éthylène glycol et des éthers de glycol"],
        [12, "Toxicologie des hydrocarbures aromatiques, des solvants aliphatiques chlorés et des dioxines"],
        [13, "Toxicologie des produits phytosanitaires : organophosphorés et carbamates"],
        [14, "Poisons hémolytiques et poisons de l'hémoglobine : monoxyde de carbone, plomb, méthémoglobinisants"],
        [15, "Toxicologie des radioéléments"]] },
      { cle: "toxicomanies", nom: "Toxicomanies", items: [
        [16, "Toxicomanies : opiacés, LSD, cocaïne, amphétamines, cannabis"]] }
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
        [8, "Hépatites virales"],
        [9, "Infections chez l'immunodéprimé"],
        [10, "Caractères des principales bactéries et des principaux virus"],
        [11, "Sensibilité et résistance aux anti-infectieux"]] },
      { cle: "parasitologie-mycologie", nom: "Parasitoses et mycoses", plage: "items 12 à 21", items: [
        [12, "Protozooses intestinales"],
        [13, "Paludisme"],
        [14, "Toxoplasmose"],
        [15, "Leishmanioses"],
        [16, "Helminthoses intestinales"],
        [17, "Helminthoses tissulaires"],
        [18, "Levures d'intérêt médical"],
        [19, "Aspergillus et aspergilloses"],
        [20, "Dermatophytes et dermatophyties"],
        [21, "Pneumocystose"]] },
      { cle: "hematologie-immunologie", nom: "Hématologie et immunologie cliniques", plage: "items 22 à 38", items: [
        [22, "Anémies"],
        [23, "Polyglobulies"],
        [24, "Leucémies aiguës et chroniques"],
        [25, "Syndromes myélodysplasiques et myéloprolifératifs"],
        [26, "Hémophilies et maladie de Willebrand"],
        [27, "Hémoglobinopathies"],
        [28, "Myélome et gammapathies monoclonales"],
        [29, "Lymphomes"],
        [30, "Cytopénies"],
        [31, "Thrombopénies"],
        [32, "Allergies et hypersensibilités"],
        [33, "Maladies auto-immunes"],
        [34, "Déficits immunitaires"],
        [35, "Bilan d'hémostase et de coagulation"],
        [36, "Surveillance biologique des anticoagulants"],
        [37, "Produits sanguins labiles et transfusion"],
        [38, "Exploration de la réaction inflammatoire"]] },
      { cle: "pathologies-organes", nom: "Métabolisme et défaillances d'organe", plage: "items 39 à 53", items: [
        [39, "Diabètes"],
        [40, "Dyslipidémies"],
        [41, "Troubles hydro-électrolytiques"],
        [42, "Troubles de l'équilibre acido-basique"],
        [43, "Métabolisme phosphocalcique et osseux"],
        [44, "Maladies du foie et exploration hépatique"],
        [45, "Métabolisme du fer et surcharges"],
        [46, "Insuffisance rénale aiguë et chronique"],
        [47, "Coronaropathies et insuffisance cardiaque"],
        [48, "Hyperuricémie et goutte"],
        [49, "Pancréatites"],
        [50, "Dysfonctions surrénaliennes"],
        [51, "Dysfonctions thyroïdiennes"],
        [52, "Dénutrition et états carentiels"],
        [53, "Affections neurologiques"]] },
      { cle: "genetique-medicale", nom: "Génétique médicale", plage: "items 54 et 55", items: [
        [54, "Examen des caractéristiques génétiques d'une personne"],
        [55, "Diagnostic prénatal et diagnostic préimplantatoire"]] }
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
        [1, "Devenir du médicament : absorption, distribution, biotransformation, excrétion"],
        [2, "Facteurs de variation : physiologiques, pathologiques, xénobiotiques associés"],
        [3, "Biodisponibilité : définition, méthodes d'étude, sources de variation"],
        [4, "Principaux paramètres pharmacocinétiques et mécanismes d'action"],
        [5, "Cibles du médicament, caractéristiques de la liaison aux récepteurs"],
        [6, "Courbe dose-effet, DE50, marge thérapeutique"]] },
      { cle: "neuro-psychiatrie", nom: "Neurologie et psychiatrie", items: [
        [7, "Affections neurologiques et neurodégénératives : épilepsie, migraine, Alzheimer, Parkinson, sclérose en plaques"],
        [8, "Analgésiques"],
        [9, "Antipsychotiques"],
        [10, "Anxiolytiques et hypnotiques"],
        [11, "Antidépresseurs et thymorégulateurs"]] },
      { cle: "cardiologie", nom: "Cardiologie et hémostase", items: [
        [12, "Médicaments de l'insuffisance cardiaque"],
        [13, "Antiangoreux"],
        [14, "Antihypertenseurs"],
        [15, "Diurétiques"],
        [16, "Médicaments de l'hémostase : anticoagulants, antiagrégants, thrombolytiques"],
        [17, "Solutés de remplissage"],
        [18, "Antiarythmiques"]] },
      { cle: "pneumo-inflammation", nom: "Pneumologie et inflammation", items: [
        [19, "Antiasthmatiques et antiallergiques"],
        [20, "Anti-inflammatoires"],
        [21, "Médicaments de la goutte"],
        [43, "Médicaments de l'ostéoporose"]] },
      { cle: "diabetologie", nom: "Diabétologie", items: [
        [22, "Antidiabétiques : antidiabétiques oraux et insulines"]] },
      { cle: "anti-infectieux", nom: "Anti-infectieux", items: [
        [23, "Sulfamides antibactériens et associations"],
        [24, "Bêta-lactamines"],
        [25, "Macrolides et apparentés"],
        [26, "Cyclines"],
        [27, "Aminosides"],
        [28, "Glycopeptides"],
        [29, "Quinolones"],
        [30, "Antituberculeux"],
        [31, "Antirétroviraux"],
        [32, "Antiviraux des hépatites, de la grippe et du groupe herpès"],
        [33, "Antifongiques systémiques"],
        [34, "Antiprotozoaires et anthelminthiques intestinaux"],
        [35, "Antipaludiques"]] },
      { cle: "digestif", nom: "Appareil digestif", items: [
        [36, "Médicaments de l'ulcère gastro-duodénal"],
        [37, "Antiémétiques"]] },
      { cle: "immuno-hemato", nom: "Immunologie et hématopoïèse", items: [
        [38, "Immunosuppresseurs"],
        [39, "Facteurs de croissance hématopoïétiques, cytokines et antagonistes"]] },
      { cle: "endocrino-lipides", nom: "Endocrinologie et lipides", items: [
        [40, "Médicaments des dysfonctions thyroïdiennes"],
        [41, "Hypolipémiants"]] },
      { cle: "cancerologie", nom: "Cancérologie", items: [
        [42, "Anticancéreux : classification, mécanismes, principes thérapeutiques, traitements associés"]] },
      { cle: "toxicologie-medicament", nom: "Toxicologie du médicament", items: [
        [44, "Méthodes d'évaluation de la toxicité d'un médicament"],
        [45, "Toxicologie systémique : hématologique, hépatique, rénale, cardiovasculaire, pulmonaire"],
        [46, "Toxicologie des psychotropes : lithium, benzodiazépines, carbamates, neuroleptiques, antidépresseurs"],
        [47, "Toxicologie des antalgiques : salicylés, paracétamol, morphiniques"],
        [48, "Médicaments cardiotoxiques : digoxine, chloroquine"],
        [49, "Principes généraux du traitement des intoxications et antidotes"]] },
      { cle: "galenique", nom: "Galénique et production", items: [
        [50, "Stérilisation et conditionnement aseptique"],
        [51, "Formes à libération conventionnelle, voies orale et parentérale"],
        [52, "Formes à libération modifiée ou ciblée, voies orale et parentérale"],
        [53, "Préparations de nutrition parentérale"],
        [54, "Formes nasales et pulmonaires"],
        [55, "Formes cutanées, transdermiques comprises, et formes oculaires"]] },
      { cle: "biomedicaments", nom: "Biomédicaments", items: [
        [56, "Médicaments dérivés du plasma : albumine, facteurs de l'hémostase, immunoglobulines"],
        [57, "Vaccins : hépatite B, ROR, tétanos, grippe"],
        [58, "Anticorps monoclonaux"],
        [59, "Cellules souches hématopoïétiques"]] }
    ]
  }
];

const sectionInternat = (cle) => SECTIONS_INTERNAT.find((s) => s.cle === cle);
const matiereInternat = (s, cle) => (s ? s.matieres.find((m) => m.cle === cle) : null);
const compterItems = (s) => s.matieres.reduce((n, m) => n + m.items.length, 0);
