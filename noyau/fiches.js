/* LIFE PANEL v5 · noyau/fiches.js
   La fiche d'un élément, dans la grande tuile du centre : un seul formulaire, décrit type par type (CHAMPS).
   - Un élément existant s'enregistre tout seul à chaque changement (champ quitté, case cochée) ; un nouvel élément attend
     « Ajouter ». Supprimer = corbeille (30 jours), avec « Annuler » dans le message.
   - Sur tout élément : son dossier (le « super tag »), ses tags et des attributs libres (un nom, une valeur inventés).
   Les sections enrichiront leur fiche dans leur lot ; celle-ci sert partout dès maintenant (capture, Idées, Aujourd'hui). */
import {esc, dateISO, maintenant, aujourdhui, propreNom, cleNom, dateCourte, versDate, iso, norm, majPropositions} from './outils.js';
import {ico} from './icones.js';
import {DB, FORMES, fuseauValide, ajouter, modifie, retirer, assurerCategorie, assurerCompte, TEINTES, normaliserLien} from './donnees.js';
import {adresseCarte, adresseDocument, genreValeur} from './affichage.js';
import {dossiersActifs, arbreChemins, lireChemin, couleurDossier, tousLesTags, listesTriees, categoriesFrequentes, couleurCategorie, compteParDefaut, toucherDossier, cocherTache, etatDocument, nomFuseau, villesFuseaux, contactsCites} from './calculs.js';
import {chercherVilles} from './meteo.js';
import {ouvrirFiche, fermerFiche, toast} from './interface.js';
import {actionNoyau} from './modules.js';
import {md, basculerCaseMd} from './markdown.js';
import {renommerDrive, messageDrive} from './drive.js';

const COMMUNS = [{c:'projet', t:'Dossier', k:'dossier'}, {c:'tags', t:'Tags', k:'tags'}, {c:'attributs', t:'Attributs', k:'attributs'}];
export const TYPES_ELEMENT = {
  inbox:{nom:'Idée', une:'une idée', champs:[{c:'text', t:'Idée', k:'zone', lignes:3}]},   /* une idée ne va nulle part : elle devient autre chose */
  taches:{nom:'Tâche', une:'une tâche', champs:[{c:'nom', t:'Tâche', k:'texte'}, {c:'fait', t:'Faite', k:'case'}, {c:'date', t:'Date', k:'date', demi:true}, {c:'heure', t:'Heure', k:'heure', demi:true},
    {c:'liste', t:'Liste', k:'liste'}, {c:'lien', t:'Lien (page web)', k:'url'}, {c:'etapes', t:'Étapes', k:'cases'}, {c:'note', t:'Note', k:'zone', lignes:3}, ...COMMUNS]},
  evenements:{nom:'Rendez-vous', une:'un rendez-vous', champs:[{c:'titre', t:'Titre', k:'texte'}, {c:'date', t:'Date', k:'date', demi:true}, {c:'heure', t:'Début', k:'heure', quart:true}, {c:'fin', t:'Fin', k:'heure', quart:true},
    {c:'freq', t:'Répétition', k:'choix', options:[['', 'Aucune'], ['semaine', 'Chaque semaine'], ['mois', 'Chaque mois'], ['an', 'Chaque année']], demi:true, lit:x => (x.recurrence || {}).freq || ''},
    {c:'jusqua', t:'Jusqu’au (si répété)', k:'date', demi:true, lit:x => (x.recurrence || {}).jusqua || ''},
    {c:'rappel', t:'Rappel', k:'choix', options:[['', 'Aucun'], ['15', '15 min avant'], ['60', '1 h avant'], ['1440', 'La veille']], demi:true},
    {c:'fuseau', t:'Heure de', k:'fuseau', demi:true},
    {c:'lieu', t:'Lieu', k:'texte', demi:true, lien:'carte'}, {c:'lien', t:'Lien (visio, page web)', k:'url'}, {c:'contacts', t:'Personnes', k:'personnes'}, {c:'note', t:'Note', k:'zone', lignes:3}, ...COMMUNS]},
  mouvements:{nom:'Dépense', une:'une dépense', champs:[{c:'type', t:'Type', k:'choix', options:[['depense', 'Dépense'], ['revenu', 'Entrée d’argent']], demi:true}, {c:'montant', t:'Montant (€)', k:'montant', demi:true},
    {c:'libelle', t:'Libellé', k:'texte'}, {c:'date', t:'Date', k:'date', demi:true}, {c:'compte', t:'Compte', k:'compte', demi:true}, {c:'categorie', t:'Catégorie', k:'categorie'},
    {c:'note', t:'Note', k:'zone', lignes:2}, ...COMMUNS],
    boutons:() => [['Répéter', 'mouvement-repeter']]},   /* la même, datée d'aujourd'hui (v4.9) */
  /* la note se lit mise en forme (la liseuse Markdown de la v4.9), « Écrire » montre le texte ; grande fiche */
  notes:{nom:'Note', une:'une note', large:true, champs:[{c:'titre', t:'Titre', k:'texte'}, {c:'contenu', t:'Contenu', k:'markdown'}, ...COMMUNS]},
  contacts:{nom:'Contact', une:'un contact', champs:[{c:'nom', t:'Nom', k:'texte'}, {c:'telephone', t:'Téléphone', k:'tel', demi:true}, {c:'autreTelephone', t:'Autre téléphone', k:'tel', demi:true},
    {c:'email', t:'E-mail', k:'email'}, {c:'anniversaire', t:'Anniversaire', k:'date', demi:true}, {c:'adresse', t:'Adresse', k:'zone', lignes:2, lien:'carte'},
    {c:'journal', t:'Journal', k:'journal'}, ...COMMUNS]},   /* v5 : plus de Nouvelles ni d'À lui dire, À répondre, Idées (gardés dans les données) */
  documents:{nom:'Document', une:'un document', champs:[{c:'titre', t:'Titre', k:'texte'}, {c:'url', t:'Lien (site ou drive:chemin)', k:'url'},
    {c:'echeance', t:'Échéance', k:'date', demi:true}, {c:'preavis', t:'Préavis (jours)', k:'nombre', demi:true}, {c:'note', t:'Note', k:'zone', lignes:3}, ...COMMUNS],
    /* comme la v4.9 : « Renouvelé » (nouvelle échéance en un clic), « Créer une tâche » quand l'échéance approche */
    boutons:x => !x.echeance ? [] : [['Renouvelé', 'document-renouveler'], ...(['expire', 'preavis'].includes(etatDocument(x).etat) ? [['Créer une tâche', 'document-tache']] : [])]},
  projets:{nom:'Dossier', une:'un dossier', champs:[{c:'nom', t:'Nom', k:'texte'}, {c:'resume', t:'Pour quoi faire', k:'zone', lignes:2},
    {c:'chemin', t:'Chemin (ex. Perso › Maison)', k:'chemin'}, {c:'couleur', t:'Couleur', k:'couleur'},
    {c:'archive', t:'Fermé (le dossier reste visible dans « Fermés »)', k:'case'}, {c:'tags', t:'Tags', k:'tags'}, {c:'attributs', t:'Attributs', k:'attributs'}]},
  listes:{nom:'Liste', une:'une liste', champs:[{c:'nom', t:'Nom', k:'texte'}]},
  /* les personnes d'une entrée sont celles citées avec « @ » dans le texte (pas de champ à part, décision du 24/11) */
  journal:{nom:'Entrée du journal', une:'une entrée', champs:[{c:'date', t:'Date', k:'date', demi:true}, {c:'texte', t:'Ce qui s’est passé (@ une personne)', k:'zone', lignes:4, mentions:true},
    ...COMMUNS]}
};

const FEMININ = new Set(['inbox', 'taches', 'notes', 'mouvements', 'journal', 'listes']);
/* Le titre d'un élément, quel que soit son type (tableaux des dossiers, archives, corbeille, recherche) */
export const titreElement = (l, x) => ({taches:x.nom, evenements:x.titre, mouvements:x.libelle, notes:x.titre, documents:x.titre, contacts:x.nom,
  journal:x.texte, inbox:x.text, projets:x.nom, listes:x.nom})[l] || '';
export const nomDe = (liste, x) => liste === 'mouvements' && x && x.type === 'revenu' ? 'Entrée d’argent' : (TYPES_ELEMENT[liste] || {nom:liste}).nom;

/* --- Les champs --- */
const idChamp = (f, c) => `f-${f}-${c}`;
/* La liste déroulante du site, à la place de la liste <select> du navigateur, partout (2/12 : celle du navigateur est noire
   en thème nuit et sans couleur). Elle peut montrer une couleur (carré d'un dossier, pastille rayée d'une catégorie) ou un
   retrait (l'arbre des chemins). options : [{v, texte, couleur, groupe, retrait}] ou [[v, texte]] ; la valeur choisie
   est dans data-valeur (un texte) et un choix envoie « change » depuis la boîte (id).
   vide : le texte sans valeur, choisi par '' en tête de liste ; null : pas de choix vide (la première option si la valeur
   n'y est pas, comme un <select>). choixVide:false : « Autre… » s'affiche mais ne se choisit pas.
   etiquette : l'id du libellé visible ; nom : un libellé caché (une liste dans une ligne). classe, attrs : sur la boîte. */
export function deroulant(id, options, valeur, {vide = '— aucun —', choixVide = true, etiquette = '', nom = '', classe = '', attrs = '', autofocus = false} = {}){
  const opts = options.map(o => Array.isArray(o) ? {v:o[0], texte:o[1]} : o).map(o => ({...o, v:String(o.v ?? '')}));
  const lab = o => `${o.couleur ? `<i class="carre" style="--c:var(--t-${esc(o.couleur)})"></i>` : ''}<span>${esc(o.texte)}</span>`;
  const cur = opts.find(o => o.v === String(valeur ?? '')) || (vide === null ? opts[0] : null), eti = nom ? id + '-e' : etiquette;
  let groupe = null;
  const items = [...(vide !== null && choixVide ? [{v:'', texte:vide, vide:true}] : []), ...opts].map(o => { let h = '';
    if(o.groupe !== undefined && o.groupe !== groupe){ groupe = o.groupe; if(groupe) h = `<li class="deroulant-groupe" role="presentation">${esc(groupe)}</li>`; }
    return h + `<li role="option" tabindex="-1" data-deroulant-v="${esc(o.v)}"${o.vide ? ' data-vide' : ''} aria-selected="${o === cur || (!!o.vide && !cur)}"${o.retrait ? ` style="padding-left:${10 + o.retrait * 18}px"` : ''}>${lab(o)}</li>`; }).join('');
  return `<div class="deroulant${classe ? ' ' + classe : ''}" id="${id}" data-valeur="${esc(cur ? cur.v : '')}"${attrs ? ' ' + attrs : ''}>${nom ? `<span class="sr" id="${id}-e">${esc(nom)}</span>` : ''}<button type="button" class="deroulant-bouton" id="${id}-b"${autofocus ? ' autofocus' : ''}${eti ? ` aria-labelledby="${eti} ${id}-b"` : ''} aria-haspopup="listbox" aria-expanded="false">${cur ? lab(cur) : `<span class="faible">${esc(vide || '')}</span>`}${ico('bas', 14)}</button>
    <ul class="deroulant-liste" role="listbox" popover="manual"${eti ? ` aria-labelledby="${eti}"` : ''}>${items}</ul></div>`;
}
/* Les catégories avec leur couleur, pour une liste (Finance › À catégoriser, import d'un relevé) */
export const optionsCategories = noms => noms.map(n => ({v:n, texte:n, couleur:couleurCategorie(n)}));
/* Une liste ouverte (dossier, chemin, catégorie, compte) est un popover : dans la couche du dessus, elle n'est plus coupée par
   le bas de la fiche (2/12 : la liste des dossiers, dernier champ de la fiche, se cachait sous le bord ; il fallait faire
   défiler la fiche pour la voir). Sous son champ, ou au-dessus quand la place manque dessous ; jamais plus haute que la
   place qui reste : c'est la liste qui défile, pas la fiche. Placée à la main (l'ancrage CSS manque encore à Firefox). */
const ouverte = l => l.matches(':popover-open');
function placerListe(l, ancre){
  const r = ancre.getBoundingClientRect(), h = innerHeight, ecart = 4, marge = 8;
  if(r.bottom < 0 || r.top > h) return;
  /* au moins la largeur du champ ; plus large si les noms le demandent (petite liste d'une ligne de tableau), sans sortir de l'écran */
  Object.assign(l.style, {maxHeight:'none', width:'max-content', minWidth:r.width + 'px', maxWidth:Math.max(r.width, Math.min(360, innerWidth - 2 * marge)) + 'px'});
  const voulue = l.offsetHeight, large = l.offsetWidth, dessous = h - r.bottom - ecart - marge, dessus = r.top - ecart - marge;
  const enHaut = voulue > dessous && dessus > dessous;
  Object.assign(l.style, {left:Math.max(marge, Math.min(r.left, innerWidth - marge - large)) + 'px', top:enHaut ? 'auto' : r.bottom + ecart + 'px', bottom:enHaut ? h - r.top + ecart + 'px' : 'auto',
    maxHeight:Math.max(120, Math.min(voulue, enHaut ? dessus : dessous, Math.max(320, h * .6))) + 'px'});
}
/* Faire voir une ligne de la liste sans faire défiler autre chose (centrée à l'ouverture) */
function montrerLigne(l, li, centrer = false){
  if(!li) return;
  if(centrer) l.scrollTop = li.offsetTop - (l.clientHeight - li.offsetHeight) / 2;
  else if(li.offsetTop < l.scrollTop) l.scrollTop = li.offsetTop - 4;
  else if(li.offsetTop + li.offsetHeight > l.scrollTop + l.clientHeight) l.scrollTop = li.offsetTop + li.offsetHeight - l.clientHeight + 4;
}
/* La fiche défile ou la fenêtre change de taille : la liste ouverte suit son champ */
const suivre = e => { if(e.target.nodeType === 1 && e.target.closest('[popover].deroulant-liste')) return;
  document.querySelectorAll('.deroulant-liste:popover-open').forEach(l => placerListe(l, l.parentElement.querySelector('.deroulant-bouton, input'))); };
document.addEventListener('scroll', suivre, true); addEventListener('resize', suivre);
addEventListener('lifepanel:fiche-fermee', () => { fermerDeroulants(); fermerChoix(); });
/* Les dossiers, par leur nom seulement (le chemin prenait trop de place) */
const optionsDossiers = courant => dossiersActifs().concat(DB.projets.filter(p => p.archive && p.id === courant))
  .map(p => ({v:p.id, texte:p.nom + (p.archive ? ' (fermé)' : ''), couleur:couleurDossier(p.id)}))
  .sort((a, b) => a.texte.localeCompare(b.texte, 'fr'));
const optionsChemins = () => arbreChemins().map(c => ({v:c.join('/'), texte:c[c.length - 1], retrait:c.length - 1}));
function fermerDeroulants(){ document.querySelectorAll('.deroulant > .deroulant-liste:popover-open').forEach(l => { l.hidePopover(); l.previousElementSibling.setAttribute('aria-expanded', 'false'); }); }
function choisirDans(li){
  const boite = li.closest('.deroulant'); boite.dataset.valeur = li.dataset.deroulantV;
  boite.querySelectorAll('[role="option"]').forEach(x => x.setAttribute('aria-selected', x === li));
  const b = boite.querySelector('.deroulant-bouton'); b.innerHTML = (li.hasAttribute('data-vide') ? `<span class="faible">${esc(li.textContent)}</span>` : li.innerHTML) + ico('bas', 14);
  fermerDeroulants(); b.focus(); boite.dispatchEvent(new Event('change', {bubbles:true}));
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.deroulant-bouton');
  if(b){ const l = b.nextElementSibling, ouvrir = !ouverte(l); fermerDeroulants(); fermerChoix(); b.setAttribute('aria-expanded', ouvrir);
    if(ouvrir){ l.showPopover(); placerListe(l, b); const sel = l.querySelector('[aria-selected="true"]') || l.querySelector('[role="option"]');
      if(sel){ sel.focus({preventScroll:true}); montrerLigne(l, sel, true); } } return; }
  const li = e.target.closest && e.target.closest('[data-deroulant-v]'); if(li){ choisirDans(li); return; }
  if(!(e.target.closest && e.target.closest('.deroulant'))) fermerDeroulants();
});
/* Clavier, comme la liste du navigateur : ↓ ou ↑ sur le champ l'ouvre ; dans la liste, flèches, Début, Fin, les premières
   lettres d'un nom pour y sauter (utile dans une longue liste de dossiers), Entrée, Échap (ferme la liste, pas la fiche) */
let tape = '', tapeA = 0;
document.addEventListener('keydown', e => {
  if(e.target.matches && e.target.matches('.deroulant-bouton') && (e.key === 'ArrowDown' || e.key === 'ArrowUp')){ e.preventDefault(); if(!ouverte(e.target.nextElementSibling)) e.target.click(); return; }
  const li = e.target.closest && e.target.closest('[data-deroulant-v]'); if(!li) return;
  const tous = [...li.parentElement.querySelectorAll('[role="option"]')], i = tous.indexOf(li);
  const aller = n => { if(!n) return; n.focus({preventScroll:true}); montrerLigne(li.parentElement, n); };
  if(e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); aller(tous[Math.max(0, Math.min(tous.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]); }
  else if(e.key === 'Home' || e.key === 'End'){ e.preventDefault(); aller(tous[e.key === 'Home' ? 0 : tous.length - 1]); }
  else if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); choisirDans(li); }
  else if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); const b = li.closest('.deroulant').querySelector('.deroulant-bouton'); fermerDeroulants(); b.focus(); }
  else if(e.key === 'Tab'){ const b = li.closest('.deroulant').querySelector('.deroulant-bouton'); fermerDeroulants(); b.focus(); }   /* puis le champ suivant */
  else if(e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey){
    e.preventDefault(); tape = (Date.now() - tapeA > 700 ? '' : tape) + norm(e.key); tapeA = Date.now();
    const ordre = tape.length === 1 ? [...tous.slice(i + 1), ...tous.slice(0, i + 1)] : [...tous.slice(i), ...tous.slice(0, i)];
    aller(ordre.find(x => norm(x.textContent.trim()).startsWith(tape)));
  }
}, true);
/* Choisir une couleur : les pastilles elles-mêmes ; prises : {couleur: nom de ce qui l'a déjà}, dit au survol */
export const nuancier = (id, couleurs, courant, prises = {}) => `<div class="nuancier" id="${id}" data-valeur="${esc(courant || '')}">${couleurs.map(c => { const nom = c + (prises[c] ? ' · ' + prises[c] : '');
  return `<button type="button" class="pastille-choix${c === courant ? ' choisie' : ''}" data-couleur="${esc(c)}" style="--c:var(--t-${esc(c)})" aria-label="${esc(nom)}" title="${esc(nom)}" aria-pressed="${c === courant}"></button>`; }).join('')}</div>`;
/* Un clic sur une pastille : la valeur change, le formulaire l'apprend (enregistrement automatique) */
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-couleur]'); if(!b) return;
  const boite = b.closest('.nuancier'); if(!boite) return;
  boite.dataset.valeur = b.dataset.couleur;
  boite.querySelectorAll('[data-couleur]').forEach(x => { const on = x === b; x.classList.toggle('choisie', on); x.setAttribute('aria-pressed', on); });
  boite.dispatchEvent(new Event('change', {bubbles:true}));
});
/* Un champ qui propose une liste pendant la frappe (tags, personnes) : voir majPropositions (outils.js) */
const COMBOBOX = 'role="combobox" aria-autocomplete="list" aria-expanded="false"';

/* --- Catégorie et compte d'une dépense : on choisit dans la liste ou on écrit un nouveau nom (créé à l'enregistrement).
   2/12 : la même liste que celle des dossiers, avec la couleur de chaque catégorie, à la place de la liste <datalist> du
   navigateur (noire en thème nuit, sans couleur). Un clic ou ↓ montre tout ; écrire filtre, sans tenir compte des accents. --- */
const ICI = 'Là où je suis';
const pastilleCat = nom => `<i class="pastille-cat" style="--c:var(--t-${esc(couleurCategorie(nom))})"></i>`;
const CHOIX = {
  categorie:{noms:categoriesFrequentes, marque:nom => DB.categories.some(c => cleNom(c) === cleNom(nom)) ? pastilleCat(nom) : ''},
  compte:{noms:() => DB.comptes.map(c => c.nom)},
  fuseau:{noms:() => [ICI, ...villesFuseaux().map(v => v.nom)], poser:poserFuseau}
};
const champChoix = (attrs, v, source, vide = '') => { const m = CHOIX[source].marque;
  return `<div class="choix-libre">${m ? `<span class="choix-marque" aria-hidden="true">${v ? m(v) : ''}</span>` : ''}<input type="text" ${attrs} ${COMBOBOX} data-choix="${source}" value="${esc(v || '')}" placeholder="${esc(vide)}" autocomplete="off">
    <span class="choix-fleche" data-choix-fleche aria-hidden="true">${ico('bas', 14)}</span><ul class="deroulant-liste" role="listbox" popover="manual"></ul></div>`; };
const listeChoix = champ => champ.parentElement.querySelector('.deroulant-liste');
let choix = {champ:null, noms:[], active:-1};
function ouvrirChoix(champ, filtrer, enPlus = []){
  const l = listeChoix(champ), src = CHOIX[champ.dataset.choix], q = filtrer ? norm(propreNom(champ.value)) : '';
  const noms = [...new Set([...src.noms().filter(n => !q || motsQuiCommencent(n, q)), ...enPlus])];
  if(!noms.length) return fermerChoix();
  fermerDeroulants(); if(choix.champ && choix.champ !== champ) fermerChoix();
  l.innerHTML = noms.map(n => `<li role="option" data-choix-v="${esc(n)}">${src.marque ? src.marque(n) : ''}<span>${esc(n)}</span></li>`).join('');
  const actuelle = noms.findIndex(n => cleNom(n) === cleNom(champ.value));
  choix = {champ, noms, active:!q ? actuelle : enPlus.length && choix.champ === champ ? choix.active : 0};
  if(!ouverte(l)) l.showPopover();
  placerListe(l, champ); majPropositions(champ, l, choix.active);
  montrerLigne(l, l.children[choix.active], true);
}
function fermerChoix(){
  const c = choix.champ; choix = {champ:null, noms:[], active:-1}; if(!c) return;
  const l = listeChoix(c); if(ouverte(l)) l.hidePopover(); majPropositions(c, l);
}
const majMarque = champ => { const m = CHOIX[champ.dataset.choix].marque, z = champ.parentElement.querySelector('.choix-marque'); if(m && z) z.innerHTML = m(champ.value); };
function choisirChoix(champ, nom){
  if(CHOIX[champ.dataset.choix].poser) CHOIX[champ.dataset.choix].poser(champ, nom); else champ.value = nom;
  majMarque(champ); fermerChoix();
  champ.dispatchEvent(new Event('change', {bubbles:true}));   /* la fiche s'enregistre comme pour un champ quitté */
}
document.addEventListener('input', e => { if(e.target.matches && e.target.matches('[data-choix]')){ majMarque(e.target); ouvrirChoix(e.target, true); if(e.target.dataset.choix === 'fuseau') chercherAilleurs(e.target); } });
document.addEventListener('click', e => {
  const f = e.target.closest && e.target.closest('[data-choix-fleche]');
  if(f){ const champ = f.parentElement.querySelector('[data-choix]'); if(choix.champ === champ) fermerChoix(); else ouvrirChoix(champ, false); champ.focus(); return; }
  if(e.target.matches && e.target.matches('input[data-choix]') && choix.champ !== e.target){ if(e.target.dataset.choix === 'fuseau') e.target.select(); ouvrirChoix(e.target, false); }   /* une ville se retape, elle ne se corrige pas */
});
/* Un appui dans la liste garde le clavier dans le champ (sinon le champ se quitterait et la liste se fermerait) */
document.addEventListener('mousedown', e => {
  if(e.target.closest && e.target.closest('[data-choix-fleche]')){ e.preventDefault(); return; }
  const l = e.target.closest && e.target.closest('.choix-libre > .deroulant-liste'); if(!l) return;
  e.preventDefault(); const li = e.target.closest('[data-choix-v]'); if(li) choisirChoix(l.parentElement.querySelector('[data-choix]'), li.dataset.choixV);
});
document.addEventListener('focusout', e => { if(e.target === choix.champ) fermerChoix();
  if(e.target.matches && e.target.matches('[data-choix="fuseau"]')) quitterFuseau(e.target); });
document.addEventListener('keydown', e => {
  const champ = e.target; if(!(champ.matches && champ.matches('[data-choix]'))) return;
  const ouvert = choix.champ === champ;
  if(e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault();
    if(!ouvert) return ouvrirChoix(champ, false);
    const n = choix.noms.length, l = listeChoix(champ);
    choix.active = choix.active < 0 ? (e.key === 'ArrowDown' ? 0 : n - 1) : Math.max(0, Math.min(n - 1, choix.active + (e.key === 'ArrowDown' ? 1 : -1)));
    majPropositions(champ, l, choix.active); montrerLigne(l, l.children[choix.active]); }
  else if(e.key === 'Enter' && ouvert && choix.active >= 0 && !e.isComposing){ e.preventDefault(); choisirChoix(champ, choix.noms[choix.active]); }
  else if(e.key === 'Escape' && ouvert){ e.preventDefault(); e.stopPropagation(); numeroVille++; fermerChoix(); }   /* Échap ferme la liste, pas la fiche */
  else if(e.key === 'Tab' && ouvert) fermerChoix();
}, true);
/* --- « Heure de » d'un rendez-vous (27/12) : n'importe quelle ville. La liste montre une ville par fuseau ; une autre ville
   tapée (Myconos, Miami) est cherchée chez Open-Meteo, comme celles de la météo, qui dit son fuseau. Les données ne gardent
   que le fuseau (data-valeur du champ, ex. « Europe/Athens ») : une fois choisie, c'est sa ville à lui qui s'affiche. --- */
const VILLES_TROUVEES = new Map();   /* le texte proposé → son fuseau */
function fuseauDit(texte){   /* '' : là où je suis ; null : pas une ville connue */
  const k = cleNom(texte); if(!k || k === cleNom(ICI)) return '';
  if(VILLES_TROUVEES.has(texte)) return VILLES_TROUVEES.get(texte);
  const v = villesFuseaux().find(x => cleNom(x.nom) === k); return v ? v.tz : null;
}
const fuseauDuChamp = (champ, texte = champ.value) => { const avant = champ.dataset.valeur;
  return texte === nomFuseau(avant) ? avant : fuseauDit(texte) ?? avant; };
function poserFuseau(champ, texte){ const tz = fuseauDuChamp(champ, texte); champ.dataset.valeur = tz; champ.value = nomFuseau(tz); }
/* Quitté sans choisir : un nom exact est pris ; sinon l'heure d'avant reste, et on le dit */
function quitterFuseau(champ){
  const texte = propreNom(champ.value); numeroVille++;
  if(fuseauDit(texte) === null && texte !== nomFuseau(champ.dataset.valeur)) toast('« ' + texte + ' » : choisis une ville dans la liste. L’heure n’a pas changé.');
  poserFuseau(champ, texte);
}
let numeroVille = 0, attenteVille = 0;
function chercherAilleurs(champ){
  const n = ++numeroVille, q = propreNom(champ.value); clearTimeout(attenteVille);
  if(q.length < 3 || fuseauDit(q) !== null) return;
  attenteVille = setTimeout(async () => {
    let l = []; try { l = await chercherVilles(q); } catch(e){ return; }   /* sans réseau : les villes de la liste seulement */
    if(n !== numeroVille || document.activeElement !== champ) return;
    const noms = l.filter(v => fuseauValide(v.fuseau)).map(v => { const ref = nomFuseau(v.fuseau);
      const texte = cleNom(v.nom) === cleNom(ref) ? ref : [v.nom, v.detail].filter(Boolean).join(', ') + ' · heure : ' + ref;
      VILLES_TROUVEES.set(texte, v.fuseau); return texte; });
    if(noms.length) ouvrirChoix(champ, true, noms);
  }, 300);
}
/* --- Un champ qui est aussi un lien (2/12) : rempli, il se montre en lien bleu (un lieu ou une adresse ouvre Google Maps, un
   lien le site ou la visio, un téléphone appelle, un e-mail l'écrit) et le crayon (ou un clic à côté du lien) le rouvre pour
   l'écrire ; quitté, il redevient un lien. Vide, c'est un champ ordinaire. --- */
const GENRE_LIEN = {url:'web', tel:'tel', email:'mail'};
const LIENS = {
  carte:{ico:'lieu', href:adresseCarte, titre:'Ouvrir dans Google Maps', dehors:true},
  web:{ico:'externe', href:v => adresseDocument(normaliserLien(v)), titre:'Ouvrir', dehors:true},   /* drive:… ouvre la recherche du Drive */
  tel:{ico:'tel', href:v => 'tel:' + v.replace(/[^\d+]/g, ''), titre:'Appeler'},
  mail:{ico:'mail', href:v => 'mailto:' + v.trim(), titre:'Écrire un e-mail'}
};
/* genre 'auto' : la valeur d'un attribut libre, un lien seulement si c'est une adresse web ou un e-mail */
const enLien = (genre, v) => genre === 'auto' ? !!genreValeur(v) : !!String(v || '').trim();
function vueLien(genre, v){
  const g = LIENS[genre === 'auto' ? genreValeur(v) || 'web' : genre], t = String(v || '').trim(), h = t ? g.href(t) : '';
  return h ? `<a class="lien-externe" href="${esc(h)}"${g.dehors ? ' target="_blank" rel="noopener noreferrer"' : ''} title="${esc(g.titre)}">${ico(g.ico, 15)}<span>${esc(t)}</span></a>`
    : `<span class="champ-lien-texte">${esc(t)}</span>`;   /* pas une adresse valable (ex. un chemin sur l'ordinateur) : le texte seul */
}
const champLien = (genre, html, v, nom) => `<div class="champ-lien${enLien(genre, v) ? '' : ' ecrire'}" data-champ-lien="${genre}"><div class="champ-lien-vue">${vueLien(genre, v)}
  <button type="button" class="icone-btn petit" data-lien-modifier aria-label="Modifier : ${esc(nom)}" title="Modifier">${ico('modifier', 15)}</button></div>${html}</div>`;
function ecrireLien(z){ z.classList.add('ecrire'); const c = z.querySelector('input, textarea'); c.focus(); c.setSelectionRange(c.value.length, c.value.length); }
document.addEventListener('click', e => {
  const z = e.target.closest && e.target.closest('.champ-lien:not(.ecrire)');
  if(z){ if(e.target.closest('[data-lien-modifier]') || !e.target.closest('a')) ecrireLien(z); return; }
  /* le libellé d'un champ montré en lien : il rouvre le champ (son <input> caché ne peut pas prendre le clavier) */
  const l = e.target.closest && e.target.closest('label[for]'), c = l && document.getElementById(l.htmlFor), zc = c && c.closest('.champ-lien:not(.ecrire)');
  if(zc){ e.preventDefault(); ecrireLien(zc); }
});
document.addEventListener('focusout', e => {
  const z = e.target.closest && e.target.closest('.champ-lien.ecrire'); if(!z || !e.target.matches('input, textarea') || !enLien(z.dataset.champLien, e.target.value)) return;
  z.querySelector('.champ-lien-vue').firstElementChild.outerHTML = vueLien(z.dataset.champLien, e.target.value); z.classList.remove('ecrire');
});

/* Les champs qui s'ouvrent en liste : leur libellé n'a pas de « for » (il nomme le bouton de la liste, par aria-labelledby) */
const EN_LISTE = new Set(['choix', 'dossier', 'chemin', 'liste']);
function champ(f, d, x, liste){
  const id = idChamp(f, d.c), v = d.lit ? d.lit(x) : x[d.c], attrs = `id="${id}"${d.autofocus ? ' autofocus' : ''}`;
  let html;
  switch(d.k){
    case 'markdown': { const lire = !!(v || '').trim();
      html = `<div class="md-champ${lire ? '' : ' ecrire'}" data-md-champ><div class="md-onglets" role="group" aria-label="Affichage"><button type="button" data-md-mode="lire" aria-pressed="${lire}">Lire</button><button type="button" data-md-mode="ecrire" aria-pressed="${!lire}">Écrire</button></div>
        <article class="md" data-md-lire title="Double-clic pour écrire">${lire ? md(v, {cases:true, wiki:true}) : ''}</article><textarea ${attrs} rows="14" placeholder="Markdown : # titre, **gras**, - liste, - [ ] case…">${esc(v || '')}</textarea></div>`; break; }
    case 'zone': html = d.mentions ? `<div class="avec-suggestions"><textarea ${attrs} rows="${d.lignes || 4}" data-mentions aria-autocomplete="list">${esc(v || '')}</textarea><ul class="suggestions" role="listbox" hidden></ul></div>`
      : `<textarea ${attrs} rows="${d.lignes || 4}">${esc(v || '')}</textarea>`; break;
    case 'date': html = `<div class="avec-vider"><input type="date" ${attrs} value="${esc(v || '')}"><button type="button" class="icone-btn petit" data-vider="${id}" aria-label="Vider la date" title="Vider">${ico('fermer', 14)}</button></div>`; break;
    case 'heure': html = `<input type="time" ${attrs} value="${esc(v || '')}">`; break;
    case 'montant': html = `<input type="text" inputmode="decimal" ${attrs} value="${v ? esc(String(v).replace('.', ',')) : ''}" placeholder="0,00">`; break;
    case 'nombre': html = `<input type="number" min="0" ${attrs} value="${v ?? ''}">`; break;
    case 'tel': html = `<input type="tel" ${attrs} value="${esc(v || '')}">`; break;
    case 'email': html = `<input type="email" ${attrs} value="${esc(v || '')}">`; break;
    case 'url': html = `<input type="url" ${attrs} value="${esc(v || '')}" placeholder="https://…">`; break;
    case 'case': return `<label class="champ-case"><input type="checkbox" ${attrs}${v ? ' checked' : ''}> ${esc(d.t)}</label>`;
    case 'choix': html = deroulant(id, typeof d.options === 'function' ? d.options(x) : d.options, v, {vide:null, etiquette:id + '-e', autofocus:d.autofocus}); break;
    case 'dossier': html = deroulant(id, optionsDossiers(v || ''), v || '', {etiquette:id + '-e'}); break;
    case 'couleur': html = nuancier(id, TEINTES, v || ''); break;
    case 'chemin': html = deroulant(id, optionsChemins(), (v || []).join('/'), {vide:'— à la racine —', etiquette:id + '-e'}); break;
    case 'liste': html = deroulant(id, listesTriees().map(l => ({v:l.id, texte:l.nom})), v || '', {vide:'— aucune —', etiquette:id + '-e'}); break;
    case 'categorie': html = champChoix(attrs, v, 'categorie', '— sans catégorie —'); break;
    case 'compte': html = champChoix(attrs, v, 'compte'); break;
    case 'fuseau': html = champChoix(`${attrs} data-valeur="${esc(v || '')}"`, v ? nomFuseau(v) : '', 'fuseau', ICI); break;
    case 'tags': html = `<div class="avec-suggestions"><input type="text" ${attrs} ${COMBOBOX} data-suggerer="tags" value="${esc((v || []).join(', '))}" placeholder="séparés par des virgules" autocomplete="off">
      <ul class="suggestions" role="listbox" hidden></ul></div>`; break;
    case 'journal': { const l = x.id ? DB.journal.filter(j => j.contacts.includes(x.id)).sort((a, b) => (b.date + b.cree).localeCompare(a.date + a.cree)) : [];
      return `<div class="champ"><span class="etiquette">${esc(d.t)}</span>${l.length ? `<ul class="journal-fiche">${l.map(j => `<li><b>${esc(dateCourte(j.date))}</b> ${esc(j.texte)}</li>`).join('')}</ul>`
        : '<p class="faible">Rien pour l’instant : écris une ligne avec @' + esc(x.nom || 'son nom') + ' dans Carnet › Journal.</p>'}</div>`; }
    case 'cases': html = `<div class="etapes" id="${id}">${(v || []).map(ligneEtape).join('')}</div>
      <button type="button" class="btn discret petit" data-etape-ajouter="${id}">${ico('plus', 14)}<span>Ajouter</span></button>`; break;
    /* 26/11 : les contacts proposés pendant la frappe, après chaque virgule, sans tenir compte des accents (comme les tags) */
    case 'personnes': html = `<div class="avec-suggestions"><input type="text" ${attrs} ${COMBOBOX} data-suggerer="personnes" value="${esc((v || []).map(i => (DB.contacts.find(c => c.id === i) || {}).nom).filter(Boolean).join(', '))}" placeholder="noms séparés par des virgules" autocomplete="off">
      <ul class="suggestions" role="listbox" hidden></ul></div>`; break;
    case 'attributs': html = `<div class="attributs" id="${id}">${(v || []).map(ligneAttribut).join('')}</div>
      <button type="button" class="btn discret petit" data-attribut-ajouter="${id}">${ico('plus', 14)}<span>Ajouter un attribut</span></button>`; break;
    default: html = `<input type="text" ${attrs} value="${esc(v || '')}">`;
  }
  const genre = d.lien || GENRE_LIEN[d.k]; if(genre) html = champLien(genre, html, v, d.t);
  return `<div class="champ${d.demi ? ' demi' : ''}${d.quart ? ' quart' : ''}"><label ${EN_LISTE.has(d.k) ? `id="${id}-e"` : `for="${id}"`}>${esc(d.t)}</label>${html}</div>`;
}
const ligneAttribut = (a = {nom:'', valeur:''}) => `<div class="attribut"><input type="text" class="a-nom" value="${esc(a.nom)}" placeholder="Nom (ex. Téléphone pro)" aria-label="Nom de l’attribut">
  ${champLien('auto', `<input type="text" class="a-valeur" value="${esc(a.valeur)}" placeholder="Valeur" aria-label="Valeur">`, a.valeur, 'Valeur')}<button type="button" class="icone-btn petit" data-attribut-retirer aria-label="Retirer cet attribut">${ico('fermer', 14)}</button></div>`;

/* Une ligne à cocher (étape d'une tâche, À lui dire…) : une case et un texte (Entrée ajoute la suivante) */
const ligneEtape = (e = {t:'', ok:false}) => `<div class="etape"><input type="checkbox" class="coche e-ok"${e.ok ? ' checked' : ''} aria-label="Fait">
  <input type="text" class="e-t" value="${esc(e.t)}" aria-label="Texte"><button type="button" class="icone-btn petit" data-etape-retirer aria-label="Retirer cette étape">${ico('fermer', 14)}</button></div>`;

/* Lit le formulaire → les valeurs, au format attendu par FORMES */
function lire(f, liste, x){
  const r = {}, el = c => document.getElementById(idChamp(f, c));
  TYPES_ELEMENT[liste].champs.forEach(d => {
    const e = el(d.c); if(!e) return;
    switch(d.k){
      case 'case': r[d.c] = e.checked; break;
      case 'date': r[d.c] = dateISO(e.value); break;
      case 'montant': r[d.c] = Number(String(e.value).replace(/\s/g, '').replace(',', '.')) || 0; break;
      case 'nombre': r[d.c] = e.value === '' ? null : Number(e.value); break;
      case 'dossier': r[d.c] = e.dataset.valeur || null; break;
      case 'couleur': r[d.c] = e.dataset.valeur || ''; break;
      case 'chemin': r[d.c] = lireChemin(e.dataset.valeur); break;
      case 'choix': r[d.c] = e.dataset.valeur; break;
      case 'liste': r[d.c] = e.dataset.valeur || null; break;
      case 'categorie': r[d.c] = propreNom(e.value) ? assurerCategorie(e.value) : ''; break;
      case 'compte': r[d.c] = propreNom(e.value) ? assurerCompte(e.value) : ''; break;
      case 'fuseau': r[d.c] = fuseauDuChamp(e); break;
      case 'personnes': r[d.c] = [...new Set(e.value.split(',').map(contactDit).filter(Boolean).map(c => c.id))]; break;
      case 'cases': r[d.c] = [...e.querySelectorAll('.etape')].map(l => ({t:propreNom(l.querySelector('.e-t').value), ok:l.querySelector('.e-ok').checked})).filter(x => x.t); break;
      case 'attributs': r[d.c] = [...e.querySelectorAll('.attribut')].map(l => ({nom:l.querySelector('.a-nom').value, valeur:l.querySelector('.a-valeur').value})); break;
      default: r[d.c] = e.value;
    }
  });
  if('attributs' in r && !r.attributs.some(a => propreNom(a.nom)) && !(x && 'attributs' in x)) delete r.attributs;   /* pas d'attribut : pas de champ vide dans les données */
  if(liste === 'evenements'){   /* la répétition est rangée dans recurrence, le rappel est un nombre de minutes */
    const avant = (x && x.recurrence) || {};
    r.recurrence = {...avant, freq:r.freq, jusqua:r.freq ? r.jusqua : '', exceptions:r.freq ? avant.exceptions || [] : []};
    r.rappel = r.rappel ? Number(r.rappel) : null; delete r.freq; delete r.jusqua;
  }
  return r;
}

let numero = 0;
/* Ouvre la fiche d'un élément existant (id), ou d'un nouveau (nouveau = valeurs de départ).
   apresAjout(x) : après « Ajouter » (ex. retirer l'idée qui vient d'être rangée). boutons : [[texte, action, {plein}]] en plus. */
/* Un document relié à un fichier Google Drive : le supprimer ici défait seulement le lien (26/11), le fichier reste dans le Drive */
const lienDrive = (liste, x) => liste === 'documents' && !!(x && x.driveId);
export function ouvrirElement(liste, id, {nouveau = null, apresAjout = null, boutons = []} = {}){
  const T = TYPES_ELEMENT[liste]; if(!T) return;
  const x = nouveau ? {...nouveau} : DB[liste].find(y => y.id === id);
  if(!x) return toast('Cet élément n’existe plus.');
  if(nouveau && liste === 'mouvements'){ if(!x.date) x.date = aujourdhui(); if(!('compte' in x)) x.compte = compteParDefaut(); }
  const f = 'e' + (++numero), champs = T.champs.map((d, i) => champ(f, i === 0 && nouveau ? {...d, autofocus:true} : d, x, liste)).join('');
  const titre = nouveau ? (FEMININ.has(liste) ? 'Nouvelle ' : 'Nouveau ') + nomDe(liste, x).toLowerCase() : nomDe(liste, x);
  const extra = [...(T.boutons && !nouveau ? T.boutons(x) : []), ...boutons].map(([t, a, o = {}]) => `<button type="button" class="btn${o.plein ? ' plein' : ''}" data-action="${esc(a)}" data-liste="${esc(liste)}" data-id="${esc(x.id || '')}">${esc(t)}</button>`).join('');
  const pied = nouveau
    ? `<div class="droite"><button type="button" class="btn" data-action="fermer-fiche">Annuler</button><button type="button" class="btn plein" data-fiche-ajouter="${f}">${ico('plus', 15, 2)}<span>Ajouter</span></button></div>`
    : `<button type="button" class="btn discret" data-fiche-supprimer="${f}">${ico('corbeille', 15)}<span>${lienDrive(liste, x) ? 'Retirer le lien' : 'Supprimer'}</span></button><div class="droite">${extra}<button type="button" class="btn" data-action="fermer-fiche">Fermer</button></div>`;
  ouvrirFiche({titre, large:!!T.large, html:`<form class="formulaire" data-fiche="${f}" novalidate>${champs}</form>`, pied, apres:boite => brancher(boite, f, liste, x, {nouveau, apresAjout}),
    aLaFermeture:nouveau ? null : () => enregistrer(f, liste, x)});
}

/* Le nom d'un fichier de Google Drive changé dans sa fiche : il change aussi dans Drive (24/11) */
function renommerDansDrive(id, nom){
  renommerDrive(id, nom).catch(e => toast('Le nom n’a pas changé dans Google Drive : ' + messageDrive(e)));
}
/* Enregistre un élément existant (sans rien faire si rien n'a changé) */
function enregistrer(f, liste, x){
  if(!document.querySelector(`[data-fiche="${f}"]`) || !DB[liste].includes(x)) return;
  const v = lire(f, liste, x), avant = JSON.stringify(x);
  const n = FORMES[liste]({...x, ...v});
  if(liste === 'journal') n.contacts = contactsCites(n.texte);
  if(liste === 'taches' && n.fait !== x.fait){ n.faitLe = n.fait ? maintenant() : ''; if(!n.fait){ n.archive = false; n.archiveLe = ''; } }
  if(JSON.stringify(n) === avant) return;
  n.modif = maintenant();
  if(liste === 'documents' && n.driveId && n.titre && n.titre !== x.titre) renommerDansDrive(n.driveId, n.titre);
  Object.keys(x).forEach(k => { delete x[k]; }); Object.assign(x, n);
  toucherDossier(x.projet);
  modifie('fiche');
}

function brancher(boite, f, liste, x, {nouveau, apresAjout}){
  const form = boite.querySelector('form');
  form.addEventListener('submit', e => e.preventDefault());
  /* Entrée dans une étape : la suivante s'ouvre juste en dessous */
  form.addEventListener('keydown', e => {
    if(e.key !== 'Enter' || !e.target.classList.contains('e-t')) return;
    e.preventDefault();
    if(e.isComposing || !e.target.value.trim()) return;   /* Entrée qui valide un mot en cours (clavier Android) : rien */
    const l = e.target.closest('.etape'); l.insertAdjacentHTML('afterend', ligneEtape()); l.nextElementSibling.querySelector('.e-t').focus();
  });
  /* Markdown : Lire / Écrire ; une case « - [ ] » cochée dans la lecture coche la ligne du texte (puis enregistrement) */
  boite.querySelectorAll('[data-md-champ]').forEach(z => {
    const ta = z.querySelector('textarea'), art = z.querySelector('[data-md-lire]');
    const mode = ecrire => { z.classList.toggle('ecrire', ecrire); z.querySelectorAll('[data-md-mode]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.mdMode === 'ecrire') === ecrire));
      if(!ecrire) art.innerHTML = ta.value.trim() ? md(ta.value, {cases:true, wiki:true}) : '<p class="faible">Note vide.</p>'; else ta.focus(); };
    z.addEventListener('click', e => { const b = e.target.closest('[data-md-mode]'); if(b) mode(b.dataset.mdMode === 'ecrire'); });
    art.addEventListener('dblclick', e => { if(!e.target.closest('a, button, input')) mode(true); });
    art.addEventListener('change', e => { const c = e.target.closest('[data-md-case]'); if(!c) return;
      ta.value = basculerCaseMd(ta.value, Number(c.dataset.mdCase), c.checked); art.innerHTML = md(ta.value, {cases:true, wiki:true}); });
  });
  if(!nouveau) form.addEventListener('change', () => enregistrer(f, liste, x));
  boite.addEventListener('click', e => {
    const vider = e.target.closest('[data-vider]');
    if(vider){ const c = document.getElementById(vider.dataset.vider); c.value = ''; c.dispatchEvent(new Event('change', {bubbles:true})); return; }
    const ajoutA = e.target.closest('[data-attribut-ajouter]');
    if(ajoutA){ const zone = document.getElementById(ajoutA.dataset.attributAjouter); zone.insertAdjacentHTML('beforeend', ligneAttribut()); zone.lastElementChild.querySelector('input').focus(); return; }
    const ajoutE = e.target.closest('[data-etape-ajouter]');
    if(ajoutE){ const zone = document.getElementById(ajoutE.dataset.etapeAjouter); zone.insertAdjacentHTML('beforeend', ligneEtape()); zone.lastElementChild.querySelector('.e-t').focus(); return; }
    const retE = e.target.closest('[data-etape-retirer]');
    if(retE){ retE.closest('.etape').remove(); form.dispatchEvent(new Event('change', {bubbles:true})); return; }
    const retA = e.target.closest('[data-attribut-retirer]');
    if(retA){ retA.closest('.attribut').remove(); form.dispatchEvent(new Event('change', {bubbles:true})); return; }
    if(e.target.closest('[data-fiche-ajouter]')){
      const v = lire(f, liste, null), cree = ajouter(liste, {...x, ...v, ...(liste === 'taches' && v.fait ? {faitLe:maintenant()} : {}), modif:maintenant(), ...(liste === 'notes' ? {cree:maintenant()} : {}), ...(liste === 'journal' ? {contacts:contactsCites(v.texte || '')} : {})});
      toucherDossier(cree.projet);
      if(liste === 'documents' && cree.driveId && cree.titre && cree.titre !== x.titre) renommerDansDrive(cree.driveId, cree.titre);
      if(apresAjout) try { apresAjout(cree); } catch(err){ console.error(err); }
      modifie('ajout'); fermerFiche();
      toast(nomDe(liste, cree) + (FEMININ.has(liste) ? ' ajoutée.' : ' ajouté.'));
      return;
    }
    if(e.target.closest('[data-fiche-supprimer]')){
      const remettre = retirer(liste, x); toucherDossier(x.projet); modifie('suppression');
      fermerFiche();
      toast(lienDrive(liste, x) ? 'Lien retiré : le fichier reste dans ton Drive.' : nomDe(liste, x) + (FEMININ.has(liste) ? ' mise' : ' mis') + ' à la corbeille.',
        [['Annuler', () => { remettre(); modifie('annuler suppression'); }]]);
    }
  });
}

/* Ouvrir depuis n'importe quel bouton ou ligne : data-liste + data-id ; ou un signal (note [[à écrire]] juste créée) */
window.addEventListener('lifepanel:ouvrir', e => { const d = e.detail || {}; if(d.liste && d.id) ouvrirElement(d.liste, d.id); });
actionNoyau('ouvrir-element', el => ouvrirElement(el.dataset.liste, el.dataset.id));
/* Cocher ou décocher une tâche, de partout (Aujourd'hui, Tâches, page d'un dossier…) */
actionNoyau('tache-cocher', el => { const t = DB.taches.find(x => x.id === el.dataset.id); if(!t) return; cocherTache(t, !t.fait); modifie('cocher'); });

/* --- Les boutons de la fiche d'un document et d'une dépense (v4.9) --- */
const plusAns = (jour, n) => { const d = versDate(jour), m = d.getMonth(); d.setFullYear(d.getFullYear() + n);
  if(d.getMonth() !== m) d.setDate(0);   /* 29 février → 28 février les années non bissextiles */
  return iso(d); };
actionNoyau('document-renouveler', el => { const x = DB.documents.find(d => d.id === el.dataset.id); if(!x) return;
  const base = x.echeance && x.echeance > aujourdhui() ? x.echeance : aujourdhui();   /* avant l'échéance : on repart d'elle ; après : d'aujourd'hui */
  ouvrirFiche({titre:'Renouvelé · ' + x.titre, html:`<p class="doux">Nouvelle échéance${x.echeance ? ' (l’ancienne : ' + esc(dateCourte(x.echeance)) + ' ' + x.echeance.slice(0, 4) + ')' : ''} :</p>
    <div class="choix-colonne">${[1, 2, 5, 10].map(n => `<button type="button" class="btn choix" data-action="document-echeance" data-id="${esc(x.id)}" data-iso="${plusAns(base, n)}"><b>+${n} an${n > 1 ? 's' : ''}</b><span class="faible">${esc(dateCourte(plusAns(base, n)) + ' ' + plusAns(base, n).slice(0, 4))}</span></button>`).join('')}</div>`,
    pied:`<div class="droite"><button type="button" class="btn" data-action="ouvrir-element" data-liste="documents" data-id="${esc(x.id)}">Retour</button></div>`}); });
actionNoyau('document-echeance', el => { const x = DB.documents.find(d => d.id === el.dataset.id); if(!x || !el.dataset.iso) return;
  const avant = x.echeance; x.echeance = el.dataset.iso; x.modif = maintenant(); toucherDossier(x.projet); modifie('renouveler'); ouvrirElement('documents', x.id);
  toast('Nouvelle échéance : ' + dateCourte(x.echeance) + ' ' + x.echeance.slice(0, 4), [['Annuler', () => { x.echeance = avant; modifie('annuler'); }]]); });
actionNoyau('document-tache', el => { const x = DB.documents.find(d => d.id === el.dataset.id); if(!x) return;
  const t = ajouter('taches', {nom:'Renouveler : ' + x.titre, date:aujourdhui(), projet:x.projet || null, tags:x.tags || [], modif:maintenant()}); toucherDossier(t.projet); modifie('ajout');
  toast('Tâche créée : ' + t.nom, [['Ouvrir', () => ouvrirElement('taches', t.id)], ['Annuler', () => { DB.taches = DB.taches.filter(y => y !== t); modifie('annuler'); }]]); });
actionNoyau('mouvement-repeter', el => { const m = DB.mouvements.find(y => y.id === el.dataset.id); if(!m) return;
  ouvrirElement('mouvements', null, {nouveau:{type:m.type, montant:m.montant, libelle:m.libelle, categorie:m.categorie, compte:m.compte, projet:m.projet, note:m.note, tags:[...(m.tags || [])], date:aujourdhui()}}); });

/* --- Ce qui est proposé pendant la frappe, après chaque virgule : les tags (comme la v4.9) et les personnes d'un rendez-vous
   (26/11). Sans tenir compte des accents ni des majuscules ; pour une personne, le début de n'importe quel mot du nom
   (« letis » trouve « Létis Martin », « martin » aussi), comme la liste « @ » du journal. --- */
const motsQuiCommencent = (nom, q) => norm(nom).split(' ').some((_, i, a) => a.slice(i).join(' ').startsWith(q));
const SOURCES = {
  tags:{liste:q => tousLesTags().filter(t => norm(t).startsWith(q)), texte:t => '#' + t},
  personnes:{liste:q => DB.contacts.map(c => c.nom).filter(n => n && motsQuiCommencent(n, q))
    .sort((a, b) => (norm(b).startsWith(q) - norm(a).startsWith(q)) || a.localeCompare(b, 'fr')), texte:n => n}
};
/* Une personne écrite à la main (sans choisir dans la liste) : le nom exact, sinon le seul contact qui correspond */
function contactDit(n){
  const k = cleNom(n); if(!k) return null;
  const exact = DB.contacts.find(c => cleNom(c.nom) === k); if(exact) return exact;
  const l = DB.contacts.filter(c => c.nom && motsQuiCommencent(c.nom, norm(propreNom(n))));
  return l.length === 1 ? l[0] : null;
}
let propositions = [], choisie = 0;
const morceau = champ => { const avant = champ.value.slice(0, champ.selectionStart), i = avant.lastIndexOf(','); return {debut:i + 1, texte:avant.slice(i + 1).trim().replace(/^#/, '')}; };
function proposer(champ){
  const boite = champ.nextElementSibling, src = SOURCES[champ.dataset.suggerer], m = morceau(champ), q = norm(propreNom(m.texte));
  const deja = new Set(champ.value.split(',').map(t => cleNom(t.replace(/^#/, ''))));
  propositions = src && q ? src.liste(q).filter(t => !deja.has(cleNom(t))).slice(0, 8) : [];
  choisie = 0; boite.hidden = !propositions.length;
  boite.innerHTML = propositions.map((t, i) => `<li role="option" data-propose="${i}">${esc(src.texte(t))}</li>`).join('');
  majPropositions(champ, boite, 0);
}
function inserer(champ, i){
  const m = morceau(champ), t = propositions[i]; if(t === undefined) return;
  const apres = champ.value.slice(champ.selectionStart).replace(/^[^,]*/, '');
  champ.value = champ.value.slice(0, m.debut) + (m.debut ? ' ' : '') + t + ', ' + apres.replace(/^,\s*/, '');
  const pos = champ.value.length - apres.replace(/^,\s*/, '').length; champ.setSelectionRange(pos, pos); champ.focus();
  propositions = []; champ.nextElementSibling.hidden = true; majPropositions(champ, champ.nextElementSibling);
}
document.addEventListener('input', e => { if(e.target.matches && e.target.matches('[data-suggerer]')) proposer(e.target); });
document.addEventListener('keydown', e => {
  if(!(e.target.matches && e.target.matches('[data-suggerer]')) || !propositions.length) return;
  const boite = e.target.nextElementSibling;
  if(e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); choisie = (choisie + (e.key === 'ArrowDown' ? 1 : -1) + propositions.length) % propositions.length;
    majPropositions(e.target, boite, choisie); }
  else if((e.key === 'Enter' || e.key === 'Tab') && !e.isComposing){ e.preventDefault(); inserer(e.target, choisie); }
  else if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); propositions = []; boite.hidden = true; majPropositions(e.target, boite); }
}, true);
document.addEventListener('mousedown', e => { const li = e.target.closest && e.target.closest('[data-propose]'); if(!li) return; e.preventDefault(); inserer(li.closest('.avec-suggestions').querySelector('input'), Number(li.dataset.propose)); });
