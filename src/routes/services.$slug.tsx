import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SmoothScroll } from "@/components/SmoothScroll";
import { MobileFloatingCTA } from "@/components/CTAButtons";
import { useSiteContent } from "@/hooks/useSiteContent";
import { useSiteContentFields } from "@/hooks/useSiteContentFields";
import { EditModeProvider } from "@/hooks/useEditMode";
import { EditModeToolbar } from "@/components/EditModeToolbar";
import { EditableImage } from "@/components/EditableImage";
import { optimizeImageUrl } from "@/lib/optimizeImage";
import { PAGE_UPDATED, type PageUpdate } from "@/lib/lastmod";

const HOME_SITE_ID = "11111111-1111-1111-1111-111111111111";

type ServiceData = {
  n: string;
  title: string;
  hero: string;
  intro: string;
  prestations: string[];
  methode: { t: string; d: string }[];
  gallery: string[];
  /** Textes alternatifs propres à chaque photo de `gallery` (même ordre) ; sinon schemaName. */
  galleryAlt?: string[];
  /** Texte alternatif de `hero`, appliqué seulement si l'image servie est bien `hero`. */
  heroAlt?: string;
  /* Description utilisée dans <title>/meta uniquement, quand la phrase d'intro
     affichée dans le héros ne contient pas le vocabulaire réellement tapé par
     les internautes. Aucun effet sur le rendu. */
  seoDescription?: string;
  /* <title> et og:title dédiés (13/10/2026) : le titre affiché (H1) reste le
     nom court du service, mais la balise <title> porte la requête réellement
     tapée (« goudronnage », « terrassement »…) et la zone. Aucun effet sur le
     rendu visible. */
  seoTitle: string;
  /* Nom du service dans le JSON-LD Service et BreadcrumbList, quand le titre
     affiché n'est pas un nom de service (cas de finitions-soignees, dont le H1
     est une accroche laissée telle quelle — voir journal 21/09). */
  schemaName?: string;
  /* Titres H2 des sections « Ce que nous faisons » et « Notre méthode »
     (10/11/2026) : formulés comme la question posée à un moteur ou à une IA
     (requête + zone), avec une réponse directe de 1-2 phrases en tête. Le
     contenu ne fait que résumer `prestations` et `methode` : ne rien y
     affirmer qui n'y figure pas. Remplacent « Nos prestations » et « Comment
     HCE travaille », identiques sur les six pages. */
  sections: {
    prestations: { h: string; lead: string };
    methode: { h: string; lead: string };
  };
  /* Bloc « ce qu'il faut savoir » : questions posées telles qu'on les pose à
     voix haute, réponse autonome de 2-3 phrases en tête. Rendu visible en clair
     (jamais replié, jamais monté conditionnellement) ET repris tel quel dans le
     JSON-LD FAQPage de la page : les deux viennent du même tableau, aucun
     mismatch possible. */
  savoir?: {
    /* Titre et chapeau de la section : propres à chaque service, donc portés
       par la donnée et non écrits en dur dans le rendu. */
    heading: string;
    lead: string;
    /* Date de mise à jour : lue dans `src/lib/lastmod.ts`, la source unique
       que partagent la mention visible ci-dessous et le `<lastmod>` du
       sitemap. Ne pas réécrire la date ici. */
    updated: PageUpdate;
    qa: { q: string; a: string }[];
    sources: { label: string; url: string }[];
  };
};

const SERVICES: Record<string, ServiceData> = {
  "preparation-terrain": {
    seoTitle: "Terrassement et préparation de terrain — Jura & Ain | HCE",
    sections: {
      prestations: { h: "Quels travaux de terrassement HCE réalise-t-elle dans le Jura et l'Ain ?", lead: "Terrassement VRD, viabilisation de terrains, génie civil, drainage des sols, puits perdus, enrochement et aménagement de terrasses : HCE prépare le terrain depuis Cize, avant une pose d'enrobé ou pour un aménagement extérieur." },
      methode: { h: "Comment HCE prépare-t-elle un terrain avant l'enrobé ?", lead: "En trois temps : lecture du terrain (pentes, sol, écoulements), décaissement à la mini-pelle et au chargeur dans les volumes prévus au devis, puis compactage par couches à la plaque vibrante et au rouleau, avec contrôle de portance." },
    },
    n: "01",
    title: "Préparation de terrain",
    hero: "/assets/preparation-terrain-1.png",
    intro: "De la lecture du sol à la viabilisation complète : HCE prépare votre terrain pour une pose d'enrobé qui dure dans le temps.",
    prestations: ["Aménagements extérieurs", "Terrassement VRD (Voirie et Réseaux Divers)", "Viabilisation de terrains", "Génie civil", "Puits perdus", "Drainage des sols", "Enrochement", "Aménagement de terrasses"],
    methode: [
      { t: "Lecture du terrain", d: "Étude des pentes, du sol et des écoulements avant tout terrassement." },
      { t: "Décaissement contrôlé", d: "Mini-pelle et chargeur pour respecter les volumes prévus au devis." },
      { t: "Compactage par couches", d: "Plaque vibrante et rouleau, contrôle de portance." },
    ],
    gallery: [
      "/assets/preparation-terrain-1.png",
      "/assets/preparation-terrain-2.png",
      "/assets/preparation-terrain-3.png",
    ],
    // 21/11/2026 : textes alternatifs décrivant ce que montre chaque photo (relues une à une).
    galleryAlt: [
      "Plateforme en grave compactée devant une maison à flanc de coteau, encadrée d'une rangée de pavés gris clair",
      "Allée recouverte de gravillons concassés, tenue par des bordures béton le long d'une pelouse et d'un massif",
      "Démolition d'un ancien dallage en pierres plates, mini-pelle et camion benne au fond, grille de caniveau au premier plan",
    ],
    heroAlt: "Plateforme en grave compactée devant une maison à flanc de coteau, encadrée d'une rangée de pavés gris clair",
    seoDescription:
      "Terrassement, VRD et viabilisation dans le Jura et l'Ain : décaissement contrôlé, drainage et compactage par couches avant toute pose d'enrobé. Devis détaillé.",
    savoir: {
      heading: "Terrassement : les questions qu'on nous pose avant d'ouvrir le sol",
      lead: "Avant de goudronner une cour ou de viabiliser un terrain, il y a le terrassement : des déclarations obligatoires, des délais réglementaires, parfois la question d'un sol argileux, des terres à évacuer, des tranchées de réseaux à viabiliser, un sol à compacter et, dans le Jura, un gel qui se prépare dès le terrassement. Voici ce que cela implique concrètement dans le Jura et l'Ain.",
      updated: PAGE_UPDATED["/services/preparation-terrain"],
      qa: [
        {
          q: "Faut-il prévenir quelqu'un avant de creuser sur un terrain ?",
          a: "Oui, et c'est une obligation réglementaire, pas une formalité interne à l'entreprise. Avant des travaux de terrassement ou de sondage, le responsable du projet adresse une déclaration de projet de travaux (DT) aux exploitants de réseaux, et chaque entreprise qui intervient sur le chantier — sous-traitants compris — dépose sa propre déclaration d'intention de commencement de travaux (DICT). Les deux passent par le téléservice public « Réseaux et canalisations », qui recense les réseaux d'électricité, de gaz, d'eau et de télécommunications présents sous la parcelle.",
        },
        {
          q: "Combien de temps faut-il prévoir avant de démarrer un terrassement ?",
          a: "Il faut compter le délai de réponse des exploitants de réseaux, qui est encadré : neuf jours calendaires pour une DT déposée par internet, sept jours calendaires pour une DICT. Ces déclarations ont en outre une durée de validité de trois mois — si le chantier n'a pas commencé dans ce délai, elles sont à refaire. C'est pourquoi un terrassement sérieux ne démarre pas le lendemain de la signature : le devis détaillé est établi, puis ces déclarations sont déposées avant la première ouverture du sol.",
        },
        {
          q: "Que deviennent les terres retirées de mon terrain ?",
          a: "Elles ne partent pas n'importe où. Depuis le 1er janvier 2022, les terres excavées font l'objet d'un registre chronologique tenu par ceux qui les produisent, les transportent ou les valorisent, en application du décret n° 2021-321 du 25 mars 2021 et de l'arrêté du 31 mai 2021. Ces registres alimentent un registre national, et depuis le 5 mai 2025 la déclaration passe par la plateforme Trackdéchets. Concrètement, un chantier de terrassement conforme sait dire où sont allées les terres sorties de votre parcelle.",
        },
        {
          q: "Le terrassement VRD, qu'est-ce que c'est exactement ?",
          a: "VRD veut dire « voirie et réseaux divers ». C'est la partie du terrassement qui prépare à la fois les surfaces de circulation — cour, allée, parking — et les réseaux enterrés qui passent dessous : eau, électricité, télécommunications, évacuation des eaux pluviales. Sur un terrain à viabiliser, c'est l'étape qui rend la parcelle utilisable avant toute finition de surface. HCE réalise le terrassement VRD, la viabilisation de terrains, le drainage des sols et l'enrochement dans le Jura et l'Ain.",
        },
        {
          q: "Viabiliser un terrain : qui creuse la tranchée, et comment les réseaux y sont-ils posés ?",
          a: "Viabiliser, c'est amener l'électricité, l'eau, les télécommunications et l'évacuation des eaux jusqu'à la maison. Chaque gestionnaire de réseau réalise sa partie jusqu'à un coffret ou un regard posé en limite de propriété ; la tranchée sur le terrain, elle, est un travail de terrassement qui se prépare avec la cour. Pour l'électricité, la brochure d'Enedis sur le raccordement d'une maison jusqu'à 36 kVA (octobre 2025) range les travaux de terrassement en partie privée dans ce que le client doit faire : une tranchée de 65 cm de profondeur au minimum, un fourreau de type TPC de 75 mm de diamètre qui arrive à l'aplomb de la gaine technique du logement, et un grillage avertisseur rouge posé 20 cm au-dessus du fourreau ; le câble en partie privée doit rester inférieur à 30 mètres. Chaque réseau a sa couleur de grillage, celle de la norme NF P98-332 reprise par l'INRS : rouge pour l'électricité, jaune pour le gaz, bleu pour l'eau potable, marron pour l'assainissement, vert pour les télécommunications, violet pour le chauffage urbain. Ce grillage prévient celui qui creusera au même endroit des années plus tard. Pour l'eau potable et l'assainissement, la répartition des travaux et l'emplacement du compteur ou de la boîte de branchement sont fixés par le règlement du service d'eau de la commune ou du syndicat : il se lit avant de tracer les tranchées. Enfin, une tranchée qui traverse la future cour se remblaie et se compacte par couches comme le reste de la plateforme ; sinon, elle réapparaît en creux sous l'enrobé.",
        },
        {
          q: "Pourquoi faut-il compacter le sol par couches avant de poser un enrobé ?",
          a: "Parce qu'un enrobé ne rattrape jamais un support qui bouge. Une terre remise en place d'un seul tenant conserve des vides : sous le poids des véhicules, elle se tasse de façon irrégulière, et la surface finit par se fissurer ou par retenir des flaques. Le compactage se fait donc par couches successives, à la plaque vibrante puis au rouleau, avec contrôle de la portance — c'est ce support-là qui porte les véhicules, l'enrobé posé à la main à 150°C n'étant que la couche de finition.",
        },
        {
          q: "Faut-il une étude de sol (loi Elan) avant de terrasser pour une cour ou une allée ?",
          a: "Pas au titre de la loi Elan, qui vise autre chose : la construction de logements sur un sol argileux. Depuis le 1er octobre 2020, dans les zones où l'exposition au retrait-gonflement des argiles est identifiée comme moyenne ou forte, une étude géotechnique préalable doit être annexée à la vente d'un terrain non bâti constructible, et une étude est exigée pour tout contrat de construction ou de maîtrise d'œuvre d'un bâtiment d'habitation d'au plus deux logements (articles L. 132-4 et suivants du code de la construction et de l'habitation, issus de l'article 68 de la loi Elan). Les travaux qui ne touchent ni aux fondations ou à la structure d'un bâtiment, ni à l'écoulement des eaux, ni aux échanges thermiques entre le sol et le bâtiment sont exclus, de même que les extensions détachées de moins de 20 m² comme un garage ou une véranda. Une cour, une allée ou un parking ne sont donc pas, en eux-mêmes, l'objet de cette obligation. Le sol argileux reste en revanche une donnée du chantier : il gonfle quand il s'humidifie et se rétracte en séchant, et une cour qui renvoie l'eau de pluie vers le pied d'une maison peut aggraver ces mouvements près des fondations. L'exposition d'une parcelle se vérifie sur la carte nationale publiée par Géorisques ; c'est l'une des choses que la lecture du terrain et le plan des pentes prennent en compte avant le devis détaillé.",
        },
        {
          q: "Le gel peut-il soulever ou casser une cour en enrobé dans le Jura ?",
          a: "Oui, si le sol sous la cour est gélif et qu'il a de l'eau à sa disposition : ce n'est pas l'enrobé qui gèle et casse, c'est le sol en dessous qui gonfle puis s'affaisse. En hiver, l'eau aspirée vers la limite du gel forme des lentilles de glace qui soulèvent la surface ; au dégel, l'eau libérée par ces lentilles détrempe la fondation, qui perd sa portance et se déforme sous les roues. La parade se décide donc au terrassement, pas à la pose. Trois conditions doivent être réunies : un sol gélif, un froid assez long pour que le gel pénètre et se maintienne, et de l'eau qui parvient jusqu'à la zone gelée. Selon l'étude de référence de Bonnard et Recordon (1958), un sol devient gélif dès qu'il contient 3 % ou plus d'éléments inférieurs à 0,02 mm, et les plus sensibles sont les sables limoneux ; la même étude donnait 80 à 140 cm de pénétration du gel dans le Jura et les Préalpes suisses — un ordre de grandeur pour un hiver rigoureux, qui varie avec l'altitude et l'exposition. Les remèdes qu'elle décrit sont de remplacer le sol gélif par des matériaux non gélifs sur une épaisseur suffisante et d'empêcher l'eau d'atteindre la zone gelée — d'où le lien direct avec le drainage et les pentes. C'est le même mécanisme qui justifie les barrières de dégel que les gestionnaires de routes posent en fin d'hiver (articles R411-20 et R411-21 du code de la route) : au dégel, la chaussée est à son plus faible, pas au cœur du froid. L'épaisseur de la couche de fondation et le choix des matériaux se règlent au devis détaillé, après lecture du terrain.",
        },
        {
          q: "Un puits perdu, à quoi sert-il, et peut-on y envoyer ses eaux usées ?",
          a: "Un puits perdu sert à infiltrer dans le sol les eaux de pluie d'une cour ou d'une toiture quand aucun réseau ni fossé n'est à portée — et seulement elles. L'arrêté du 7 septembre 2009 sur l'assainissement non collectif l'écrit à son article 13 : les rejets d'eaux usées domestiques, même traitées, sont interdits dans un puisard, un puits perdu, un puits désaffecté ou une cavité profonde. Le seul ouvrage prévu pour des eaux usées est le puits d'infiltration, réservé à des eaux ayant subi un traitement complet et autorisé par la commune sur la base d'une étude hydrogéologique. Pour les eaux pluviales, le puits ne vaut que si le sol en dessous absorbe l'eau : c'est le diagnostic d'écoulement qui le dit, avant de creuser. Les règles locales — plan local d'urbanisme, périmètre de protection d'un captage d'eau potable — peuvent encadrer ou exclure l'infiltration ; la mairie le précise avant le chantier.",
        },
        {
          q: "Un enrochement, c'est quoi, et quand le préférer à un muret ?",
          a: "Un enrochement est un ouvrage de gros blocs de roche posés et calés un à un à la pelle mécanique pour retenir un talus, le plus souvent sans mortier. Là où un muret de soutènement doit être coffré, ferraillé et coulé, l'enrochement tient par le poids des blocs et par leur imbrication. Comme l'eau passe entre les blocs, il ne retient pas derrière lui une terre gorgée d'eau, ce qui compte sur les terrains en pente. En contrepartie, il prend plus de place qu'un mur vertical, puisque l'ouvrage s'incline contre le talus. Les risques à vérifier sont les mêmes que pour un mur : la tenue du sol sous la première rangée de blocs, le glissement et le basculement de l'ensemble sous la poussée des terres. Pour un talus haut, ou un passage de véhicules juste au-dessus, le dimensionnement relève d'un bureau d'études.",
        },
      ],
      sources: [
        {
          label: "service-public.gouv.fr — Déclaration de travaux à proximité de réseaux (DT-DICT)",
          url: "https://entreprendre.service-public.gouv.fr/vosdroits/F23491",
        },
        {
          label: "Enedis — Les travaux de raccordement de votre maison ou local pour une puissance inférieure ou égale à 36 kVA (octobre 2025)",
          url: "https://enedis.fr/media/699/download",
        },
        {
          label: "INRS — ED 6164, Travaux à proximité des réseaux enterrés (2014), annexe 4 : codes couleurs des réseaux (NF P98-332)",
          url: "https://inrs.fr/dam/jcr:d95e40d1-bb57-445e-a076-e1effcfa1310/ed6164.pdf",
        },
        {
          label: "Ministère de la Transition écologique — Traçabilité des déchets, terres excavées et sédiments",
          url: "https://www.ecologie.gouv.fr/politiques-publiques/tracabilite-dechets-terres-excavees-sediments",
        },
        {
          label: "Préfecture du Doubs — Arrêté du 7 septembre 2009 (assainissement non collectif), version consolidée, article 13",
          url: "https://www.doubs.gouv.fr/index.php/contenu/telechargement/22817/152536/file/Arr_t__du_7_septembre_2009_version_consolidee_au_20150427.pdf",
        },
        {
          label: "Institut national de la consommation — La réalisation d'études géotechniques sur des sols argileux (loi Elan, vérifié le 5 janvier 2023)",
          url: "https://www.inc-conso.fr/content/la-realisation-detudes-geotechniques-sur-des-sols-argileux",
        },
        {
          label: "Géorisques — Dossier expert sur le retrait-gonflement des argiles (carte d'exposition 2020)",
          url: "https://www.georisques.gouv.fr/risques/retrait-gonflement-des-argiles",
        },
        {
          label: "D. Bonnard et E. Recordon — « Les fondations des chaussées. Les problèmes de la portance et de la résistance au gel » (1958), réédité par la Société suisse de géotechnique",
          url: "https://geotechnikschweiz.ch/wp-content/uploads/2017/04/Heft14.pdf",
        },
        {
          label: "Wikipédia — Barrière de dégel (mécanisme du dégel, articles R411-20 et R411-21 du code de la route)",
          url: "https://fr.wikipedia.org/wiki/Barri%C3%A8re_de_d%C3%A9gel",
        },
      ],
    },
  },
  "enrobe-a-chaud": {
    seoTitle: "Enrobé à chaud, goudronnage de cour — Jura & Ain | HCE",
    sections: {
      prestations: { h: "Quels travaux d'enrobé à chaud et de goudronnage HCE réalise-t-elle ?", lead: "Le goudronnage de cours, d'allées et de parkings dans le Jura et l'Ain, en enrobé noir, rouge, saumon ou bordeaux, sous différentes granulations. L'enrobé est posé à la main à 150°C puis compacté ; les travaux sont couverts par la garantie décennale." },
      methode: { h: "Comment se déroule la pose d'un enrobé à chaud ?", lead: "L'enrobé est livré à température et appliqué sans interruption, posé à la main en épaisseur régulière avec des pentes et des joints soignés, puis compacté en plusieurs passes au rouleau tandem." },
    },
    n: "02",
    title: "Enrobé à chaud",
    hero: "/assets/enrobe-1.png",
    intro: "Pose à la main à 150°C, compactage maîtrisé, garantie décennale. La spécialité historique d'HCE depuis 2012.",
    prestations: ["Enrobé noir, rouge, saumon, bordeaux", "Enrobé sous différentes granulations", "Pose à la main à 150°C", "Compactage maîtrisé", "Garantie décennale"],
    methode: [
      { t: "Préparation thermique", d: "Enrobé livré à température, application sans interruption." },
      { t: "Pose à la main", d: "Épaisseur régulière, pentes maîtrisées, joints soignés." },
      { t: "Compactage en plusieurs passes", d: "Rouleau tandem pour une densité optimale." },
    ],
    gallery: [
      "/assets/enrobe-1.png",
      "/assets/enrobe-2.png",
      "/assets/enrobe-3.png",
    ],
    // 21/11/2026 : textes alternatifs décrivant ce que montre chaque photo (relues une à une).
    galleryAlt: [
      "Rouleau compacteur orange sur une cour en enrobé fraîchement étalée, au pied d'une maison, devant un seuil en dalles claires",
      "Enrobé neuf, plus sombre, prolongeant en courbe une voirie existante le long d'une pelouse",
      "Enrobé qui fume encore juste après l'étalage, sur une grande surface au bord d'un terrain en grave",
    ],
    heroAlt: "Rouleau compacteur orange sur une cour en enrobé fraîchement étalée, au pied d'une maison, devant un seuil en dalles claires",
    seoDescription:
      "Goudronnage de cour, d'allée ou de parking (Jura, Ain) : enrobé à chaud posé à la main à 150°C, compacté au rouleau. Devis détaillé, garantie décennale.",
    savoir: {
      heading: "Goudronnage, épaisseurs et tenue dans le temps : les questions qu'on nous pose",
      lead: "« Faire goudronner sa cour » et « poser un enrobé à chaud » désignent aujourd'hui le même chantier. Voici ce que recouvre réellement le mot, ce que peut contenir une vieille cour « goudronnée », ce que disent les normes, et à quelle saison le chantier est possible dans le Jura et l'Ain, et ce que change un enrobé rouge, saumon ou bordeaux. Puis, chiffres et sources à l'appui, ce qui se décide au devis et qu'on ne voit plus une fois la surface finie : quelle épaisseur se pose réellement, ce que veut dire 0/10 ou 0/14 sur un devis, dans quels cas un enrobé neuf peut être posé sur l'ancien, pourquoi un revêtement se dégrade après un hiver, et ce que l'altitude change au choix du bitume.",
      updated: PAGE_UPDATED["/services/enrobe-a-chaud"],
      qa: [
        {
          q: "Goudronnage et enrobé, est-ce la même chose ?",
          a: "Dans le langage courant, oui : quand on parle de « goudronner » une cour, une allée ou un parking, ce qui est posé aujourd'hui est un enrobé bitumineux. Le goudron véritable est un produit issu du charbon, qui a cessé d'être utilisé dans les constructions routières au milieu des années 1980, son caractère cancérigène ayant été établi. L'enrobé à chaud qu'HCE pose dans le Jura et l'Ain est fait de granulats et de bitume, un liant issu de la distillation du pétrole : ce n'est pas du goudron.",
        },
        {
          q: "Une vieille cour « goudronnée » peut-elle contenir du vrai goudron ou de l'amiante ?",
          a: "Du goudron, c'est possible si le revêtement date d'avant les années 1990 ; de l'amiante, c'est très improbable dans une cour. Ni l'un ni l'autre ne se voit à l'œil nu : seule une analyse en laboratoire tranche. Le guide d'aide à la caractérisation des enrobés bitumineux (mis à jour le 20 novembre 2013, piloté notamment par l'INRS, l'OPPBTP et la FNTP) donne les dates : « Les goudrons ne sont plus utilisés depuis 1993 », et les autres dérivés de la houille ont suivi au milieu des années 2000. Un enrobé ancien, recouvert depuis par une couche neuve, peut donc encore en contenir en profondeur. Le goudron se repère par sa teneur en HAP, des hydrocarbures dont le seuil de 50 mg/kg change le sort du matériau : au-delà, le guide demande d'exclure la réutilisation à chaud des croûtes d'enrobé, et une présentation du Cerema (avril 2014) rappelle qu'au-delà de 1 000 mg/kg le matériau devient un déchet dangereux. Un premier test à la bombe de peinture révélatrice existe, mais selon cette même présentation, « l'absence d'HAP ne peut être démontrée que par un dosage quantitatif ». Pour l'amiante, le guide est rassurant sur les petites surfaces : les enrobés amiantés « étaient exclusivement des couches de roulement », posés jusqu'au début des années 1990 sur des autoroutes, des routes nationales, départementales ou urbaines, estimés à « 0,4 % de la production annuelle d'enrobés à cette époque » ; son tableau des types de voies affiche une possibilité nulle pour les trottoirs, les rues et routes à faible et moyen trafic, et les parkings à faible trafic. Le guide ne traite pas des cours privées, et il fait de l'identification la responsabilité du donneur d'ordre, avant les travaux. Pour une cour à décaisser, la question utile au moment du devis détaillé est donc : de quand date le revêtement à enlever, et où partiront les croûtes ?",
        },
        {
          q: "Pourquoi mon devis d'enrobé parle-t-il de BBSG ?",
          a: "BBSG veut dire « béton bitumineux semi-grenu » : c'est la famille d'enrobé la plus courante pour les cours, les allées et les parkings. Les enrobés à chaud sont couverts par la série de normes NF EN 13108, dont la partie 1 correspond précisément au BBSG. Depuis le 1er mars 2008, tout enrobé bitumineux à chaud mis sur le marché porte le marquage CE, et les anciennes normes françaises NF P 98-1xx ont été retirées à cette date.",
        },
        {
          q: "Pourquoi l'enrobé se pose-t-il à 150°C ?",
          a: "Parce qu'un enrobé ne se compacte que tant qu'il est chaud. HCE le pose à la main à 150°C puis le compacte au rouleau avant qu'il ne refroidisse : c'est ce compactage, fait dans la bonne fenêtre de température, qui donne au revêtement sa densité et son étanchéité. Posé trop froid, l'enrobé se referme mal et la surface reste poreuse — elle vieillit alors beaucoup plus vite.",
        },
        {
          q: "Peut-on faire goudronner sa cour en hiver dans le Jura ?",
          a: "Non, pas en plein hiver. L'enrobé à chaud demande une température extérieure supérieure à 5°C et un support sec : sur un sol gelé ou détrempé, l'enrobé n'accroche pas et refroidit trop vite pour être compacté correctement. HCE intervient donc généralement de mars à novembre dans le Jura et l'Ain, et la préparation du terrain se planifie en amont de cette fenêtre.",
        },
        {
          q: "Quelle différence entre enrobé à chaud et enrobé à froid ?",
          a: "L'enrobé à froid se livre prêt à l'emploi et se compacte sans chauffe : c'est une solution de réparation ponctuelle, pour reboucher un nid-de-poule ou une tranchée. L'enrobé à chaud, lui, est fabriqué en centrale, livré chaud et posé à 150°C : c'est celui qui donne une surface homogène sur une cour, une allée ou un parking entier. HCE travaille l'enrobé à chaud, en noir, rouge, saumon ou bordeaux et sous différentes granulations.",
        },
        {
          q: "Comment obtient-on un enrobé rouge, saumon ou bordeaux, et se salit-il plus qu'un noir ?",
          a: "La couleur vient d'un liant clair, souvent complété d'un pigment : sur le noir d'un bitume classique, un granulat coloré ne se verrait pas. TotalEnergies l'explique dans sa fiche sur les enrobés colorés : « pour obtenir un enrobé de couleur, il est nécessaire d'utiliser un liant clair afin de ne pas masquer le granulat coloré choisi » ; pour un enrobé rouge, « l'opération consiste alors à ajouter de l'oxyde de fer au liant clair pour lui donner sa teinte ». Ce liant clair est un liant de synthèse : la fiche produit d'une gamme d'enrobés colorés de Colas (juillet 2025) parle d'un « liant translucide de synthèse », et indique que les performances techniques de ces revêtements « sont équivalentes à celles des revêtements de même famille au liant bitumineux classique ». La différence qui se voit au quotidien est ailleurs : selon TotalEnergies, « les enrobés colorés sont plus salissants que leurs homologues noirs », exposés là où les voitures circulent aux taches d'huile, de carburant et aux traces de pneus — c'est pourquoi les revêtements foncés restent préférés sous le trafic. La même fiche rappelle qu'une fabrication en couleur demande une centrale nettoyée de toute trace noire et que « des quantités de fabrication minimum sont souvent exigées ». En pratique, une teinte se choisit donc selon l'endroit : un chemin piéton ou les abords d'une maison ne s'usent pas comme une place où l'on gare et manœuvre. HCE pose l'enrobé noir, rouge, saumon ou bordeaux ; la teinte et son emplacement se décident avec vous lors de la visite, avant le devis détaillé.",
        },
        {
          q: "Quelle épaisseur d'enrobé faut-il pour une cour ou une allée ?",
          a: "Pour une couche de roulement en béton bitumineux semi-grenu, l'épaisseur courante est de 5 à 8 cm selon la granularité, avec un minimum de 4 à 5 cm. En dessous, on change de produit : les couches dites minces ou très minces, d'au plus 4 cm, exigent un support déjà dense, cohésif et imperméabilisé — ce qui est rarement l'état d'une cour qu'on refait. La fiche technique « Béton Bitumineux Semi Grenu » du conseil départemental de la Meuse donne ces valeurs pour la couche de roulement : « Moyenne : 5 à 8 cm selon granularité », « Mini : 4 à 5 cm selon granularité ». Dans sa note d'information n° 43 de décembre 2020 sur les zones à hiver rigoureux, l'IDRRIM — l'Institut des routes, des rues et des infrastructures pour la mobilité — recommande pour les cas les plus sollicités « des couches de roulement d'épaisseur suffisante (type BBSG de 5 à 7 cm) ». Deux choses ne se déduisent donc pas d'un plan : l'épaisseur se décide avec la portance du support et l'usage réel de la surface, et une épaisseur affichée au devis ne vaut que si le support en dessous a été préparé pour la recevoir. C'est ce qu'HCE regarde lors de la visite sur site, avant d'établir le devis détaillé.",
        },
        {
          q: "Sur un devis d'enrobé, que veut dire 0/10 ou 0/14 ?",
          a: "C'est la classe granulaire du mélange : le plus gros granulat mesure 10 ou 14 millimètres. Ce chiffre n'est pas un détail de fabrication, il commande deux choses visibles — l'épaisseur minimale de la couche, puisqu'on ne pose pas 4 cm d'un 0/14, et la rugosité de la surface finie. Le béton bitumineux semi-grenu se formule précisément dans ces deux classes, 0/10 ou 0/14 (fiche technique du département de la Meuse). La note IDRRIM n° 43 de décembre 2020 chiffre ce que la classe change sur la durabilité en climat rigoureux : elle recommande un module de richesse d'au moins 3,4 pour un BBSG 0/10 et d'au moins 3,2 pour un 0/14. Ce module, défini par la norme NF P 98-149, « traduit l'épaisseur conventionnelle du film de liant enrobant le granulat » : plus il est élevé, mieux le mélange résiste à l'eau dans le temps. La même note fixe aussi des bornes de macrotexture — profondeur moyenne de texture d'au moins 0,4 mm et au plus 1,3 mm pour un BBSG 0/10, 0,5 à 1,4 mm pour un 0/14 — avec une raison qui parle dans le Jura : une surface trop ouverte se déverglace plus difficilement et souffre davantage du passage des lames de déneigement. HCE pose l'enrobé à chaud sous différentes granulations, et le choix se fait au devis selon l'usage de la surface.",
        },
        {
          q: "Peut-on poser un enrobé neuf par-dessus l'ancien, ou faut-il tout enlever ?",
          a: "Parfois oui, souvent non — et ce qui décide, c'est l'état de la couche existante, pas l'envie d'économiser le rabotage. Un rechargement se fait sur un revêtement épais et sain, après purge des défauts ponctuels et nettoyage du support ; il est à écarter dès que la couche en place est mince, fissurée ou désagrégée. La note IDRRIM n° 43 de décembre 2020 est explicite : le rechargement « n'est pas possible » « sur une couche mince (BBTM ou BBM), quel que soit son état », « sur un BBSG fissuré ou dégradé », ni « sur un ESU vieilli » — l'enduit superficiel d'usure, ce revêtement de gravillons collés qu'on voit sur beaucoup de chemins. Dans ces cas, il faut raboter la couche concernée, nettoyer soigneusement le support en enlevant les fines et les plaques d'enrobé décollées, puis reprofiler. La note proscrit par ailleurs « l'empilement de couches minces », une couche mince neuve posée sur une autre. La fiche technique du département de la Meuse ajoute un seuil mesurable : reprofilage ou fraisage dès que la déformation transversale dépasse 2 cm. Et dans tous les cas, c'est le collage qui tient l'ensemble : une émulsion de bitume dosée à 250 à 300 g/m² de liant résiduel. Voilà pourquoi un devis d'enrobé sérieux se fait après visite : ce qu'on voit en surface ne dit pas si le support porte.",
        },
        {
          q: "Pourquoi un enrobé se dégrade-t-il après un hiver, et qu'est-ce qui l'évite ?",
          a: "Parce que l'eau entre, puis gèle. Les dégâts qu'on voit au printemps — nids-de-poule, décollements par plaques, faïençage, arrachements de gravillons — viennent d'abord d'un compactage insuffisant et d'un support qui laisse l'eau s'accumuler, pas du froid tout seul. La note IDRRIM n° 43 de décembre 2020, écrite après l'hiver 2009-2010 qui avait dégradé les routes du nord-est de la France, le dit en une phrase : « La résistance d'une couche de roulement aux hivers rigoureux dépend essentiellement de sa capacité à limiter l'infiltration et l'accumulation d'eau », et « la présence d'eau dans le corps de chaussée représente en effet un facteur majeur d'accélération des dégradations ». Elle ajoute que « les dégradations hivernales, et particulièrement la création de nids de poules et d'arrachement ponctuels, dépendent souvent de négligence à l'application et d'un mauvais compactage des enrobés bitumineux », et liste parmi ses points de vigilance le travail manuel au démarrage, les enrobés refroidis et les zones difficiles d'accès. C'est exactement la fenêtre de temps sur laquelle se joue un chantier d'HCE : l'enrobé est répandu à la main à 150 °C puis compacté au rouleau avant qu'il ne refroidisse, et les zones où le rouleau passe mal demandent un matériel adapté plutôt qu'un compactage approximatif. Côté entretien, la même note donne un repère utile à un particulier : en secteur de montagne, il faut ponter une fissure dès qu'elle atteint 2 mm de largeur — une fissure fine se traite à l'émulsion, une fissure de moins d'un centimètre non ramifiée par pontage, et au-delà de 3 cm ou dès qu'elle se ramifie il faut purger. Une fissure traitée tôt coûte sans comparaison moins qu'une surface reprise après trois hivers.",
        },
        {
          q: "Le bitume utilisé est-il le même en altitude qu'en plaine ?",
          a: "Non, et c'est l'une des rares règles du métier où l'altitude figure noir sur blanc. En zone à hiver rigoureux, la note IDRRIM n° 43 de décembre 2020 écrit que « les grades de bitumes routiers inférieurs à 35/50 sont à proscrire en couche de roulement », et que le liant final doit avoir les caractéristiques d'un bitume 35/50, « voire 50/70 pour les trafics plus faibles ou au-dessus de 700 m, et 70/100 au-dessus de 1 000 m ». Autrement dit : plus on monte, plus le bitume doit rester souple pour ne pas casser au froid. La même note proscrit en couche de surface les bétons bitumineux à module élevé faits avec un bitume de grade 20/30 ou plus dur, parce que leur fragilité à froid provoque une fissuration « par le haut » très difficile à entretenir. Deux précisions honnêtes sur la portée de ces recommandations : elles visent les chaussées circulées des zones où le cumul des jours de neige et de verglas dépasse trente par an, pas une cour de maison, et le classement officiel n'est pas publié commune par commune. Ce qui est mesuré, en revanche, c'est le gel : la station Météo-France de Champagnole, à moins de 5 km de Cize, relève 111,7 jours de gel par an sur les normales 1991-2020. Pour situer les chantiers d'HCE sur cette échelle, Cize est à 549 m et Saint-Claude à 668 m d'altitude. Le liant, lui, est choisi par la centrale qui fabrique l'enrobé : ce qui se décide au devis, c'est le produit demandé et son épaisseur.",
        },
      ],
      sources: [
        {
          label: "TotalEnergies — Bitume, asphalte et goudron : quelles différences ?",
          url: "https://services.totalenergies.fr/professionnels/conseils/bitumes/quelles-differences-entre-bitume-asphalte-goudron",
        },
        {
          label: "Comité de pilotage national « Travaux routiers – Risques professionnels » (CNAM-TS, DGT, FNTP, INRS, OPPBTP, USIRF…) — Guide d'aide à la caractérisation des enrobés bitumineux (amiante, HAP), mis à jour le 20 novembre 2013",
          url: "https://www.ensemble77.fr/wp-content/uploads/2018/06/Guide_aide_caracterisation_enrobes_bitumineux_USIRF_2013.pdf",
        },
        {
          label: "Cerema, laboratoire de Strasbourg (H. Odeon) — « Amiante et HAP dans les enrobés bitumineux », présentation du 4 avril 2014",
          url: "https://libios.fr/imgfr/produit/fichier/amiante-et-hap-dans-enrobe-s-bitumineux--cerema.pdf",
        },
        {
          label: "TotalEnergies — Enrobés colorés : quelle composition et quelles propriétés ?",
          url: "https://services.totalenergies.fr/professionnels/conseils/bitumes/enrobes-colores-composition-et-proprietes",
        },
        {
          label: "Colas — fiche produit Colclair, revêtements clairs ou colorés à liant translucide de synthèse, juillet 2025",
          url: "https://www.colas.fr/sites/g/files/tkmtob376/files/2026-04/Fiche%20produit%20Colclair.pdf",
        },
        {
          label: "IDRRIM / CFTR-info n°17 — La normalisation européenne des enrobés (NF EN 13108)",
          url: "https://www.idrrim.com/ressources/publications/1/374,Note17.pdf",
        },
        {
          label: "IDRRIM — Note d'information n°43, « Choix et mise en œuvre des couches de surface dans les zones soumises à des conditions climatiques hivernales rigoureuses », décembre 2020",
          url: "https://www.idrrim.com/ressources/documents/3/8129-IDRRIM_NOTE_D_INFORMATION_N-43.pdf",
        },
        {
          label: "Conseil départemental de la Meuse — fiche technique « Béton Bitumineux Semi Grenu (BBSG) » : domaine d'emploi, épaisseurs, conditions de mise en œuvre",
          url: "https://www.meuse.fr/fileadmin/medias/ARBORESCENCE/VOTRE_DEPARTEMENT/AGIT_POUR_VOUS/Routes_et_deplacements/entretien_des_routes_departementales/Technique_BBSG.pdf",
        },
        {
          label: "Météo-France — fiche climatologique de CHAMPAGNOLE (39), indicatif 39097003, altitude 537 m, normales 1991-2020, éditée le 6 juin 2026",
          url: "https://object.files.data.gouv.fr/meteofrance/data/synchro_ftp/REF_STATION/FICHECLIM_39097003.pdf",
        },
      ],
    },
  },
  "maconnerie-generale": {
    seoTitle: "Pavage, dallage et médaillons dans l'enrobé — Jura | HCE",
    sections: {
      prestations: { h: "Quels travaux de pavage et de dallage HCE associe-t-elle à l'enrobé ?", lead: "Pavage, dallage, pose de bordures et médaillons ou inserts décoratifs sur mesure, intégrés à une cour en enrobé dans le Jura et l'Ain pour en personnaliser l'aspect." },
      methode: { h: "Comment HCE pose-t-elle pavés, dalles et médaillons ?", lead: "Le motif, les matériaux et le calepinage sont choisis avec vous ; la pose se fait au cordeau et au niveau laser, puis les joints sont sablés ou cimentés selon l'usage prévu." },
    },
    n: "03",
    title: "Maçonnerie générale",
    hero: "/assets/maconnerie-1.png",
    intro: "Pavage, dallage, médaillons sur mesure : une maçonnerie qui s'intègre à votre enrobé pour personnaliser votre extérieur.",
    prestations: ["Pavage", "Pose de bordures", "Dallage", "Médaillons et inserts décoratifs sur mesure"],
    methode: [
      { t: "Conception sur mesure", d: "Dessin du motif, choix des matériaux et calepinage avec vous." },
      { t: "Pose au cordeau", d: "Niveau laser et précision millimétrique sur les jonctions." },
      { t: "Finition jointoyée", d: "Joints sablés ou cimentés selon l'usage prévu." },
    ],
    gallery: [
      "/assets/maconnerie-1.png",
      "/photos/2.webp",
      "/assets/maconnerie-3.png",
    ],
    // 21/11/2026 : textes alternatifs décrivant ce que montre chaque photo (relues une à une).
    galleryAlt: [
      "Rangée de pavés gris clair posée au cordeau entre une pelouse et un fond de forme en concassé, devant une maison en bois",
      "Quart de cercle de pavés gris clair posés en éventail dans une cour en enrobé neuf, devant une porte de garage",
      "Fond de forme en concassé encadré de deux rangées de pavés gris le long d'un mur, seuil protégé par une bande orange",
    ],
    heroAlt: "Rangée de pavés gris clair posée au cordeau entre une pelouse et un fond de forme en concassé, devant une maison en bois",
    seoDescription:
      "Pavage, dallage, bordures et médaillons dans l'enrobé, Jura et Ain : motif dessiné avec vous, pose au cordeau, joints sablés ou cimentés. Devis détaillé.",
    savoir: {
      heading: "Pavage, dallage et médaillons : les questions qu'on nous pose",
      lead: "Le pavage, le dallage et les médaillons ne remplacent pas l'enrobé : ils s'y intègrent. Voici comment les deux techniques se posent sur un même chantier, ce que disent les normes des pavés, des dalles et des bordures, sur quoi l'on pose des pavés qui doivent porter des voitures, dans quel sens poser les pavés là où l'on roule, comment choisir un pavé qui tienne au gel et au sel, ce que demandent des pavés qui laissent passer l'eau, comment contrôler un pavage à la fin du chantier, et à partir de quand une autorisation d'urbanisme entre en jeu, dans le Jura et l'Ain.",
      updated: PAGE_UPDATED["/services/maconnerie-generale"],
      qa: [
        {
          q: "Peut-on intégrer des pavés ou un médaillon dans une cour en enrobé ?",
          a: "Oui, et c'est la raison d'être de la plupart des maçonneries qu'HCE réalise : les deux techniques se posent sur le même chantier et sur le même support. Le motif — médaillon, rosace, ligne de calepinage, contour d'entrée — est dessiné et calé avec vous avant les travaux, les pavés ou les dalles sont posés au cordeau et au niveau laser, puis l'enrobé à chaud vient occuper le reste de la surface autour d'eux. C'est la pose à la main, à 150°C, qui rend ce mariage possible : elle permet de travailler au plus près des courbes et des jonctions, ce qu'une pose mécanisée, faite pour les grandes surfaces régulières, permet mal.",
        },
        {
          q: "Pavés en béton ou pavés en pierre naturelle : qu'est-ce qui change ?",
          a: "Ce sont deux familles de produits distinctes, chacune régie par sa propre norme européenne. Les pavés en béton relèvent de la NF EN 1338, homologuée en février 2004, qui couvre les pavés préfabriqués en béton destinés aux piétons comme aux véhicules — chemins piétonniers, pistes cyclables, parkings, routes, aires industrielles. Les pavés de pierre naturelle relèvent de la NF EN 1342, publiée en février 2013, qui vise les pavés de pierre utilisés en revêtement de sol extérieur et de route. Les deux normes définissent le marquage du produit et l'évaluation de sa conformité : un pavé vendu pour ces usages est identifiable, quel que soit le matériau. Le choix se fait ensuite sur l'aspect recherché, le calepinage voulu et le budget.",
        },
        {
          q: "À quoi sert vraiment une bordure au bord d'un enrobé ?",
          a: "À tenir la rive, et pas seulement à faire joli. La norme NF EN 1340, qui couvre les éléments de bordure et de caniveau préfabriqués en béton, énumère leurs fonctions : séparation, délimitation physique ou visuelle, drainage, et butée des zones dallées ou des autres revêtements. C'est ce dernier rôle qu'on oublie le plus souvent : sans butée, le bord d'une cour finit par s'effriter sous les roues, parce que rien ne retient le matériau latéralement. Les dalles en béton ont de la même façon leur norme, la NF EN 1339. HCE pose des bordures béton coulées sur place ou des bordures pavées, selon la forme à suivre.",
        },
        {
          q: "Sur quoi pose-t-on des pavés pour qu'ils tiennent sous les voitures ?",
          a: "Sur un lit de sable mince et régulier, au-dessus d'une fondation compactée, et jamais sans butée sur les bords. Le guide de pose des pavés, dalles et bordures préfabriqués en béton, publié par le CERIB et la Fédération de l'industrie du béton (édition de juillet 2017), fixe un lit de pose de 3 cm, à plus ou moins 1 cm près une fois les pavés en place, en sable 0/4 ou 0/6,3 ; des joints de 2 à 4 mm entre pavés, garnis d'un sable plus fin, 0/2 ou 0/4 ; puis un damage à la plaque vibrante, semelle protégée par un élastomère. Il pose aussi une règle qu'on oublie souvent : chaque zone pavée doit être butée, par une bordure scellée ou encastrée, des pavés scellés ou une longrine en béton. Dans une cour en enrobé, la jonction entre le pavage et l'enrobé se décide donc dès le calepinage. La pose scellée au mortier reste l'exception pour les pavés : en forte pente, en présence d'eau ou face à des nettoyages agressifs, le guide préconise plutôt un sable stabilisé, dosé à 75 à 100 kg de ciment par mètre cube.",
        },
        {
          q: "Pavés ou dalles pour une entrée où l'on roule : qu'est-ce qui change à la pose ?",
          a: "Les dalles ne se posent pas comme des pavés, et c'est ce qui les rend plus délicates sous les roues. D'après le même guide du CERIB, les pavés sont damés à la plaque vibrante après la pose, avec des joints serrés de 2 à 4 mm ; les dalles, elles, ne sont pas soumises au damage, et leurs joints doivent mesurer au moins 5 mm. Les deux reposent sur un lit de sable d'environ 3 cm. Lorsque des dalles sont posées sur mortier, le guide réserve cette pose aux trafics de classe T5 au plus, la plus faible de la classification des trafics de poids lourds. Pavés et dalles en béton relèvent d'ailleurs de deux normes distinctes, la NF EN 1338 pour les premiers et la NF EN 1339 pour les secondes. Pour une entrée de garage ou une place de stationnement, la question se tranche au moment du choix du matériau, en partant du véhicule le plus lourd qui passera ; pour une terrasse ou un chemin piéton, la dalle garde tout son intérêt.",
        },
        {
          q: "Dans quel sens poser les pavés d'une entrée où passent des voitures ?",
          a: "Avec des lignes de joints discontinues dans le sens où l'on roule, et en chevrons si le trafic est très fort. Le guide de pose du CERIB et de la FIB (juillet 2017) explique que l'appareillage — la façon dont les pavés s'emboîtent les uns dans les autres — participe à la résistance aux efforts horizontaux : freinage, accélération, virages. En présence de véhicules, il demande donc d'éviter les joints qui filent dans le sens principal de circulation. Il pose aussi deux règles qui comptent autour d'un médaillon ou d'une rive courbe : une coupe de pavé n'est utilisable que si sa surface atteint au moins celle d'un demi-pavé, en évitant les angles aigus trop prononcés, et l'alignement se vérifie au minimum tous les 5 m. Certaines teintes imposent enfin de mélanger des pavés issus de palettes différentes pour panacher les nuances. C'est l'une des raisons pour lesquelles le motif se dessine avec vous avant le chantier : il doit tenir compte du sens dans lequel on entre et on manœuvre.",
        },
        {
          q: "Faut-il une autorisation d'urbanisme pour créer des places de stationnement ?",
          a: "Cela dépend de la capacité de l'aire et de son ouverture au public, jamais du revêtement choisi. D'après service-public.gouv.fr, un permis d'aménager est exigé pour une aire de stationnement ouverte au public lorsque l'aménagement crée une capacité d'accueil totale d'au moins 50 unités ; en dessous de ce seuil, l'aire de stationnement fait partie des aménagements de faible importance qui relèvent de la déclaration préalable. Ces deux fiches ont été vérifiées le 13 février 2026. Pour une cour de maison, c'est le plan local d'urbanisme de la commune qui tranche : la mairie est le bon interlocuteur avant de lancer le chantier.",
        },
        {
          q: "Joints sablés ou joints cimentés : lequel choisir ?",
          a: "Cela se décide sur l'usage prévu de la surface, et c'est un vrai choix, pas un détail de finition. Un joint sablé reste perméable et un peu souple : il laisse passer l'eau, se recharge facilement et encaisse les micro-mouvements du support sans casser, mais il se creuse au nettoyeur haute pression et laisse la végétation s'installer. Un joint cimenté donne une surface fermée, facile à balayer et à laver, au prix de la rigidité : si le support bouge, c'est le joint qui se fissure. Une précision qui compte : pour des pavés posés sur un lit de sable, le guide de pose du CERIB proscrit le mortier et le coulis dans les joints, et n'admet que le sable, le sable stabilisé ou le sable polymère ; le joint cimenté va avec une pose sur mortier, que le même guide réserve, pour les pavés, à des cas exceptionnels comme une forte pente ou un petit ouvrage isolé. La décision se prend au moment du calepinage, en même temps que le dessin du motif.",
        },
        {
          q: "Des pavés en béton tiennent-ils au gel et au sel de déneigement dans le Jura ?",
          a: "Oui, à condition de choisir un pavé dont la résistance au gel avec sel est garantie : c'est l'option repérée par la lettre « D » dans son marquage. Le référentiel de la marque NF « Pavés de voirie en béton » (NF 072, CERIB pour AFNOR Certification, révision de juin 2016) la définit comme une « résistance renforcée au gel/dégel avec sels de déverglaçage », mesurée selon l'annexe D de la norme NF EN 1338 : une perte de masse moyenne d'au plus 1,0 kg/m² à l'essai, sans aucun résultat individuel au-delà de 1,5 kg/m². Le pavé porte alors sa classe de trafic suivie de « + D », par exemple « T5 + D ». Cette option reste un choix du fabricant, pas une obligation : ni ce référentiel ni le guide de pose du CERIB ne la lient au climat. Or la station Météo-France de Champagnole, à moins de 5 km de Cize et à 537 m d'altitude, compte 111,7 jours de gel par an (normales 1991-2020) : pour une entrée qu'on sale l'hiver, la mention « D » se vérifie sur la fiche du produit avant la commande. Et quand des pavés ou des dalles sont posés sur mortier, le guide du CERIB fixe une mise en œuvre entre +5 °C et +30 °C.",
        },
        {
          q: "Peut-on poser des pavés qui laissent passer l'eau de pluie, et que demandent-ils sous l'hiver du Jura ?",
          a: "Oui : les pavés et dalles à joints larges, les pavés en béton poreux et les dalles drainantes engazonnées ou gravillonnées laissent l'eau traverser le revêtement au lieu de la faire ruisseler. Ils ne fonctionnent que si toute la structure laisse passer l'eau, donc sans aucun élément fin, et ils demandent un entretien régulier. Les règles viennent du guide de mise en œuvre des revêtements drainants en produits préfabriqués en béton (CERIB / FIB, DP 136, mars 2021). Les joints larges mesurent de 5 à 30 mm et se remplissent de gravillons sans fines, en général 2/4, 2/6 ou 4/6, ou d'un mélange terre-sable pour un parking de véhicules légers ; le lit de pose fait 3 cm ± 1 cm après compactage, en sable 0/4 ou en gravillons 2/4 ou 4/6,3 ; sur une couche de base poreuse, un géotextile empêche les matériaux de migrer. La pente cumulée doit rester entre 1 % et 5 %. Côté circulation, des pavés à joints larges de 6 cm posés sur sable ne sont prévus que pour la classe de trafic la plus faible (T5) ; à partir de 8 cm, ils montent jusqu'à la classe T3+. Le guide interdit de laisser les joints vides sous la circulation, écarte la plaque vibrante pour compacter des dalles et limite les joints à 2 cm sur un cheminement accessible. L'entretien est la contrepartie : poussières et feuilles colmatent les joints, et le guide demande un nettoyage avant l'hiver, par lavage et aspiration, au nettoyeur haute pression limité à 40-50 bar sous un angle de moins de 30°, puis un regarnissage des joints qui se sont vidés. L'hiver ajoute ses règles, qui pèsent lourd dans le Jura : ces surfaces givrent plus vite qu'un revêtement fermé ; le guide déconseille le sablage, recommande un sel de déneigement peu chargé en insolubles (classe A de la norme NF EN 16811-1), à dose mesurée, des raclettes en caoutchouc ou en plastique plutôt qu'en métal, et proscrit le sel sur les dalles engazonnées. Pour une entrée qu'on sale, l'option « D » du pavé, vue plus haut, se vérifie aussi. Et avant de choisir, il reste à savoir si le sol en dessous peut recevoir cette eau : c'est l'objet de la page Drainage & pentes.",
        },
        {
          q: "Comment vérifier qu'un pavage est bien posé à la fin du chantier ?",
          a: "Avec une règle de 3 mètres, deux réglettes et un examen des joints : le guide de pose du CERIB chiffre chacun de ces contrôles. Planéité : sous la règle de 3 m, posée dans deux directions perpendiculaires, aucun creux ne doit dépasser 10 mm. Désaffleurement, c'est-à-dire la petite marche entre deux pavés voisins : 2 mm au plus, 3 mm si les pavés ont un chanfrein. Nivellement : ± 10 mm par rapport aux cotes prévues sur 95 % des points contrôlés, sans aucun écart supérieur à 20 mm. Le contrôle visuel porte sur la propreté du revêtement, l'intégrité des pavés, le respect des teintes, du calepinage et de l'appareillage, le remplissage des joints et la régularité de leur largeur. Des pavés posés sur sable peuvent être circulés tout de suite, mais le guide prévient qu'un regarnissage des joints peut être nécessaire après quelques jours de service. Des dalles posées sur mortier, elles, attendent 10 jours après la réalisation des joints avant de recevoir la circulation, pour une température ambiante moyenne supérieure à 10 °C, sauf justification de la résistance du mortier.",
        },
      ],
      sources: [
        {
          label: "AFNOR Norm'Info — NF EN 1338, Pavés en béton : prescriptions et méthodes d'essai",
          url: "https://norminfo.afnor.org/norme/nf-en-1338/paves-en-beton-prescriptions-et-methodes-dessai/73708",
        },
        {
          label: "AFNOR Norm'Info — NF EN 1340, Éléments pour bordures de trottoir en béton",
          url: "https://norminfo.afnor.org/norme/nf-en-1340/elements-pour-bordures-de-trottoir-en-beton-prescriptions-et-methodes-dessai/69403",
        },
        {
          label:
            "CERIB / FIB — Guide de pose des pavés, dalles et bordures préfabriqués en béton, juillet 2017 (réf. 152E_V4), copie publiée par Alkern",
          url: "https://www.alkern.fr/wp-content/uploads/documents/Guide-de-pose-dalles-et-paves-Cerib.pdf",
        },
        {
          label:
            "service-public.gouv.fr — Permis d'aménager (aires de stationnement ouvertes au public)",
          url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F17665",
        },
        {
          label:
            "CERIB / AFNOR Certification — Référentiel de certification NF 072 « Pavés de voirie en béton », révision 2, juin 2016 (option « + D », gel/dégel avec sels de déverglaçage)",
          url: "https://www.cerib.com/wp-content/uploads/2016/11/referentiel-nf-paves-voirie.pdf",
        },
        {
          label:
            "CERIB / FIB — Guide de mise en œuvre des revêtements drainants en produits préfabriqués en béton (carnet de chantier), DP 136, mars 2021",
          url: "https://www.fib.org/wp-content/uploads/2021/04/DP136_Guide-mise-en-oeuvre-revements-drainants-prefa-beton.pdf",
        },
        {
          label: "Météo-France — fiche climatologique de CHAMPAGNOLE (39), indicatif 39097003, altitude 537 m, normales 1991-2020, éditée le 6 juin 2026",
          url: "https://object.files.data.gouv.fr/meteofrance/data/synchro_ftp/REF_STATION/FICHECLIM_39097003.pdf",
        },
      ],
    },
  },
  "drainage-pentes": {
    seoTitle: "Drainage et pentes d'une cour en enrobé — Jura & Ain | HCE",
    sections: {
      prestations: { h: "Quels travaux de drainage et de pentes avant un enrobé ?", lead: "Étude des pentes, drainage périphérique, évacuation des eaux pluviales et lecture du terrain : HCE traite l'eau avant chaque pose dans le Jura et l'Ain, parce qu'une cour qui dure est d'abord une cour qui évacue l'eau." },
      methode: { h: "Comment HCE traite-t-elle l'eau avant de poser l'enrobé ?", lead: "Elle repère d'abord les points bas et les arrivées d'eau, pose des drains et des regards aux endroits stratégiques, puis règle une pente d'au moins 1,5 % vers les exutoires, vérifiée au laser." },
    },
    n: "04",
    title: "Drainage & pentes",
    hero: "/assets/drainage-1.jpeg",
    intro: "Une cour qui dure, c'est d'abord une cour qui évacue l'eau. HCE étudie les pentes avant chaque pose.",
    prestations: ["Études de pente", "Drainage périphérique", "Évacuation des eaux pluviales", "Lecture du terrain avant pose"],
    methode: [
      { t: "Diagnostic d'écoulement", d: "Identification des points bas et des arrivées d'eau." },
      { t: "Drains périphériques", d: "Pose de drains et de regards aux endroits stratégiques." },
      { t: "Pentes calculées", d: "Pente minimum 1.5 % vers les exutoires, vérifiée au laser." },
    ],
    gallery: [
      "/assets/drainage-1.jpeg",
      "/assets/drainage-3.jpeg",
      "/assets/drainage-4.jpeg",
    ],
    // 21/11/2026 : textes alternatifs décrivant ce que montre chaque photo (relues une à une).
    galleryAlt: [
      "Allée en enrobé neuf en pente contournant un talus en enrochement, camion en haut de la pente",
      "Enrobé neuf mouillé : l'eau ruisselle en traînées vers le bas de la pente, à côté d'un îlot de pelouse",
      "Cour en enrobé neuf aux rives nettes, entre une plate-bande fleurie et un sol en grave",
    ],
    heroAlt: "Allée en enrobé neuf en pente contournant un talus en enrochement, camion en haut de la pente",
    seoDescription:
      "Drainage et pentes avant enrobé dans le Jura et l'Ain : pente d'au moins 1,5 % vers les exutoires, drains, caniveaux, eaux pluviales. Devis détaillé.",
    savoir: {
      heading: "Drainage, pentes et eaux pluviales : les questions qu'on nous pose",
      lead: "Poser un enrobé sur une cour, une allée ou un parking imperméabilise une surface qui absorbait jusque-là une partie de la pluie : cette eau doit désormais aller quelque part. Voici où elle part — chez soi, dans la rue ou dans un réseau —, ce que dit la réglementation, où placer un puits d'infiltration dans un sous-sol calcaire, quel caniveau poser devant un garage, ce que vaut un enrobé drainant sous les hivers du Jura, et pourquoi la pente se calcule avant la pose et non après, dans le Jura et l'Ain.",
      updated: PAGE_UPDATED["/services/drainage-pentes"],
      qa: [
        {
          q: "Une cour goudronnée peut-elle envoyer l'eau chez le voisin ?",
          a: "C'est le premier point à régler, et il est encadré par la loi. Le terrain situé en contrebas est tenu de recevoir les eaux qui s'écoulent naturellement du terrain situé au-dessus : c'est la servitude naturelle d'écoulement, prévue aux articles 640 et 641 du Code civil. Mais cette obligation ne vaut que pour un écoulement naturel, c'est-à-dire sans intervention humaine, et elle tombe si le propriétaire du terrain supérieur aggrave cet écoulement — par exemple en installant un drainage qui dirige les eaux vers la parcelle voisine. Elle ne concerne par ailleurs que les eaux de pluie, de source et de fonte des neiges, pas les eaux usées. C'est pour cette raison qu'HCE identifie les points bas et les exutoires avant de goudronner.",
        },
        {
          q: "Quelle pente faut-il pour qu'une cour en enrobé évacue l'eau ?",
          a: "HCE applique une pente minimum de 1,5 % vers les exutoires, vérifiée au laser — soit 1,5 cm de dénivelé par mètre parcouru. En dessous, les irrégularités inévitables de toute surface posée suffisent à créer des zones de rétention : l'eau n'a plus de sens d'écoulement franc et elle stagne. Cette pente se décide avant le terrassement, car elle se rattrape dans les niveaux du support : l'enrobé est une couche de finition d'épaisseur régulière, il épouse la forme qu'on lui donne dessous, il ne la corrige pas.",
        },
        {
          q: "Pourquoi des flaques se forment-elles sur un enrobé ?",
          a: "Une flaque signale presque toujours un problème de niveaux, pas un défaut du revêtement lui-même. Trois causes reviennent : une pente insuffisante ou orientée vers un point qui n'a pas d'exutoire, un exutoire absent ou sous-dimensionné au point bas, ou un support qui s'est tassé après la pose et a formé une cuvette. L'eau qui stagne fait vieillir la surface plus vite : elle reste en contact avec le revêtement, s'infiltre par le moindre défaut, et en hiver elle gèle — or l'eau augmente de volume en gelant, ce qui travaille le matériau. C'est précisément ce que le diagnostic d'écoulement, fait avant la pose, sert à éviter.",
        },
        {
          q: "Refaire un parking de plus de 500 m² : y a-t-il des obligations sur les eaux de pluie ?",
          a: "Oui, et elles visent aussi les rénovations, pas seulement les parkings neufs. Les parcs de stationnement extérieurs de plus de 500 m², nouvellement construits et ouverts au public ou faisant l'objet d'une rénovation lourde, doivent comporter sur au moins 50 % de leur surface des revêtements de surface, des aménagements hydrauliques ou des dispositifs végétalisés favorisant la perméabilité et l'infiltration des eaux pluviales ou leur évaporation. Cette obligation figure à l'article L111-19-1 du Code de l'urbanisme et s'applique aux projets soumis à autorisation d'urbanisme ; le même article prévoit également un dispositif d'ombrage. Pour un parking d'entreprise ou de copropriété, cela se prépare dès le devis, car la répartition des surfaces en dépend.",
        },
        {
          q: "Faut-il un drain, ou la pente suffit-elle ?",
          a: "Les deux ne traitent pas la même eau, et l'une ne remplace pas l'autre. La pente évacue l'eau de surface, celle qui tombe sur la cour et doit rejoindre un exutoire. Le drain périphérique traite l'eau présente dans le sol : venues d'eau d'un terrain en pente, remontées, ruissellement collecté en amont par la parcelle. Un support gorgé d'eau perd sa portance, et un enrobé posé dessus finit par se déformer quelle que soit la qualité de la pose. HCE commence donc par un diagnostic d'écoulement, puis pose drains et regards là où l'eau arrive réellement ; lorsqu'aucun exutoire n'existe à proximité, l'évacuation peut passer par un puits perdu.",
        },
        {
          q: "Où envoyer l'eau d'une cour goudronnée : dans la rue, dans un réseau ou dans son terrain ?",
          a: "Dans son propre terrain d'abord, et vers la rue ou un réseau seulement si la commune l'accepte : aucune règle nationale n'oblige une commune à recueillir l'eau de pluie d'une cour privée. C'est le zonage pluvial, le PLU ou le règlement d'assainissement de la commune qui disent ce qui est admis à l'adresse du chantier. Le Code civil pose le cadre de départ. L'article 641 donne à tout propriétaire le droit « d'user et de disposer des eaux pluviales qui tombent sur son fonds ». L'article 681, écrit pour les toits, impose que les eaux pluviales s'écoulent « sur son terrain ou sur la voie publique » et interdit de « les faire verser sur le fonds de son voisin ». Côté commune, le ministère de l'Intérieur a répondu le 2 juin 2016, au Journal officiel du Sénat, que la mise en place d'un réseau de collecte des eaux de pluie « ne constitue pas une obligation pour les communes ». Et l'article L2224-10 du Code général des collectivités territoriales charge les communes ou leurs intercommunalités de délimiter, après enquête publique, « les zones où des mesures doivent être prises pour limiter l'imperméabilisation des sols » : dans ces zones, une cour refaite en enrobé peut devoir garder son eau sur la parcelle — par infiltration, tranchée drainante ou puits perdu réservé aux seules eaux pluviales. Le réflexe utile avant de goudronner : demander en mairie le zonage pluvial et le règlement qui s'appliquent à l'adresse. HCE choisit les exutoires en conséquence, et ce choix figure au devis détaillé.",
        },
        {
          q: "Où placer un puits d'infiltration pour l'eau d'une cour, et que change le sous-sol calcaire du Jura ?",
          a: "Dans la partie basse du terrain, à une distance du bâtiment au moins égale à la profondeur du puits, et jamais en bas d'une rampe qui descend vers un sous-sol : ce sont les règles d'implantation de la fiche technique n° 8 de l'ADOPTA (août 2019). La même fiche demande un ouvrage de décantation avant le puits, pour retenir boues et déchets, une couche de sable de 10 à 20 cm minimum enveloppée d'un géotextile, et deux nettoyages par an, dont un après la chute des feuilles. Si l'eau est encore là 48 heures après une pluie, la couche filtrante est à renouveler. Sa taille dépend de deux données : la surface imperméabilisée qu'il reçoit et la perméabilité du sol. Pour fixer les idées, 10 mm de pluie sur 100 m² de cour représentent 1 m³ d'eau. Le Jura ajoute une question propre à son sous-sol. Le massif est en grande partie karstique : l'eau y circule vite par les dolines, les gouffres et les pertes, et une plaquette consacrée aux ressources karstiques du massif (bassin Rhône-Méditerranée, 2013) indique que 70 % des captages du massif du Jura sont d'origine karstique. Un sol qui avale l'eau très vite n'est donc pas forcément une bonne nouvelle : ce qu'elle transporte descend aussi vite qu'elle. La note de doctrine de l'État pour la région voisine du Grand Est (février 2020), écrite pour les dossiers loi sur l'eau, en tire une règle de prudence utile à connaître : en zone karstique, seules les eaux des surfaces naturelles, des voies piétonnes et des toitures s'infiltrent sans précaution ; pour les autres, donc celles d'une cour où roulent des voitures, elle demande de ne pas concentrer l'eau sur une faible surface, de la filtrer à travers une couche de terre végétale sur géotextile ou, en dernier recours, de la décanter ou de la traiter. Elle écarte aussi le puits quand la nappe peut remonter à moins d'un mètre. Avant de choisir, il faut donc un essai de perméabilité à la profondeur prévue, et demander en mairie si la parcelle se trouve dans le périmètre de protection d'un captage.",
        },
        {
          q: "Quel caniveau à grille poser devant un garage ou en bas d'une descente ?",
          a: "Un caniveau dont la classe de résistance correspond au véhicule le plus lourd qui roulera dessus, posé au point bas et raccordé à un exutoire. La classe est gravée sur la grille : la norme européenne NF EN 1433 classe les caniveaux de A 15 à F 900, et le nombre est la charge d'essai en kilonewtons. Le tableau d'usage du fabricant Hauraton donne les repères des quatre premières classes : A 15 pour les surfaces à usage piéton léger, B 125 pour les zones où circulent des voitures à faible vitesse, par exemple les parkings résidentiels, C 250 pour les petits parkings et les véhicules utilitaires légers, D 400 pour les voies publiques et les parkings ouverts à tous les véhicules. Le même fabricant cite les allées domestiques parmi les usages possibles de la classe A 15, mais dès qu'une voiture roule ou stationne sur la grille, c'est B 125 qu'il associe aux parkings résidentiels ; et il précise que la classe seule ne suffit pas à choisir : les efforts dynamiques, l'intensité du trafic et la position du caniveau, au bord d'un virage ou d'une zone de freinage, comptent aussi. Deux points que la classe ne règle jamais. Un caniveau sans exutoire ne fait que déplacer la flaque : il doit rejoindre un regard, un puits perdu ou un réseau autorisé. Et en bas d'une descente de garage, il recueille toute l'eau de la rampe : c'est l'endroit où un raccordement sous-dimensionné se voit le premier, devant la porte. Le caniveau se pose avant l'enrobé, et la surface finie doit arriver au niveau de la grille, jamais en dessous, sinon l'eau la contourne.",
        },
        {
          q: "Un enrobé drainant ou un revêtement perméable est-il une bonne idée pour une cour dans le Jura ?",
          a: "C'est possible, mais c'est un choix qui se paie en hiver, et il se fait en connaissance de ses contraintes. Un enrobé drainant laisse l'eau traverser sa couche de surface au lieu de la faire ruisseler vers un exutoire. Pour les routes des zones à hivers rigoureux, l'IDRRIM le déconseille : dans sa note d'information n° 43 de décembre 2020, il écrit que le béton bitumineux drainant « est à éviter » en raison des difficultés à maintenir une viabilité hivernale suffisante, parce que sa température de surface est « généralement plus faible que celles des autres revêtements » — d'où plus de déverglaçage et de déneigement. La même note relève qu'une couche drainante ancienne « a tendance à accumuler et conserver l'eau », ce qui la rend très vulnérable aux cycles pluie, gel et dégel. La fiche du canton de Genève sur les revêtements perméables (juillet 2024) ajoute trois règles d'usage qui valent pour une cour : une surface plate ou à faible pente, moins de 2,5 % ; pas de dépôts de sable, de terre ou de feuilles, qui colmatent les pores ; et en hiver, un salage et un sablage « fortement déconseillés ». Or la station Météo-France de Champagnole, à moins de 5 km de Cize, compte 111,7 jours de gel par an (normales 1991-2020). Pour une entrée qu'on sale l'hiver, un enrobé dense posé avec une pente d'au moins 1,5 % vers un exutoire est donc le plus simple à vivre. Le revêtement perméable garde son intérêt là où le zonage pluvial impose de garder l'eau sur la parcelle, ou sur une partie d'un grand parking, à condition d'en accepter l'entretien : le choix se discute au devis détaillé.",
        },
      ],
      sources: [
        {
          label: "service-public.gouv.fr — Doit-on recevoir les eaux qui s'écoulent du terrain de son voisin ? (articles 640 et 641 du Code civil)",
          url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2443",
        },
        {
          label: "entreprendre.service-public.gouv.fr — Ombrage et gestion des eaux pluviales des parcs de stationnement (article L111-19-1 du Code de l'urbanisme)",
          url: "https://entreprendre.service-public.gouv.fr/vosdroits/F38106",
        },
        {
          label: "Sénat — Question écrite de M. Jean Louis Masson et réponse du ministère de l'Intérieur, JO Sénat du 2 juin 2016 : collecte des eaux de pluie et article L2224-10 du CGCT",
          url: "https://www.senat.fr/questions/base/2015/qSEQ150416001.html",
        },
        {
          label: "CAUE des Bouches-du-Rhône — Fiche pratique « La servitude d'écoulement des eaux » (articles 640, 641 et 681 du Code civil)",
          url: "https://www.caue13.fr/sites/default/files/2021-11/02_FICHE-PRATIQUE_VOISINS_La%20servitude%20d%27e%CC%81coulement%20des%20eaux_0.pdf",
        },
        {
          label: "ADOPTA — Fiche technique n° 8, « Le puits d'infiltration », août 2019 (implantation, filtration, dimensionnement, entretien), diffusée par Meuse Grand Sud",
          url: "https://www.meusegrandsud.fr/fileadmin/user_upload/mediatheque/agglo/Eaux_Pluviales/PLUVIAL_puits_infiltration_FT.pdf",
        },
        {
          label: "Bassin Rhône-Méditerranée — Plaquette « Karst du massif du Jura : ressources majeures en eau potable », 2013 (70 % des captages d'origine karstique, dolines, gouffres, pertes)",
          url: "https://rhone-mediterranee.eaufrance.fr/sites/sierm/files/content/migrate_documents/plaquette_karst_2013_VF.pdf",
        },
        {
          label: "DREAL Grand Est — « La gestion des eaux pluviales en région Grand-Est », note de doctrine, février 2020 (cas des zones karstiques et des nappes proches)",
          url: "https://www.grand-est.developpement-durable.gouv.fr/IMG/pdf/doctrine_pluviale_grand_est-compresse.pdf",
        },
        {
          label: "Hauraton — Classes de charge des caniveaux selon la norme EN 1433 (A 15 à D 400, usages types)",
          url: "https://www.hauraton.com/en/load-classes-for-drainage/",
        },
        {
          label: "IDRRIM — Note d'information n°43, « Choix et mise en œuvre des couches de surface dans les zones soumises à des conditions climatiques hivernales rigoureuses », décembre 2020 (béton bitumineux drainant)",
          url: "https://www.idrrim.com/ressources/documents/3/8129-IDRRIM_NOTE_D_INFORMATION_N-43.pdf",
        },
        {
          label: "République et canton de Genève, Département du territoire — Revêtement perméable (pente, colmatage, salage), 25 juillet 2024",
          url: "https://www.ge.ch/node/36434",
        },
        {
          label: "Météo-France — fiche climatologique de CHAMPAGNOLE (39), indicatif 39097003, altitude 537 m, normales 1991-2020, éditée le 6 juin 2026",
          url: "https://object.files.data.gouv.fr/meteofrance/data/synchro_ftp/REF_STATION/FICHECLIM_39097003.pdf",
        },
      ],
    },
  },
  "bordures-murets": {
    seoTitle: "Bordures béton et murets de soutènement — Jura & Ain | HCE",
    sections: {
      prestations: { h: "Quelles bordures et quels murets HCE réalise-t-elle dans le Jura et l'Ain ?", lead: "Des bordures béton coulées sur place, des bordures pavées, de petits murets de soutènement et les finitions périphériques qui encadrent une cour en enrobé." },
      methode: { h: "Comment HCE réalise-t-elle une bordure béton coulée sur place ?", lead: "Coffrage en lignes droites ou courbes selon la cour (jamais en kit), coulage d'un béton dosé pour résister au gel, puis décoffrage propre aux arêtes nettes, prêt à recevoir l'enrobé." },
    },
    n: "05",
    title: "Bordures & murets",
    hero: "/assets/bordures-1.png",
    intro: "Bordures béton coulées sur place, pavées, ou petits murets de soutènement : la finition qui fait toute la différence.",
    prestations: ["Bordures béton coulées", "Bordures pavées", "Petits murets de soutènement", "Finitions périphériques"],
    methode: [
      { t: "Coffrage soigné", d: "Lignes droites ou courbes selon votre cour, jamais en kit." },
      { t: "Coulage sur place", d: "Béton dosé pour résister au gel et à la décennie." },
      { t: "Décoffrage propre", d: "Finition lisse, arêtes nettes, prêt à recevoir l'enrobé." },
    ],
    // 19/11/2026 : photo du milieu remplacée par celle de Naoufal (17/11).
    gallery: ["/assets/bordures-1.png", "/assets/bordures-naoufal-2.jpg", "/assets/bordures-3.png"],
    // 21/11/2026 : textes alternatifs décrivant ce que montre chaque photo (relues une à une).
    galleryAlt: [
      "Bordure béton en courbe tenant la rive d'une cour en enrobé neuf, côté talus en pierres concassées",
      "Bande de gravillons le long d'une façade en bardage bois, encadrée de bordures béton dans la pelouse",
      "Rive rectiligne d'une cour en enrobé neuf tenue par des bordures béton, côté terre",
    ],
    heroAlt: "Bordure béton en courbe tenant la rive d'une cour en enrobé neuf, côté talus en pierres concassées",
    seoDescription:
      "Bordures béton coulées sur place, bordures pavées et petits murets de soutènement dans le Jura et l'Ain : urbanisme, mur mitoyen, gel. Devis détaillé.",
    savoir: {
      heading: "Bordures et murets : les questions qu'on nous pose",
      lead: "Une bordure tient la rive d'une cour, un muret retient la terre : ce sont deux ouvrages différents, avec chacun leurs règles. Voici quels types de murets existent, pourquoi un muret doit être drainé, quand une autorisation d'urbanisme entre en jeu, à qui appartient le mur qui sépare deux terrains, ce qui distingue une bordure coulée sur place d'une bordure préfabriquée, quel béton choisir face au gel et au sel, et ce que l'hiver jurassien impose au chantier.",
      updated: PAGE_UPDATED["/services/bordures-murets"],
      qa: [
        {
          q: "À quoi sert un muret de soutènement dans une cour ?",
          a: "À retenir la terre là où le terrain change de niveau, pour que la surface au-dessus reste plane et utilisable. Dès qu'une cour est terrassée dans une pente — le cas courant dans le Jura — il faut soit adoucir le talus, ce qui consomme de la place, soit le retenir par un ouvrage, ce qui n'en consomme pas. Un mur de soutènement peut céder de trois façons, et ce sont exactement les trois vérifications que demande la norme de justification de ces ouvrages, la NF P94-281, document d'application nationale de l'Eurocode 7 : la portance du sol sous la semelle, le glissement du mur sur sa base, et l'excentrement, c'est-à-dire le basculement sous la poussée des terres. HCE réalise de petits murets de soutènement en accompagnement d'un chantier de cour ou d'allée ; au-delà, quand la hauteur retenue devient importante ou qu'un véhicule circule juste derrière, le dimensionnement relève d'un calcul géotechnique et d'un bureau d'études, pas d'une finition de maçonnerie. Cette norme est elle-même en cours de révision : le projet est passé en enquête publique jusqu'au 16 mars 2026, mais au 13 décembre 2026 la boutique AFNOR affiche toujours l'édition d'avril 2014 comme norme en vigueur.",
        },
        {
          q: "Mur poids, mur en L, gabions : quel type de muret de soutènement choisir ?",
          a: "Tout dépend de ce qui retient la terre : la seule masse du mur, ou la masse du mur plus celle de la terre posée sur sa semelle. Le guide méthodologique du Cerema consacré à la norme NF P94-281 énumère les ouvrages qu'elle vise : des murs fondés superficiellement, dont le poids joue un rôle important dans le soutènement — murs poids, murs en L ou en Té renversé, murs cellulaires, murs en béton armé ou non, en maçonnerie, en éléments de béton empilés, et murs en gabions, principalement à double torsion. Un mur poids, en béton massif, en maçonnerie ou en gabions, tient par sa propre masse ; un mur en L ou en Té renversé est un voile de béton armé sur une semelle, et la terre qui repose sur cette semelle participe à sa stabilité. Le même guide précise ce qui sort de ce cadre : les ouvrages en remblai ou en sol renforcé relèvent d'une autre norme, et la NF P94-281 ne justifie pas la résistance propre des matériaux du mur. Pour une cour, le choix se fait à la visite sur site, d'après la hauteur de terre à retenir, la place disponible au pied et en tête, ce qui circulera derrière le mur et l'endroit où l'eau doit partir — et, comme pour tout muret de soutènement, au-delà d'une petite hauteur le type et les dimensions se décident avec un bureau d'études.",
        },
        {
          q: "Faut-il un drainage derrière un muret de soutènement ?",
          a: "Oui : l'eau qui s'accumule derrière un mur s'ajoute à la poussée des terres, et un mur qui ne l'évacue pas travaille au-delà de ce pour quoi il a été prévu. L'Agence Qualité Construction, dans sa plaquette « Murs de soutènement — risques réels » (février 2011), range parmi les causes de sinistres l'« absence ou inefficacité du système de drainage qui ne permet pas d'évacuer l'eau en pied et derrière le mur », ainsi que les barbacanes bouchées faute d'entretien, et cite les pluies importantes et répétées comme facteur aggravant. Sa plaquette de bonnes pratiques de novembre 2022, consacrée aux murs de moins de 3 mètres, décrit le dispositif complet : un massif drainant exempt de fines, dont la granulométrie augmente dans le sens d'écoulement de l'eau ; un géotextile propre et non percé, aux recouvrements contrôlés ; un drain en pied d'au moins 100 mm de diamètre, posé au-dessus du niveau de la fondation avec une pente de 3 à 10 mm par mètre ; un exutoire raccordé au réseau d'eaux pluviales, et des regards pour vérifier que l'eau s'écoule. Les barbacanes — les trous d'évacuation qui traversent le mur — ne suffisent pas seules : selon l'AQC, une barbacane doit être associée à un massif drainant, elle se place plus haut que le drain pour signaler qu'il ne fonctionne plus, et si elle rejette l'eau chez le voisin, l'accord du propriétaire en aval est nécessaire. Dans le Jura, où la station de Champagnole relève 1 573,2 mm de pluie par an, ce point se règle au devis détaillé, après la visite sur site : où part l'eau fait partie de l'ouvrage.",
        },
        {
          q: "Faut-il une autorisation pour construire un mur chez soi ?",
          a: "Oui dans plusieurs cas précis, et la hauteur n'est que l'un d'eux. Une déclaration préalable de travaux est obligatoire dès que le mur atteint 2 mètres de hauteur, mais aussi, quelle que soit sa hauteur, si le terrain se trouve en secteur protégé, dans une zone désignée par le plan local d'urbanisme, ou dans une commune qui a décidé de soumettre les clôtures à déclaration. Ces règles, rappelées par service-public.gouv.fr dans une fiche vérifiée le 5 décembre 2025 et prévues à l'article R*421-12 du Code de l'urbanisme, visent les clôtures et les murs de clôture. Un mur de soutènement, lui, n'est pas une clôture : sa fonction est de retenir les terres, et son régime dépend du plan local d'urbanisme de la commune. Dans les deux cas, la mairie est le bon interlocuteur, et la question se règle avant le chantier plutôt qu'après.",
        },
        {
          q: "Le mur entre chez moi et chez le voisin est-il mitoyen ?",
          a: "Il est présumé mitoyen s'il sépare deux propriétés appartenant à des propriétaires différents — bâtiments, cours, jardins ou champs. Cette présomption tombe si le mur porte des marques de non-mitoyenneté : un sommet à une seule pente, ou des tuiles et des bordures situées d'un seul côté ; le mur appartient alors au propriétaire de ce côté-là. La distinction n'a rien de théorique quand on refait une cour. Sur un mur mitoyen, les frais d'entretien et de réparation se partagent entre les deux propriétaires à proportion de leurs droits, et les réparations autres qu'urgentes supposent leur accord ; chacun supporte en revanche le coût des dégradations qu'il cause. Ces règles figurent aux articles 653 à 673 du Code civil, et la fiche service-public.gouv.fr correspondante a été vérifiée le 14 septembre 2026. Autrement dit : avant d'adosser un muret, de rehausser une séparation ou de décaisser au pied d'un mur existant, il faut savoir à qui il appartient.",
        },
        {
          q: "Bordure coulée sur place ou bordure préfabriquée : qu'est-ce qui change ?",
          a: "La bordure préfabriquée est un produit industriel : des éléments de béton moulés en usine, de dimensions fixes, couverts par la norme NF EN 1340 qui vise les éléments de bordure et de caniveau préfabriqués en béton. La bordure coulée sur place est un ouvrage fabriqué sur le chantier, au coffrage, et elle sort donc du champ de cette norme produit : sa tenue dépend du coffrage, du béton mis en œuvre et du décoffrage, pas d'un marquage. Ce qui les sépare à l'usage, c'est la forme. Un élément préfabriqué suit une ligne droite ou un rayon standard, et une courbe se rattrape en ouvrant les joints ; une bordure coulée épouse la forme réelle de la cour, courbes comprises, sans interruption tous les mètres. HCE coffre puis coule sur place, ou pose des bordures pavées lorsque le dessin le demande. Le rôle structurel de la bordure — la butée qui empêche la rive de l'enrobé de s'effriter sous les roues — est le même dans les deux cas ; il est détaillé sur la page Maçonnerie générale.",
        },
        {
          q: "Quel béton pour une bordure ou un muret exposé au gel et au sel dans le Jura ?",
          a: "Un béton choisi pour sa classe d'exposition au gel, et pas seulement pour sa résistance. La norme béton NF EN 206/CN range les ouvrages exposés au gel et au dégel en quatre classes, de XF1 à XF4, et en France le choix ne se fait pas à l'intuition : il dépend de deux critères, rappelés par les recommandations « Bien prescrire les bétons » de l'AFGC (version du 1er février 2018). Le premier est le niveau de gel du lieu, faible ou modéré, ou sévère, défini canton par canton dans le fascicule de documentation FD P 18-326. Le second est la fréquence de salage : peu fréquent en dessous de 10 jours par an en moyenne sur dix ans, très fréquent à partir de 30 jours. La recommandation gel-dégel de l'AFGC (version du 14 février 2023) croise les deux : en gel faible ou modéré, XF1 en général, XF2 voire XF4 quand le salage est fréquent ou très fréquent sur un béton saturé d'eau ; en gel sévère, XF3 au minimum, et XF4 dès que le salage est fréquent sur un béton saturé d'eau. Une bordure de cour est exactement ce type d'ouvrage : au ras du sol, au contact de l'eau de ruissellement, et souvent touchée par le sel. Les recommandations de la FIB et du CERIB sur les classes d'exposition (mars 2021) considèrent d'ailleurs comme exposées aux projections de sels les parties situées à moins de 6 m d'une chaussée salée. Pour une bordure préfabriquée, ces exigences relèvent de sa norme produit, la NF EN 1340 ; pour une bordure coulée sur place ou un muret, c'est le béton commandé qui doit les porter. Dans le Jura, où la station de Champagnole compte 111,7 jours de gel par an, le niveau de gel se lit sur la carte pour la commune du chantier, et la classe du béton est une question légitime à poser au moment du devis détaillé.",
        },
        {
          q: "Peut-on couler des bordures et des murets toute l'année dans le Jura ?",
          a: "Pas indifféremment : un béton frais redoute le gel tant qu'il n'a pas pris, et l'hiver jurassien n'est pas une saison neutre. À la station Météo-France de Champagnole, à moins de 5 km de Cize et à 537 m d'altitude, les normales 1991-2020 relèvent 111,7 jours de gel par an, c'est-à-dire de jours où la température minimale descend à 0 °C ou en dessous — dont 21,8 en janvier, 20,9 en février et 20,4 en décembre — et 35,2 jours par an où elle descend à -5 °C ou en dessous. La température moyenne annuelle y est de 9,4 °C. L'eau est l'autre paramètre local, et il est marquant : la même station relève 1 573,2 mm de précipitations par an. C'est ce cumul qui fait qu'une bordure n'est pas ici un simple élément de décoration — elle canalise le ruissellement vers les exutoires au lieu de le laisser attaquer la rive de l'enrobé. En pratique, la période des travaux se cale avec vous au moment du devis, qui est établi après une visite sur site.",
        },
      ],
      sources: [
        {
          label:
            "service-public.gouv.fr — Quelles sont les règles pour construire ou installer une clôture ? (article R*421-12 du Code de l'urbanisme)",
          url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F3131",
        },
        {
          label: "service-public.gouv.fr — Mur mitoyen (articles 653 à 673 du Code civil)",
          url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2415",
        },
        {
          label:
            "AFNOR Norm'Info — NF P94-281, Justification des ouvrages géotechniques : ouvrages de soutènement, murs",
          url: "https://norminfo.afnor.org/norme/prnf-p94-281/justification-des-ouvrages-geotechniques-normes-dapplication-nationale-de-leurocode-7-ouvrages-de-soutenement-murs/210865",
        },
        {
          label:
            "Agence Qualité Construction — Murs de soutènement : bonnes pratiques de conception et d'exécution (novembre 2022)",
          url: "https://qualiteconstruction.com/wp-content/uploads/2024/05/Plaquette-Murs-Soutenement-Bonnes-Pratiques-Conception-Execution-AQC.pdf",
        },
        {
          label:
            "Cerema — Eurocode 7, application aux murs (NF P94-281), guide méthodologique, collection Références",
          url: "https://piles.cerema.fr/IMG/pdf/cerema_guide_methodologique_eurocode7_application_aux_murs__nf_p94-281__mai_2017_cle724b51-1.pdf",
        },
        {
          label: "Boutique AFNOR — NF P94-281 (avril 2014), statut « en vigueur » relevé le 13 décembre 2026",
          url: "https://www.boutique.afnor.org/fr-fr/norme/nf-p94281/justification-des-ouvrages-geotechniques-normes-dapplication-nationale-de-leu/fa174709/43117",
        },
        {
          label: "Agence Qualité Construction — Murs de soutènement : risques réels (février 2011)",
          url: "https://qualiteconstruction.com/wp-content/uploads/2024/05/Plaquette-Murs-Soutenement-Risques-Reels-AQC.pdf",
        },
        {
          label: "AFNOR Norm'Info — NF EN 1340, Éléments pour bordures de trottoir en béton",
          url: "https://norminfo.afnor.org/norme/nf-en-1340/elements-pour-bordures-de-trottoir-en-beton-prescriptions-et-methodes-dessai/69403",
        },
        {
          label:
            "Météo-France — Fiche climatologique de la station de Champagnole (39), indicatif 39097003, statistiques 1991-2020",
          url: "https://object.files.data.gouv.fr/meteofrance/data/synchro_ftp/REF_STATION/FICHECLIM_39097003.pdf",
        },
        {
          label: "AFGC — Recommandations « Bien prescrire les bétons » : choix des classes d'exposition selon la norme NF EN 206/CN (version du 1er février 2018)",
          url: "https://www.afgc.asso.fr/app/uploads/2016/10/2_1_RECO_Classe_exposition.pdf",
        },
        {
          label: "AFGC — Recommandations « Bien prescrire les bétons » : prévention vis-à-vis du gel / dégel (version du 14 février 2023)",
          url: "https://www.afgc.asso.fr/app/uploads/2023/02/3_3_RECO_Gel_Degel_20230214.pdf",
        },
        {
          label: "FIB / CERIB — Les classes d'exposition : aide à la prescription, recommandations professionnelles (mars 2021)",
          url: "https://www.fib.org/wp-content/uploads/2021/04/ClassedExpositionMars2021.pdf",
        },
      ],
    },
  },
  "finitions-soignees": {
    seoTitle: "Finition soignée d'une cour en enrobé — Jura & Ain | HCE",
    sections: {
      prestations: { h: "Qu'est-ce qu'une finition soignée sur une cour en enrobé ?", lead: "Des bords et des angles nets sans bavure, des raccords et des jonctions intégrés, une surface plane et homogène sans flaque, et un chantier nettoyé en fin de travaux." },
      methode: { h: "Comment HCE contrôle-t-elle la finition avant de quitter le chantier ?", lead: "Contrôle visuel et de planéité avant de partir, demande de validation à chaque étape avant de poursuivre, et chantier rendu propre, prêt à l'usage." },
    },
    schemaName: "Finition soignée d'enrobé",
    n: "06",
    title: "Vous avez un projet d'aménagement de cour en enrobé",
    hero: "/assets/finitions-naoufal-2.jpg", // 19/11/2026 : photo Naoufal (l'ancienne était aussi dans la galerie remplacée)
    intro: "Bords nets, raccords maîtrisés, surface plane et homogène. Le souci du détail jusqu'à la dernière passe.",
    prestations: [
      "Bords et angles nets, sans bavure",
      "Raccords et jonctions parfaitement intégrés",
      "Surface plane, homogène, sans flaque",
      "Nettoyage complet du chantier en fin de travaux",
    ],
    methode: [
      { t: "Contrôle visuel et de planéité", d: "Vérification complète avant de quitter le chantier." },
      { t: "Demande de validation", d: "Chaque étape est validée avec vous avant de poursuivre." },
      { t: "Livraison propre", d: "Chantier rendu propre, prêt à l'usage." },
    ],
    // 19/11/2026 : 3 photos de chantier envoyées par Naoufal (17/11).
    gallery: [
      "/assets/finitions-naoufal-1.jpg",
      "/assets/finitions-naoufal-2.jpg",
      "/assets/finitions-naoufal-3.jpg",
    ],
    // 20/11/2026 : textes alternatifs décrivant ce que montre chaque photo (au lieu du même libellé ×3).
    galleryAlt: [
      "Chemin en enrobé neuf bordé de pavés gris, entre deux bandes de gravier, rejoignant une voirie en enrobé",
      "Cour en enrobé neuf au pied d'une maison, rive tenue par une rangée de pavés gris, mur de soutènement au fond",
      "Cour en enrobé neuf entre un abri de jardin en bois et un mur blanc, rive bordée de pavés côté terre",
    ],
    heroAlt: "Cour en enrobé neuf au pied d'une maison, rive tenue par une rangée de pavés gris, mur de soutènement au fond",
    seoDescription:
      "Finitions d'enrobé dans le Jura et l'Ain : bords nets, raccords entre bandes, surface sans flaque, gravats évacués. Devis détaillé après visite sur site.",
    savoir: {
      heading: "Finitions et fin de chantier : les questions qu'on nous pose",
      lead: "La finition est la partie du chantier que le client voit vraiment : les bords, les raccords entre bandes, la planéité, et l'état dans lequel le chantier est rendu. Voici à quoi se reconnaît un enrobé bien posé, pourquoi une ligne apparaît parfois entre deux bandes, où partent les gravats d'une cour refaite, ce qu'un devis doit obligatoirement dire à ce sujet — et, une fois la cour livrée, ce qui l'abîme vraiment (le sel de déneigement, les taches de gazole et d'huile), comment se rebouche un trou, et ce qu'on a encore le droit de faire contre l'herbe qui pousse en bordure.",
      updated: PAGE_UPDATED["/services/finitions-soignees"],
      qa: [
        {
          q: "Comment reconnaît-on un enrobé bien posé ?",
          a: "À trois choses visibles à l'œil nu, sans aucun instrument : des bords francs, sans bavure ni épaisseur qui s'effrite ; des raccords entre bandes qu'on ne sent pas sous le pied ; et une surface qui ne retient pas l'eau une fois la pluie passée. Ces trois points se jugent à la réception du chantier, et ce sont eux qui font la différence entre deux surfaces posées avec le même enrobé. Côté normalisation, la mise en œuvre des enrobés à chaud et leur contrôle sur chantier relèvent de la norme NF P98-150-1, homologuée le 26 juin 2010 et toujours en vigueur (son réexamen est programmé au 1er juin 2030). Son domaine d'application mérite d'être connu d'un particulier : il ne couvre pas seulement les couches de roulement, de liaison et d'assise d'une route, mais aussi les « revêtements d'accotements, de trottoirs et les parties annexes des chaussées ainsi qu'au travail de reprofilage » — autrement dit exactement le type de surfaces qu'on refait dans une cour, une allée ou un parking. HCE fait un contrôle visuel et de planéité avant de quitter le chantier.",
        },
        {
          q: "Pourquoi voit-on parfois une ligne entre deux bandes d'enrobé ?",
          a: "Parce qu'un enrobé se pose par bandes successives, et que la jonction entre deux bandes est l'endroit le plus fragile de toute la surface. Une ligne légèrement visible n'est pas forcément un défaut ; en revanche, un joint mal traité se désagrège avant le reste du revêtement. La raison est thermique : deux bandes ne se lient entre elles que tant que le matériau est encore assez chaud pour être compacté ensemble. Si la première bande a refroidi avant que la seconde arrive contre elle, le joint reste une simple mise bout à bout, plus poreuse, par où l'eau entre puis gèle. C'est là que la pose à la main à 150 °C prend son intérêt : elle permet de travailler la jonction et les rives au plus près, y compris sur des courbes et autour d'un obstacle, là où une bande large impose un tracé rectiligne. Le nombre de bandes nécessaires se décide en fonction de la forme de la surface, avant le début de la pose.",
        },
        {
          q: "Qui évacue les gravats d'une cour refaite, et où vont-ils ?",
          a: "C'est l'entreprise qui s'en charge, et ils ne partent pas n'importe où : les déchets d'un chantier se trient à la source, par flux, puis se déposent dans une installation qui accepte ce flux-là. Pour une cour ou un parking, l'essentiel du volume relève de la fraction minérale. Les flux à trier séparément sur un chantier de construction ou de démolition sont le bois, les fractions minérales, le métal, le verre, le plastique et le plâtre — la fraction minérale regroupant le béton et les gravats, donc les croûtes d'enrobé et l'ancien support décaissé. Deux cas de dispense existent et concernent précisément les petits chantiers : un chantier qui dispose de moins de 40 m² de surface de stockage, ou dont le volume total de déchets reste inférieur à 10 m³. Un chantier de cour chez un particulier tombe souvent dans l'un des deux, ce qui ne dispense pas de déposer les déchets dans une installation qui les accepte.",
        },
        {
          q: "Qu'est-ce qu'un devis de travaux doit indiquer sur les déchets du chantier ?",
          a: "Quatre informations, obligatoires depuis le 1er juillet 2021 : une estimation de la quantité totale de déchets que le chantier va produire, les modalités de gestion et d'enlèvement prévues, le ou les points de collecte où l'entreprise compte les déposer, et une estimation des coûts associés. Ces mentions sont fixées par le décret n° 2020-1817 du 29 décembre 2020 et s'appliquent aux devis de travaux de construction, de rénovation et de démolition de bâtiments, ainsi qu'aux travaux de jardinage. Le point de collecte doit être identifié précisément : raison sociale, adresse et type d'installation. En fin de parcours, l'installation qui reçoit les déchets remet gratuitement un bordereau de dépôt, rempli conjointement avec l'entreprise, qui mentionne la date du dépôt, l'installation, la nature et les quantités déposées, l'entreprise et le client. C'est une des raisons pour lesquelles le devis d'HCE est détaillé et établi après une visite sur site : la quantité de déchets d'un chantier de cour ne s'estime pas au téléphone.",
        },
        {
          q: "Comment la finition se valide-t-elle avant la fin du chantier ?",
          a: "Étape par étape avec le client, et pas seulement au moment de partir : chaque étape est validée avant de passer à la suivante, et un contrôle visuel et de planéité est fait avant de quitter le chantier. La raison est simple : sur un enrobé, presque tout ce qui détermine la surface finale se décide avant la dernière passe. Les niveaux du support, l'emplacement des exutoires, le tracé des bordures, la position des raccords et le calepinage d'un éventuel motif se jouent pendant la préparation et la pose. Une fois l'enrobé posé et refroidi, ces choix ne se reprennent plus sans toucher au revêtement lui-même. D'où l'intérêt de valider en cours de chantier plutôt que de tout découvrir à la fin. Les travaux d'HCE sont par ailleurs couverts par une garantie décennale.",
        },
        {
          q: "Le sel de déneigement abîme-t-il une cour en enrobé ?",
          a: "Pas l'enrobé lui-même, d'après la seule mesure publique que nous ayons trouvée : ce qui abîme une cour en hiver, c'est l'eau qui s'infiltre puis gèle, bien plus que le sel. En février 2015, le Cerema (laboratoire d'Aix-en-Provence) a présenté un essai comparatif : des éprouvettes d'enrobé (BBTM 0/10, avec un bitume 50/70 ou 20/30) conservées sept jours à 18 °C à l'air, dans l'eau douce, ou dans une solution saturée de fondant routier à 400 g de sel par litre. Sa conclusion : « L'effet d'une eau saturée en sel sur la résistance à la compression à 18°C d'un enrobé est moins nocif que l'effet de l'eau douce ». Les éprouvettes gardaient environ 91 % de leur résistance dans l'eau salée, contre 75 % dans l'eau douce. Trois limites, pour être honnête sur la portée de ce résultat : c'est un essai de laboratoire sans aucun cycle de gel, et ses auteurs écrivent eux-mêmes que le mode d'altération « doit prendre en compte l'effet du gel et de l'exposition à des températures négatives » ; l'enrobé y absorbait davantage l'eau salée que l'eau douce ; et l'essai ne dit rien des bordures en béton ni des pavés. Dans le Jura, où la station Météo-France de Champagnole relève 111,7 jours de gel par an, le sel n'est donc pas l'ennemi d'une cour bien compactée et bien drainée. Les points à surveiller en hiver sont ailleurs : une lame de déneigement réglée trop bas, qui accroche les rives et les joints entre bandes, et la neige repoussée en tas à un endroit où l'eau de fonte n'a pas d'exutoire.",
        },
        {
          q: "Une tache de gazole ou d'huile sur l'enrobé, est-ce grave ?",
          a: "Oui, si elle se répète au même endroit : le gazole, le fioul, les huiles moteur et les fluides hydrauliques dissolvent le bitume qui tient les gravillons de l'enrobé. Une goutte isolée laisse une tache ; une fuite qui revient sous un véhicule garé toujours à la même place, sous une machine ou près d'une cuve ramollit la surface, qui finit par se désagréger. Le ministère des Transports du Québec l'a documenté dans un bulletin technique de décembre 2004 consacré à la contamination des enrobés : « Ces hydrocarbures sont de puissants solvants pour le bitume », et « une faible quantité d'hydrocarbures légers suffit donc pour diminuer grandement la capacité de l'enrobé à résister aux déformations ». Ce bulletin vise d'abord le moment de la pose, où l'enrobé encore très chaud est le plus vulnérable, et sa consigne est nette : un enrobé contaminé pendant les travaux « doit être remplacé immédiatement ». Sur une cour en service, l'effet est plus lent, mais le mécanisme est le même. Trois réflexes : absorber tout de suite avec un absorbant sec (sable, sciure ou absorbant de garage) puis balayer ; ne pas étaler la tache au jet d'eau ; et ne jamais la « nettoyer » au gazole ou au solvant, ce qui reviendrait à ajouter un solvant du bitume sur le bitume. Une zone déjà ramollie ne se rattrape pas en surface : elle se découpe et se reprend localement.",
        },
        {
          q: "Comment reboucher un trou dans une cour en enrobé, et combien de temps la réparation tient-elle ?",
          a: "En découpant les bords du trou jusqu'à l'enrobé sain, en le vidant et en le séchant, puis en le remplissant par couches compactées ; avec de l'enrobé à froid, comptez 3 à 12 mois de tenue, c'est une réparation d'attente. Ces chiffres viennent du guide de réparation des nids-de-poule du CERIU, le centre d'expertise québécois sur les infrastructures urbaines (2010), écrit pour des rues soumises au gel ; il ne donne pas de durée pour une cour privée, qui reçoit moins de trafic. Le guide donne les mêmes étapes quel que soit le produit posé à la main : équarrir la cavité et retirer tout ce qui se détache ; nettoyer jusqu'à ne plus avoir ni poussière, ni boue, ni glace, ni eau ; poser l'enrobé en couches de 50 mm au maximum, chacune compactée à la plaque vibrante ou au rouleau (un outil manuel suffit pour une petite reprise à froid) ; laisser la dernière couche dépasser d'environ 25 mm avant compactage, pour finir à 5 mm au plus au-dessus de la surface voisine. À chaud s'ajoute un liant d'accrochage sur le fond et les côtés du trou. Pour un trou isolé rebouché à la main, le guide annonce 3 à 12 mois avec un enrobé à froid, posable au-dessus de −10 °C, et 12 à 24 mois avec un enrobé à chaud, à poser au-dessus de 5 °C et sur une surface sèche seulement. D'où un calendrier simple pour le Jura : à froid l'hiver pour la sécurité, puis une vraie reprise à la belle saison. Si le trou revient au même endroit, inutile de le reboucher une troisième fois : l'eau entre ou le support ne porte plus, et c'est cette cause qu'il faut traiter.",
        },
        {
          q: "De l'herbe pousse au bord de ma cour en enrobé : ai-je encore le droit d'utiliser un désherbant ?",
          a: "Pas un désherbant chimique de synthèse : depuis le 1er janvier 2019, avec l'entrée en vigueur de la loi Labbé pour les particuliers, « vous ne pouvez plus acheter, utiliser et stocker des pesticides chimiques pour jardiner ou désherber », rappelle le dépliant « Mon jardin sans pesticides » des ministères de la Transition écologique, de la Santé et de l'Agriculture. Les collectivités y sont soumises depuis le 1er janvier 2017. Restent autorisés, selon ce même document, les produits « de biocontrôle, à faible risque ou utilisables en agriculture biologique ». Et un vieux bidon de désherbant ne se vide pas dans le caniveau de la cour : il se rapporte en déchetterie ou en point de collecte. Pour une cour en enrobé, l'herbe ne traverse pas une surface bien compactée : elle s'installe là où il reste de la terre et de l'eau — le long d'une rive restée ouverte sur le terrain, dans les joints d'une bordure de pavés, ou dans une fissure. C'est pour cela que la finition compte : une rive tenue par une bordure et une jonction bien fermée entre l'enrobé et ses abords laissent peu de prise aux graines. Sur une cour déjà en place, l'arrachage à la main ou au couteau à désherber, dès que les pousses apparaissent, reste la méthode la plus simple ; si une même fissure se végétalise d'une année sur l'autre, c'est qu'elle laisse passer l'eau, et c'est elle qu'il faut faire examiner.",
        },
      ],
      sources: [
        {
          label:
            "NF P98-150-1 — mise en œuvre et contrôle sur chantier des enrobés à chaud (Afnor)",
          url: "https://norminfo.afnor.org/norme/nf-p98-150-1/enrobes-hydrocarbones-execution-des-assises-de-chaussees-couches-de-liaison-et-couches-de-roulement-partie-1-enrobes-hydrocarbones-a-chaud-constituants-formulation-fabrication-transport-mise-en-oeuvre-et-controle-sur-chantier/77679",
        },
        {
          label:
            "Décret n° 2020-1817 du 29 décembre 2020 — mentions déchets sur les devis (Légifrance)",
          url: "https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000042841880",
        },
        {
          label: "Tri à la source des déchets d'entreprise (service-public.gouv.fr)",
          url: "https://entreprendre.service-public.gouv.fr/vosdroits/F37782",
        },
        {
          label:
            "Cerema (M.-S. Ginoux) — « Effets des sels de déverglaçage sur les enrobés bitumineux », séminaire CCLEAR, Université Gustave Eiffel, 3 février 2015",
          url: "https://mit.univ-gustave-eiffel.fr/fileadmin/redaction/MIT/evenements/S%C3%A9minaires/7b-Ginoux-Sels-Deverglacage.pdf",
        },
        {
          label:
            "Ministère des Transports du Québec — Info DGLC vol. 9 n° 12, « Contamination des enrobés par des hydrocarbures légers pendant les travaux routiers », décembre 2004",
          url: "https://www.transports.gouv.qc.ca/fr/entreprises-partenaires/entreprises-reseaux-routier/bulletin-technique-dglc/Documents/2004/04-12.pdf",
        },
        {
          label:
            "CERIU (Québec) — « Guide de bonnes pratiques de réparation de nids-de-poule », 2010 (étapes pp. 10-12, durées de vie p. 9)",
          url: "https://ceriu.qc.ca/system/files/2018-06/GUIDE-de-bonnes-pratiques-de-reparation-de-nids-de-poule.pdf",
        },
        {
          label:
            "« Mon jardin sans pesticides » — dépliant des ministères (Transition écologique, Santé, Agriculture) pour les particuliers, loi Labbé (DREAL Normandie), copie archivée (document retiré du site de la DREAL)",
          url: "https://web.archive.org/web/20231227174452/https://www.normandie.developpement-durable.gouv.fr/IMG/pdf/flyer_auto_impression-a5.pdf",
        },
        {
          label: "Météo-France — fiche climatologique de CHAMPAGNOLE (39), indicatif 39097003, normales 1991-2020",
          url: "https://object.files.data.gouv.fr/meteofrance/data/synchro_ftp/REF_STATION/FICHECLIM_39097003.pdf",
        },
      ],
    },
  },
};

/**
 * Bloc « Sur le même chantier » : ce que chaque page service redistribue.
 *
 * Pourquoi ce tableau existe. Mesuré en production le 02/10/2026 et reconfirmé
 * le 05/10 : les six pages `/services/*` ne servaient **qu'un seul** lien
 * interne chacune (vers l'accueil), là où l'accueil en sert 13, le hub
 * `/realisations` 10 et chaque dossier 7. Ce sont pourtant les pages qui
 * portent le contenu le plus substantiel du site : elles ne redistribuaient
 * rien, ni vers les dossiers qui illustrent précisément la prestation, ni vers
 * `/zone-intervention` qui répond à la question du calendrier qu'elles
 * soulèvent toutes.
 *
 * Règle de remplissage, à tenir. Un lien n'entre ici que s'il aide un lecteur
 * humain, et il vient avec la raison affichée à côté : **pas de liste de liens
 * nus**, pas de « voir aussi » exhaustif. Deux à quatre liens contextuels par
 * page, plus le hub et la zone d'intervention rendus pour toutes.
 *
 * `dossiers` est l'inverse de `RELATED_SERVICES` (`src/lib/realisations.ts`),
 * qui mappe chaque dossier vers ses services : garder les deux cohérents.
 */
/** « a », « a et b », « a, b et c ». */
function listeFr(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} et ${items[items.length - 1]}`;
}

const VOIR_AUSSI: Record<
  string,
  {
    /** H2 du bloc (14/11/2026) : question propre à la page, à la place du
     *  « — Sur le même chantier » identique sur les six services. */
    h: string;
    dossiers: { slug: string; label: string; why: string }[];
    services: { slug: string; label: string; why: string }[];
  }
> = {
  "preparation-terrain": {
    h: "Où voir une préparation de terrain d'HCE en photos, et quels travaux la suivent ?",
    dossiers: [
      {
        slug: "preparation-terrassement",
        label: "Préparation et terrassement",
        why: "Le décaissement, le compactage par couches et l'évacuation des terres, en photos de chantier.",
      },
      // 14/11/2026 : liens inverses de RELATED_SERVICES (parking et chantier
      // en cours listent la préparation de terrain, l'inverse manquait).
      {
        slug: "parking-voirie-pro",
        label: "Parking et voirie pro",
        why: "La même préparation à l'échelle d'un parking pro, et ce que la réglementation demande pour les eaux pluviales d'une grande surface.",
      },
      {
        slug: "chantier-en-cours",
        label: "Chantier en cours",
        why: "Le jour de la pose qui suit la préparation : ce qu'on voit sur le chantier et ce qu'il faut prévoir chez soi.",
      },
    ],
    services: [
      {
        slug: "drainage-pentes",
        label: "Drainage & pentes",
        why: "Les pentes et l'évacuation de l'eau se décident pendant le terrassement, pas après la pose.",
      },
      {
        slug: "enrobe-a-chaud",
        label: "Enrobé à chaud",
        why: "Ce que la préparation rend possible : la pose elle-même, à la main à 150 °C.",
      },
    ],
  },
  "enrobe-a-chaud": {
    h: "Où voir des chantiers d'enrobé d'HCE en photos, et quels travaux accompagnent la pose ?",
    dossiers: [
      {
        slug: "cour-allee-privee",
        label: "Cour et allée privée",
        why: "Des cours et des allées terminées : bords, raccords et teintes d'enrobé.",
      },
      {
        slug: "parking-voirie-pro",
        label: "Parking et voirie pro",
        why: "Les mêmes passes à plus grande échelle, sur de la réfection de parking professionnel.",
      },
      // 14/11/2026 : lien inverse de RELATED_SERVICES["chantier-en-cours"].
      {
        slug: "chantier-en-cours",
        label: "Chantier en cours",
        why: "La pose vue de l'intérieur : la couche d'accrochage, une équipe qui ne s'arrête pas, et le délai avant de rouler sur la cour neuve.",
      },
    ],
    services: [
      {
        slug: "preparation-terrain",
        label: "Préparation de terrain",
        why: "Ce qui se joue sous l'enrobé, et qui décide de sa tenue bien plus que la couche visible.",
      },
      {
        slug: "finitions-soignees",
        label: "Finitions soignées",
        why: "Les bords, les raccords et la dernière passe — ce qu'on voit une fois la cour finie.",
      },
      {
        slug: "maconnerie-generale",
        label: "Maçonnerie générale",
        why: "Pavés, dallage ou médaillon posés au cordeau avant l'enrobé, qui vient ensuite occuper le reste de la cour.",
      },
      // 16/11/2026 : drainage-pentes n'avait que 5 pages entrantes (dont
      // aucune page enrobé) ; or ses Q/R « pente d'une cour en enrobé » et
      // « flaques sur un enrobé » répondent à la question que pose la pose.
      {
        slug: "drainage-pentes",
        label: "Drainage & pentes",
        why: "La pente qui évacue l'eau d'une cour en enrobé, et la cause des flaques : cela se règle avant la pose, pas après.",
      },
    ],
  },
  "maconnerie-generale": {
    h: "Où voir les pavés et dalles posés par HCE, et quels travaux les accompagnent ?",
    dossiers: [
      {
        slug: "cour-allee-privee",
        label: "Cour et allée privée",
        why: "Des bandes de pavés et de dalles posées en rive d'enrobé, en photos.",
      },
    ],
    services: [
      {
        slug: "enrobe-a-chaud",
        label: "Enrobé à chaud",
        why: "L'enrobé dans lequel viennent s'intégrer le pavage, le dallage et les médaillons.",
      },
      {
        slug: "bordures-murets",
        label: "Bordures & murets",
        why: "L'autre moitié du travail maçonné : ce qui tient et délimite la périphérie.",
      },
    ],
  },
  "drainage-pentes": {
    h: "Où voir le réglage des pentes sur un chantier d'HCE, et quels travaux vont avec ?",
    dossiers: [
      {
        slug: "preparation-terrassement",
        label: "Préparation et terrassement",
        why: "Le moment du chantier où les pentes se règlent, avant toute pose.",
      },
    ],
    services: [
      {
        slug: "preparation-terrain",
        label: "Préparation de terrain",
        why: "La lecture du sol et le terrassement qui précèdent toute étude de pente.",
      },
      {
        slug: "bordures-murets",
        label: "Bordures & murets",
        why: "Les bordures qui canalisent l'eau en périphérie et les murets de soutènement.",
      },
      // 16/11/2026 : finitions-soignees n'avait que 5 pages entrantes ; sa
      // Q/R « enrobé bien posé » range « une surface qui ne retient pas
      // l'eau » parmi les trois points vérifiés à la réception.
      {
        slug: "finitions-soignees",
        label: "Finitions soignées",
        why: "Une surface qui ne retient pas l'eau après la pluie : l'un des trois points qui se vérifient à la réception du chantier.",
      },
    ],
  },
  "bordures-murets": {
    h: "Où voir les bordures posées par HCE, et quels travaux les accompagnent ?",
    dossiers: [
      {
        slug: "cour-allee-privee",
        label: "Cour et allée privée",
        why: "Les limites de cour, les bordures et les raccords sur l'existant, en photos.",
      },
    ],
    services: [
      {
        slug: "maconnerie-generale",
        label: "Maçonnerie générale",
        why: "Pavage, dallage et médaillons sur mesure : la maçonnerie décorative.",
      },
      {
        slug: "finitions-soignees",
        label: "Finitions soignées",
        why: "La finition périphérique et la remise en état en fin de chantier.",
      },
    ],
  },
  "finitions-soignees": {
    h: "Où voir des finitions d'enrobé d'HCE, et de quels travaux dépendent-elles ?",
    dossiers: [
      {
        slug: "cour-allee-privee",
        label: "Cour et allée privée",
        why: "Bords nets et surface homogène sur des cours terminées.",
      },
    ],
    services: [
      {
        slug: "enrobe-a-chaud",
        label: "Enrobé à chaud",
        why: "La pose et le compactage dont dépend tout ce qui se voit à la fin.",
      },
      {
        slug: "bordures-murets",
        label: "Bordures & murets",
        why: "Ce qui tient le bord de l'enrobé et empêche la rive de s'effriter.",
      },
      {
        slug: "maconnerie-generale",
        label: "Maçonnerie générale",
        why: "Les jonctions entre pavés et enrobé, jointoyées selon l'usage : l'autre finition visible d'une cour.",
      },
    ],
  },
};

/* Dimensions des copies d'aperçu public/og/<slug>.jpg (voir `head`). */
const OG_IMAGES: Record<string, [number, number]> = {
  "preparation-terrain": [1200, 900],
  "enrobe-a-chaud": [1200, 715],
  "maconnerie-generale": [900, 1200],
  "drainage-pentes": [1200, 634],
  "bordures-murets": [1200, 792],
  "finitions-soignees": [1200, 900],
};

export const Route = createFileRoute("/services/$slug")({
  loader: ({ params }) => {
    const data = SERVICES[params.slug];
    if (!data) throw notFound();
    return data;
  },
  head: ({ params, loaderData }) => ({
    meta: loaderData
      ? [
          { title: loaderData.seoTitle },
          { name: "description", content: loaderData.seoDescription ?? loaderData.intro },
          { name: "robots", content: "index,follow,max-image-preview:large" },
          { property: "og:title", content: loaderData.seoTitle },
          { property: "og:description", content: loaderData.seoDescription ?? loaderData.intro },
          /* Aperçu de partage (19/11/2026) : l'og:image pointait vers
             l'original de la photo (`loaderData.hero`, 0,7 à 2,9 Mo) ;
             WhatsApp n'affiche pas de vignette au-delà d'environ 300 Ko. Copie
             JPEG ≤ 1200 px et < 280 Ko de la MÊME photo, non recadrée, dans
             public/og/ (régénérer si le hero d'un service change). */
          ...(OG_IMAGES[params.slug]
            ? [
                {
                  property: "og:image",
                  content: `https://www.hcetp.com/og/${params.slug}.jpg`,
                },
                { property: "og:image:type", content: "image/jpeg" },
                { property: "og:image:width", content: String(OG_IMAGES[params.slug][0]) },
                { property: "og:image:height", content: String(OG_IMAGES[params.slug][1]) },
                { property: "og:image:alt", content: loaderData.heroAlt ?? loaderData.schemaName ?? loaderData.title },
              ]
            : [{ property: "og:image", content: `https://www.hcetp.com${loaderData.hero}` }]),
          { property: "og:url", content: `https://www.hcetp.com/services/${params.slug}` },
        ]
      : [{ title: "Service — HCE" }],
    links: loaderData
      ? [{ rel: "canonical", href: `https://www.hcetp.com/services/${params.slug}` }]
      : [],
    scripts: loaderData
      ? [
          {
            type: "application/ld+json",
            children: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Service",
              /* `@id` stable (06/11/2026) : permet aux pages /realisations/*
                 de désigner ce service (`about`) sans le redéclarer. */
              "@id": `https://www.hcetp.com/services/${params.slug}#service`,
              name: loaderData.schemaName ?? loaderData.title,
              description: loaderData.intro,
              provider: {
                "@type": "HomeAndConstructionBusiness",
                "@id": "https://www.hcetp.com/#business",
                name: "HCE",
                url: "https://www.hcetp.com",
                telephone: "+33 3 84 52 61 48",
                address: {
                  "@type": "PostalAddress",
                  streetAddress: "40 avenue Etienne Lamy",
                  postalCode: "39300",
                  addressLocality: "Cize",
                  addressRegion: "Jura",
                  addressCountry: "FR",
                },
              },
              areaServed: [
                { "@type": "AdministrativeArea", name: "Jura" },
                { "@type": "AdministrativeArea", name: "Ain" },
              ],
              url: `https://www.hcetp.com/services/${params.slug}`,
            }),
          },
          {
            type: "application/ld+json",
            children: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: "Accueil",
                  item: "https://www.hcetp.com/",
                },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: loaderData.schemaName ?? loaderData.title,
                  item: `https://www.hcetp.com/services/${params.slug}`,
                },
              ],
            }),
          },
          /* FAQPage construit depuis le même tableau que la section visible
             plus bas dans la page : le balisage ne peut pas décrire une
             question qui ne serait pas rendue. */
          ...(loaderData.savoir
            ? [
                {
                  type: "application/ld+json",
                  children: JSON.stringify({
                    "@context": "https://schema.org",
                    "@type": "FAQPage",
                    /* 26/12/2026 : url + date du bloc « Mise à jour » visible
                       (rendu sous la même condition `savoir`). */
                    url: `https://www.hcetp.com/services/${params.slug}`,
                    inLanguage: "fr-FR",
                    dateModified: loaderData.savoir.updated.iso,
                    mainEntity: loaderData.savoir.qa.map((f) => ({
                      "@type": "Question",
                      name: f.q,
                      acceptedAnswer: { "@type": "Answer", text: f.a },
                    })),
                  }),
                },
              ]
            : []),
        ]
      : [],
  }),
  notFoundComponent: () => (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
      <div className="text-center">
        <h1 className="font-display text-6xl text-gold">404</h1>
        <p className="mt-4 text-muted">Service introuvable.</p>
        <Link to="/" className="mt-8 inline-block label text-gold border-b border-gold/40 pb-1">— Retour à l'accueil</Link>
      </div>
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
      <p>{error.message}</p>
    </div>
  ),
  component: ServicePage,
});

function ServicePage() {
  const { reload } = useSiteContentFields(HOME_SITE_ID);
  return (
    <EditModeProvider siteId={HOME_SITE_ID} onPublished={reload}>
      <ServicePageBody />
    </EditModeProvider>
  );
}

function ServicePageBody() {
  const data = Route.useLoaderData() as ServiceData;
  const { slug } = Route.useParams();
  const { get } = useSiteContent();
  const { get: getField } = useSiteContentFields(HOME_SITE_ID);
  const adminServices = get<Array<{ slug: string; img: string }>>("services", []);
  const override = adminServices.find((s) => s?.slug === slug)?.img;
  const heroImg = getField("service_images", slug, override && override.length > 0 ? override : data.hero);
  /* Liens internes de cette page (bloc « Sur le même chantier »). Absent du
     tableau = section non rendue, aucun lien inventé pour un slug inconnu. */
  const voirAussi = VOIR_AUSSI[slug];
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 200);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <EditModeToolbar />
      <SmoothScroll />

      <main className="bg-background text-foreground overflow-x-hidden">
        {/* HEADER nav */}
        <header className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-background/70 border-b border-gold/15">
          <div className="px-6 md:px-12 py-4 flex items-center justify-between">
            <Link to="/" className="font-display text-gold text-2xl" style={{ fontWeight: 500 }}>HCE</Link>
            <Link to="/" className="label text-gold hover:text-foreground transition-colors">← Accueil</Link>
          </div>
        </header>

        {/* Sticky CTA desktop */}
        <div
          className="hidden md:block fixed z-40"
          style={{
            top: 78, right: 24,
            opacity: scrolled ? 1 : 0,
            transform: scrolled ? "translateY(0)" : "translateY(-10px)",
            pointerEvents: scrolled ? "auto" : "none",
            transition: "opacity 0.3s ease, transform 0.3s ease",
          }}
        >
          <Link
            to="/" hash="devis"

            className="cta-primary"
            style={{ fontFamily: "var(--font-body)", fontSize: 13, fontWeight: 500, padding: "10px 20px", borderRadius: 4, background: "var(--cuivre-500)", color: "#fff", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6, transition: "all 0.2s ease" }}
          >
            Demander un devis →
          </Link>
        </div>

        {/* HERO */}
        <section className="relative w-full h-[80vh] overflow-hidden">
          <EditableImage section="service_images" field={slug} value={heroImg}>
            {(url) => (
              <img
                src={url}
                alt={(heroImg === data.hero && data.heroAlt) || data.schemaName || data.title}
                fetchPriority="high"
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
          </EditableImage>
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(180deg, rgba(14,14,15,0.35) 0%, rgba(14,14,15,0.55) 45%, rgba(14,14,15,0.92) 100%)" }}
          />
          <div className="relative z-10 h-full flex flex-col justify-end px-6 md:px-12 pb-16">
            <div className="font-display text-gold" style={{ fontSize: "clamp(80px, 14vw, 220px)", fontWeight: 300, lineHeight: 1, textShadow: "0 2px 12px rgba(0,0,0,0.6)" }}>{data.n}</div>
            <h1 className="font-display text-foreground mt-2" style={{ fontSize: "clamp(40px, 7vw, 96px)", fontWeight: 400, lineHeight: 1, textShadow: "0 2px 12px rgba(0,0,0,0.75), 0 0 2px rgba(0,0,0,0.5)" }}>{data.title}</h1>
            <p className="mt-6 max-w-2xl" style={{ fontSize: 18, lineHeight: 1.6, color: "#F4EFE6", textShadow: "0 1px 6px rgba(0,0,0,0.7)" }}>{data.intro}</p>
          </div>
        </section>

        {/* PRESTATIONS */}
        <section className="px-6 md:px-12 py-24 md:py-32 max-w-6xl mx-auto">
          <div className="label text-gold">— Ce que nous faisons</div>
          <h2 className="font-display mt-6 text-foreground" style={{ fontSize: "clamp(32px, 5vw, 56px)", fontWeight: 400, lineHeight: 1.05 }}>{data.sections.prestations.h}</h2>
          <p className="mt-6 text-muted max-w-3xl" style={{ fontSize: 17, lineHeight: 1.7 }}>{data.sections.prestations.lead}</p>
          <ul className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-4">
            {data.prestations.map((p) => (
              <li key={p} className="border-b border-gold/15 py-4 flex items-baseline gap-4">
                <span className="text-gold font-display" style={{ fontSize: 20 }}>—</span>
                <span className="text-foreground/90" style={{ fontSize: 17 }}>{p}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* MID-PAGE CTA — bande sombre avec photo */}
        <section
          className="relative w-full overflow-hidden border-y border-gold/15"
          style={{ minHeight: 200, background: "var(--asphalte-900)" }}
        >
          <div className="relative z-10 px-6 py-14 md:py-16 text-center max-w-3xl mx-auto">
            <p className="font-display italic text-foreground" style={{ fontSize: "clamp(20px, 2.6vw, 28px)", lineHeight: 1.3 }}>
              Vous avez un projet de <span className="text-gold">{(data.schemaName ?? data.title).toLowerCase()}</span> ?
            </p>
            <p className="mt-3 text-muted text-sm md:text-base">
              Devis détaillé · Visite gratuite · Garantie décennale
            </p>
            <div className="mt-7">
              <Link
                to="/" hash="devis"

                className="cta-primary"
                style={{ fontFamily: "var(--font-body)", fontSize: 15, fontWeight: 500, padding: "14px 28px", borderRadius: 4, background: "var(--cuivre-500)", color: "#fff", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 8, transition: "all 0.2s ease" }}
              >
                Demander un devis pour ce projet →
              </Link>
            </div>
          </div>
        </section>

        {/* GALERIE */}
        <section className="px-6 md:px-12 py-16 max-w-6xl mx-auto">
          <div
            className={`grid grid-cols-1 gap-3 ${
              data.gallery.length <= 2
                ? "md:grid-cols-2 max-w-3xl mx-auto"
                : data.gallery.length === 4
                  ? "md:grid-cols-4"
                  : "md:grid-cols-3"
            }`}
          >
            {data.gallery.map((g, i) => (
              <div key={g} className="aspect-[4/3] overflow-hidden">
                <img src={optimizeImageUrl(g, 800)} alt={data.galleryAlt?.[i] ?? data.schemaName ?? data.title} loading="lazy" className="w-full h-full object-cover hover:scale-105 transition-transform duration-700" />
              </div>
            ))}
          </div>
        </section>

        {/* METHODE */}
        <section className="px-6 md:px-12 py-24 md:py-32 max-w-6xl mx-auto">
          <div className="label text-gold">— Notre méthode</div>
          <h2 className="font-display mt-6 text-foreground" style={{ fontSize: "clamp(32px, 5vw, 56px)", fontWeight: 400, lineHeight: 1.05 }}>{data.sections.methode.h}</h2>
          <p className="mt-6 text-muted max-w-3xl" style={{ fontSize: 17, lineHeight: 1.7 }}>{data.sections.methode.lead}</p>
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
            {data.methode.map((m, i) => (
              <article key={m.t} className="border-l-2 pl-6" style={{ borderColor: "var(--cuivre-500)" }}>
                <div className="font-display text-gold" style={{ fontSize: 48, fontWeight: 300, lineHeight: 1 }}>{String(i + 1).padStart(2, "0")}</div>
                <h3 className="font-display text-foreground mt-4" style={{ fontSize: 24, fontWeight: 400 }}>{m.t}</h3>
                <p className="mt-3 text-muted" style={{ lineHeight: 1.6 }}>{m.d}</p>
              </article>
            ))}
          </div>
        </section>

        {/* CE QU'IL FAUT SAVOIR — questions réelles, réponses autonomes.
            Contenu rendu en clair et toujours monté : c'est lui que reprend le
            JSON-LD FAQPage de cette page (même tableau `savoir.qa`). */}
        {data.savoir && (
          <section className="px-6 md:px-12 py-24 md:py-32 max-w-4xl mx-auto border-t border-gold/15">
            <div className="label text-gold">— Ce qu'il faut savoir</div>
            <h2 className="font-display mt-6 text-foreground" style={{ fontSize: "clamp(32px, 5vw, 56px)", fontWeight: 400, lineHeight: 1.05 }}>
              {data.savoir.heading}
            </h2>
            <p className="mt-6 text-muted max-w-3xl" style={{ fontSize: 17, lineHeight: 1.7 }}>
              {data.savoir.lead}
            </p>

            <div className="mt-14 space-y-12">
              {data.savoir.qa.map((f) => (
                <article key={f.q}>
                  <h3 className="font-display text-gold" style={{ fontSize: "clamp(21px, 2.4vw, 28px)", fontWeight: 400, lineHeight: 1.25 }}>
                    {f.q}
                  </h3>
                  <p className="mt-4 text-foreground/90" style={{ fontSize: 17, lineHeight: 1.75 }}>
                    {f.a}
                  </p>
                </article>
              ))}
            </div>

            <div className="mt-16 border-t border-gold/15 pt-6 text-muted" style={{ fontSize: 14, lineHeight: 1.7 }}>
              <p>
                Dernière mise à jour :{" "}
                <time dateTime={data.savoir.updated.iso}>{data.savoir.updated.label}</time>
              </p>
              <p className="mt-2">
                Sources :{" "}
                {data.savoir.sources.map((s, i) => (
                  <span key={s.url}>
                    {i > 0 && " · "}
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline decoration-gold/40 underline-offset-2 hover:text-gold"
                    >
                      {s.label}
                    </a>
                  </span>
                ))}
              </p>
            </div>
          </section>
        )}

        {/* SUR LE MÊME CHANTIER — maillage interne.
            Jusqu'au 07/10/2026 cette page ne servait qu'un seul lien interne
            (l'accueil, dans le header) : elle recevait du jus de crawl sans
            jamais en redistribuer. Chaque lien porte la raison de le suivre,
            pour qu'il serve au lecteur avant de servir au robot. Rendu en clair
            et toujours monté, comme le bloc « savoir » ci-dessus : afficher aux
            robots des liens que le visiteur ne verrait pas serait du cloaking. */}
        {voirAussi && (
          <section className="px-6 md:px-12 py-16 md:py-20 border-t border-gold/15 bg-surface">
            <div className="max-w-5xl mx-auto">
              <div className="label text-gold">— Sur le même chantier</div>
              <h2
                className="font-display mt-4 text-foreground"
                style={{ fontSize: "clamp(20px, 2.4vw, 26px)", fontWeight: 400, lineHeight: 1.25 }}
              >
                {voirAussi.h}
              </h2>
              <p className="mt-3 text-muted max-w-3xl" style={{ fontSize: 15, lineHeight: 1.7 }}>
                En photos : {listeFr(voirAussi.dossiers.map((d) => `«\u00a0${d.label}\u00a0»`))}
                {voirAussi.dossiers.length > 1 ? ", parmi les quatre dossiers de réalisations" : ", l'un des quatre dossiers de réalisations"}.
                Les prestations qui vont avec : {listeFr(voirAussi.services.map((s) => s.label.toLowerCase()))}.
                Les communes desservies depuis Cize sont sur la page Zone d'intervention.
              </p>
              <div className="mt-8 grid gap-10 md:grid-cols-2">
                {voirAussi.dossiers.length > 0 && (
                  <div>
                    <h3 className="font-display text-foreground" style={{ fontSize: 20, fontWeight: 400 }}>
                      Voir le travail terminé
                    </h3>
                    <ul className="mt-4 space-y-4">
                      {voirAussi.dossiers.map((d) => (
                        <li key={d.slug}>
                          <Link
                            to="/realisations/$slug"
                            params={{ slug: d.slug }}
                            className="text-gold border-b border-gold/40 pb-0.5 hover:text-foreground transition-colors"
                            style={{ fontFamily: "var(--font-body)", fontSize: 16 }}
                          >
                            {d.label}
                          </Link>
                          <p className="mt-2 text-muted" style={{ fontSize: 15, lineHeight: 1.6 }}>{d.why}</p>
                        </li>
                      ))}
                      <li>
                        <Link
                          to="/realisations"
                          className="text-gold border-b border-gold/40 pb-0.5 hover:text-foreground transition-colors"
                          style={{ fontFamily: "var(--font-body)", fontSize: 16 }}
                        >
                          Tous les dossiers de réalisations
                        </Link>
                        <p className="mt-2 text-muted" style={{ fontSize: 15, lineHeight: 1.6 }}>
                          Les quatre types de chantiers, et ce qui encadre un devis : TVA, délais, accès.
                        </p>
                      </li>
                      {(slug === "enrobe-a-chaud" || slug === "preparation-terrain") && (
                        <li>
                          <Link
                            to="/arnaque-goudronnage"
                            className="text-gold border-b border-gold/40 pb-0.5 hover:text-foreground transition-colors"
                            style={{ fontFamily: "var(--font-body)", fontSize: 16 }}
                          >
                            Arnaque au goudronnage : les signes
                          </Link>
                          <p className="mt-2 text-muted" style={{ fontSize: 15, lineHeight: 1.6 }}>
                            {slug === "preparation-terrain"
                              ? "Une cour « goudronnée » sans décaissement ni fondation est l'un des signes à reconnaître avant de signer."
                              : "Reconnaître l'offre « avec l'enrobé qui reste » et vérifier une entreprise avant de signer."}
                          </p>
                        </li>
                      )}
                    </ul>
                  </div>
                )}
                <div>
                  <h3 className="font-display text-foreground" style={{ fontSize: 20, fontWeight: 400 }}>
                    Les prestations qui vont avec
                  </h3>
                  <ul className="mt-4 space-y-4">
                    {voirAussi.services.map((s) => (
                      <li key={s.slug}>
                        <Link
                          to="/services/$slug"
                          params={{ slug: s.slug }}
                          className="text-gold border-b border-gold/40 pb-0.5 hover:text-foreground transition-colors"
                          style={{ fontFamily: "var(--font-body)", fontSize: 16 }}
                        >
                          {s.label}
                        </Link>
                        <p className="mt-2 text-muted" style={{ fontSize: 15, lineHeight: 1.6 }}>{s.why}</p>
                      </li>
                    ))}
                    <li>
                      <Link
                        to="/zone-intervention"
                        className="text-gold border-b border-gold/40 pb-0.5 hover:text-foreground transition-colors"
                        style={{ fontFamily: "var(--font-body)", fontSize: 16 }}
                      >
                        Zone d'intervention et saison de pose
                      </Link>
                      <p className="mt-2 text-muted" style={{ fontSize: 15, lineHeight: 1.6 }}>
                        Les communes desservies depuis Cize, et pourquoi l'altitude et le gel décalent
                        le calendrier d'un chantier dans le Jura.
                      </p>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* CTA */}
        <section id="service-cta-bottom" className="relative px-6 md:px-12 py-32 text-center bg-surface">
          <div className="label text-gold">— Un projet ?</div>
          <h2 className="font-display mt-6 text-foreground max-w-3xl mx-auto" style={{ fontSize: "clamp(32px, 5vw, 64px)", fontWeight: 400, lineHeight: 1.05 }}>
            Demander un devis pour <span className="italic text-gold">{(data.schemaName ?? data.title).toLowerCase()}</span>
          </h2>
          <div className="mt-12 flex flex-wrap gap-3 justify-center">
            <Link
              to="/" hash="devis"

              className="cta-primary"
              style={{ fontFamily: "var(--font-body)", fontSize: 15, fontWeight: 500, padding: "14px 28px", borderRadius: 4, background: "var(--cuivre-500)", color: "#fff", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 8, transition: "all 0.2s ease" }}
            >
              Demander un devis →
            </Link>
            <a
              href="tel:0384526148"

              className="cta-secondary"
              style={{ fontFamily: "var(--font-body)", fontSize: 15, fontWeight: 500, padding: "14px 28px", borderRadius: 4, background: "transparent", color: "var(--creme-50)", border: "1px solid var(--creme-50)", textDecoration: "none", transition: "all 0.2s ease" }}
            >
              📞 03 84 52 61 48
            </a>
          </div>
        </section>

        {/* FOOTER simplifié */}
        <footer className="px-6 md:px-12 py-12 text-center border-t border-gold/15" style={{ background: "var(--footer)" }}>
          <Link to="/" className="font-display text-gold text-3xl">HCE</Link>
          <p className="mt-3 text-muted text-sm">Cize, Jura · 03 84 52 61 48</p>
          <p className="mt-2 text-muted text-sm">
            <Link to="/contact" className="transition-colors hover:text-gold">
              Contact
            </Link>
            {" · "}
            <Link to="/mentions-legales" className="transition-colors hover:text-gold">
              Mentions légales
            </Link>
          </p>
        </footer>
        <MobileFloatingCTA href="/#devis" />
      </main>
    </>
  );
}
