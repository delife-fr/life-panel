/* LIFE PANEL v5 · modules/meteo — la météo (21/12), la maquette A choisie par Alexis :
   Heure par heure : les 24 prochaines heures en liste, une colonne par jour ; le lever et le coucher du soleil à leur place.
   Jour par jour : 15 jours en colonnes, une barre du minimum au maximum, la même échelle pour tous les jours.
   La ville se choisit dans la liste en haut à droite ; « Ajouter ou gérer les villes… » ouvre la fiche Villes.
   Les prévisions et les villes viennent du noyau (noyau/meteo.js), que la tuile de l'accueil utilise aussi. */
import {esc, jourEtMois, heureTexte, versDate} from '../../noyau/outils.js';
import {entete, vide, bouton, ouvrirFiche, fermerFiche, toast, rendre} from '../../noyau/interface.js';
import {deroulant} from '../../noyau/fiches.js';
import {ico} from '../../noyau/icones.js';
import {villesMeteo, villeMeteo, copieVilles, choisirVille, villePrincipale, retirerVille, ajouterVille, remettreVilles, chercherVilles,
  chargerMeteo, previsions, erreurMeteo, icoMeteo, degres, mmTexte, pluieAvecGoutte, noteAncienne} from '../../noyau/meteo.js';

const SOUS = [['', 'Heure par heure'], ['jours', 'Jour par jour']];
const JOUR_COURT = new Intl.DateTimeFormat('fr-FR', {weekday:'short'}), MOIS_COURT = new Intl.DateTimeFormat('fr-FR', {month:'short'});

/* --- Heure par heure --- */
function ligneHeure(h){
  return `<li class="meteo-heure"><span class="h">${h.h} h</span>${icoMeteo(h.ic, 28, h.texte)}<span class="t">${degres(h.t)}</span>
    <span class="r">Ressenti ${degres(h.r)}</span><span class="meteo-pluie">${pluieAvecGoutte(h.p)}${mmTexte(h.mm) ? `<small>${mmTexte(h.mm)}</small>` : ''}</span></li>`;
}
const ligneAstre = (ic, texte) => `<li class="meteo-astre">${icoMeteo(ic, 20)}<span>${esc(texte)}</span></li>`;
function heures(p){
  /* Le lever et le coucher du soleil, glissés après la ligne de leur heure */
  const astres = new Map();
  p.jours.forEach(j => {
    if(j.lever) astres.set(j.jour + '/' + Number(j.lever.slice(0, 2)), ligneAstre('lever', 'Lever du soleil · ' + heureTexte(j.lever)));
    if(j.coucher) astres.set(j.jour + '/' + Number(j.coucher.slice(0, 2)), ligneAstre('coucher', 'Coucher du soleil · ' + heureTexte(j.coucher)));
  });
  const parJour = new Map();
  p.suivantes(24).forEach(h => { if(!parJour.has(h.jour)) parJour.set(h.jour, []); parJour.get(h.jour).push(ligneHeure(h) + (astres.get(h.jour + '/' + h.h) || '')); });
  return `<div class="meteo-colonnes">${[...parJour].map(([j, l]) =>
    `<section class="bloc meteo-jour"><h2>${esc(jourEtMois(j))}</h2><ol class="meteo-heures">${l.join('')}</ol></section>`).join('')}</div>`;
}

/* --- Jour par jour : la barre de chaque jour sur l'échelle commune (6 rem du plus chaud au plus froid des 15 jours) --- */
function jours(p){
  const l = p.jours.filter(j => j.max !== null && j.min !== null);
  const haut = Math.max(...l.map(j => j.max)), bas = Math.min(...l.map(j => j.min)), ecart = Math.max(1, haut - bas), rem = d => (d / ecart * 6).toFixed(2) + 'rem';
  const colonne = (j, i) => { const d = versDate(j.jour), n = d.getDate();
    return `<li class="meteo-j${i ? '' : ' aujourdhui'}"><span class="js">${i ? esc(JOUR_COURT.format(d)) : 'auj.'}</span>
      <span class="jn"${i ? '' : ' aria-current="date"'}>${n}</span><span class="jm">${!i || n === 1 ? esc(MOIS_COURT.format(d)) : ''}</span>
      ${icoMeteo(j.ic, 30, j.texte)}${pluieAvecGoutte(j.p, 11)}
      <span class="meteo-echelle" style="--haut:${rem(haut - j.max)};--long:max(.4rem, ${rem(j.max - j.min)})"><span class="mx"><span class="sr">Maximum </span>${degres(j.max)}</span><span class="meteo-barre" aria-hidden="true"></span><span class="mn"><span class="sr">Minimum </span>${degres(j.min)}</span></span></li>`; };
  return `<section class="bloc meteo-15"><h2>${l.length} jours</h2>
    <div class="meteo-defile" role="region" aria-label="Prévisions jour par jour" tabindex="0"><ol class="meteo-jours">${l.map(colonne).join('')}</ol></div></section>`;
}

function page(ctx){
  const v = villeMeteo(), p = previsions(v), villes = villesMeteo();
  const choix = deroulant('meteo-ville', [...villes.map((x, i) => ({v:x.id, texte:x.nom + (i ? '' : ' · principale')})), {v:'+', texte:'Ajouter ou gérer les villes…'}],
    v.id, {vide:null, nom:'Ville'});
  const tete = entete(v.nom, {sur:'Météo' + (p && p.aujourdhui.jour ? ' · ' + esc(jourEtMois(p.aujourdhui.jour)) : ''), actions:choix});
  if(!p) return tete + (erreurMeteo(v)
    ? vide(`<b>La météo n’a pas pu être chargée.</b><br><small>Sans réseau, ou le service ne répond pas.</small><br><br>${bouton('Réessayer', 'meteo-actualiser')}`)
    : vide('Chargement de la météo…'));
  return tete + noteAncienne(p) + (ctx.arg === 'jours' ? jours(p) : heures(p));
}

/* --- La fiche Villes : en ajouter une (recherche par nom), choisir la principale, en retirer --- */
let trouvees = [], minuterie = 0, numero = 0;
function listeVilles(){
  const l = villesMeteo(), courante = villeMeteo().id;
  return l.map((v, i) => `<li><button type="button" class="meteo-nom" data-action="meteo-choisir" data-id="${esc(v.id)}"${v.id === courante ? ' aria-current="true"' : ''}>
      <b>${esc(v.nom)}</b>${v.detail ? `<small>${esc(v.detail)}</small>` : ''}</button>
    ${i ? `<button type="button" class="btn discret" data-action="meteo-principale" data-id="${esc(v.id)}">Principale</button>` : '<span class="meteo-principale">principale</span>'}
    ${l.length > 1 ? `<button type="button" class="icone-btn" data-action="meteo-retirer" data-id="${esc(v.id)}" aria-label="Retirer ${esc(v.nom)}" title="Retirer">${ico('fermer', 18)}</button>` : ''}</li>`).join('');
}
function majFiche(){ const u = document.getElementById('meteo-villes'); if(u) u.innerHTML = listeVilles(); }
function montrerTrouvees(etat){
  const u = document.getElementById('meteo-trouvees'), dit = document.getElementById('meteo-trouvees-n'); if(!u) return;
  u.innerHTML = trouvees.map((v, i) => `<li><button type="button" data-action="meteo-ajouter" data-i="${i}"><b>${esc(v.nom)}</b>${v.detail ? `<small>${esc(v.detail)}</small>` : ''}</button></li>`).join('');
  u.hidden = !trouvees.length;
  if(dit) dit.textContent = etat || (trouvees.length ? (trouvees.length > 1 ? trouvees.length + ' villes trouvées' : '1 ville trouvée') : '');
}
async function chercher(nom){
  const n = ++numero;
  if(nom.length < 2){ trouvees = []; montrerTrouvees(''); return; }
  try { const l = await chercherVilles(nom); if(n !== numero) return; trouvees = l; montrerTrouvees(l.length ? '' : 'Aucune ville de ce nom.'); }
  catch(e){ if(n !== numero) return; trouvees = []; montrerTrouvees('La recherche ne répond pas (réseau ?).'); }
}
function ouvrirVilles(){
  trouvees = [];
  ouvrirFiche({titre:'Villes', html:`<div class="meteo-ajout"><label for="meteo-chercher">Ajouter une ville</label>
      <input type="search" id="meteo-chercher" autocomplete="off" spellcheck="false" placeholder="Son nom : Athènes, Lyon…" autofocus>
      <p class="faible petit" id="meteo-trouvees-n" aria-live="polite"></p><ul class="meteo-trouvees" id="meteo-trouvees" hidden></ul></div>
    <h2 class="meteo-titre-villes">Tes villes</h2><ul class="meteo-villes" id="meteo-villes">${listeVilles()}</ul>`,
  apres:boite => {
    const c = boite.querySelector('#meteo-chercher');
    c.addEventListener('input', () => { clearTimeout(minuterie); minuterie = setTimeout(() => chercher(c.value.trim()), 300); });
    c.addEventListener('keydown', e => { if(e.key === 'Enter' && !e.isComposing && trouvees[0]){ e.preventDefault(); ajouter(trouvees[0]); } });
  }});
}
function ajouter(v){
  const avant = copieVilles(); ajouterVille(v); fermerFiche();
  toast(v.nom + ' : ville choisie.', [['Annuler', () => remettreVilles(avant)]]);
}

export default {
  id:'meteo', nom:'Météo', icone:'meteo', couleur:'cyan', menu:65, sousMenu:SOUS, styles:true,
  titre:ctx => 'Météo · ' + villeMeteo().nom,
  pages:{meteo:page},
  apres:{meteo:(ctx, vue) => {
    const s = vue.querySelector('#meteo-ville');
    if(s) s.addEventListener('change', () => { const id = s.dataset.valeur;
      if(id === '+'){ rendre(); ouvrirVilles(); } else if(id !== villeMeteo().id) choisirVille(id); });
    chargerMeteo().then(neuves => { if(neuves && location.hash.startsWith('#/meteo')) rendre(); });
  }},
  actions:{
    'meteo-actualiser':() => chargerMeteo(villeMeteo(), true).then(() => rendre()),
    'meteo-ajouter':el => { const v = trouvees[Number(el.dataset.i)]; if(v) ajouter(v); },
    'meteo-choisir':el => { choisirVille(el.dataset.id); fermerFiche(); },
    'meteo-principale':el => { const avant = copieVilles(), v = villesMeteo().find(x => x.id === el.dataset.id); villePrincipale(el.dataset.id); majFiche();
      if(v) toast(v.nom + ' est la ville principale.', [['Annuler', () => { remettreVilles(avant); majFiche(); }]]); },
    'meteo-retirer':el => { const avant = copieVilles(), v = villesMeteo().find(x => x.id === el.dataset.id); retirerVille(el.dataset.id); majFiche();
      if(v) toast(v.nom + ' retirée.', [['Annuler', () => { remettreVilles(avant); majFiche(); }]]); }
  }
};
