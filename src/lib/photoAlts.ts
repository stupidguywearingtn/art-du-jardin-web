/**
 * Textes alternatifs des photos des dossiers /realisations/*, écrits après
 * avoir REGARDÉ chaque photo (run SEO du 20/12/2026). Ils ne décrivent que ce
 * qui est visible : aucun lieu, aucune date, aucun client n'est déduit.
 *
 * Ordre de priorité à l'affichage :
 *   1. `alt_text` saisi dans l'admin (base) — la correction durable ;
 *   2. ce tableau (clé = nom du fichier dans le bucket `chantiers`) ;
 *   3. le titre du dossier (ancien comportement, pour les photos non décrites).
 *
 * Une photo ajoutée plus tard dans l'admin sans `alt_text` retombe sur le titre :
 * la décrire ici (après l'avoir regardée) ou, mieux, remplir son `alt_text`.
 * Vocabulaire figé : « chemin », jamais « allée » (CONTENU-FIGE.md).
 */
export const PHOTO_ALT_BY_FILE: Readonly<Record<string, string>> = {
  // ── /realisations/chantier-en-cours ──
  "1794927063144-oejqh0.jpg":
    "Enrobé fraîchement répandu contre une bordure en dalles, rouleau compacteur en attente",
  "1794928535223-rokfos.jpg": "Gros plan du raccord entre un enrobé neuf et le revêtement existant",
  "1794928537109-ky8fwl.jpg":
    "Rouleau compacteur sur un chemin d'accès en enrobé neuf devant une maison à bardage bois",
  "1794928538686-yk59g4.jpg":
    "Chemin en pente revêtu d'enrobé neuf entre les arbres, compacteur au fond",
  "1794928539960-ed9r5t.jpg":
    "Virage d'un chemin en enrobé neuf le long d'un talus rocheux, avec grille d'eaux pluviales",
  "1794928541421-5qvcfe.jpg":
    "Bande d'enrobé neuf posée sur un chemin de village, camion de chantier en arrière-plan",
  "1794928542748-15y9xo.jpg": "Compactage d'un enrobé neuf le long d'une bordure en pierre claire",
  "1794928544257-ns6a1y.jpg": "Rouleau compacteur sur une couche d'enrobé fraîchement répandue",
  "1794928545652-b49ptl.jpg":
    "Chemin en enrobé neuf en automne : compacteur au premier plan, finisseur alimenté par un camion au fond",
  "1794928547009-q9bi98.jpg":
    "Chemin en enrobé neuf traversant un terrain, compacteur au premier plan",

  // ── /realisations/parking-voirie-pro ──
  "1789595081086-0xj2w4.jpg":
    "Aire en enrobé devant un mur en blocs béton, au pied d'un talus rocheux",
  "1789595239229-xrvvz5.jpg": "Chemin en enrobé neuf traversant une forêt de sapins",
  "1789595484675-vl9ibo.jpg": "Grande plateforme en enrobé neuf en bordure de campagne, gabion au premier plan",
  "1789595625830-ivicur.jpg": "Cour en enrobé devant un bâtiment d'activité à portes sectionnelles",
  "1789596942941-gyrtki.jpg":
    "Plateforme en enrobé neuf devant une maison avec garage, prairie et sapins au fond",
  "1789598485580-4g6prg.jpg": "Cour en enrobé neuf bordée d'un muret en pierre, maisons en arrière-plan",
  "1790098197103-ixar58.jpg": "Chemin d'accès en enrobé en courbe vers une maison à bardage bois",
  "1790763565278-clfmki.jpg": "Chemin en enrobé neuf longeant un talus boisé en automne",
  "1792665360136-64n4em.jpg":
    "Cour de garages collectifs en enrobé neuf entre deux immeubles, plaque vibrante au premier plan",
  "1794873110648-a5i785.jpg": "Grande surface en enrobé neuf le long d'un alignement de maisons",
  "1794873187398-xf7mf8.jpg": "Enrobé neuf posé sous et autour d'un préau à charpente bois",
  "1794873226090-yooe2a.jpg":
    "Voirie en enrobé neuf autour d'un îlot bordé de bordures béton, montagne en arrière-plan",
  "1794873265128-sw041n.jpg": "Chemin en enrobé tout juste posé, encore fumant, en automne",
  "1794925678432-7inr93.jpg": "Cour en enrobé neuf devant une maison individuelle à deux garages",
  "1794925803521-82ox28.jpg": "Cour de garages en enrobé neuf au pied d'un immeuble",
  "1794926003636-hh4whr.jpg": "Surface en enrobé neuf au pied d'un bâtiment, bordée de conifères",

  // ── /realisations/preparation-terrassement (regardées le 22/12/2026) ──
  "1789595877559-jk2lmi.jpg": "Couche de grave compactée bordée de pavés gris posés en L",
  "1789595974278-dwcz45.jpg":
    "Plateforme en grave devant une maison, bordure béton en courbe au pied d'un enrochement",
  "1789940353961-bql9ki.jpg": "Fond de forme en grave nivelé entre deux bordures, le long d'une maison",
  "1790097867046-g5mzo5.jpg":
    "Grave réglée vue depuis un auvent, finisseur et rouleau compacteur en attente, plaque vibrante",
  "1790239655944-qujgmj.jpg":
    "Géotextile déroulé sur le terrain terrassé devant un garage en béton, en lisière de forêt",
  "1790279564471-6ifng2.jpg": "Rouleau compacteur sur un chemin en grave longeant un talus boisé",
  "1790279579357-wuos9o.jpg":
    "Plateforme en grave compactée devant un garage en béton en lisière de forêt, compacteur au fond",
  "1794873438126-iydyql.jpg":
    "Rouleau compacteur sur une plateforme en grave au-dessus d'un mur de soutènement",
  "1794873498962-05ozu6.jpg":
    "Bordures béton posées en motif géométrique sur un lit de sable, gravillons autour",
  "1794873604583-3e81id.jpg":
    "Chemin en grave le long d'une maison, massif de terre délimité par des bordures, cône de chantier",
  "1794873800915-gai9rv.jpg":
    "Plateforme en grave réglée devant un bâtiment à bardage bois et métal, bordure béton au premier plan",
  "1794873812545-6zrlyz.jpg": "Bande de gravier entre bordures le long d'une façade en bardage bois et métal",
  "1794873856385-2318ya.jpg":
    "Chemin d'accès en grave en courbe bordé de bordures devant une maison, finisseur au fond",
  "1794927162475-js7s4v.jpg": "Bande de gravier concassé encadrée de bordures le long d'un bardage bois",
  "1794927717042-rvdlq0.jpg":
    "Fond en grave réglé entre bordures devant un garage, terre végétale au premier plan",
  "1794929193419-l4j71t.jpg": "Rampe d'accès en grave depuis une route, longée d'un mur en blocs béton",
  "1794929194979-b0egqp.jpg":
    "Chemin en grave en courbe le long d'une maison, bordures et massif de terre, compacteur au fond",
  "1794929196180-jylysl.jpg":
    "Treillis soudé posé sur du gravier à côté d'une dalle béton déjà coulée",
  "1794929197382-tj1cn3.jpg":
    "Chemin en pente en grave entre un muret en pierre et un mur béton, camion au fond",
  "1794929198654-d1k3mo.jpg": "Terrain décapé devant une maison, mini-pelle au fond",
  "1794929199847-hz2xzq.jpg": "Chemin en grave réglée entre bordures en courbe et massifs d'arbustes",
  "1794929201163-tpguzz.jpg": "Grande plateforme en grave réglée en pente le long d'une maison",
  "1794929202325-085gdn.jpg": "Mini-pelle terrassant le terrain à côté d'un abri en bois",
  "1794929203408-j0tpmp.jpg": "Bordure béton claire posée en ligne droite entre la pelouse et la grave",
  "1794929204702-tnu5ri.jpg": "Mini-pelle terrassant devant une maison à garage, en bord de chaussée",
  "1794929205786-bb2dbz.jpg":
    "Terrain décapé entre une maison et une haie, ouvrier au pied de la façade, camion au fond",

  // ── /realisations/cour-allee-privee (photos regardées le 24/12/2026) ──
  "1789597103600-0z2sxm.jpg":
    "Cour en enrobé neuf devant une maison à deux portes de garage, bordée de bordures claires",
  "1789597117393-l5wyf3.jpg":
    "Accès en enrobé neuf entre des bordures claires menant à une maison, haie de thuyas à droite",
  "1789597218168-uqd6c2.jpg":
    "Long chemin d'accès en enrobé neuf le long d'une maison, bordé de bordures claires",
  "1789597258431-ti33g2.jpg":
    "Grande cour en enrobé devant une maison avec escalier extérieur et pelouse",
  "1789597331790-n6o4rp.jpg":
    "Raccord entre un enrobé neuf et un pavage en pavés béton gris devant un mur sombre",
  "1789597384032-v3dufu.jpg":
    "Chemin en enrobé neuf en courbe jusqu'au garage d'une maison, bordures et pelouse de chaque côté",
  "1789597514689-z54vzc.jpg":
    "Enrobé neuf raccordé à une dalle béton par un caniveau à grille",
  "1789597603419-4yt0in.jpg":
    "Chemin en pente en enrobé neuf entre des haies, engins de chantier au fond",
  "1789597651588-54daqj.jpg":
    "Enrobé neuf au pied d'un mur de soutènement, bordé d'une rangée de pavés en granit",
  "1789597698984-qje0ev.jpg":
    "Passage en enrobé neuf entre une maison à bardage bois et un bâtiment, camion au fond",
  "1789597789739-patrz8.jpg":
    "Rampe en enrobé neuf montant vers un garage, entourée de sapins",
  "1789597852519-k4ye62.jpg":
    "Cour en enrobé devant des maisons de village, haie sur le côté",
  "1789597938960-yrmwf6.jpg":
    "Chemin d'accès en enrobé neuf menant à une maison au toit métallique, en lisière de forêt",
  "1789598112328-8m0tzq.jpg":
    "Enrobé neuf au pied d'un mur, arrêté par une rangée de pavés en granit",
  "1790097925534-y61oyj.jpg":
    "Enrobé neuf posé entre une bordure et un pavage en dalles béton grises",
  "1790098007360-qbbc5j.jpg":
    "Cour en enrobé avec regard à grille, chalet en bois et maisons de village au fond",
  "1790098054146-xey0zr.jpg":
    "Accès en enrobé neuf entre des bordures béton devant une maison, rubalise de chantier tendue",
  "1790098096494-7opt9r.jpg":
    "Cour en enrobé neuf devant une maison contemporaine et son garage, bordée de pelouse",
  "1790239671579-gwlm1z.jpg":
    "Cour en enrobé encadrée d'une bande de pavés clairs avec caniveau à grille, arrosoir posé au sol",
  "1790239678987-q5bxes.jpg":
    "Chemin en enrobé neuf le long d'un bardage bois, bordure en pavés gris",
  "1790763857966-052uj9.jpg":
    "Cour en enrobé neuf entre deux maisons, jusqu'au seuil d'un garage",
  "1794926070569-64t6fl.jpg":
    "Cour en enrobé neuf en pente au pied d'un escalier, forêt au fond",
  "1794926109860-dsiazh.jpg":
    "Enrobé neuf devant une porte de garage, avec un motif de carrés blancs peint au sol",
  "1794926328273-d322yt.jpg":
    "Enrobé neuf devant une maison jaune et son garage, bordé d'une rangée de pavés blancs",
  "1794926368611-kduabr.jpg":
    "Chemin en enrobé neuf longeant la façade d'une maison, bordé de bordures claires",
  "1794926398368-ad4lno.jpg":
    "Enrobé neuf autour d'un massif de terre délimité par une bordure claire",
  "1794926466258-yu0bvd.jpg":
    "Terrasse en enrobé neuf le long d'une maison, traces d'eau en surface, bordure béton",
  "1794926493849-w7r7ir.jpg":
    "Enrobé neuf devant une maison, rubalise de chantier tendue en travers",
  "1794926549806-6o50nl.jpg":
    "Grande cour en enrobé neuf bordée de bordures claires, arbres d'automne au fond",
  "1794926788633-w1tom1.jpg":
    "Bande d'enrobé neuf au pied d'un bardage bois, bordure béton côté pelouse",
  "1794926805620-ecfari.jpg":
    "Cour en enrobé neuf le long d'une maison, bordée de gravier",
  "1794926855893-5gjv7e.jpg":
    "Accès en enrobé neuf en courbe au pied d'un mur de soutènement, bordure en pavés et feuilles d'automne",
  "1794926895989-69eo46.jpg":
    "Chemin en enrobé neuf en pointe entre deux bordures en pavés clairs",
  "1794926929125-il6fkv.jpg":
    "Chemin d'accès en enrobé neuf le long d'une maison à bardage bois, arbres d'automne",
  "1794927216825-ixsmtk.jpg":
    "Parking en enrobé neuf avec marquage au sol, colline boisée au fond",
  "1794927275771-mvfoqx.jpg":
    "Parking en enrobé neuf à contre-jour, traces d'eau en surface",
  "1794927329958-3e2jdl.jpg":
    "Cour en enrobé neuf devant un garage à double porte, vue dégagée sur la vallée",
  "1794927390213-zhh9qw.jpg":
    "Chemin en enrobé neuf entre des haies jusqu'à une maison, à l'ombre des arbres",
  "1794927423868-3s3t59.jpg":
    "Chemin en enrobé neuf longeant des chalets à bardage bois",
  "1794927442025-7nd68r.jpg":
    "Enrobé neuf en courbe autour d'un massif planté, avec un lampadaire de jardin",
  "1794927478541-2mkuvm.jpg":
    "Chemin en enrobé neuf en pente le long d'une clôture, bordure en pavés de pierre claire",
  "1794927548976-0cw0c0.jpg":
    "Cour en enrobé neuf devant une maison blanche, cônes de chantier au fond",
  "1794927638786-twtl9q.jpg":
    "Rampe en enrobé neuf le long d'un muret béton et d'une haie",
  "1794927640079-abty5k.jpg":
    "Cour en enrobé neuf devant une maison à escalier extérieur, avec avaloir à grille",
  "1794927641125-p314ew.jpg":
    "Cour en enrobé neuf au pied d'une maison fleurie, bordée de pierres concassées",
  "1794927784335-2ofiy3.jpg":
    "Chemin en enrobé neuf en courbe devant des garages à portes en bois, sapins au fond",
  "1794927980105-9hskq9.jpg":
    "Enrobé neuf autour d'une ancienne dépendance en pierre à porte cintrée en bois",
};

/** Nom du fichier (dernier segment, sans requête) d'une URL de photo. */
function fileOf(url: string): string {
  const path = url.split(/[?#]/)[0];
  return path.slice(path.lastIndexOf("/") + 1);
}

/** Texte alternatif d'une photo de dossier : base > tableau > titre du dossier. */
export function photoAlt(url: string, altText: string | null | undefined, fallback: string): string {
  const fromDb = altText?.trim();
  if (fromDb) return fromDb;
  return PHOTO_ALT_BY_FILE[fileOf(url)] ?? fallback;
}
