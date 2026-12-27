# LIFE PANEL v5 — règles du projet

Appli personnelle (tâches, calendrier, finance, notes, documents, contacts), en français, sans bibliothèque ni outil
d'assemblage. Servie par GitHub Pages. Les données vivent dans le dépôt privé `delife-fr/life-panel-donnees` (`donnees.json`).

## Branches

- `main` : la **v5**, en service depuis la bascule du 24/11 (https://panel.alexishocini.fr/) ; GitHub Pages publie tout
  ce qui arrive sur `main`. L'ancienne **v4.9** est retirée du site depuis le 23/12 (à la demande : une copie restée sur le
  téléphone cassait la v5 hors ligne) ; elle n'existe plus que dans l'historique du dépôt.
- On travaille sur une branche (la branche `claude/…` d'une session, ou `beta`), puis on la fusionne dans `main` pour
  publier (une pull request par changement, fusionnée quand l'utilisateur le dit). Toujours partir de `main` à jour : des
  changements y arrivent parfois directement (le 24-25/11, ceux faits avec Grok : case Drive, nouvel arbre des chemins).
  `beta` n'a pas bougé depuis le 24/11 (31 publications de retard le 1/12) : la remettre au niveau de `main` avant de
  s'en servir.
- Référence v4.9 pour reprendre du code : dans l'historique, **`git show f8b8882426572505ee4d3250a807bf9bccb31956:v49/index.html`**
  (`git fetch origin <ce commit>` d'abord si le clone est court ; ne pas remettre le dossier) (sections A à Q : données, utilitaires, calculs, pages,
  routeur, fenêtres, actions, focus, palette, recherche, fichiers, Drive, synchro GitHub, notifications).
  Attention : depuis la bascule, `index.html` à la racine de `main` est la coquille de la v5.
- Le suivi de la refonte (décisions, lots, retours) est dans le document Claude Docs « Refonte LIFE PANEL » :
  https://claude.ai/artifact/6RU7D8ZMBrSZAmAgBwtZyG — on le relit (commentaires compris) avant de commencer un lot.

## Lancer en local

Les modules JavaScript ne se chargent pas depuis un fichier ouvert par double-clic : il faut un petit serveur.

```bash
python3 -m http.server 8765
```

puis http://127.0.0.1:8765/

**En ligne** : https://panel.alexishocini.fr/ (la v5, branche `main`). La synchro lit et écrit **un seul fichier de
données**, `donnees.json` (le `donnees-v5.json` de la bêta a été supprimé à la bascule).

Aperçu sans synchro : **toujours l'adresse figée sur un commit**,
`https://raw.githack.com/delife-fr/life-panel/<commit complet>/index.html`, à donner après chaque push. L'adresse d'une
branche (`…/main/index.html`) sert des fichiers de versions différentes (cache de raw.githack) : les imports échouent, la
page reste sur « Chargement… ».

## Les sections (décidées au tour 1)

| Section | Dossier | Couleur | Téléphone | Sous-menu |
| --- | --- | --- | --- | --- |
| Aujourd'hui | `aujourdhui` | bleu | onglet | — |
| Idées (l'Inbox de la v4.9) | `idees` | jaune | icône en haut | — (on range ou on supprime, pas d'archives) |
| Calendrier | `calendrier` | violet | onglet | 2 semaines · Mois · Agenda |
| Tâches | `taches` | vert | onglet | — (toutes les tâches ; les listes en puces qui filtrent) |
| Dossiers (les « projets » des données) | `dossiers` | orange | Plus | Ouverts · Fermés ; dans un dossier : ‹ Dossiers · Tâches · Rendez-vous · Notes · Documents · Dépenses · Contacts · Journal |
| Finance | `finance` | herbe | onglet | Mois · Année · Mouvements · À catégoriser · Comptes · Catégories |
| Météo (21/12) | `meteo` | cyan | Plus | Heure par heure · Jour par jour |
| Carnet | `carnet` | rose | Plus | Notes · Journal · Documents |
| Contacts | `contacts` | prune | Plus | — (filtres de la v4.8 en boutons au-dessus du tableau) |
| Réglages (icône en haut à droite) | `reglages` | gris | icône en haut | Données · Corbeille |

- **PC (à partir de 1 100 px)** : les sections en haut, le sous-menu de la section ouverte juste en dessous ; la barre prend
  la couleur de la section. À droite : Chercher (Ctrl K), Noter, Tags (T), Aide « ? », l'icône jour/nuit, Réglages
  (sous 1 600 px, Chercher et Noter en icônes).
- **Téléphone et tablette** : le titre de la section en haut, le sous-menu qui défile, 4 onglets en bas + « Plus », le bouton +.
  « Plus » ne montre ni Idées ni Réglages (23/12, à la demande) : ils sont déjà en icônes en haut à droite.
  Les icônes du haut sont serrées (36 px) et le nuage de la synchro n'y paraît qu'en cas d'erreur ou hors ligne : le titre
  doit tenir en entier jusqu'à 360 px de large.
- **Thème** : nuit par défaut ou jour, seulement par l'icône en haut à droite (pas de thème automatique, rien dans Réglages).

## Autres décisions (tour 1 et retours suivants, datés)

- Tout ce qui existe en v4.9 est gardé, sauf : priorités, Focus 25 min, tout budget (dossiers, comptes, catégories : les
  champs restent dans les données, jamais affichés), lien vers le Wiki (plus tard).
- **Dossier = super tag** : un élément est dans un seul dossier (champ `projet`, gardé tel quel pour la compatibilité).
  Tout élément peut y aller (entrées du journal comprises), sauf les idées. Couleur au choix.
- **Chemin des dossiers** (23/11, 2e retour) : Perso, Aviation, Maison, Santé… ne sont **pas des dossiers**, seulement un
  chemin (champ `chemin`, ex. ['Perso', 'Maison'] ; attention, le champ `dossier` des projets est le chemin Drive de la
  v3.13, et `parent` n'est plus utilisé). Les vrais dossiers sont au bout du chemin, l'utilisateur choisit leur chemin
  (fiche « Chemin » : une liste déroulante de l'arbre ; ou glisser le dossier sur un chemin de l'arbre). Page Dossiers :
  l'arbre des chemins à gauche (où créer, où ranger ; « Nouveau chemin… »), le tableau des dossiers de ce chemin. L'arbre de
  départ est la hiérarchie du 25/11 (voir « Hiérarchie des dossiers »), où **chaque nom est un chemin** (CHEMINS_DEPART,
  calculs.js) ; dès qu'on touche à l'arbre, il est recopié dans les données (`DB.chemins`). Un dossier ouvert : le
  sous-menu passe aux types (chacun compté), chacun le même tableau que dans sa section. Un dossier dont on n'a plus
  besoin est **fermé** (drapeau `archive`) et reste visible dans « Fermés ».
- **Idées** = l'Inbox : ni tags, ni dossier, ni archives ; une idée ne va nulle part, elle devient une tâche, une note,
  une dépense… ou elle est supprimée.
- **Tags** : la fenêtre Tags s'ouvre en haut à droite (étiquette) ou par la touche T, pas dans Réglages. Supprimer un tag
  le retire des éléments, les éléments restent.
- **Toutes les colonnes partout** : `noyau/colonnes.js` donne les colonnes de chaque type, les mêmes dans la section et dans
  la page d'un dossier (étapes, lien, montant…). Le dossier d'un élément = **un petit carré de couleur et son
  nom**, partout (pas de pastille autour) ; dans une fiche, le dossier se choisit dans une liste déroulante avec ces carrés,
  les dossiers par ordre alphabétique, **sans leur chemin** (il prenait trop de place). Les compteurs du sous-menu d'un
  dossier sont dans une petite pastille ronde.
- **Listes déroulantes** (2/12, à la demande : « sur tout le site ») : **jamais la liste du navigateur** (`<select>`,
  `<datalist>` : noire en thème nuit, sans couleur), toujours la liste maison de fiches.js, avec le carré du dossier ou la
  pastille de la catégorie : `deroulant(id, options, valeur, {vide, etiquette, nom…})` (valeur dans `data-valeur`, « change »
  envoyé par la boîte ; options `[v, texte]` ou `{v, texte, couleur}` ; `vide:null` = comme un `<select>` sans choix
  vide), `champChoix` quand on peut aussi écrire un nouveau nom (catégorie, compte). La liste est un popover placé par
  `placerListe` : sous le champ, ou au-dessus quand la place manque, jamais coupée par une fiche, au moins aussi large
  que le champ. Clavier comme la liste du navigateur (↓, Début, Fin, premières lettres d'un nom, Entrée, Échap).
- **Liens cliquables** (2/12, à la demande) : un lieu ou une adresse (rendez-vous, contact : `lien:'carte'` d'un champ de
  TYPES_ELEMENT) ouvre Google Maps ; un lien (rendez-vous, tâche, document : `drive:…` ouvre la recherche du Drive), un
  téléphone, un e-mail s'ouvrent aussi. Dans une fiche, un tel champ rempli se montre en lien bleu ; le crayon, un clic à côté du lien
  ou sur son libellé le rouvre pour l'écrire, et il redevient un lien quand on le quitte (`champLien`, fiches.js). Dans
  les tableaux de rendez-vous, Calendrier › Agenda et Aujourd'hui, le lieu est un lien Google Maps (`lienCarte`,
  affichage.js), et le lien d'un rendez-vous (la visio) aussi : colonne « Lien », à côté du lieu dans Aujourd'hui ;
  téléphone, e-mail et lien d'un document l'étaient déjà dans les tableaux. La valeur d'un **attribut libre** qui est une
  adresse web ou un e-mail est un lien, dans la fiche (champ « auto ») comme dans la ligne dépliée (`genreValeur`,
  `lienValeur`).
- **Cases à cocher carrées** (comme le prototype). **Aide « ? »** en haut à droite (modules/aide) : raccourcis et gestes,
  à tenir à jour quand un geste arrive. **Tags d'une fiche** (et, depuis le 26/11, **Personnes** d'un rendez-vous) :
  après chaque virgule, les tags existants (ou les contacts) sont proposés pendant la frappe, sans tenir compte des accents
  ni des majuscules (`data-suggerer="tags" | "personnes"` dans fiches.js ; jamais la liste `<datalist>` du navigateur,
  qui ne cherche que sur tout le champ et tient compte des accents).
- **Calendrier** : « Afficher » (24/11 : des cases sur une ligne, juste à droite de ‹ période › ; dans Agenda, juste à
  droite de la recherche ; sur téléphone, la ligne passe dessous) : Rendez-vous, Tâches, Dépenses, retenu sur cet appareil ; les dépenses (comptes pointés) sont cachées au départ, une ligne par jour avec le
  total, un clic montre le jour. Pas d'anniversaires ni d'échéances de documents (décision du tour 1).
- **Rendez-vous** : « Heure de » et Personnes, comme la v4.9 ; partout l'heure d'ici (heureIci, texteHeures), l'heure du
  fuseau entre parenthèses. **« Heure de » : n'importe quelle ville** (27/12, à la demande ; avant, Paris et Athènes
  seulement) : un `champChoix` où l'on tape la ville ; la liste montre « Là où je suis », Paris, Athènes, puis une ville par
  fuseau (villesFuseaux dans calculs.js, noms français dans noyau/fuseaux.js) ; une ville qui n'y est pas (Myconos, Miami)
  est cherchée chez Open-Meteo (chercherVilles de meteo.js), qui dit son fuseau. Les données ne gardent que le fuseau
  (`fuseau`, ex. « Europe/Athens »), jamais la ville tapée : c'est la ville du fuseau qui s'affiche ensuite.
  **Personnes** (26/11) : un contact se propose dès qu'un mot de son nom commence par ce qui est tapé (« letis » → «
  Létiss », comme la liste « @ » du journal) ; un nom tapé sans le choisir est gardé s'il ne désigne qu'un contact
  (contactDit). Une colonne « Personnes » (`personnes()` de colonnes.js, la même que celle du journal) dans tout tableau
  de rendez-vous (page d'un dossier) et dans Calendrier › Agenda ; la recherche globale et celle des tableaux trouvent
  un rendez-vous par ses personnes.
- **Repris de la v4.9 (23/11)** : import d'un relevé bancaire CSV (Finance › Mouvements, modules/finance/releve.js),
  import vCard (Contacts, modules/contacts/vcard.js), finances en CSV et retour à la copie de secours (Réglages › Données),
  « Renouvelé » et « Créer une tâche » dans la fiche d'un document, « Répéter » dans celle d'une dépense
  (`boutons` d'un type dans TYPES_ELEMENT). Choisir un fichier, en télécharger un : noyau/fichiers.js.
- **Synchro GitHub** (lot 1, noyau/synchro.js) : celle de la v4.9 (lecture à l'ouverture, au retour, toutes les 30 s ;
  écriture 2,5 s après une modification ; fusion à trois ; une fiche ouverte retarde ce qui vient d'ailleurs). Une icône
  nuage dans la barre du haut quand elle est active (clic = synchroniser). Jamais sur raw.githack (adresse partagée),
  jamais pendant les exemples (`reglages.demo`), jamais un envoi de données vides. Réglages › Données : se connecter,
  changer la clé, arrêter. La clé de la v4.9 est reprise telle quelle (mêmes noms de stockage) ; une clé gardée par
  l'ancienne bêta (base « lifepanel-v5-beta ») est proposée en un clic (cleV49, nom historique). Une erreur 5xx de GitHub
  (panne de son côté, ex. le 25/11) : message « panne passagère », la synchro réessaie toute seule toutes les 30 s ; rien
  n'est perdu, les modifications restent dans le navigateur.
- **Rappels et notifications** (24/11, noyau/notifications.js) : le moteur ne change pas (robot du dépôt privé, lancé
  toutes les 30 min par cron-job.org, push du navigateur : rien à laisser ouvert ; précision ± 30 min, suffisante).
  Réglages › Données › Notifications : activer sur cet appareil, mode (tout, résumé, rien), essayer, désactiver. Un
  appareil est reconnu par son **abonnement push**, porté par le service worker de la racine du site (celui de la v5 a
  remplacé celui de la v4.9 sans changer l'inscription) : jamais de doublon. La clé (cle-publique.txt) existe déjà : pas
  de « Préparer les notifications » en v5.
- **Service worker v5** (sw.js) : le réseau d'abord (revalidé), la copie sans réseau ; cache « lp5-site » ; il
  efface les copies de la v4.9 (« lifepanel-… »). **Ne chercher que dans « lp5-site »** (jamais `caches.match`, qui
  cherche dans toutes les copies : 23/12, hors ligne, « Plus » et toutes les fiches ne s'ouvraient plus sur le téléphone, la
  copie de la v4.9 rendait la page d'accueil du 24/11, sans les `<dialog>` du 2/12). **Réseau faible** (23/12 : l'ouverture
  attendait 3 s à chaque étape, 9 s en tout, ou sans fin) : un fichier pas arrivé en entier en 2 s vient de la copie, et tous les
  suivants de cette page aussi, sans attendre ; une demande sans réponse est coupée après 10 s ; push et clic sur une notification comme la v4.9. **Manifeste** : raccourcis « Nouvelle
  idée » (`?action=inbox` → Noter, Idée) et « Nouvelle dépense » (`?action=depense`), « Partager → LIFE PANEL » (Noter).
- **Corbeille** gardée (Réglages › Corbeille, 30 jours, « Vider la corbeille » juste à droite de la recherche, option
  `outilsCote` du tableau) ; seules les archives sont parties. **Un dossier ou une liste supprimé garde ses liens** (27/12 :
  un dossier remis revenait vide) : `retirer` note dans la corbeille ce qu'il contenait (`liens`, tous les types de
  LIENS_PROJET, journal compris), « Remettre » et « Annuler » le lui rendent (remettreLiens), sauf ce qui a été rangé ailleurs
  entre-temps. **« Remettre » n'efface jamais une version** (27/12) : si l'élément est toujours là (version écartée par la
  synchro, `remplacee: true`), les deux s'échangent, l'actuelle va dans la corbeille avec `remplacee: true` ; même contenu
  (dates de l'appli à part) : l'appli le dit et ne touche à rien.
- **Aujourd'hui** : une tuile Finance (dépensé ce mois-ci, comptes pointés, anneau par catégorie), comme la v4.9.
  PC (24/11) : trois colonnes, Aujourd'hui | Finance | À ranger et À venir ; téléphone : les uns sous les autres.
- **Notes** : la fiche (grande) montre la note mise en forme par la liseuse Markdown de la v4.9 (noyau/markdown.js) :
  « Lire » / « Écrire », cases « - [ ] » cochables, [[Titre]] ouvre la note ou le contact (crée la note qui manque).
- **Largeur** (24/11) : les pages prennent toute la largeur de l'écran (plus de max-width en px) ; seules les lignes
  « ajouter vite » gardent 640 px. **Rien ne dépasse de l'écran** (2/12 : une adresse web collée dans une idée élargissait
  la page du téléphone, et la fiche s'ouvrait à cette largeur) : un mot trop long passe à la ligne (`overflow-wrap:
  break-word` sur body) ; un élément flex qui contient du texte prend `min-width:0` ; ne pas compter sur
  `overflow-x:hidden` (celui de body n'empêche pas le téléphone d'élargir la page). Vérifier sur 320 px de large : `innerWidth` doit rester 320 (il grandit quand la page déborde).
- **Arbre des chemins** : les traits ├ └ │ de la hiérarchie (Dossiers). L'utilisateur le range lui-même (24/11) : glisser
  un chemin sur un autre (il passe dessous, avec ses sous-chemins et ses dossiers ; sur « Tous les dossiers » : racine),
  croix à droite du nom pour le supprimer (ses dossiers remontent dans le parent), « Annuler » dans le message
  (supprimerChemin, deplacerChemin dans calculs.js).
- **Dossiers sur téléphone** : l'arbre des chemins se replie (flèche « Chemins »), replié au départ, retenu sur l'appareil.
- **Hiérarchie des dossiers** (changée le 25/11, à la demande) : tous ses noms sont des chemins, les dossiers se créent au
  bout. Racine : À trier, Archives, Aviation, Perso. Aviation : Licences (EASA, FAA), Médical, Formations, Carnet de vol,
  Employeurs (UMS), Candidatures, Documentation. Perso : Administratif (Identité, État civil, Diplômes, Juridique,
  Protection sociale : Sécurité sociale, Chômage), Finances (Banques, Placements, Crédits, Impôts, Assurances, Retraite),
  Logements, Abonnements, Transports, Santé, Numérique (Appareils, Logiciels et licences), Loisirs (JDR, Jeux, Livres),
  Voyages. L'arbre du 24/11 déjà copié dans les données est repris une fois (`DB.arbre = 2`, adopterArbre dans calculs.js,
  appelé après chaque remplacer()) : les branches qui n'existent plus disparaissent, un chemin ajouté à la main reste, et
  le chemin d'un dossier déjà créé n'est pas déplacé. Fait sur les vraies données le 25/11. Pour changer encore la
  hiérarchie de départ : nouveau CHEMINS_DEPART, l'actuel gardé pour le reconnaître, et `arbre: 3`.
- **Couleurs** des catégories et des dossiers (4/12, à la demande : « pas assez de couleurs », deux catégories avaient le
  même vert rayé) : **23 teintes unies, plus de rayures** (COULEURS_CAT ; TEINTES = elles + le gris, dans donnees.js), les
  jetons `--t-…` de jetons.css, à part des `--c-…` de l'interface (sections, types). Calculées pour que deux d'entre elles ne
  se ressemblent jamais (écart OKLab ≥ 12 ; l'ancien rouge et l'ancien orange étaient à 5,7). **Jamais deux catégories de la
  même couleur** (tant qu'il y en a 23 au plus) : à la lecture, une couleur rayée de la v4.9, le gris (« À catégoriser ») ou
  un doublon devient une teinte libre (colorerCategories) ; dans la fiche d'une catégorie, choisir une couleur déjà prise
  échange les deux, et le survol d'une pastille dit à quelle catégorie elle est.
- **Météo** (21/12, à la demande ; maquette A choisie sur le canevas « Maquettes météo LIFE PANEL »,
  https://claude.ai/artifact/RvV3PmkLWMVMxSjHLvwgah) : prévisions d'**Open-Meteo** (gratuit, sans clé ; modèles de
  Météo-France pour la France), demandées depuis le navigateur (CSP : `api.open-meteo.com`, `geocoding-api.open-meteo.com`).
  L'essentiel seulement : pas de radar, pas d'indices rhume ou grippe, 15 jours au plus. **Heure par heure** : les 24
  prochaines heures en liste, une colonne par jour, le lever et le coucher du soleil à leur place ; **Jour par jour** :
  15 colonnes, une barre du minimum au maximum (même échelle), qui défilent de côté sur téléphone. Les heures sont celles
  de la ville. **Villes** : dans les données (`DB.meteo = {villes, ville}`, formeMeteo dans donnees.js ; absent tant qu'on
  n'a rien changé = Levallois-Perret seule), la première est la principale ; la liste en haut à droite de la section
  choisit la ville, « Ajouter ou gérer les villes… » ouvre la fiche Villes (recherche par nom, principale, retirer,
  « Annuler »). La **tuile** de l'accueil (maquette A : maintenant, max et min du jour, les 6 prochaines heures) montre la
  ville choisie ; elle est sous « À ranger » en attendant que l'accueil soit repensé (à décider avec l'utilisateur). Les
  prévisions reçues restent sur l'appareil 30 min (localStorage `lifepanel-v5.meteo`), jamais synchronisées.
- **Finance** : le tableau des mouvements, « Par catégorie » et « Mois par mois » se plient (flèche) ; Comptes : colonne
  « Pointé : oui / non » (la case de la v4.9 qui laisse un compte, ex. l'épargne, hors des totaux) ; la couleur d'une
  catégorie se choisit sur des pastilles. Les calculs et l'anneau sont dans noyau/finance.js (Finance et Aujourd'hui).
- **À catégoriser** (Finance, 25/11 ; avant, en bas de Idées) : les dépenses sans catégorie, leur nombre dans une pastille
  du sous-menu. Le bouton bleu met la catégorie proposée (categorieProposee : l'habitude du même libellé, puis les
  mots-clés ; l'utilisateur y tient), « Autre… » en choisit une autre, « Accepter les propositions » pour toutes.
  **Pas de glisser-déposer sur des catégories** (la rangée de catégories prenait trop de place). Aujourd'hui › À ranger
  mène aux idées et à cette page.
- **Google Drive** (24/11, noyau/drive.js) : connexion au compte Google (OAuth « token », projet Google Cloud « LIFE PANEL »
  en statut Test, client ID dans drive.js, accès d'une heure gardé dans ce navigateur, « Reconnecter » ensuite ; en statut
  Test, Google redemande l'accord 7 jours après l'avoir donné). Se connecter recharge la page (aller-retour chez Google).
  **Carnet › Documents = l'explorateur du Drive** (26/11, comme celui de Windows) : à gauche l'arbre des dossiers du Drive
  (« Mon Drive », flèches pour déplier, retenues sur l'appareil `documents.ouverts` ; replié sur téléphone), à droite le
  contenu du dossier choisi (`#/carnet/documents?d=ID`) : sous-dossiers puis fichiers dans le tableau commun (Nom, Type,
  Dossier LIFE PANEL, Modifié ; la recherche regarde le dossier et tous ses sous-dossiers). **Tout se fait vraiment dans le
  Drive** (drive.js : deplacerDrive, creerDossierDrive, renommerDrive, corbeilleDrive) : glisser un fichier ou un dossier
  sur un dossier (arbre ou tableau) le déplace, « Nouveau dossier… », renommer dans la fiche, « Supprimer dans Drive » =
  la corbeille de Google Drive (30 jours) ; « Annuler » après chaque geste. **Deux arbres séparés** : celui des Dossiers
  LIFE PANEL (section Dossiers) ne sert qu'à voir les dossiers ; celui du Drive vient du Drive. Un fichier peut être
  **relié** à un dossier LIFE PANEL (fiche du fichier ou Ctrl + clic › « Dossier LIFE PANEL… ») : une fiche document liée
  (`driveId`), visible dans la page du dossier. **Supprimer cette fiche dans l'appli défait seulement le lien** (bouton
  « Retirer le lien »), jamais le fichier ; un fichier supprimé dans le Drive emporte sa fiche liée (« Annuler » remet
  tout). Les documents créés dans LIFE PANEL (sans fichier Drive, ex. passeport avec échéance) : l'entrée « Créés dans
  LIFE PANEL » en haut de l'arbre, s'il y en a. Plus de case « Drive » ni de « Pas encore rangés » (26/11).
  **Une fiche sans `driveId` dont le lien mène à un fichier du Drive est reconnue** (27/12 : la plupart des documents sont
  dans ce cas ; les relier créait un doublon) : idDuLien (drive.js) lit l'identifiant dans `url`, ficheDe (carnet) trouve la
  fiche. Rien n'est écrit dans les données, et elle n'est pas traitée comme une fiche reliée : son titre reste celui de
  l'utilisateur (majNoms et renommer ne suivent que `driveId`), « aucun » dossier ne la supprime pas, et elle reste si le
  fichier est supprimé dans le Drive (elle revient dans « Créés dans LIFE PANEL »).
- **Plus d'archives** (23/11) : pas de page Archives. Une tâche faite reste visible, barrée, en bas du tableau ; notes,
  documents et contacts archivés en v4.9 sont affichés comme les autres (le drapeau reste dans les données).
- **Contacts** (23/11) : plus d'« À lui dire », « À répondre », « Idées de cadeaux », « Nouvelles », « Dernier échange »,
  « À relancer » ni « Je lui ai parlé aujourd'hui » à l'écran (gardés dans les données) ; la fiche montre les lignes du
  journal qui citent le contact (@Nom).
- **La puce d'un dossier** est un lien vers le dossier, partout.
- **Accessibilité** (2/12, audit Modern Web Guidance) : un élément cliquable qui n'est pas un bouton porte
  `role="button" tabindex="0"` (Entrée et Espace l'ouvrent, interface.js) ; dans un `<li>` ou une ligne qui contient un
  lien, c'est le titre qui est le bouton, la ligne garde son `data-action` pour la souris. Une liste de propositions sous
  un champ : `majPropositions` (outils.js). Une suppression : `confirmer({…, danger:true})` met le clavier sur
  « Annuler ». Un texte teinté par la section : `color-mix(… var(--section) var(--part-section) …)` ; le rouge d'un
  bouton : `--critique-plein`. Jamais `outline:none` sur un champ : `outline:2px solid transparent` (contraste élevé).
  Suite (2/12, priorités faibles) : **tailles de texte en rem** (jamais en px ; `<meta name="text-scale">` suit la taille
  choisie dans le téléphone ; une boîte qui contient du texte prend `min-height`, pas `height`), **cibles de 24 px au
  moins** au doigt (`@media (pointer:coarse)`), un Entrée géré à la main ignore `e.isComposing` (clavier Android), une
  colonne sans titre a un nom caché (`sr` d'une colonne, « Actions » par défaut), lien « Aller au contenu » (premier Tab).
  **Fenêtres** : la fiche et la confirmation sont des `<dialog>` ouverts par `showModal()` (fond inerte, Échap, retour,
  clavier rendu : le navigateur), clic à côté par `closedby="any"` (à la main pour Safari) ; le message du bas est un
  popover « manual » qui entre dans la fenêtre ouverte (`placerToast`), sinon « Annuler » serait inerte. **Chargement** :
  `index.html` liste tous les fichiers du démarrage (`modulepreload`, feuilles des sections) : un nouveau fichier JS ou
  CSS de section s'y ajoute.
- **Exemples** : Réglages › Données › « Charger des exemples » (modules/reglages/exemples.js) remplace les données de ce
  navigateur par des données fictives (synchro coupée tant qu'elles sont là, « Annuler » dans le message) ; à enrichir
  quand une fonction arrive.
- **Tags sur tout élément** sauf les idées ; la fenêtre Tags de la v4.7 pour les gérer (en haut à droite).
- **Capture rapide dans chaque section** : une ligne, Entrée, c'est créé, les détails après. Le bouton + (« Noter ») :
  **« Idée » choisi par défaut** (24/11), Entrée et c'est dans Idées ; « Auto » (l'ancien « Deviner ») garde la phrase
  devinée de la v4.9 (« essence 45 » → une dépense), les autres puces forcent le type. **Une date sans année** (« 12/11 »,
  « le 20 », « 12 novembre ») est la dernière passée pour une dépense (27/12), la prochaine pour une tâche ou un rendez-vous
  (`passe` de lireQuand, capture.js).
- **Journal** (Carnet) : une ou deux phrases datées ; « @ » ouvre la liste des contacts pendant la frappe, « # » les tags,
  partout où l'on écrit une entrée (Carnet, page d'un dossier, fiche : noyau/mentions.js, `champAjout(…, {mentions:true})`).
  Pas de champ « Personnes » dans la fiche (24/11) : les personnes d'une entrée sont celles citées avec « @ » dans le texte.
- **Attributs libres** sur tout élément : un nom et une valeur inventés, dans la fiche. **Pas de colonne** (5/12, à la
  demande : une colonne par attribut en faisait trop) : un **repère après le titre** (pastille grise, icône liste et flèche,
  `details-btn`) déplie sous la ligne les attributs et, pour une tâche, sa note ; un nouveau clic replie, retenu le temps
  de la visite. Ce sont les colonnes `detail:true` de colonnes.js (le tableau les met dans la ligne dépliée, jamais en
  colonne ; ni tri ni titre). La recherche des tableaux et la grande recherche les trouvent toujours.
- **Des tableaux partout** (tâches, dépenses, notes, journal, documents, contacts, dossiers, agenda, tags, corbeille,
  recherche) : un seul composant de tableau dans le noyau, avec sa recherche (même syntaxe que la grande barre : `#tag`…),
  ses colonnes triables, un affichage par paquets de 50 ; sur téléphone, une carte par ligne (tant pis si c'est chargé).
  **Pas de bouton « Colonnes »** (décision du 23/11) : une colonne s'affiche si au moins une ligne a quelque chose à y
  montrer (`garder:true` pour l'afficher quand même, ex. la Date des tâches).
- **Ne rien ajouter qui n'a pas été demandé** (23/11) : pas de raccourcis « Aujourd'hui, Demain, Samedi », pas de bande
  de dépôt, pas de texte d'aide en plus. La date d'une tâche se donne dans sa fiche ou en la glissant sur le Calendrier.
- **Tâches au plus simple** (24/11 : les tâches faites dans un second tableau « Faites », qui se replie, retenu sur l'appareil ; pareil dans la page d'un dossier depuis le 26/11 ; un seul champ de recherche pour les deux tableaux, option `rechercheDe` du tableau ; « Faites » replié s'ouvre tout seul pendant une recherche qui y trouve quelque chose, et se replie champ vidé, sans changer le choix gardé) : un tableau, une colonne Date (un tiret sans date), aucun regroupement par jour, ni statut,
  ni notation, **sans sous-menu** : toutes les tâches, celles des listes comprises (colonne Liste triable) ; une tâche
  faite reste barrée en bas. Les listes en puces au-dessus : un clic filtre (`#/taches?liste=ID`, l'adresse de la v4.9),
  « Nouvelle liste… » en une ligne ; chaque puce reçoit les tâches glissées. Étapes dans la fiche (« 1/3 » dans le tableau).
  **Lien et Note** (5/12, à la demande) : deux vrais champs de la fiche (le lien montré en lien, comme celui d'un
  rendez-vous). Le lien a sa colonne « Lien » (un clic l'ouvre) ; la note se déplie sous la ligne (repère des attributs).
  Avant, l'utilisateur les tapait en attributs « Lien » et « Note » : à la lecture, un tel attribut passe dans le champ
  encore vide (lienEtNote, donnees.js ; fait sur les vraies données le 5/12 : deux tâches).
- **Sélection sur PC** (composant tableau, `selection`) : Ctrl + clic, Maj + clic, Échap ; une barre flottante en bas
  propose les actions ; glisser une ligne choisie emporte toute la sélection.
- **Fiches au centre** : une grande tuile au milieu de l'écran, le site en arrière-plan (comme la modale de la v4.9) ;
  pas de panneau à droite. Sur téléphone, plein écran depuis le bas. Un `<dialog>` natif depuis le 2/12 (voir Accessibilité).
- **Glisser-déposer partout où c'est naturel** (moteur du prototype, souris et doigt), toujours doublé d'un bouton.
- **Documents et Drive** : voir « Google Drive » ; un ancien lien `drive:PERSO/…` (v4.9) ouvre la recherche de Google Drive.
- **Journal** : nouvelle liste `journal` dans les données ({date, texte, contacts, tags, projet}) ; la seule différence avec
  la lecture de la v4.9 (vérifié avant la bascule).
- **Téléphone** : à décider par Claude, l'utilisateur pense d'abord au PC.
- **Recherche** : pour chercher, pas pour créer ; Entrée ouvre la page de résultats de la v4.9, tous types, #tag compris
  (TEXTES de modules/recherche : un rendez-vous se trouve aussi par le nom de ses personnes, une entrée du journal par ses
  « @Nom »).
- **Finance** : celle de la v4.9, dont le graphique par catégorie et le clic qui retire une catégorie du calcul.
- **Contacts** : le tableau de la v4.8.
- Plus tard (modules à activer) : Objectifs, Rappels à part, Inventaire, routines, filtres enregistrés, factures, soldes,
  imports Todoist/Keep. Retirés : Revue, Santé, Médias, Semaines, engagements.

## Architecture

```
index.html            la coquille : conteneurs vides (fiche et confirmation en <dialog>), règle de sécurité (CSP), feuilles
                      de style du noyau, app.js, la liste des fichiers à précharger (modulepreload)
app.js                le démarrage : actions et clavier, sections, coquille, lecture des données, premier affichage
noyau/
  outils.js           texte, dates à l'heure locale, montants (repris de la v4.9)
  donnees.js          FORMES, normaliser, DB, modifie(), remplacer(), ajouter(), retirer() (corbeille), entretien
  calculs.js          calculs partagés : tâches du jour, dates d'un événement, anniversaires, documents, catégories, dossiers
  stockage.js         IndexedDB + copie localStorage, délais maximum, copie de secours, autres onglets
  adresses.js         #/nom/arg?params, anciennes adresses traduites (ALIAS)
  modules.js          le registre des sections (format d'un module décrit en tête du fichier)
  interface.js        coquille, rendre(), sous-menu, couleur de section, fiche au centre (ouvrirFiche), confirmer(), toast(),
                      champAjout() (ligne « ajouter vite »), thème, clics, clavier
  tableau.js          le tableau commun (recherche, tri, colonnes vides cachées, détails dépliés sous la ligne, paquets de 50,
                      sélection Ctrl + clic, cartes sur téléphone ; un tableau qui se plie, une recherche partagée entre
                      deux tableaux avec rechercheDe, un dépôt sur certaines lignes seulement avec depot:x => …)
  affichage.js        dossier (carré de couleur + nom), tags, lien de document (Drive compris), téléphone, e-mail, lieu
                      (Google Maps)
  finance.js          comptes pointés, dépenses d'une période, l'anneau par catégorie (Finance et Aujourd'hui)
  fichiers.js         choisir un fichier sur l'appareil (texte décodé), en télécharger un, cellule CSV
  synchro.js          la synchro GitHub de la v4.9 (donnees.json), l'icône nuage
  notifications.js    les rappels sur cet appareil : abonnement push, mode (tout, résumé, rien), essai, désinscription
  drive.js            Google Drive : connexion, dossiers et fichiers (parents), déplacer, créer, renommer, corbeille, type
  fuseaux.js          le nom français de la ville de chaque fuseau horaire (« Heure de » d'un rendez-vous)
  meteo.js            la météo (Open-Meteo) : villes (DB.meteo), prévisions gardées sur l'appareil, icônes en couleur,
                      la tuile de l'accueil ; la section Météo (modules/meteo) dessine le reste
  colonnes.js         les colonnes de chaque type d'élément et le texte où chercher, communs à tous les tableaux
  glisser.js          le glisser-déposer (souris et doigt) : glisserType(type, {depot}), [data-glisser], [data-depot]
  fiches.js           la fiche de chaque type d'élément (TYPES_ELEMENT), avec dossier, tags et attributs libres ; ce qui
                      est proposé après chaque virgule (tags, personnes) ; « Retirer le lien » d'un document lié au Drive ;
                      la liste déroulante du site (deroulant, champChoix, placerListe) ; les champs montrés en lien
  capture.js          « Noter » en une phrase (bouton +, touche C), et le rangement d'une idée
  mentions.js         « @ » (contacts) et « # » (tags) proposés pendant la frappe d'une entrée du journal
  markdown.js         la liseuse Markdown de la v4.9 (md, basculerCaseMd), [[liens]] entre notes
  preferences.js      réglages de CET appareil (thème…), jamais synchronisés
  icones.js           ico('agenda', 18)
  theme-avant.js      pose le thème avant le premier affichage (script bloquant, seul script classique)
  styles/             jetons.css (couleurs, thèmes, polices), base.css, coquille.css, composants.css (pièces communes)
  polices/            Inter, Barlow Condensed (licence SIL OFL)
modules/
  liste.js            les sections actives
  <section>/          module.js (+ <section>.css si styles:true) ; recherche/ (Ctrl K, résultats), tags/ (la fenêtre Tags) et
                      aide/ (« ? ») ne sont pas des sections ; reglages/exemples.js = les données fictives,
                      finance/releve.js = l'import d'un relevé, contacts/vcard.js = l'import vCard
sw.js, manifest.webmanifest   hors ligne, installation, notifications, raccourcis Android (lot 1)
icons/                les icônes de l'appli et des raccourcis Android
CNAME                 panel.alexishocini.fr (GitHub Pages)
```

Les modules ne s'importent **jamais** entre eux : ils passent par le noyau. Une page est une fonction qui renvoie du HTML
(texte) ; `apres` branche ce qui doit l'être ; les clics passent par `data-action` et le registre.

## Règles

- **Économiser** (demande de l'utilisateur) : reprendre le code de la v4.9 (dans l'historique, voir « Branches ») et du prototype plutôt que
  réécrire ; tests et captures d'écran seulement là où ça change.

- **Données : rien n'est perdu.** `FORMES` garde les champs inconnus (`{...x, champs vérifiés}`), `normaliser` garde les
  clés inconnues et reste idempotent. Toute nouvelle donnée passe par `FORMES` (lecture comme création).
  Vérifié : la v5 lit le vrai `donnees.json` exactement comme la v4.9.
- **VERSION** des données : 24 depuis la bascule (la v4.9 refuse de synchroniser un fichier plus récent qu'elle).
- **Stockage** : `noyau/stockage.js` (`NOMS`) utilise les noms de la v4.9, **à ne jamais renommer** : ce sont les vraies données (base `lifepanel`, magasin `poignees`, copie
  `lifepanel`, mêmes clés et formats) : à la bascule, chaque appareil a gardé ses données, sa clé GitHub et sa base de synchro.
- **Jamais d'écriture avant la lecture** : tant que `etat.donnees !== 'pretes'`, `ecrire()` ne fait rien.
- **Sécurité** : aucun script en ligne ni `onclick=` (la CSP n'autorise que les fichiers du site) ; toute donnée affichée
  passe par `esc()` ; un lien venu des données passe par `normaliserLien()`.
- **Couleurs** : seulement les jetons de `noyau/styles/jetons.css`, jamais une couleur en dur dans un module ;
  `var(--section)` = la couleur de la section ouverte.
- **Langue** : noms, commentaires et textes en français. Les commentaires disent pourquoi, pas ce que fait la ligne.
- **Calme** : peu de texte à l'écran, pas de chiffres techniques, ce qu'il y a à faire aujourd'hui d'abord.
- **Tri des tableaux** : `localeCompare` avec `numeric:true` ; une clé date + heure garde un espace entre les deux
  (« 2026-11-23 10:00 »), sinon « 23 » et « 10 » se collent en un seul nombre.

## Compatibilité à garder

- Adresses de la v4.9 et du prototype : `noyau/adresses.js` (ALIAS). Le robot des rappels ouvre `#/aujourdhui`, `#/taches`,
  `#/donnees`, `#/evenement/ID` ; elles doivent continuer de mener à la bonne page.
- Raccourcis Android du manifeste : `?action=inbox` et `?action=depense` (app.js, ouvertureDepuisAndroid).
- Le robot (`life-panel-donnees/notifications/rappels.js`) lit `donnees.json` : toute nouvelle forme d'événement ou de tâche
  qui doit déclencher un rappel doit y être ajoutée aussi.
- La **compétence Claude « life-panel »** (SKILL.md + ajout.py ; mise à jour pour la v5 le 26/11 ; **depuis le 9/12, sa
  source est dans le dépôt privé, `competence/life-panel/`** : avant, elle n'était que sur le compte Claude de
  l'utilisateur, et le lien et la note d'une tâche, écrits le 5/12, n'y avaient jamais été chargés : refaits le 9/12)
  écrit aussi `donnees.json` : ce que l'utilisateur dicte sur son téléphone
  (journal avec @, dépenses, tâches, rendez-vous, notes, documents, contacts, idées, dossiers), avec les formes de
  `FORMES`. Elle refuse d'écrire une VERSION plus récente que la sienne (`VERSION_MAX = 24`) : une nouvelle VERSION ou
  une nouvelle forme d'élément → lui faire suivre dans `competence/life-panel/ajout.py`, puis un nouveau zip, fait sur
  le PC par « Fabriquer la competence.bat » (dossier du MCP : le zip emporte la clé de la compétence, il ne se fait que
  là), que l'utilisateur recharge dans l'appli Claude.
  **Depuis le 4/12**, elle met aussi à jour ce qui existe, d'après un récit de
  la journée : `--chercher MOT…` (une ligne par élément trouvé, avec son id), `{"modifier": ID, champs…}` (mêmes champs
  qu'à l'ajout, plus `fait`, `sauter` d'un rendez-vous qui se répète, `ferme` d'un dossier), `{"supprimer": ID}` (la
  corbeille, comme l'appli), « annule » par la ligne `ANNULER {…}` de chaque écriture. **Demande de l'utilisateur** (il
  dicte à l'oral sur l'appli Claude Android) : rien de ce qui existe ne change sans son accord ; `--apercu` d'abord,
  montré ligne par ligne, très court (✓ faite, ✎ avant → après, ✗ supprimée, + ajout), puis « OK ? ». Un changement de
  `FORMES` (champ d'une tâche, d'un rendez-vous…) touche aussi `modifier_element` du script.
- Le **serveur MCP LIFE PANEL** (9/12, dépôt privé, `mcp/`, pour Claude Desktop sur le PC ; le 4/12, un MCP avait été
  jugé inutile, mais la compétence ne fait que ranger : elle ne répond ni aux questions sur les données, ni aux bilans)
  lit `donnees.json` sur GitHub et y écrit avec le **même `ajout.py`** que la compétence : un aperçu, puis un jeton (rien
  n'est écrit si l'aperçu a changé entre-temps), synchro « Claude Desktop », commits « MCP · … ». Ses calculs
  (`mcp/vues.py`) reprennent ceux de l'appli : comptes pointés (`dansStats`), catégorie proposée (`INDICES`, l'habitude),
  répétitions (`occurrences`), anniversaires, échéances des documents. **Version 1.2.0** (27/12) : il organise aussi les
  comptes, catégories, listes, tags et chemins, et remet de la corbeille (classe `Organiser` de `ajout.py`, qui reproduit
  les règles de l'appli : **à suivre si elles changent**, dont celles de la corbeille du 27/12, voir « Corbeille ») ;
  l'aperçu (`apercu`, `apercu_annulation`) et l'écriture (`enregistrer`, `defaire`) sont des outils séparés. **Un
  changement de ces calculs ou de `FORMES` → le suivre dans `vues.py` ou `ajout.py`**, puis `node tests/lancer.js mcp`
  (dépôt privé : `calculs.js` compare au code de l'appli, sur les vraies données), puis « Mettre a jour.bat » sur le PC
  (et le zip de la compétence si `ajout.py` a changé).
