import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SmoothScroll } from "@/components/SmoothScroll";
import { MobileFloatingCTA } from "@/components/CTAButtons";
import { WhatsAppFAB } from "@/components/WhatsAppFAB";
import { EditModeProvider, useEditMode } from "@/hooks/useEditMode";
import { EditModeToolbar } from "@/components/EditModeToolbar";
import { useAuth } from "@/hooks/useAuth";
import {
  useGalleryByCategorySlug,
  fallbackCategoryBySlug,
  fetchServedPhotosBySlug,
  type ServedPhoto,
} from "@/hooks/useGallery";
import { REAL_CAT_SLUGS, RELATED_SERVICES, titleCaseSlug } from "@/lib/realisations";
import { useSiteContentFields } from "@/hooks/useSiteContentFields";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Pencil, Trash2, Plus, Loader2, ImagePlus } from "lucide-react";
import { optimizeGalleryThumbUrl, optimizeImageUrl } from "@/lib/optimizeImage";
import { photoAlt } from "@/lib/photoAlts";
import { resizeKeepRatio } from "@/lib/cropImage";
import { PAGE_UPDATED, type PageUpdate } from "@/lib/lastmod";

/** Nombre d'emplacements toujours proposés à l'admin par dossier (extensible). */
const MIN_SLOTS = 5;

const HOME_SITE_ID = "11111111-1111-1111-1111-111111111111";

/**
 * Titres et descriptions par catégorie de réalisation, rendus côté serveur.
 * Le composant charge la catégorie de façon asynchrone (Supabase / fallback),
 * donc `head()` n'a que le slug : ce tableau reprend à l'identique les titres
 * et descriptions des catégories (voir FALLBACK_CATS dans `useGallery.tsx`)
 * pour que le <title> et la meta description soient uniques, accentués et
 * géolocalisés au lieu du slug brut. Aucun chiffre inventé : ces pages sont des
 * galeries photo, les descriptions décrivent ce qu'on y voit.
 */
const REAL_META: Record<string, { title: string; description: string }> = {
  "cour-allee-privee": {
    title: "Cour et allée privée en enrobé — Jura et Ain — HCE",
    description:
      "Photos de cours et allées privées réalisées en enrobé à chaud par HCE dans le Jura et l'Ain : finitions soignées, bords nets. Devis détaillé, visite gratuite.",
  },
  "parking-voirie-pro": {
    title: "Parkings et voiries en enrobé pour pros — Jura — HCE",
    description:
      "Réalisations HCE de parkings d'entreprise, voiries de copropriété et grandes plateformes en enrobé à chaud dans le Jura et l'Ain. Demandez un devis détaillé.",
  },
  "preparation-terrassement": {
    title: "Préparation de terrain et terrassement dans le Jura — HCE",
    description:
      "Chantiers HCE de préparation de terrain et terrassement dans le Jura : décaissement, nivellement, drainage, plateformes avant enrobé. Devis détaillé.",
  },
  "chantier-en-cours": {
    title: "Chantiers d'enrobé en cours — HCE, Cize (Jura)",
    description:
      "Le jour de la pose d'un enrobé à chaud par HCE dans le Jura et l'Ain : pose à la main à 150 °C, compactage, fumées, quand rouler sur l'enrobé neuf.",
  },
};

/**
 * Bloc « ce qu'il faut savoir » par dossier de réalisations, sur le patron des
 * pages service : question posée telle qu'on la pose à voix haute, réponse
 * autonome de 2-3 phrases en tête, chiffres et sources primaires ensuite.
 *
 * Pourquoi ici : au 22/09/2026 les quatre `/realisations/$slug` ne servaient
 * que 373 à 401 caractères de texte — un titre, une description d'une ligne et
 * du maillage. Ce sont les pages les plus maigres du site depuis que les six
 * services ont été traités, et `parking-voirie-pro` est la seule URL qui vise
 * la requête « réfection parking enrobé Jura ».
 *
 * Le même tableau alimente la section visible ET le JSON-LD FAQPage de la
 * page : aucun mismatch possible. Depuis le 12/10/2026 les quatre dossiers ont
 * leur entrée ; un slug sans entrée n'émettrait ni la section ni le FAQPage.
 */
const REAL_SAVOIR: Record<
  string,
  {
    heading: string;
    lead: string;
    /* Date de mise à jour : lue dans `src/lib/lastmod.ts`, la source unique
       que partagent la mention visible et le `<lastmod>` du sitemap. */
    updated: PageUpdate;
    qa: { q: string; a: string }[];
    sources: { label: string; url: string }[];
  }
> = {
  "cour-allee-privee": {
    heading:
      "Goudronner une cour ou une allée de maison : les questions qui se posent avant le devis",
    lead: "Une cour privée s'arrête rarement à la limite de la propriété : elle se raccorde à une route, traverse parfois un fossé, et dessert quelquefois plusieurs maisons. Ces trois points relèvent de textes précis, et ce sont eux qui décident du calendrier du chantier bien plus que la météo. Voici huit questions à trancher avant de signer, avec les textes applicables — les trois dernières portent sur les arbres qui bordent l'allée, sur la part de terrain que le plan local d'urbanisme peut interdire de goudronner, et sur les gaines à passer sous la cour avant l'enrobé.",
    updated: PAGE_UPDATED["/realisations/cour-allee-privee"],
    qa: [
      {
        q: "Faut-il une autorisation pour raccorder une allée privée à la route ?",
        a: "Oui, dès que les travaux touchent la route elle-même — bordure, accotement, trottoir, fossé — et non pas seulement quand on refait l'intérieur de la propriété. L'article L113-2 du code de la voirie routière, en vigueur depuis le 28 décembre 2007, pose la règle : « l'occupation du domaine public routier n'est autorisée que si elle a fait l'objet, soit d'une permission de voirie dans le cas où elle donne lieu à emprise, soit d'un permis de stationnement dans les autres cas. Ces autorisations sont délivrées à titre précaire et révocable. » Deux conséquences pratiques. D'abord, la demande se fait auprès du gestionnaire de la voie concernée : l'article L111-1 du même code définit le domaine public routier comme « l'ensemble des biens du domaine public de l'Etat, des départements et des communes affectés aux besoins de la circulation terrestre » — ce n'est donc pas toujours la mairie, et une entrée sur route départementale ne se traite pas au même guichet qu'une entrée sur voie communale. Ensuite, « précaire et révocable » n'est pas une formule de style : l'autorisation obtenue n'est pas un droit acquis sur la route. Le partage est simple à retenir : ce qui est chez vous est à vous, ce qui déborde sur la route se demande.",
      },
      {
        q: "Peut-on buser le fossé qui longe la route pour élargir son entrée ?",
        a: "Pas de sa propre initiative : un fossé de bord de route est une dépendance du domaine public routier, pas un morceau du terrain riverain. Le buser ou le combler crée une emprise, et relève donc de la permission de voirie de l'article L113-2. Le faire sans l'avoir demandée est une contravention de la cinquième classe au titre de l'article R*116-2 du code de la voirie routière, en vigueur depuis le 1er mars 1994, qui vise ceux qui « sans autorisation, auront empiété sur le domaine public routier ou accompli un acte portant ou de nature à porter atteinte à l'intégrité de ce domaine ou de ses dépendances » (1°) et ceux qui, « sans autorisation préalable, auront exécuté un travail sur le domaine public routier » (6°). L'amende encourue pour la cinquième classe est de 1 500 € au plus, portée à 3 000 € en cas de récidive lorsque le règlement le prévoit, selon l'article 131-13 du code pénal. C'est la raison pour laquelle un chantier d'accès commence par une question administrative et non par un coup de pelle : le délai d'instruction du gestionnaire de voirie doit être intégré au planning dès la visite, sinon c'est lui qui décale la pose.",
      },
      {
        q: "Une entreprise sonne à la porte et propose du goudronnage « avec l'enrobé qui reste » : que dit la loi ?",
        a: "Trois règles s'appliquent à tout contrat signé chez vous, et elles sont vérifiables sur-le-champ. Un : le professionnel ne peut rien encaisser tout de suite. L'article L221-10 du code de la consommation, en vigueur depuis le 1er juillet 2016, dispose que « le professionnel ne peut recevoir aucun paiement ou aucune contrepartie, sous quelque forme que ce soit, de la part du consommateur avant l'expiration d'un délai de sept jours à compter de la conclusion du contrat hors établissement ». Deux : vous disposez de quatorze jours pour vous rétracter sans avoir à vous justifier (article L221-18 du même code) — et si l'entreprise a omis de vous informer de ce droit, le délai est prolongé de douze mois. Trois : le contrat doit être écrit, daté, signé des deux parties et accompagné d'un formulaire de rétractation. La fiche officielle « Démarchage à domicile : règles à respecter » de service-public.gouv.fr rappelle que l'encaissement avant sept jours est puni de deux ans d'emprisonnement et de 150 000 € d'amende. Ces trois règles s'imposent à toute entreprise qui vient chez vous, HCE comprise : un devis détaillé remis pour être relu au calme, daté, et aucune somme encaissée le jour même. Une pression à signer et à payer immédiatement, au motif qu'il resterait de l'enrobé d'un chantier voisin, est incompatible avec ces textes.",
      },
      {
        q: "Qui paie le goudronnage d'un chemin d'accès partagé entre plusieurs maisons ?",
        a: "En l'absence de clause contraire, celui qui bénéficie du passage, pas celui dont le terrain le supporte. Le code civil est explicite en deux articles : « celui auquel est due une servitude a droit de faire tous les ouvrages nécessaires pour en user et pour la conserver » (article 697), et « ces ouvrages sont à ses frais, et non à ceux du propriétaire du fonds assujetti, à moins que le titre d'établissement de la servitude ne dise le contraire » (article 698). Autrement dit, empierrer ou enrober un chemin de desserte est un droit du bénéficiaire, à sa charge, sauf si l'acte qui a créé la servitude en décide autrement — d'où la première chose à faire : relire cet acte. Quand le terrain n'a aucune issue sur la voie publique, c'est l'article 682 qui joue : le propriétaire enclavé « est fondé à réclamer sur les fonds de ses voisins un passage suffisant pour assurer la desserte complète de ses fonds, à charge d'une indemnité proportionnée au dommage qu'il peut occasionner ». Côté chantier, cela a une conséquence très concrète : avant de chiffrer un accès partagé, il faut savoir qui commande, qui paie et sur quelle largeur le passage est établi, sinon le devis porte sur une surface que personne n'assume.",
      },
      {
        q: "L'eau d'une cour goudronnée peut-elle être renvoyée vers la route ?",
        a: "C'est la pente à éviter, et le motif est d'abord réglementaire. Le même article R*116-2 du code de la voirie routière punit d'une amende de cinquième classe ceux qui « auront laissé écouler ou auront répandu ou jeté sur les voies publiques des substances susceptibles de nuire à la salubrité et à la sécurité publiques ou d'incommoder le public » (4°). Une cour imperméabilisée qui déverse son ruissellement sur la chaussée relève de cette logique — et dans le Jura, le risque n'est pas théorique : ce qui s'écoule sur la route en novembre y gèle en décembre, à l'endroit précis où les véhicules freinent pour tourner. La règle de conception qui en découle est simple : une cour se pente vers un exutoire situé sur la propriété — caniveau, grille, noue, puits d'infiltration — et jamais vers la voie publique par défaut. C'est un point à arrêter au plan, avant le décaissement : une fois l'enrobé posé et compacté, une pente ne se corrige pas, elle se refait.",
      },
      {
        q: "Les racines d'un arbre peuvent-elles soulever une allée en enrobé, et que faire avant de goudronner ?",
        a: "Oui : une racine qui passe sous le revêtement grossit année après année et finit par le bomber puis le fissurer, souvent en ligne depuis l'arbre. Elle ne pousse pas l'enrobé à distance : elle le soulève là où elle est en contact avec lui, et plus ce contact est étendu, plus la poussée est forte. C'est la conclusion d'un essai comparatif publié en 2008 dans la revue Arboriculture & Urban Forestry (E. T. Smiley, vol. 34, n° 3, p. 179-183) : sur les trottoirs testés, la force verticale exercée sur le revêtement était directement liée à la surface de racine en contact avec sa face inférieure. Le même essai, conduit aux États-Unis sur un sol argilo-limoneux et des dalles en béton — à lire comme une indication, pas comme une règle pour le Jura —, a comparé plusieurs parades : une barrière verticale rigide de 45 cm de profondeur posée le long du bord a empêché les racines de passer, alors qu'un simple film polyéthylène de 0,15 mm, trop souple, a été franchi par le dessus dans trois cas sur cinq ; une couche de 10 cm de gravier ou un bloc de mousse isolante sous le revêtement ont aussi limité les dégâts. Côté voisinage, le code civil fixe deux règles utiles avant un chantier. Sauf règlement ou usage local, un arbre de plus de deux mètres de haut doit être planté à au moins deux mètres de la limite, et les autres plantations à au moins 50 cm (article 671). Et si les racines d'un arbre voisin avancent sous votre terrain, vous avez le droit de les couper vous-même à la limite séparative, droit qui ne se perd pas avec le temps (article 673), alors que pour les branches vous ne pouvez qu'obliger le voisin à les couper. En pratique, le moment d'agir est le décaissement : une racine se traite quand la cour est ouverte, pas une fois l'enrobé compacté par-dessus. Les arbres proches de l'emprise, chez vous comme chez le voisin, se signalent donc à la visite, pour être pris en compte dans le devis détaillé.",
      },
      {
        q: "Le plan local d'urbanisme peut-il limiter la surface goudronnée d'une cour ?",
        a: "Oui. Même quand aucune autorisation n'est à déposer, le règlement du plan local d'urbanisme (PLU) de la commune s'applique, et il peut réserver une part du terrain à des surfaces qui laissent passer l'eau. L'article L151-22 du code de l'urbanisme permet au règlement d'« imposer une part minimale de surfaces non imperméabilisées ou éco-aménageables, éventuellement pondérées en fonction de leur nature » ; selon l'article R151-43, cette part se calcule en proportion de l'unité foncière, c'est-à-dire de l'ensemble du terrain. La dispense d'autorisation n'est pas une dispense de règles : la fiche de justice.fr sur les terrasses de plain-pied, mise à jour le 20 novembre 2025, rappelle que « dans tous les cas, vous devez respecter les règles du PLU de votre commune », et qu'en secteur protégé (abords d'un monument historique, site patrimonial remarquable, site classé) une terrasse de plain-pied est soumise à déclaration préalable quelle que soit sa surface. Exemple concret dans le Jura : le règlement du PLU de Lons-le-Saunier, dans la version publiée par la ville (modification simplifiée n° 5 approuvée le 22 novembre 2021, relue le 4 décembre 2026), pose dans ses zones UB et UC que « toutes les surfaces doivent être perméables, sauf en cas d'incapacité technique ou pollution des sols à démontrer », recommande pour les espaces non végétalisés des « matériaux perméables type sable, graviers », et fixe une surface minimale d'espaces libres de 15 % de l'unité foncière en UB et de 30 % en UC, dont la moitié maintenue en pleine terre ; l'imperméabilisation n'y est admise sur les voiries d'accès que pour l'accessibilité des personnes à mobilité réduite, sur 1,40 m de large au plus. Toutes les communes n'ont pas de telles règles, et un règlement évolue : c'est celui de la zone où se trouve le terrain, consultable en mairie ou sur le Géoportail de l'urbanisme, qui fait foi. En pratique, avant de chiffrer un enrobé sur toute la surface d'une cour, ce règlement se lit à la visite ; s'il l'impose, on garde une bande de pleine terre ou une partie en matériau perméable, et le devis détaillé le dit noir sur blanc.",
      },
      {
        q: "Faut-il passer des gaines sous la cour avant de la goudronner, et à quelle profondeur ?",
        a: "Oui, dès qu'un câble devra un jour traverser la cour — portail motorisé, éclairage d'entrée, interphone, future borne de recharge. Au moment du décaissement, une gaine se pose dans une cour encore ouverte ; une fois l'enrobé compacté, il faut le scier, ouvrir une tranchée et reprendre le revêtement, avec un raccord qui restera visible. Pour la profondeur, la fiche technique « Conseils pose des câbles enterrés » du fabricant de câbles Prysmian (V4, janvier 2018), qui renvoie à l'article 529.5.2 de la norme NF C 15-100, indique qu'un câble se pose « au moins à 0,50 m » de la surface en terrain normal, profondeur « portée à 0,85 m à la traversée des voies accessibles aux voitures et sous les trottoirs », avec un grillage plastifié « à une hauteur minimale de 20 cm au-dessus du câble ». Une cour où l'on roule relève du second cas : c'est 0,85 m qu'il faut viser sous la partie carrossable, ce qui demande une tranchée propre à la gaine, à décider avant que la pelle n'arrive. Le diamètre du fourreau compte aussi : la fiche « Conseils pose des câbles sous fourreau » du même fabricant (V2, janvier 2018) demande un fourreau d'au moins 1,5 fois le diamètre du câble pour un seul câble et 2,5 fois pour trois câbles unipolaires, valeurs « au moins doublées » si le tracé n'est pas rectiligne : une gaine laissée vide « en attente », trop juste ou trop coudée, ne servira pas le jour venu. Le raccordement électrique reste l'affaire d'un électricien ; côté terrassement, ce qui se joue, c'est le tracé, la profondeur et l'emplacement des sorties, à repérer sur un plan ou par des photos avant le compactage. Ces passages se signalent donc à la visite, pour figurer dans le devis détaillé.",
      },
    ],
    sources: [
      {
        label:
          "Article L113-2 du code de la voirie routière — permission de voirie et permis de stationnement (Légifrance)",
        url: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000017924078",
      },
      {
        label:
          "Article R*116-2 du code de la voirie routière — contraventions de voirie (Légifrance)",
        url: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006398642",
      },
      {
        label:
          "Article L221-10 du code de la consommation — pas de paiement avant sept jours (Légifrance)",
        url: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000032226864",
      },
      {
        label: "Démarchage à domicile : règles à respecter (entreprendre.service-public.gouv.fr)",
        url: "https://entreprendre.service-public.gouv.fr/vosdroits/F23224",
      },
      {
        label: "Articles 697 et 698 du code civil — ouvrages et frais d'une servitude (Légifrance)",
        url: "https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006070721/LEGISCTA000006150128/",
      },
      {
        label:
          "E. T. Smiley, « Comparison of Methods to Reduce Sidewalk Damage from Tree Roots », Arboriculture & Urban Forestry 34(3), 2008, p. 179-183",
        url: "https://auf.isa-arbor.com/content/isa/34/3/179.full.pdf",
      },
      {
        label:
          "Les règles applicables aux arbres, arbustes et arbrisseaux — articles 671 et 673 du code civil (Institut national de la consommation)",
        url: "https://www.inc-conso.fr/content/les-regles-applicables-aux-arbres-aux-arbustes-et-aux-arbrisseaux",
      },
      {
        label:
          "Fiche « Pleine terre » — articles L151-22 et R151-43 du code de l'urbanisme (DRIEAT Île-de-France, septembre 2025)",
        url: "https://www.drieat.ile-de-france.developpement-durable.gouv.fr/IMG/pdf/fiche_plu_pleine_terre_vfinale.pdf",
      },
      {
        label: "Faut-il une autorisation d'urbanisme pour faire une terrasse ? (justice.fr, 20 novembre 2025)",
        url: "https://www.justice.fr/fiche/autorisation-urbanisme-faut-deposer-faire-terrasse",
      },
      {
        label:
          "Règlement du PLU de Lons-le-Saunier, modification simplifiée n° 5 — articles UB 13 et UC 13 (ville de Lons-le-Saunier)",
        url: "https://lonslesaunier.fr/wp-content/uploads/2024/07/4-Reglement-suite-approbation-modif-5.pdf",
      },
      {
        label:
          "Prysmian, fiche technique n° B « Conseils pose des câbles enterrés » (V4, janvier 2018) — profondeurs NF C 15-100 § 529.5.2",
        url: "https://fr.prysmian.com/sites/fr.prysmian.com/files/media/documents/FT_N-B_conseils_cables_enterres_Avril%202017_Janvier_2018.pdf",
      },
      {
        label:
          "Prysmian, fiche technique n° C « Conseils pose des câbles sous fourreau » (V2, janvier 2018) — diamètre du fourreau",
        url: "https://fr.prysmian.com/sites/fr.prysmian.com/files/media/documents/FT_N-C_conseil_posecablesousfoureau_Janvier_2018.pdf",
      },
    ],
  },
  "parking-voirie-pro": {
    heading: "Refaire un parking professionnel : ce qui se décide avant la première tonne d'enrobé",
    lead: "Un parking d'entreprise ne se traite pas comme une cour de maison : ce sont le trafic poids lourds, l'accessibilité des places et, depuis 2023, l'ombrage qui commandent le projet — pas la surface à couvrir. Voici neuf questions qui se posent avant un chantier de réfection, avec les textes qui s'appliquent — les deux dernières portent sur l'eau de pluie qui ruisselle sur l'enrobé et sur le marquage des places.",
    updated: PAGE_UPDATED["/realisations/parking-voirie-pro"],
    qa: [
      {
        q: "Faut-il refaire tout un parking, ou seulement la couche de surface ?",
        a: "Cela dépend de ce qui est abîmé, et la différence se voit à l'œil. Si le revêtement est fissuré, désenrobé ou terni mais que la surface reste plane, c'est la couche de roulement qui est en fin de vie et elle peut se renouveler seule. Si l'on voit des affaissements, des ornières profondes, des faïençages en mailles serrées ou des nids-de-poule qui reviennent toujours au même endroit, c'est le corps de chaussée qui travaille en dessous : un tapis neuf posé par-dessus reproduira le même défaut en une à deux saisons. Ce second cas relève d'un calcul de structure, pas d'un choix d'épaisseur au jugé : la norme française NF P98-086, homologuée le 17 mai 2019 et toujours en vigueur (réexamen systématique prévu au 17 mai 2029), « détaille la démarche de vérification des épaisseurs des couches » et couvre six familles de structures de chaussée — souple, bitumineuse, semi-rigide, mixte, inverse et en béton. Seule une visite sur place permet de trancher entre les deux : c'est l'objet du devis détaillé établi après visite.",
      },
      {
        q: "Que devient l'ancien enrobé raboté d'un parking, et peut-on en remettre dans l'enrobé neuf ?",
        a: "Il peut repartir en centrale d'enrobage, où il est concassé et criblé pour entrer dans la fabrication d'un enrobé neuf : on parle alors d'agrégats d'enrobés. La pratique est courante, mais à une condition qui se vérifie avant le rabotage et non après : que l'ancien revêtement ne contienne pas de goudron. Les volumes sont importants : lors d'une journée technique du Cerema tenue à Caen le 31 janvier 2023, le bilan présenté pour 2018 comptait 7,8 millions de tonnes d'agrégats d'enrobés recyclés pour 35 millions de tonnes d'enrobés produites en France, et la feuille de route de décarbonation de Routes de France (octobre 2023) chiffre à 22 % en 2022 la part des enrobés issus de la déconstruction réutilisée en centrale, avec un taux moyen d'agrégats visé de 50 % en 2050. Avant d'entrer dans un mélange, ces agrégats sont essayés et classés selon la norme NF EN 13108-8 (octobre 2016, en vigueur), qui exclut expressément les agrégats contaminés au-delà des seuils de danger : ceux-là relèvent des règles de santé et d'environnement de chaque pays. En France, le guide d'aide à la caractérisation des enrobés bitumineux fixe le repère à 50 mg/kg de HAP, la signature du goudron : au-delà, la réutilisation à chaud des croûtes d'enrobé est exclue. Le taux d'agrégats introduit n'est pas libre non plus : le guide Cerema-IDRRIM de juillet 2021 présenté à cette même journée vise la fabrication à chaud en centrale avec un taux inférieur à 40 %, et la formule dépend de la teneur en liant et de l'homogénéité des agrégats, des matériaux étrangers qu'ils contiennent, du trafic et du choix du maître d'ouvrage. Pour un parking à refaire, la conséquence est pratique : faire analyser l'ancien revêtement s'il peut dater d'avant les années 1990, et demander que le devis détaillé dise où partent les matériaux rabotés.",
      },
      {
        q: "Quelle épaisseur d'enrobé faut-il pour un parking qui reçoit des camions ?",
        a: "Il n'existe pas d'épaisseur standard : elle se déduit du trafic poids lourds attendu, de la portance du sol en place et de la durée de service visée : c'est exactement l'objet de la norme NF P98-086, dont le domaine d'application vise les chaussées neuves « ouvertes au trafic poids lourds ». Conséquence concrète pour un maître d'ouvrage : à surface égale, un parking de bureaux où ne circulent que des véhicules légers et une aire où manœuvrent des semi-remorques ne se dimensionnent pas de la même façon — c'est le nombre et le poids des poids lourds qui commande, pas le nombre de mètres carrés. À noter que cette norme exclut de son domaine les matériaux à l'émulsion et les matériaux modulaires : les pavés et les dalles d'une zone piétonne adjacente relèvent d'autres règles.",
      },
      {
        q: "Pourquoi un parking s'ornière-t-il là où les véhicules manœuvrent et stationnent ?",
        a: "Parce qu'à ces endroits la charge est lente, répétée et parfois complètement immobile, et que le bitume est un liant visqueux : plus la charge dure longtemps et plus il fait chaud, plus le matériau flue. Les ornières apparaissent donc en priorité dans les allées de manœuvre, devant les quais et sur les emplacements où stationnent les véhicules lourds — rarement au milieu des zones parcourues vite. Cette sensibilité se mesure en laboratoire avant même la pose : l'essai d'orniérage normalisé NF EN 12697-22+A1 (décembre 2023, en vigueur) fait passer une charge roulante à température constante sur une éprouvette et mesure la profondeur d'ornière obtenue. Il s'applique aux mélanges bitumineux dont la plus grande dimension granulaire est inférieure ou égale à 32 mm, et il peut être conduit aussi bien sur des éprouvettes fabriquées en laboratoire que sur des éprouvettes prélevées dans une chaussée existante — c'est donc aussi un outil d'expertise pour un parking déjà posé qui se déforme.",
      },
      {
        q: "Combien de places accessibles faut-il prévoir sur un parking, et de quelle taille ?",
        a: "Les places adaptées destinées à l'usage du public représentent au minimum 2 % du nombre total de places prévues pour le public, avec une largeur minimale de 3,30 m et une longueur minimale de 5 m. La place doit former un espace horizontal au dévers près, inférieur ou égal à 2 %, et se raccorder sans ressaut de plus de 2 cm au cheminement d'accès à l'entrée du bâtiment ou à l'ascenseur, ce cheminement restant horizontal au dévers près sur au moins 1,40 m depuis la place. Ces valeurs sont celles de l'article 3 de l'arrêté du 20 avril 2017, qui vise les établissements recevant du public lors de leur construction et les installations ouvertes au public lors de leur aménagement. Elles ont une conséquence directe sur le calepinage : une place adaptée est sensiblement plus large qu'une place courante, et son dévers maximal de 2 % doit se concilier avec la pente d'évacuation de l'eau — la pente minimale de 1,5 % qu'HCE applique vers les exutoires reste sous ce plafond, mais les deux contraintes se vérifient au plan, avant le terrassement, pas au moment de la pose.",
      },
      {
        q: "Faut-il ombrager un parking que l'on refait ?",
        a: "Oui, au-delà d'un seuil de surface, et c'est devenu l'un des premiers points à trancher. Les parcs de stationnement extérieurs de plus de 500 m² faisant l'objet d'une construction ou d'une rénovation lourde doivent comporter des dispositifs d'ombrage — arbres à canopée large ou ombrières — sur au moins 50 % de leur surface, au titre de l'article L111-19-1 du code de l'urbanisme ; pour la solution arborée, le ratio retenu est d'un arbre pour trois emplacements de stationnement. Les parcs déjà existants de plus de 1 500 m² sont concernés à partir de juillet 2026, échéance désormais passée. Des exemptions sont prévues, notamment en cas d'impossibilité technique, de contraintes de sécurité ou de contraintes patrimoniales. Ce volet ne relève pas de la pose d'enrobé elle-même, mais il change l'emprise, le calepinage et parfois les fondations du parking : il vaut mieux l'avoir tranché avant le décaissement qu'après la pose.",
      },
      {
        q: "Faut-il prévoir des bornes de recharge quand on refait le parking d'une entreprise ?",
        a: "Pas toujours des bornes, mais souvent des fourreaux — et c'est avant l'enrobé qu'ils se posent. Quand un bâtiment non résidentiel fait l'objet d'une rénovation importante, c'est-à-dire d'un montant d'au moins 25 % de la valeur du bâtiment hors foncier, et que les travaux touchent le parc de stationnement ou son installation électrique, un parc de plus de 10 places doit être pré-équipé sur au moins 20 % de ses places, dont 2 % dimensionnées pour les personnes à mobilité réduite, et au moins une place accessible doit être équipée d'un point de recharge (articles L113-12 et R113-6 du code de la construction et de l'habitation). Pré-équiper, c'est poser les conduits des câbles — dimensionnés pour un passage de section carrée d'au moins 100 mm de côté — ainsi que les dispositifs d'alimentation et de sécurité nécessaires pour installer les bornes plus tard. Indépendamment de tout chantier, les bâtiments non résidentiels existants dotés de plus de 20 places doivent compter, depuis le 1er janvier 2025, au moins un point de recharge sur une place accessible, puis un point par tranche de 20 places supplémentaires — soit quatre pour 95 places (article L113-13). Deux exclusions changent souvent la réponse : les bâtiments possédés et occupés par une petite ou moyenne entreprise sont exclus du pré-équipement, et celui-ci n'est pas exigé quand le coût des installations de recharge et de raccordement dépasse 7 % du coût total de la rénovation (article L113-14). Pour l'enrobé, la conséquence est pratique : une tranchée ouverte après coup dans un parking neuf pour passer des fourreaux laisse une reprise visible et un point faible. Le tracé se décide au plan, avec l'électricien, avant le décaissement.",
      },
      {
        q: "Un parking en enrobé doit-il avoir un séparateur d'hydrocarbures et un dossier « loi sur l'eau » ?",
        a: "Le dossier dépend de la surface, le séparateur dépend du risque — et ni l'un ni l'autre n'est automatique. Côté procédure, l'eau de pluie qui ruisselle sur un parking puis rejoint un cours d'eau, le sol ou le sous-sol relève de la rubrique 2.1.5.0 de la nomenclature de l'article R214-1 du code de l'environnement, qui vise les « rejets d'eaux pluviales dans les eaux douces superficielles ou sur le sol ou dans le sous-sol » : déclaration quand la surface totale du projet, « augmentée de la surface correspondant à la partie du bassin naturel dont les écoulements sont interceptés par le projet », est supérieure à 1 hectare, autorisation à partir de 20 hectares. Le seuil ne se lit donc pas sur la seule surface d'enrobé : un parking de 8 000 m² qui reçoit en plus l'eau d'un champ situé au-dessus peut le franchir. Les services de l'État précisent ensuite leurs attentes par département ; la doctrine publiée par la préfecture du Var sur cette rubrique, par exemple, demande une attention particulière au traitement des eaux au-delà de 30 places et précise que même un parking non revêtu, en simple couche de forme, entre dans le calcul. Côté traitement, le séparateur d'hydrocarbures n'est pas la réponse par défaut. Lors d'une journée technique du GRAIE (groupe de recherche Rhône-Alpes sur les infrastructures et l'eau) tenue à Annemasse le 8 décembre 2004, les mesures présentées montraient des eaux de ruissellement à moins de 5 mg/l d'hydrocarbures, le plus souvent moins de 1 mg/l sur le Grand Lyon, et une pollution « essentiellement particulaire, y compris pour les hydrocarbures qui sont majoritairement fixés aux particules » ; des séparateurs suivis à Vénissieux en 1995 affichaient des rendements de +14 % à -71 % sur le gazole. Les participants recommandaient de réserver le séparateur aux zones exposées à une pollution accidentelle — aire de distribution de carburant, de lavage, d'entretien de véhicules — et de traiter le reste par décantation, bandes végétalisées ou infiltration à travers un massif filtrant, qui retiennent les particules et ce qui y est fixé. Pour l'enrobé, la conséquence se joue au plan : la pente du parking doit conduire l'eau vers l'ouvrage retenu, et cet ouvrage se décide avant le décaissement, avec le bureau d'études ou la collectivité quand un dossier est nécessaire.",
      },
      {
        q: "Comment se tracent les places d'un parking en enrobé, et quand peut-on les marquer ?",
        a: "En blanc, en lignes continues de largeur « 2u », et sur un enrobé sec et pas trop froid. La référence française des marquages sur chaussée est la 7e partie de l'instruction interministérielle sur la signalisation routière (IISR, version consolidée au 4 avril 2025). Elle pose que « le blanc est la couleur utilisée pour les marquages sur chaussées » (article 113-1) et que, pour un stationnement en bataille ou en épi, « les limites sont matérialisées à l'aide des lignes de couleur blanches, continues de largeur 2u » (article 118-2). L'unité « u » dépend de la route : 7,5 cm sur les autoroutes et routes à chaussées séparées, 6 cm sur les routes importantes, 5 cm sur toutes les autres — soit des lignes de 10 cm sur la plupart des voies. Le jaune est réservé aux interdictions d'arrêt et de stationnement, et le bleu peut remplacer le blanc en zone bleue. La place adaptée a ses propres règles : l'arrêté du 20 avril 2017 (article 3) veut que « chaque place adaptée destinée au public » soit « repérée par un marquage au sol ainsi qu'une signalisation verticale » ; l'IISR fixe le pictogramme, peint en blanc, à 0,50 × 0,60 m ou 0,25 × 0,30 m sur la limite ou le long de la place, ou à 1 × 1,2 m au milieu de la place. Côté chantier, deux contraintes comptent dans le Jura. Les produits de marquage ont une plage d'application : la fiche d'un enduit à froid de marquage diffusée par Vinci Construction demande un support entre 5 °C et 40 °C et une humidité relative inférieure à 80 % — un parking posé en fin d'automne peut donc devoir attendre un jour sec et doux pour être tracé. Et la même fiche prévoit, « sur support neuf », un voile de peinture préalable « afin de bloquer les remontées grasses » du liant d'un enrobé frais. Le calepinage, lui, se fixe au plan avant la pose, en même temps que les places adaptées, les pentes et les fourreaux : que le traçage soit fait par l'entreprise d'enrobé ou par un spécialiste de la signalisation, demandez que le devis détaillé dise qui le fait, avec quel produit et à quel moment.",
      },
    ],
    sources: [
      {
        label: "NF P98-086 — dimensionnement structurel des chaussées neuves (AFNOR Norm'Info)",
        url: "https://norminfo.afnor.org/norme/nf-p98-086/dimensionnement-structurel-des-chaussees-routieres-application-aux-chaussees-neuves/121315",
      },
      {
        label:
          "Cerema / CTT Caen — « Techniques routières innovantes et durables », journée technique du 31 janvier 2023 (bilan 2018 des agrégats d'enrobés, guide Cerema-IDRRIM de juillet 2021)",
        url: "https://www.cerema.fr/system/files/documents/2023/02/ppt_ctt_31-01-2023.pdf",
      },
      {
        label:
          "Routes de France — feuille de route de l'industrie routière pour la décarbonation, octobre 2023 (copie FNTP Auvergne-Rhône-Alpes)",
        url: "https://frtpaura.fntp.fr/wp-content/uploads/sites/2/2024/06/231106_feuille_decarbonation_routesfrance_ir_octobre_2023_interactif.pdf",
      },
      {
        label: "NF EN 13108-8 (octobre 2016) — mélanges bitumineux, partie 8 : agrégats d'enrobés (AFNOR)",
        url: "https://www.boutique.afnor.org/en-gb/standard/nf-en-131088/bituminous-mixtures-material-specifications-part-8-reclaimed-asphalt/fa179879/57968",
      },
      {
        label: "NF EN 12697-22+A1 — essai d'orniérage des mélanges bitumineux (AFNOR)",
        url: "https://www.boutique.afnor.org/en-gb/standard/nf-en-1269722-a1/bituminous-mixtures-test-methods-part-22-wheel-tracking/fa208593/366516",
      },
      {
        label: "Arrêté du 20 avril 2017, article 3 — places de stationnement adaptées (Légifrance)",
        url: "https://www.legifrance.gouv.fr/jorf/article_jo/JORFARTI000034485468",
      },
      {
        label:
          "Ombrage des parcs de stationnement extérieurs (entreprendre.service-public.gouv.fr)",
        url: "https://entreprendre.service-public.gouv.fr/vosdroits/F38106",
      },
      {
        label:
          "Bornes de recharge obligatoires dans les parkings (entreprendre.service-public.gouv.fr, vérifié le 12 juin 2026)",
        url: "https://entreprendre.service-public.gouv.fr/vosdroits/F38491",
      },
      {
        label:
          "Doctrine de la rubrique 2.1.5.0 « rejets d'eaux pluviales » (préfecture du Var, DDTM, service eau et biodiversité)",
        url: "https://www.var.gouv.fr/index.php/contenu/telechargement/28955/195280/file/20220429_doctrine_2150_vdiffusion.odt-1.pdf",
      },
      {
        label:
          "GRAIE — « Les hydrocarbures dans les eaux pluviales : solutions de traitement et perspectives », rendez-vous du 8 décembre 2004, Annemasse",
        url: "https://www.graie.org/graie/graiedoc/doc_telech/actesyntheses/RDV/RDV11hydrocarburessupports.pdf",
      },
      {
        label:
          "IISR, 7e partie « Marques sur chaussées », version consolidée au 4 avril 2025 (Cerema, équipements de la route)",
        url: "https://equipementsdelaroute.cerema.fr/IMG/pdf/iisr_7epartie_vc_20250404.pdf",
      },
      {
        label:
          "Arrêté du 20 avril 2017 relatif à l'accessibilité des ERP et IOP, texte intégral (préfecture de la Drôme)",
        url: "https://www.drome.gouv.fr/contenu/telechargement/10291/82403/file/arrete_du_20_avril_2017_relatif_a_l_accessibilite_aux_personnes_handicapees_des_erp_lors_de_leur_construction_et_des_iop.pdf",
      },
      {
        label: "Fiche d'application d'un enduit à froid de marquage routier (Vinci Construction)",
        url: "https://vinci-construction.com/wp-content/uploads/2024/12/fiche-application-ea.pdf",
      },
    ],
  },
  "preparation-terrassement": {
    heading: "Terrassement : les questions qu'on se pose devant un terrain décaissé",
    lead: "Un terrassement se juge mal en photo : ce qui décide de la tenue d'une cour ou d'un parking est ce qui se passe sous la surface, et se vérifie avec des essais normalisés. Trois choses se tranchent avant le premier godet — l'autorisation d'urbanisme, la nature du sol en place et le sort des terres sorties — et une quatrième, la saison, décide du planning dans le Jura. Voici sept questions avec les textes et les normes applicables — la dernière porte sur ce qu'on fait quand la pelle tombe sur un trou, ce qui n'a rien d'exceptionnel sur un sol calcaire comme celui du Jura.",
    updated: PAGE_UPDATED["/realisations/preparation-terrassement"],
    qa: [
      {
        q: "Faut-il une autorisation d'urbanisme pour terrasser un terrain ?",
        a: "Cela dépend de deux chiffres, et de deux seulement : la hauteur ou la profondeur du mouvement de terre, et la surface qu'il couvre. Le code de l'urbanisme soumet à déclaration préalable, « à moins qu'ils ne soient nécessaires à l'exécution d'un permis de construire, les affouillements et exhaussements du sol dont la hauteur, s'il s'agit d'un exhaussement, ou la profondeur dans le cas d'un affouillement, excède deux mètres et qui portent sur une superficie supérieure ou égale à cent mètres carrés » (article R*421-23 f, en vigueur depuis le 1er janvier 2016). Au-delà, le régime change : le même mouvement de terre de plus de deux mètres portant sur deux hectares ou plus relève du permis d'aménager (article R*421-19 k, dans sa version en vigueur depuis le 29 juillet 2026). Deux précisions qui évitent les mauvaises surprises. D'abord les deux conditions sont cumulatives : un décaissement de 2,50 m sur 40 m² n'atteint pas le seuil, un décaissement de 1,50 m sur 600 m² non plus. Ensuite « excède deux mètres » se lit au point le plus profond, pas en moyenne sur le chantier — un terrain en pente rattrapé par un déblai-remblai peut franchir le seuil sur une bande étroite sans que la moyenne le laisse deviner. En cas de doute, la question se pose au service urbanisme de la commune avant de commander la pelle, pas après.",
      },
      {
        q: "Comment sait-on si le sol d'un terrain peut porter une cour ou un parking ?",
        a: "On le sait en classant le matériau, et cette classification est normalisée : elle ne relève pas de l'appréciation à la pelle. La référence européenne est la NF EN 16907-2, « Terrassement — Partie 2 : classification des matériaux », publiée le 7 septembre 2019, qui établit « un référentiel commun pour la description et la classification des matériaux à l'usage de toutes les parties impliquées dans la conception, la planification et la réalisation des travaux de terrassements ». Elle est complétée en France par la NF P11-300, « Terrassements — Classification complémentaire des matériaux de terrassement », publiée le 22 janvier 2025 — c'est la filiation de ce que le métier appelle encore la « classification GTR ». Ce qu'il faut en retenir sur un chantier : un sol se décrit par sa granulométrie, par son argilosité et par son état hydrique, et c'est ce troisième paramètre qui surprend les maîtres d'ouvrage. Un même limon est réutilisable en remblai s'il est sec et inutilisable s'il est détrempé ; ce n'est pas la nature du sol qui a changé, c'est son état le jour où on le manipule. D'où une conséquence pratique constante : un devis de terrassement se fait après visite du terrain, et une averse prolongée peut déplacer un chantier de quelques jours sans que rien n'ait été mal prévu.",
      },
      {
        q: "Comment vérifie-t-on qu'une plateforme est réellement bien compactée ?",
        a: "Par un essai, pas à l'œil ni au bruit du rouleau. La méthode française de référence pour le contrôle de compactage est la NF P94-105, « Sols : reconnaissance et essais — Contrôle de la qualité du compactage — Méthode au pénétromètre dynamique à énergie variable — Principe et méthode d'étalonnage du pénétromètre — Exploitation des résultats — Interprétation », dont la version en vigueur a été publiée le 15 octobre 2025 et remplace celle d'avril 2012. Le principe : on enfonce une pointe dans le remblai déjà compacté et on mesure la résistance rencontrée en fonction de la profondeur, ce qui permet de voir le compactage couche par couche, y compris là où l'œil ne voit qu'une surface plane. Son domaine couvre les remblais courants, y compris les ouvrages à fonction routière, ferroviaire ou hydraulique, ainsi que les remblais de fouilles et de tranchées — c'est-à-dire exactement les cas d'une cour, d'un parking ou d'une tranchée de réseau rebouchée. L'intérêt pour un particulier est simple à formuler : une tranchée mal recompactée se voit rarement le jour de la réception, et toujours deux hivers plus tard, sous la forme d'un affaissement en ligne droite au-dessus du réseau.",
      },
      {
        q: "À quelle période de l'année vaut-il mieux terrasser dans le Jura ?",
        a: "Entre le printemps et la fin de l'été, et le climat local l'explique chiffres en main. À la station Météo-France de Champagnole (indicatif 39097003, altitude 537 m), la plus proche de Cize, les normales 1991-2020 donnent 1 573,2 mm de précipitations par an, réparties sur 143,6 jours de pluie d'au moins 1 mm — soit près de deux jours sur cinq. Surtout, la répartition n'est pas plate : décembre (167,9 mm) et novembre (158,6 mm) sont les deux mois les plus arrosés de l'année, devant octobre (145,2 mm), tandis qu'avril (113,2 mm), juillet (116,8 mm) et février (116,4 mm) sont les plus secs. Or l'eau ne gêne pas seulement le confort de travail : elle change l'état hydrique du sol, donc sa classe au sens de la NF EN 16907-2, donc ce qu'on a le droit d'en faire. Un limon réutilisable en septembre part à l'évacuation en novembre. À cela s'ajoute la contrainte de la pose d'enrobé qui suit : HCE pose à la main à 150 °C, et un support saturé d'eau n'est pas un support sur lequel on termine un chantier. Concrètement, un projet décidé en automne se planifie souvent pour le printemps suivant — ce n'est pas un délai commercial, c'est le sol qui l'impose.",
      },
      {
        q: "Peut-on réutiliser la terre sortie du chantier au lieu de la faire évacuer ?",
        a: "Pas librement : des terres excavées sont juridiquement des déchets, et elles ne cessent de l'être qu'à des conditions précises. L'arrêté du 4 juin 2021 fixe les critères de sortie du statut de déchet pour les terres excavées et sédiments préparés en vue d'une utilisation en génie civil ou en aménagement, et son article 2 pose cinq conditions cumulatives : conformité des terres entrantes puis des terres préparées aux critères de son annexe I, existence d'un contrat de cession avec l'aménageur, application d'un système de gestion de la qualité, et respect des exigences de ses articles 3 à 6. Le contrat de cession n'est pas une formalité vague : il mentionne la localisation géographique d'origine, la période d'excavation, le volume, le site receveur, l'engagement sur l'usage prévu et les opérations de préparation effectuées. Un point mérite d'être connu des maîtres d'ouvrage, parce qu'il est contre-intuitif : l'arrêté interdit les opérations de mélange ayant pour objectif d'atteindre les critères de qualité. On ne dilue pas un lot médiocre dans un lot propre pour le faire passer. C'est aussi pour cela qu'un terrassement sérieux raisonne par lot homogène, issu d'une même zone d'excavation, et sait dire d'où vient chaque volume.",
      },
      {
        q: "Le fond du terrassement est argileux et détrempé : que fait-on avant de remblayer ?",
        a: "On ne remblaie pas dessus en l'état : un fond de forme argileux gorgé d'eau ne se compacte pas, il se déforme sous l'engin, et ce défaut remonte plus tard sous la cour en ornières ou en affaissements. Trois issues existent, et c'est l'état du sol, pas une habitude d'entreprise, qui fait choisir. La première est d'attendre qu'il s'égoutte : par temps sec, le guide technique des terrassements (GTR, SETRA/LCPC, 2000) admet qu'on aère le sol et qu'on le travaille en couches minces — mais dans le Jura, novembre et décembre sont les mois les plus arrosés de l'année (voir la question sur la saison ci-dessus), et attendre peut vouloir dire attendre le printemps. La deuxième est de retirer la couche molle et de la remplacer par un matériau granulaire sain, souvent sur un géotextile qui empêche l'argile de remonter dans les cailloux ; les terres sorties suivent alors les règles de la question précédente. La troisième est de traiter le sol en place à la chaux. La chaux vive réagit avec l'eau du sol en dégageant de la chaleur, ce qui en abaisse la teneur en eau, et elle fait floculer les argiles : le sol collant devient manipulable et sa portance immédiate (IPI) augmente. C'est le guide de la Fédération régionale des travaux publics de Normandie (septembre 2019) qui résume ces effets, en renvoyant au guide de référence, le GTS (« Traitement des sols à la chaux et/ou aux liants hydrauliques », SETRA/LCPC, janvier 2000). Ce traitement a trois limites qu'un client peut vérifier lui-même : il suppose un essai préalable d'aptitude du sol au traitement (norme NF P94-100), il est perturbé par certaines impuretés du sol — matière organique, sulfates, sulfures, phosphates —, que l'on contrôle avant de traiter (guide technique national du Cerema, mai 2018), et les sols traités ne se mettent pas en œuvre en dessous de 5 °C — ce qui, en hiver jurassien, le rend souvent impossible. Le bon réflexe est donc le même que pour le reste du terrassement : demander que le devis détaillé dise ce qui est prévu si le fond de forme se révèle mouillé, plutôt que de le découvrir le jour du décaissement.",
      },
      {
        q: "On tombe sur un trou ou une cavité en terrassant : que faut-il faire ?",
        a: "Arrêter de creuser à cet endroit, ne pas reboucher le trou avec les terres du chantier, et prévenir le maire de la commune : c'est une obligation légale, pas une politesse. L'article L563-6 du code de l'environnement prévoit que toute personne qui a connaissance de l'existence d'une cavité souterraine dont l'effondrement est susceptible de porter atteinte aux personnes ou aux biens, ou d'un indice susceptible de révéler cette existence, « en informe le maire » ; le maire communique ensuite sans délai l'information au préfet et au président du conseil départemental. Dans le Jura, le cas n'a rien de théorique. Les cavités naturelles naissent surtout de la dissolution des roches calcaires, et la publication « Chiffres clés des risques naturels » du ministère de la Transition écologique (édition 2023) cite le Jura parmi les zones calcaires concernées, sur 173 800 cavités souterraines recensées en France. L'inventaire consultable sur Géorisques, relevé le 30 novembre 2026, compte 5 cavités naturelles sur la commune de Cize, 4 cavités sur celle de Champagnole (dont 2 carrières) et 134 dans un rayon de 10 km autour de l'adresse d'HCE, 40 avenue Etienne Lamy — et cet inventaire ne recense que ce qui a été repéré. Ce qui doit alerter pendant un décaissement : un vide qui s'ouvre sous le godet, une poche de terre meuble ou d'argile qui descend sans fond apparent, ou en surface une légère dépression. L'INERIS (fiche NaTech n° 9, juin 2026) décrit l'effondrement localisé, ou fontis, comme « l'apparition soudaine d'un cratère d'effondrement », dont le diamètre va de moins d'un mètre à plus de dix, parfois précédé d'une légère dépression en surface. Remblayer un tel trou pour tenir le planning revient à poser une cour ou un parking sur un vide qui peut continuer d'évoluer. La bonne suite est de baliser la zone, d'en tenir les engins et les personnes à l'écart, d'informer le maire, puis de faire examiner la cavité avant de décider comment la traiter.",
      },
    ],
    sources: [
      {
        label:
          "Article R*421-23 du code de l'urbanisme — affouillements et exhaussements soumis à déclaration préalable (Légifrance)",
        url: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000031764703",
      },
      {
        label:
          "Article R*421-19 du code de l'urbanisme — affouillements et exhaussements soumis à permis d'aménager (Légifrance)",
        url: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000033498273",
      },
      {
        label: "NF EN 16907-2 — terrassement, classification des matériaux (AFNOR Norm'Info)",
        url: "https://norminfo.afnor.org/norme/nf-p11-300/execution-des-terrassements-classification-des-materiaux-utilisables-dans-la-construction-des-remblais-et-des-couches-de/91521",
      },
      {
        label:
          "NF P94-105 — contrôle de la qualité du compactage au pénétromètre dynamique (AFNOR Norm'Info)",
        url: "https://norminfo.afnor.org/norme/nf-p94-105/sols-reconnaissance-et-essais-controle-de-la-qualite-du-compactage-methode-au-penetrometre-dynamique-a-energie-variable/80751",
      },
      {
        label:
          "Fiche climatologique de la station de Champagnole (39097003), normales 1991-2020 — Météo-France",
        url: "https://object.files.data.gouv.fr/meteofrance/data/synchro_ftp/REF_STATION/FICHECLIM_39097003.pdf",
      },
      {
        label:
          "Arrêté du 4 juin 2021 — sortie du statut de déchet des terres excavées et sédiments (Légifrance)",
        url: "https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000043704475",
      },
      {
        label:
          "Matériaux alternatifs en infrastructures — sols limoneux et craies, manuel 1 (FRTP Normandie, septembre 2019) : traitement à la chaux, effets et limites",
        url: "https://frtpnormandie.fntp.fr/wp-content/uploads/sites/5/2024/07/guides_materiaux_1_sols_et_craies.pdf",
      },
      {
        label:
          "Valorisation des matériaux par traitement à la chaux sur les installations de recyclage — guide technique national (Cerema pour le SR BTP, mai 2018) : essai d'aptitude NF P94-100, impuretés qui perturbent le traitement",
        url: "https://www.bretagne.developpement-durable.gouv.fr/IMG/pdf/guide-de-valorisation-des-terres-chaulees-cerema_2018.pdf",
      },
      {
        label:
          "Article L563-6 du code de l'environnement — obligation d'informer le maire d'une cavité souterraine (Légifrance)",
        url: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006834484",
      },
      {
        label:
          "Chiffres clés des risques naturels, édition 2023 — cavités souterraines (ministère de la Transition écologique, SDES)",
        url: "https://www.statistiques.developpement-durable.gouv.fr/edition-numerique/chiffres-cles-risques-naturels/20-cavites-souterraines",
      },
      {
        label:
          "Géorisques — inventaire des cavités souterraines de la commune de Cize (39153), relevé le 30 novembre 2026",
        url: "https://georisques.gouv.fr/api/v1/cavites?code_insee=39153",
      },
      {
        label:
          "INERIS — fiche NaTech n° 9, « Le risque mouvement de terrain (effondrement de cavités) », juin 2026",
        url: "https://www.ineris.fr/sites/default/files/contribution/Documents/2026_Fiche_Natech_n9_Mouvement%20de%20terrain%20cavit%C3%A9s_v10juillet2026_0.pdf",
      },
    ],
  },
  /* Ajouté le 12/10/2026. Page de galerie : aucune information sur un chantier
     précis (lieu, surface, date, client) — uniquement ce que vit un client le
     jour de la pose, avec des sources publiques. */
  "chantier-en-cours": {
    heading:
      "Le jour de la pose d'enrobé : les questions qu'on se pose quand l'équipe est devant chez soi",
    lead: "Ce dossier est consacré à HCE au travail, pendant la pose. C'est le moment où un client découvre un chantier qu'il n'avait vu que sur un devis : une équipe qui ne s'arrête pas, une odeur de bitume, une cour qu'on ne peut pas utiliser tout de suite, puis, une fois la cour finie, une ligne visible entre deux bandes. Voici huit questions qui reviennent ce jour-là, avec les sources publiques qui y répondent.",
    updated: PAGE_UPDATED["/realisations/chantier-en-cours"],
    qa: [
      {
        q: "Pourquoi l'équipe ne s'arrête-t-elle pas une fois la pose d'enrobé commencée ?",
        a: "Parce qu'un enrobé à chaud ne se travaille que pendant une fenêtre de température courte, et qu'elle se referme pendant la pose. HCE le pose à la main à 150 °C, et il doit être réglé puis compacté avant d'avoir trop refroidi : une bande commencée se finit d'un trait. Le Guide technique sur la mise en place des enrobés bitumineux du ministère des Transports du Québec (édition 2009) donne les ordres de grandeur : « le compactage ne peut être mené à bien lorsque la température du mélange est inférieure à 85 °C », la plage propice se situant entre 85 °C et 150 °C en surface, et une période de compactage inférieure à dix minutes est jugée insuffisante pour atteindre la compacité visée. Ces valeurs dépendent de la classe de bitume et de la météo du jour — le vent et le froid raccourcissent la fenêtre — mais elles expliquent ce qu'on observe depuis la fenêtre : les camions qui se suivent, le rouleau qui passe juste derrière la pose, et une équipe qui ne fait pas de pause au milieu d'une bande. Une interruption ne se rattrape pas : un enrobé compacté trop froid reste poreux, et c'est par là que l'eau puis le gel l'attaquent.",
      },
      {
        q: "Quel est ce liquide noir répandu au sol juste avant l'enrobé ?",
        a: "Le plus souvent, une couche d'accrochage : une émulsion de bitume — du bitume dispersé dans de l'eau — pulvérisée en film mince sur le support pour que l'enrobé neuf y colle. Elle ne sert pas à « goudronner » mais à coller : sans elle, la couche posée peut glisser sur celle du dessous au lieu de travailler avec elle. Le bulletin technique du ministère des Transports du Québec consacré aux émulsions bitumineuses (vol. 7, n° 12, décembre 2002) résume son rôle en une ligne — « coller ensemble deux couches d'enrobé » — et cite un taux de pose de l'ordre de 0,25 kg/m² de bitume résiduel, appliqué « sur une surface propre et sèche », en précisant que « les conditions météorologiques et l'état de la surface conditionnent la réussite de l'accrochage ». Le même bulletin range le pelage et le décollement par plaque parmi les conséquences possibles d'une mauvaise liaison entre couches. Au colloque Bitume Québec de novembre 2008 sur la mise en œuvre des enrobés, la présentation « Le collage des couches » recommande de prévoir un délai entre la couche d'accrochage et l'enrobé, et rappelle qu'un défaut de collage réduit « la tenue à la fatigue de la couche de roulement ». Ce que cela change pour vous le jour de la pose : on ne marche pas et on ne roule pas sur ce film, qui colle aux semelles et aux pneus, et le court temps d'attente entre la pulvérisation et l'arrivée de l'enrobé est normal. Qu'une couche d'accrochage soit nécessaire ou non dépend du support sur lequel on pose : c'est un point à faire préciser sur le devis détaillé.",
      },
      {
        q: "Les fumées d'un chantier d'enrobé sont-elles dangereuses ?",
        a: "Elles sont irritantes, et c'est pour les ouvriers, exposés tous les jours, que le risque est étudié et encadré. En 2011, le Centre international de recherche sur le cancer (CIRC) a classé les expositions professionnelles aux bitumes et à leurs émissions lors de la pose de routes dans le groupe 2B, « peut-être cancérogène pour l'homme » — un classement qui porte sur l'exposition au travail, répétée sur des années, et non sur le passage d'un chantier devant une maison. L'INRS, l'institut de prévention des risques professionnels, rappelle que « plusieurs études ont montré le caractère irritant de ces fumées pour les voies respiratoires » et que « plus la température est élevée, plus la quantité de fumées émises est importante » : la première mesure qu'il recommande est de respecter les consignes de température des enrobés. C'est une raison de plus de ne pas surchauffer le matériau au-delà de sa température de pose. Pour les occupants et les voisins, les précautions de bon sens suffisent : fermer les fenêtres côté chantier le temps de la pose, et tenir enfants et animaux à l'écart des engins et de l'enrobé encore chaud, qui brûle.",
      },
      {
        q: "Que faut-il prévoir chez soi avant le jour de la pose ?",
        a: "Libérer la surface à enrober et l'accès des camions, et organiser l'usage de la cour pour les heures qui suivent. Concrètement : sortir les véhicules de l'emprise et les garer là où ils pourront repartir sans traverser l'enrobé neuf ; dégager l'entrée pour que les camions de livraison et le rouleau passent sans manœuvre hasardeuse ; prévenir les voisins quand l'accès est partagé, puisque le passage sera fermé pendant la pose — et, s'il s'agit d'un chemin grevé d'une servitude, savoir qui l'a commandé et qui le paie (voir le dossier « Cour et allée privée »). Les points propres à votre terrain — hauteur sous un portail, branche basse, regard à rehausser, seuil de garage à raccorder — se repèrent à la visite qui précède le devis, pas le matin de la pose : c'est à ce moment qu'ils se chiffrent et s'intègrent au planning.",
      },
      {
        q: "Que se passe-t-il s'il se met à pleuvoir le jour de la pose de l'enrobé ?",
        a: "Une averse courte suspend la pose, une pluie continue l'arrête : un enrobé à chaud ne se pose ni sous la pluie, ni sur un support détrempé, et un report décidé ce matin-là est une précaution normale, pas un contretemps. Le cahier des clauses techniques des voiries du département des Yvelines (livre 6, janvier 2012, art. 6-2-B.4) l'écrit sans détour : une « pluie violente mais de courte durée » entraîne un « arrêt momentané », une « pluie continue » un « arrêt total », et la pose s'arrête aussi sur un « support mouillé ne permettant pas la bonne mise en œuvre de la couche d'accrochage », sous 5 °C de température ambiante, ou par un vent de plus de 30 km/h quand il fait moins de 10 °C. Le Guide technique sur la mise en place des enrobés bitumineux du ministère des Transports du Québec (édition 2009) demande de son côté une surface « propre et non détrempée », et juge que le risque est le plus faible quand on travaille « par temps sec lorsque la température ambiante est supérieure à 10 °C ». La raison rejoint les deux premières questions de cette page : l'eau empêche la couche d'accrochage de coller, et elle refroidit l'enrobé, ce qui raccourcit encore la fenêtre de compactage. L'enrobé déjà fabriqué ne peut pas non plus attendre que l'averse passe aussi longtemps qu'on veut : le même cahier des Yvelines (art. 6-2-A.5) limite son séjour dans les camions bâchés, transport et attente compris, à moins de 2 heures, ou 4 heures en bennes isolées. Ce que cela change pour vous : une date de pose reste dépendante de la météo du jour, et un report par temps de pluie protège la tenue de votre cour ; une équipe qui tiendrait à poser sous une pluie battante mérite au contraire qu'on lui pose la question.",
      },
      {
        q: "Quand peut-on marcher et rouler sur une cour en enrobé neuve ?",
        a: "Pas tant qu'elle est chaude : un enrobé reste plus mou tant qu'il n'est pas revenu à la température ambiante, et le délai dépend de l'épaisseur posée et de la météo du jour — demandez-le à l'équipe en fin de chantier plutôt que de vous fier à un chiffre général. La raison est physique : le bitume qui lie les granulats est un matériau thermoplastique, qui ramollit quand il chauffe et durcit en refroidissant. D'où les marques typiques d'une surface sollicitée trop tôt ou par forte chaleur : roues braquées à l'arrêt, béquille de moto, pied de remorque ou de chaise, qui poinçonnent ou arrachent la surface au lieu de simplement s'y poser. Les premières semaines, et plus encore lors des journées chaudes de l'été, on évite donc de tourner le volant véhicule arrêté et on pose une planche sous tout appui étroit et lourd. Ces marques d'usage ne sont pas un défaut de pose. Un vrai désordre apparu après la réception relève, pendant un an, de la garantie de parfait achèvement de l'article 1792-6 du code civil, détaillée sur la page « Réalisations ».",
      },
      {
        q: "Pourquoi voit-on une ligne entre deux bandes d'enrobé, et est-ce un défaut ?",
        a: "Non, pas en soi : cette ligne est un joint, l'endroit où une bande d'enrobé frais rejoint une bande déjà posée, et une cour plus large qu'une bande de pose en compte forcément. Ce qui distingue un bon joint d'un mauvais n'est pas qu'on le voie, mais qu'il soit fermé, à niveau et aussi bien compacté que le reste. C'est un point de vigilance connu des chaussées, parce qu'il est naturellement plus faible : une présentation de Pierre Langlois, ingénieur au Laboratoire des chaussées, sur la confection des joints longitudinaux et transversaux (archive de Bitume Québec), chiffre la compacité d'un joint « de l'ordre de 4 à 10 % plus faible que le revêtement adjacent », et range parmi ses conséquences les dommages causés par l'eau et les fissures longitudinales. Les remèdes qu'elle décrit sont des gestes de pose : faire chevaucher les bandes de 25 à 50 mm, appliquer du liant d'accrochage sur le joint, compacter d'abord sur la bande chaude à 150 mm du joint puis repasser en chevauchant le joint de 150 mm, avec pour objectif une compacité à 1 à 2 % au plus de celle du revêtement voisin. Le bulletin technique du ministère des Transports du Québec consacré aux joints transversaux (vol. 7, n° 8, août 2002) ajoute qu'un joint transversal se forme dès un arrêt « d'une quinzaine de minutes ou plus » et qu'à la reprise « on épand du liant d'accrochage » avant de poser à nouveau — une raison de plus pour laquelle l'équipe évite de s'interrompre au milieu d'une bande. Ces documents visent les routes posées au finisseur ; sur une cour posée à la main, à 150 °C chez HCE, le principe est le même : moins il y a de reprises, mieux c'est, et celles qui restent se soignent. Ce qu'il faut regarder à la fin du chantier : un joint qui s'ouvre, une petite marche entre deux bandes, ou une ligne où l'eau stagne méritent d'être signalés au moment de la réception plutôt que découverts au premier hiver.",
      },
      {
        q: "Comment vérifier que l'épaisseur d'enrobé prévue au devis a bien été posée ?",
        a: "En rapprochant le poids d'enrobé livré de la surface couverte : chaque camion est pesé au départ de la centrale, son bon de livraison indique le tonnage, et ce tonnage divisé par la surface donne une quantité moyenne au mètre carré, donc une épaisseur moyenne. Le Guide technique sur la mise en place des enrobés bitumineux du ministère des Transports du Québec (édition 2009) pose la règle : « chaque camion doit être pesé lorsqu'il part de la centrale », et le bon de livraison mentionne le type d'enrobé, le tonnage, le numéro du camion et l'heure de la pesée. En France, le cahier des clauses techniques des voiries du département des Yvelines (livre 6, janvier 2012) contrôle l'épaisseur de la même façon, « par quantité moyenne par unité de surface ou par mesure directe », et demande sur chaque bon la masse du camion en charge, la masse à vide et la masse d'enrobé livrée. Pour passer du poids à l'épaisseur, il faut la masse volumique de l'enrobé compacté : de l'ordre de 2,3 à 2,4 tonnes par mètre cube — le bulletin technique du même ministère sur l'enrobé à matrice de pierre (vol. 9, n° 1, janvier 2004) relève des densités brutes de 2,32 à 2,40 sur ses chantiers d'essai. Cela fait environ 23 à 24 kg par mètre carré et par centimètre d'épaisseur : une couche de 5 cm représente de l'ordre de 115 à 120 kg/m², soit 11,5 à 12 tonnes pour une cour de 100 m². Ce calcul donne une moyenne et non l'épaisseur en chaque point — seule une mesure directe, par exemple un carottage, la donne — et il suppose une surface mesurée juste. Mais un écart franc se voit tout de suite : 3 cm posés au lieu de 5, c'est 40 % d'enrobé en moins sur les bons. C'est aussi pourquoi une épaisseur et une granulation écrites sur un devis détaillé se vérifient, alors qu'un prix « au mètre carré » sans épaisseur ne se vérifie pas (voir la page « Arnaque au goudronnage »). En pratique, demandez avant la pose à pouvoir consulter les bons de livraison du jour.",
      },
    ],
    sources: [
      {
        label:
          "Guide technique sur la mise en place des enrobés bitumineux, édition 2009 — ministère des Transports du Québec",
        url: "https://www.transports.gouv.qc.ca/fr/entreprises-partenaires/entreprises-reseaux-routier/chaussees/Documents/guide-tech-enrobes-bitumineux.pdf",
      },
      {
        label:
          "IARC Monographs — Occupational exposures to bitumens and their emissions (CIRC, volume 103)",
        url: "https://www.iarc.who.int/news-events/iarc-monographs-occupational-exposures-to-bitumens-and-their-emissions",
      },
      {
        label:
          "Prévention des risques liés au bitume sur les chantiers de construction routière (INRS)",
        url: "https://www.inrs.fr/header/presse/cp-bitume.html",
      },
      {
        label:
          "Caractéristiques et usages des émulsions bitumineuses — bulletin technique vol. 7, n° 12, décembre 2002, ministère des Transports du Québec",
        url: "https://www.transports.gouv.qc.ca/fr/entreprises-partenaires/entreprises-reseaux-routier/bulletin-technique-dglc/Documents/2002/02-12.pdf",
      },
      {
        label:
          "Le collage des couches — colloque Bitume Québec « La mise en œuvre des enrobés », 26 novembre 2008",
        url: "https://archive.bitumequebec.ca/wp-content/uploads/2015/06/collagedescouches.pdf",
      },
      {
        label:
          "Confection des joints longitudinaux et joints transversaux — Pierre Langlois, Laboratoire des chaussées (archive Bitume Québec)",
        url: "https://archive.bitumequebec.ca/wp-content/uploads/2015/06/confections-des-joints-longitudinaux-et-transversaux-p-langlois.pdf",
      },
      {
        label:
          "Les joints transversaux des revêtements bitumineux — bulletin technique vol. 7, n° 8, août 2002, ministère des Transports du Québec",
        url: "https://www.transports.gouv.qc.ca/fr/entreprises-partenaires/entreprises-reseaux-routier/bulletin-technique-dglc/Documents/2002/02-08.pdf",
      },
      {
        label:
          "CCTP Voiries, livre 6 « Matériaux traités aux liants hydrocarbonés à chaud », janvier 2012 — département des Yvelines (art. 6-2-A.4, 6-2-A.5, 6-2-B.4 et 6-3.2.3.2), copie archivée (document retiré du site du département)",
        url: "https://web.archive.org/web/20240515084845/https://www.yvelines.fr/wp-content/uploads/2012/01/CCTP-LIVRE-6-2011-Visualisation1.pdf",
      },
      {
        label:
          "Enrobé à matrice de pierre — bulletin technique vol. 9, n° 1, janvier 2004, ministère des Transports du Québec",
        url: "https://www.transports.gouv.qc.ca/fr/entreprises-partenaires/entreprises-reseaux-routier/bulletin-technique-dglc/Documents/2004/04-01.pdf",
      },
    ],
  },
};

/**
 * Les autres dossiers de réalisations, pour le bloc « Voir aussi », et les
 * services correspondants, viennent tous deux de `@/lib/realisations` :
 * le hub `/realisations` (créé le 20/09/2026) lit exactement les mêmes
 * tableaux. Les libellés, eux, sont résolus par `fallbackCategoryBySlug`,
 * la même source que le `<h1>` de la page cible — les recopier ici les
 * ferait diverger au premier renommage.
 */

/**
 * En-tête fixe de la page. Extrait pour être rendu à l'identique dans les
 * trois états (chargement, catégorie introuvable, page complète) : le HTML
 * servi doit contenir les mêmes liens que la page vue par le visiteur.
 */
function CategoryHeader() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-background/70 border-b border-gold/15">
      <div className="px-6 md:px-12 py-4 flex items-center justify-between">
        <Link to="/" className="font-display text-gold text-2xl" style={{ fontWeight: 500 }}>
          HCE
        </Link>
        <Link
          to="/"
          hash="galerie"
          className="label text-gold hover:text-foreground transition-colors"
        >
          ← Retour
        </Link>
      </div>
    </header>
  );
}

/** Petits nombres en lettres pour le texte courant (« quatre dossiers »). */
function enLettres(n: number): string {
  return ["zéro", "un", "deux", "trois", "quatre", "cinq", "six"][n] ?? String(n);
}

/**
 * Bloc « Voir aussi » : les autres dossiers et les services correspondants.
 * Rendu dans l'état de chargement **et** dans la page complète — servir aux
 * robots des liens que le visiteur ne verrait pas serait du cloaking.
 */
function SeeAlso({ slug }: { slug: string }) {
  const others = REAL_CAT_SLUGS.filter((s) => s !== slug).map((s) => ({
    slug: s,
    label: fallbackCategoryBySlug(s)?.title ?? titleCaseSlug(s),
  }));
  const services = RELATED_SERVICES[slug] ?? [
    { slug: "enrobe-a-chaud", label: "Enrobé à chaud" },
    { slug: "preparation-terrain", label: "Préparation de terrain" },
  ];
  const label = fallbackCategoryBySlug(slug)?.title ?? titleCaseSlug(slug);
  return (
    <section className="relative w-full bg-background px-6 md:px-12 py-12 md:py-16 border-t border-gold/15">
      <div className="max-w-5xl mx-auto grid gap-10 md:grid-cols-2">
        <div>
          <div className="label text-gold">— Autres réalisations</div>
          <h2
            className="font-display mt-4 text-foreground"
            style={{ fontSize: "clamp(20px, 2.4vw, 26px)", fontWeight: 400, lineHeight: 1.25 }}
          >
            Quels autres chantiers d'HCE peut-on voir en photos ?
          </h2>
          <p className="mt-3 text-muted" style={{ fontSize: 15, lineHeight: 1.7 }}>
            Les photos d'HCE sont classées en {enLettres(REAL_CAT_SLUGS.length)} dossiers. Chacun
            réunit ses photos de chantier et les questions à trancher avant les travaux, avec leurs
            sources.
          </p>
          <ul className="mt-4 space-y-2">
            <li>
              <Link
                to="/realisations"
                className="text-muted hover:text-gold transition-colors"
                style={{ fontFamily: "var(--font-body)", fontSize: 15 }}
              >
                Tous les dossiers de réalisations
              </Link>
            </li>
            {others.map((c) => (
              <li key={c.slug}>
                <Link
                  to="/realisations/$slug"
                  params={{ slug: c.slug }}
                  className="text-muted hover:text-gold transition-colors"
                  style={{ fontFamily: "var(--font-body)", fontSize: 15 }}
                >
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="label text-gold">— Les prestations mises en œuvre</div>
          <h2
            className="font-display mt-4 text-foreground"
            style={{ fontSize: "clamp(20px, 2.4vw, 26px)", fontWeight: 400, lineHeight: 1.25 }}
          >
            {`Quels services d'HCE ce dossier « ${label} » illustre-t-il ?`}
          </h2>
          <p className="mt-3 text-muted" style={{ fontSize: 15, lineHeight: 1.7 }}>
            {services.length === 1
              ? "La page ci-dessous détaille"
              : `Les ${enLettres(services.length)} pages ci-dessous détaillent`}{" "}
            la méthode d'HCE pour les prestations visibles sur ces photos, dans le Jura et l'Ain,
            avec les questions qu'on lui pose.
          </p>
          <ul className="mt-4 space-y-2">
            {services.map((s) => (
              <li key={s.slug}>
                <Link
                  to="/services/$slug"
                  params={{ slug: s.slug }}
                  className="text-muted hover:text-gold transition-colors"
                  style={{ fontFamily: "var(--font-body)", fontSize: 15 }}
                >
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {/* Pages repères : zone (calendrier, altitude) et vérification d'une
          entreprise avant de signer. Même contrainte de rendu que la ligne NAP
          ci-dessous (servi dans l'état de chargement). 30/10/2026. */}
      <p className="max-w-5xl mx-auto mt-10 text-muted" style={{ fontSize: 15, lineHeight: 1.7 }}>
        À lire aussi :{" "}
        <Link
          to="/zone-intervention"
          className="underline decoration-gold/40 underline-offset-2 hover:text-gold"
        >
          zone d'intervention et saison de pose dans le Jura
        </Link>
        {" · "}
        <Link
          to="/arnaque-goudronnage"
          className="underline decoration-gold/40 underline-offset-2 hover:text-gold"
        >
          arnaque au goudronnage : les signes, et comment vérifier une entreprise
        </Link>
      </p>
      {/* Lien NAP officiel : rendu ici (et non dans le CTA bas, client seul)
          pour être servi dans le HTML de l'état de chargement. 28/10/2026. */}
      <p className="max-w-5xl mx-auto mt-10 text-muted text-sm">
        HCE · Cize, Jura · 03 84 52 61 48 ·{" "}
        <Link to="/contact" className="transition-colors hover:text-gold">
          Contact
        </Link>
        {" · "}
        <Link to="/mentions-legales" className="transition-colors hover:text-gold">
          Mentions légales
        </Link>
      </p>
    </section>
  );
}

/**
 * Section « Ce qu'il faut savoir » du dossier, si le slug en a une.
 * Rendue dans l'état de chargement **et** dans la page complète, exactement
 * comme `SeeAlso` : c'est ce texte que reprend le JSON-LD FAQPage émis par
 * `head()`, et servir aux robots un contenu que le visiteur ne verrait pas
 * serait du cloaking. Contenu toujours monté, jamais replié.
 */
function CategorySavoir({ slug }: { slug: string }) {
  const savoir = REAL_SAVOIR[slug];
  if (!savoir) return null;
  return (
    <section className="relative w-full bg-background px-6 md:px-12 py-16 md:py-24 border-t border-gold/15">
      <div className="max-w-4xl mx-auto">
        <div className="label text-gold">— Ce qu'il faut savoir</div>
        <h2
          className="font-display mt-6 text-foreground"
          style={{ fontSize: "clamp(28px, 4.4vw, 48px)", fontWeight: 400, lineHeight: 1.1 }}
        >
          {savoir.heading}
        </h2>
        <p className="mt-6 text-muted max-w-3xl" style={{ fontSize: 17, lineHeight: 1.7 }}>
          {savoir.lead}
        </p>

        <div className="mt-14 space-y-12">
          {savoir.qa.map((f) => (
            <article key={f.q}>
              <h3
                className="font-display text-gold"
                style={{ fontSize: "clamp(21px, 2.4vw, 28px)", fontWeight: 400, lineHeight: 1.25 }}
              >
                {f.q}
              </h3>
              <p className="mt-4 text-foreground/90" style={{ fontSize: 17, lineHeight: 1.75 }}>
                {f.a}
              </p>
            </article>
          ))}
        </div>

        <div
          className="mt-16 border-t border-gold/15 pt-6 text-muted"
          style={{ fontSize: 14, lineHeight: 1.7 }}
        >
          <p>
            Dernière mise à jour : <time dateTime={savoir.updated.iso}>{savoir.updated.label}</time>
          </p>
          <p className="mt-2">
            Sources :{" "}
            {savoir.sources.map((s, i) => (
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
      </div>
    </section>
  );
}

/* Slug connu = un des 4 dossiers publiés (sitemap, accueil, hub). */
function isKnownSlug(slug: string): boolean {
  return (REAL_CAT_SLUGS as readonly string[]).includes(slug);
}

export const Route = createFileRoute("/realisations/$slug")({
  /* Vrai 404 pour un slug inconnu (23/11/2026). Jusque-là,
     `/realisations/n-importe-quoi` répondait HTTP 200 avec un title
     « N Importe Quoi — Réalisations HCE », `robots: index,follow` et un
     canonical vers lui-même : un soft 404 indexable, et un espace de crawl
     infini. Les catégories servies par la base sont les 4 de
     `REAL_CAT_SLUGS` (vérifié au rendu de l'accueil et du hub) ; aucune
     interface ne permet d'en créer une autre. Même mécanisme que
     `/services/$slug`. */
  loader: async ({ params }): Promise<{ photos: ServedPhoto[] }> => {
    if (!isKnownSlug(params.slug)) throw notFound();
    /* Photos lues au rendu serveur uniquement (29/11/2026) : c'est le HTML
       servi qui manquait d'images. En navigation côté client, le hook
       `useGalleryByCategorySlug` les charge comme avant — inutile de retarder
       le changement de page d'un aller-retour à la base. */
    if (typeof window !== "undefined") return { photos: [] };
    return { photos: await fetchServedPhotosBySlug(params.slug) };
  },
  notFoundComponent: () => (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground px-6">
      <div className="text-center">
        <h1 className="font-display text-6xl text-gold">404</h1>
        <p className="mt-4 text-muted">Réalisation introuvable.</p>
        <Link
          to="/realisations"
          className="mt-8 inline-block label text-gold border-b border-gold/40 pb-1"
        >
          ← Toutes les réalisations
        </Link>
      </div>
    </div>
  ),
  component: RealisationsRoute,
  head: ({ params, loaderData }) => {
    /* Images de partage des dossiers (fichiers dans public/og/, 28/12/2026). */
    const OG_REAL: Record<string, { w: number; h: number; alt: string }> = {
      "cour-allee-privee": {
        w: 900,
        h: 1200,
        alt: "Chemin en enrobé neuf en pente le long d'un mur de soutènement en blocs de pierre, sous un ciel nuageux",
      },
      "parking-voirie-pro": {
        w: 1200,
        h: 900,
        alt: "Aire en enrobé neuf et dalle béton au bord d'une rue de village, devant un bâtiment à bardage",
      },
      "preparation-terrassement": {
        w: 960,
        h: 1200,
        alt: "Couche de grave compactée bordée de pavés gris posés en L",
      },
      "chantier-en-cours": {
        w: 960,
        h: 1200,
        alt: "Enrobé fraîchement répandu contre une bordure en dalles, rouleau compacteur en attente",
      },
    };
    if (!isKnownSlug(params.slug)) {
      return {
        meta: [{ title: "Page introuvable — HCE" }, { name: "robots", content: "noindex" }],
      };
    }
    const cat = fallbackCategoryBySlug(params.slug);
    const meta = REAL_META[params.slug] ?? {
      title: `${titleCaseSlug(params.slug)} — Réalisations HCE`,
      description:
        "Découvrez les réalisations HCE en enrobé à chaud, cours, parkings et terrassement dans le Jura et l'Ain. Devis détaillé, visite gratuite.",
    };
    return {
      meta: [
        { title: meta.title },
        { name: "description", content: meta.description },
        { name: "robots", content: "index,follow,max-image-preview:large" },
        { property: "og:title", content: meta.title },
        { property: "og:description", content: meta.description },
        { property: "og:url", content: `https://www.hcetp.com/realisations/${params.slug}` },
        /* Aperçu de partage (28/12/2026) : les 4 dossiers héritaient de
           l'image générique `og-hce.jpg` alors qu'ils montrent leurs propres
           photos. Copie JPEG ≤ 1200 px, < 280 Ko, non recadrée, sans
           métadonnées, de la PREMIÈRE photo servie dans la grille au 28/12
           (même méthode que `/services/*`, 19/11/2026) ; texte alternatif
           écrit après avoir regardé la photo. Statique : si l'ordre change
           dans l'admin, l'aperçu reste une vraie photo du dossier. */
        ...(OG_REAL[params.slug]
          ? [
              {
                property: "og:image",
                content: `https://www.hcetp.com/og/realisations-${params.slug}.jpg`,
              },
              { property: "og:image:type", content: "image/jpeg" },
              { property: "og:image:width", content: String(OG_REAL[params.slug].w) },
              { property: "og:image:height", content: String(OG_REAL[params.slug].h) },
              { property: "og:image:alt", content: OG_REAL[params.slug].alt },
            ]
          : []),
      ],
      links: [{ rel: "canonical", href: `https://www.hcetp.com/realisations/${params.slug}` }],
      /* Fil d'ariane à trois niveaux depuis le 20/09/2026 : le hub
         `/realisations` existe désormais comme route réelle (il répondait 404
         jusque-là, d'où les deux niveaux précédents). Émis pour les seules
         catégories connues : baliser un slug quelconque reviendrait à décrire
         une page qui finira sur l'écran « Catégorie introuvable ». */
      scripts: [
        ...(cat
          ? [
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
                      name: "Réalisations",
                      item: "https://www.hcetp.com/realisations",
                    },
                    {
                      "@type": "ListItem",
                      position: 3,
                      name: cat.title,
                      item: `https://www.hcetp.com/realisations/${params.slug}`,
                    },
                  ],
                }),
              },
            ]
          : []),
        /* WebPage (ajouté le 03/11/2026) : ces quatre dossiers étaient les seules
           pages du sitemap sans nœud de page (les autres portent WebPage,
           CollectionPage, ContactPage, Article ou Service). `isPartOf` pointe vers
           le CollectionPage du hub (`@id` réellement publié sur /realisations),
           `publisher` vers `#business`. `dateModified` est lu dans la même source
           que la date VISIBLE (« Dernière mise à jour », rendue avec le bloc
           `REAL_SAVOIR`) : émis seulement quand cette date est affichée. */
        ...(cat
          ? [
              {
                type: "application/ld+json",
                children: JSON.stringify({
                  "@context": "https://schema.org",
                  "@type": "WebPage",
                  "@id": `https://www.hcetp.com/realisations/${params.slug}`,
                  url: `https://www.hcetp.com/realisations/${params.slug}`,
                  name: meta.title,
                  description: meta.description,
                  inLanguage: "fr-FR",
                  isPartOf: { "@id": "https://www.hcetp.com/realisations" },
                  publisher: { "@id": "https://www.hcetp.com/#business" },
                  /* `about` (06/11/2026) : les services réellement mis en œuvre
                     sur ce type de chantier — même tableau que les liens visibles
                     « Les prestations mises en œuvre » (RELATED_SERVICES), pointeurs vers les
                     `@id` publiés sur chaque /services/*. Pas de `name` ici :
                     le nom fait foi sur la page du service. */
                  ...(RELATED_SERVICES[params.slug]
                    ? {
                        about: RELATED_SERVICES[params.slug].map((s) => ({
                          "@type": "Service",
                          "@id": `https://www.hcetp.com/services/${s.slug}#service`,
                          url: `https://www.hcetp.com/services/${s.slug}`,
                        })),
                      }
                    : {}),
                  ...(REAL_SAVOIR[params.slug]
                    ? { dateModified: REAL_SAVOIR[params.slug].updated.iso }
                    : {}),
                  /* `image` (29/11/2026) : les photos réellement rendues dans
                     la grille du HTML servi (même liste, même ordre), 12 au
                     plus. Absent si la base n'a pas répondu. Depuis le 16/12/2026 :
                     mêmes URLs que les `<img>`, sur notre domaine (les
                     originaux Supabase portent `x-robots-tag: none`). */
                  ...(loaderData?.photos?.length
                    ? {
                        image: loaderData.photos
                          .slice(0, 12)
                          .map((p) => optimizeGalleryThumbUrl(p.url))
                          .map((u) => (u.startsWith("/") ? `https://www.hcetp.com${u}` : u)),
                      }
                    : {}),
                }),
              },
            ]
          : []),
        /* FAQPage construit depuis le MÊME tableau que la section visible
           (`REAL_SAVOIR`), rendue par `CategorySavoir` dans les deux états
           servis : le JSON-LD ne peut donc pas décrire une FAQ absente de la
           page. Non émis pour un dossier qui n'a pas encore de bloc. */
        ...(REAL_SAVOIR[params.slug]
          ? [
              {
                type: "application/ld+json",
                children: JSON.stringify({
                  "@context": "https://schema.org",
                  "@type": "FAQPage",
                  mainEntity: REAL_SAVOIR[params.slug].qa.map((f) => ({
                    "@type": "Question",
                    name: f.q,
                    acceptedAnswer: { "@type": "Answer", text: f.a },
                  })),
                }),
              },
            ]
          : []),
      ],
    };
  },
});

function RealisationsRoute() {
  // EditModeProvider doit envelopper la page pour que la toolbar admin
  // persiste sur les routes dynamiques (sinon le client perd l'accès à l'admin
  // dès qu'il navigue sur /realisations/{slug}).
  const { reload } = useSiteContentFields(HOME_SITE_ID);
  return (
    <EditModeProvider siteId={HOME_SITE_ID} onPublished={reload}>
      <RealisationsPage />
    </EditModeProvider>
  );
}

function RealisationsPage() {
  const { slug } = Route.useParams();
  const { category, photos, loading, reload } = useGalleryByCategorySlug(slug);
  const servedPhotos = Route.useLoaderData()?.photos ?? [];
  const { isAdmin } = useAuth();
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const isFallback = (category?.id ?? "").startsWith("fb-");

  const uploadFile = async (file: File): Promise<string | null> => {
    try {
      // 19/11/2026 (demande client) : plus de recadrage 4:5 forcé — la photo
      // garde son cadrage (plans larges compris), seule sa taille est réduite.
      // La vignette de la grille reste 4:5, la visionneuse montre la photo entière.
      const processed = await resizeKeepRatio(file).catch(() => file);
      const path = `gallery/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const { error } = await supabase.storage
        .from("site-images")
        .upload(path, processed, { upsert: false });
      if (error) {
        toast.error(error.message);
        return null;
      }
      return supabase.storage.from("site-images").getPublicUrl(path).data.publicUrl;
    } catch (e) {
      toast.error((e as Error).message);
      return null;
    }
  };

  const replacePhoto = async (id: string, file: File) => {
    setBusyId(id);
    const url = await uploadFile(file);
    if (url) {
      const { error } = await supabase.from("gallery_photos").update({ url }).eq("id", id);
      if (error) toast.error(error.message);
      else {
        toast.success("Photo remplacée");
        reload();
      }
    }
    setBusyId(null);
  };

  const deletePhoto = async (id: string) => {
    if (!confirm("Supprimer cette photo ?")) return;
    setBusyId(id);
    const { error } = await supabase.from("gallery_photos").delete().eq("id", id);
    setBusyId(null);
    if (error) toast.error(error.message);
    else {
      toast.success("Photo supprimée");
      reload();
    }
  };

  const addPhotos = async (files: FileList) => {
    if (!category) return;
    setAdding(true);
    let order = photos.length > 0 ? Math.max(...photos.map((p) => p.display_order)) + 1 : 0;
    for (const f of Array.from(files)) {
      const url = await uploadFile(f);
      if (!url) continue;
      const { error } = await supabase.from("gallery_photos").insert({
        url,
        category_id: category.id,
        display_order: order++,
      });
      if (error) toast.error(error.message);
    }
    setAdding(false);
    toast.success(`${files.length} photo(s) ajoutée(s)`);
    reload();
  };

  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowRight") setLightbox((i) => (i === null ? null : (i + 1) % photos.length));
      if (e.key === "ArrowLeft")
        setLightbox((i) => (i === null ? null : (i - 1 + photos.length) % photos.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, photos.length]);

  const onTouchStart = (e: React.TouchEvent) => setTouchStart(e.touches[0].clientX);
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStart === null || lightbox === null) return;
    const delta = e.changedTouches[0].clientX - touchStart;
    if (Math.abs(delta) > 50) {
      setLightbox((i) =>
        i === null
          ? null
          : delta < 0
            ? (i + 1) % photos.length
            : (i - 1 + photos.length) % photos.length,
      );
    }
    setTouchStart(null);
  };

  // État de chargement = **le seul état rendu côté serveur**. `loading` part à
  // `true` et les données n'arrivent que dans un `useEffect`, qui ne s'exécute
  // jamais au rendu serveur : tout ce qui n'est pas ici est absent du HTML
  // servi. Avant le 14/09/2026 cette branche ne renvoyait que « Chargement… »,
  // soit 62 caractères de texte, sans <h1> ni aucun lien — ces pages étaient
  // donc vides pour tout robot qui n'exécute pas de JavaScript (c'est le cas
  // de la plupart des crawlers d'IA). On y rend désormais le titre, la
  // description et le maillage, résolus de façon synchrone depuis le slug.
  if (loading) {
    const fb = fallbackCategoryBySlug(slug);
    // Slug inconnu : on garde le shell minimal d'origine. Rendre un titre
    // fabriqué à partir de n'importe quel slug transformerait
    // `/realisations/<n'importe quoi>` en soft 404 crédible, donc en espace de
    // crawl infini. Ces URLs finissent de toute façon sur la branche 404
    // ci-dessous une fois le chargement terminé.
    if (!fb) {
      return (
        <main className="bg-background text-foreground min-h-screen flex items-center justify-center">
          <span className="label text-gold">Chargement…</span>
        </main>
      );
    }
    return (
      <>
        <EditModeToolbar />
        <main className="bg-background text-foreground overflow-x-hidden">
          <CategoryHeader />
          <section className="relative w-full pt-32 md:pt-40 pb-12 md:pb-16 px-6 md:px-12 bg-depth-a overflow-hidden">
            <div className="max-w-5xl mx-auto">
              <div className="label text-gold">— Réalisations</div>
              <h1
                className="font-display mt-4 text-foreground"
                style={{ fontSize: "clamp(40px, 7vw, 96px)", fontWeight: 400, lineHeight: 0.95 }}
              >
                {fb.title}
              </h1>
              {fb.description && (
                <p className="mt-6 max-w-2xl text-muted" style={{ fontSize: 16, lineHeight: 1.7 }}>
                  {fb.description}
                </p>
              )}
            </div>
          </section>
          <section className="relative w-full px-4 md:px-12 py-12 md:py-20 bg-background">
            {servedPhotos.length > 0 ? (
              /* Même grille et mêmes vignettes que l'état chargé, sans les
                 commandes (visionneuse, admin) qui arrivent avec le JS. */
              <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
                {servedPhotos.map((p) => (
                  <div
                    key={p.id}
                    className="relative aspect-[4/5] overflow-hidden"
                    style={{ background: "var(--surface)" }}
                  >
                    <img
                      src={optimizeGalleryThumbUrl(p.url)}
                      alt={photoAlt(p.url, p.alt_text, fb.title)}
                      loading="lazy"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (img.dataset.original) return;
                        img.dataset.original = "1";
                        img.src = p.url;
                      }}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center label text-gold">Chargement des photos…</div>
            )}
          </section>
          <CategorySavoir slug={slug} />
          <SeeAlso slug={slug} />
        </main>
      </>
    );
  }

  if (!category) {
    return (
      <>
        <EditModeToolbar />
        <main className="bg-background text-foreground min-h-screen">
          <header className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-background/70 border-b border-gold/15">
            <div className="px-6 md:px-12 py-4 flex items-center justify-between">
              <Link to="/" className="font-display text-gold text-2xl" style={{ fontWeight: 500 }}>
                HCE
              </Link>
              <Link to="/" className="label text-gold hover:text-foreground transition-colors">
                ← Accueil
              </Link>
            </div>
          </header>
          <div className="min-h-screen flex items-center justify-center px-6">
            <div className="text-center">
              <h1 className="font-display text-6xl text-gold">404</h1>
              <p className="mt-4 text-muted">Catégorie introuvable.</p>
              <Link
                to="/"
                className="mt-8 inline-block label text-gold border-b border-gold/40 pb-1"
              >
                ← Retour à l'accueil
              </Link>
            </div>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <EditModeToolbar />
      <SmoothScroll />
      <WhatsAppFAB />
      <main className="bg-background text-foreground overflow-x-hidden">
        {/* HEADER */}
        <CategoryHeader />

        {/* HERO catégorie */}
        <section className="relative w-full pt-32 md:pt-40 pb-12 md:pb-16 px-6 md:px-12 bg-depth-a overflow-hidden">
          <div className="max-w-5xl mx-auto">
            <div className="label text-gold">— Réalisations</div>
            <h1
              className="font-display mt-4 text-foreground"
              style={{ fontSize: "clamp(40px, 7vw, 96px)", fontWeight: 400, lineHeight: 0.95 }}
            >
              {category.title}
            </h1>
            {category.description && (
              <p className="mt-6 max-w-2xl text-muted" style={{ fontSize: 16, lineHeight: 1.7 }}>
                {category.description}
              </p>
            )}
            {photos.length > 0 && (
              <div className="mt-4 label text-gold/70" style={{ fontSize: 11 }}>
                {photos.length} chantier{photos.length > 1 ? "s" : ""} livré
                {photos.length > 1 ? "s" : ""}
              </div>
            )}
          </div>
        </section>

        {/* GRILLE photos — format 4:5 unique */}
        <section className="relative w-full px-4 md:px-12 py-12 md:py-20 bg-background">
          {/* Barre admin pour cette catégorie */}
          {isAdmin && (
            <div
              className="max-w-7xl mx-auto mb-6 p-4 rounded border flex items-center justify-between gap-4 flex-wrap"
              style={{ borderColor: "var(--cuivre-500)", background: "rgba(138,90,60,0.08)" }}
            >
              <div
                className="text-sm"
                style={{ fontFamily: "var(--font-body)", color: "var(--creme-50)" }}
              >
                <strong>Mode admin</strong> — survol une photo pour Remplacer ou Supprimer.
                {isFallback && (
                  <span className="ml-2" style={{ color: "var(--sable-500)" }}>
                    ⚠ La catégorie « {category.title} » n'est pas encore en base — applique
                    SETUP-PROD.sql pour activer les modifications.
                  </span>
                )}
              </div>
              {!isFallback && (
                <label
                  className="inline-flex items-center gap-2 px-4 py-2 rounded font-semibold text-sm cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    background: "var(--cuivre-500)",
                    color: "var(--creme-50)",
                    fontFamily: "var(--font-body)",
                  }}
                >
                  {adding ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Upload…
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" /> Ajouter des photos
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    disabled={adding}
                    onChange={(e) => e.target.files && addPhotos(e.target.files)}
                  />
                </label>
              )}
            </div>
          )}

          {photos.length === 0 && !(isAdmin && !isFallback) ? (
            <p className="text-center text-muted max-w-md mx-auto py-20">
              Aucune photo dans cette catégorie pour le moment.
            </p>
          ) : (
            <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
              {photos.map((p, idx) => {
                const editable = isAdmin && !p.id.startsWith("fb-");
                return (
                  <div
                    key={p.id}
                    className="relative aspect-[4/5] group/photo overflow-hidden"
                    style={{ background: "var(--surface)" }}
                  >
                    <button
                      type="button"
                      onClick={() => setLightbox(idx)}
                      className="block w-full h-full"
                      aria-label={`Ouvrir la photo ${idx + 1}`}
                    >
                      <img
                        src={optimizeGalleryThumbUrl(p.url)}
                        alt={photoAlt(p.url, p.alt_text, category.title)}
                        loading="lazy"
                        onError={(e) => {
                          const img = e.currentTarget;
                          if (img.dataset.original) return;
                          img.dataset.original = "1";
                          img.src = p.url;
                        }}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover/photo:scale-105"
                      />
                    </button>
                    {editable && (
                      <div
                        className="absolute inset-0 flex items-end justify-center pb-4 gap-2 opacity-0 group-hover/photo:opacity-100 transition-opacity pointer-events-none"
                        style={{
                          background:
                            "linear-gradient(to top, rgba(14,14,15,0.75), transparent 50%)",
                        }}
                      >
                        <label
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded text-xs font-semibold cursor-pointer pointer-events-auto"
                          style={{
                            background: "var(--cuivre-500)",
                            color: "var(--creme-50)",
                            fontFamily: "var(--font-body)",
                          }}
                        >
                          {busyId === p.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Pencil className="w-3 h-3" />
                          )}
                          Remplacer
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={busyId === p.id}
                            onChange={(e) =>
                              e.target.files?.[0] && replacePhoto(p.id, e.target.files[0])
                            }
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => deletePhoto(p.id)}
                          disabled={busyId === p.id}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded text-xs font-semibold pointer-events-auto"
                          style={{
                            background: "rgba(14,14,15,0.8)",
                            color: "#f87171",
                            border: "1px solid #f87171",
                            fontFamily: "var(--font-body)",
                          }}
                        >
                          <Trash2 className="w-3 h-3" /> Supprimer
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Emplacements vides — visibles uniquement en admin (DB active),
                  au moins MIN_SLOTS par dossier, chacun uploadable séparément. */}
              {isAdmin &&
                !isFallback &&
                Array.from({ length: Math.max(0, MIN_SLOTS - photos.length) }).map((_, i) => (
                  <label
                    key={`empty-${i}`}
                    className="relative aspect-[4/5] flex flex-col items-center justify-center gap-2 cursor-pointer border-2 border-dashed transition-opacity hover:opacity-80"
                    style={{
                      borderColor: "var(--cuivre-500)",
                      background: "rgba(138,90,60,0.06)",
                      color: "var(--creme-50)",
                    }}
                  >
                    {adding ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-6 h-6" style={{ color: "var(--cuivre-300)" }} />
                    )}
                    <span
                      className="text-xs"
                      style={{ fontFamily: "var(--font-body)", letterSpacing: "0.08em" }}
                    >
                      Emplacement {photos.length + i + 1}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={adding}
                      onChange={(e) => e.target.files && addPhotos(e.target.files)}
                    />
                  </label>
                ))}
            </div>
          )}
        </section>

        {/* Maillage interne — identique à celui de l'état de chargement */}
        <CategorySavoir slug={slug} />
        <SeeAlso slug={slug} />

        {/* CTA bas */}
        <section className="relative w-full bg-depth-b py-12 md:py-20 px-6 text-center">
          <div className="label text-gold mb-4">— Un projet similaire ?</div>
          <p
            className="font-display italic text-foreground max-w-2xl mx-auto mb-8"
            style={{ fontSize: "clamp(20px, 2.6vw, 28px)" }}
          >
            Recevez un devis détaillé, visite gratuite.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link
              to="/"
              hash="devis"
              className="inline-flex items-center gap-2"
              style={{
                fontFamily: "var(--font-body)",
                fontSize: 14,
                fontWeight: 500,
                padding: "14px 28px",
                borderRadius: 6,
                background: "var(--cuivre-500)",
                color: "var(--creme-50)",
                textDecoration: "none",
                transition: "background 0.2s ease",
              }}
            >
              Demander un devis <span aria-hidden>→</span>
            </Link>
            <a
              href="tel:0384526148"
              className="inline-flex items-center gap-2"
              style={{
                fontFamily: "var(--font-body)",
                fontSize: 14,
                fontWeight: 500,
                padding: "14px 28px",
                borderRadius: 6,
                background: "transparent",
                color: "var(--creme-50)",
                border: "1px solid var(--creme-50)",
                textDecoration: "none",
                transition: "all 0.2s ease",
              }}
            >
              <span aria-hidden>📞</span> 03 84 52 61 48
            </a>
          </div>
        </section>

        <MobileFloatingCTA href="/#devis" />
      </main>

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox !== null && photos[lightbox] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center"
            style={{ background: "rgba(14,14,15,0.95)" }}
            onClick={() => setLightbox(null)}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                setLightbox(null);
              }}
              className="absolute z-[9999] flex items-center justify-center transition-all duration-200"
              style={{
                top: "1rem",
                right: "1rem",
                width: 48,
                height: 48,
                background: "rgba(0,0,0,0.5)",
                backdropFilter: "blur(8px)",
                borderRadius: "50%",
                border: "1px solid rgba(255,255,255,0.2)",
                color: "#FFFFFF",
              }}
              aria-label="Fermer"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
            <div className="absolute top-4 left-4 label text-gold/80" style={{ fontSize: 11 }}>
              {category.title} · {lightbox + 1}/{photos.length}
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setLightbox((lightbox - 1 + photos.length) % photos.length);
              }}
              className="absolute left-2 md:left-8 text-gold text-4xl p-4"
              aria-label="Précédent"
            >
              ‹
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setLightbox((lightbox + 1) % photos.length);
              }}
              className="absolute right-2 md:right-8 text-gold text-4xl p-4"
              aria-label="Suivant"
            >
              ›
            </button>
            <img
              src={optimizeImageUrl(photos[lightbox].url, 1600)}
              alt={photoAlt(photos[lightbox].url, photos[lightbox].alt_text, category.title)}
              className="max-h-[80vh] max-w-[90vw] object-contain"
              onClick={(e) => e.stopPropagation()}
            />
            {photos[lightbox].caption && (
              <div
                className="absolute bottom-6 left-1/2 -translate-x-1/2 text-foreground/80 text-center max-w-md px-4"
                style={{ fontSize: 13, fontFamily: "var(--font-body)" }}
              >
                {photos[lightbox].caption}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
