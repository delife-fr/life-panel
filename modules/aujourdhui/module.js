/* LIFE PANEL v5 · modules/aujourdhui — la page du jour, sobre : seulement le plus utile.
   1. Aujourd'hui : les rendez-vous du jour, puis les tâches du jour (datées d'aujourd'hui, en retard, ou sans date hors liste :
      la définition de la v4.9), à cocher ; celles cochées aujourd'hui restent visibles, barrées. Une ligne pour ajouter vite.
   2. À ranger : ce qui attend dans Idées (idées et dépenses sans catégorie), en une ligne.
   3. À venir : les anniversaires des 30 prochains jours et les documents à renouveler.
   4. Finance : le total dépensé ce mois-ci et l'anneau par catégorie (comptes pointés).
   5. Météo (21/12) : la tuile du noyau (noyau/meteo.js), sous « À ranger » en attendant que l'accueil soit repensé. */
import {esc, eur, aujourdhui, jourEtMois, jourCourt, heureTexte, pluriel, ecartJours, jourDe, maintenant} from '../../noyau/outils.js';
import {ico} from '../../noyau/icones.js';
import {DB, ajouter, modifie} from '../../noyau/donnees.js';
import {tachesDuJour, evenementsDuJour, heureIci, anniversaires, ageFete, documentsARenouveler, texteEcheance, ideesOuvertes, sansCategorie,
  nomDossier, couleurDossier, estEnRetard, nomListe} from '../../noyau/calculs.js';
import {entete, champAjout, toast} from '../../noyau/interface.js';
import {lien} from '../../noyau/adresses.js';
import {lireCapture} from '../../noyau/capture.js';
import '../../noyau/fiches.js';

import {puceDossier, puceTags, lienCarte, lienDocument} from '../../noyau/affichage.js';
import {depenses, dans, somme, parCategorie} from '../../noyau/finance.js';
import {tuileMeteo, chargerMeteo} from '../../noyau/meteo.js';

/* Toute la ligne s'ouvre d'un clic ; au clavier et pour les lecteurs d'écran, c'est son titre qui est le bouton (une ligne
   entière en bouton contiendrait le lien du dossier, et un <li> ne peut pas être un bouton) */
const ouvrir = (liste, id) => `data-action="ouvrir-element" data-liste="${liste}" data-id="${esc(id)}"`;
const BOUTON = 'role="button" tabindex="0"';
function ligneRdv(ev){
  const j = aujourdhui(), h = heureIci(ev, j), passe = h && (heureIci(ev, j, true) || h) < new Date().toTimeString().slice(0, 5);
  return `<li class="ligne-jour rdv${passe ? ' passe' : ''}" ${ouvrir('evenements', ev.id)}>
    <span class="heure">${h ? esc(heureTexte(h)) : 'journée'}</span>
    <span class="corps"><span class="t" ${ouvrir('evenements', ev.id)} ${BOUTON}>${esc(ev.titre)}</span>${ev.lieu || ev.lien || ev.projet ? `<span class="s">${ev.lieu ? lienCarte(ev.lieu) : ''}${lienDocument(ev.lien)}${puceDossier(ev.projet)}</span>` : ''}</span></li>`;
}
function ligneTache(t){
  const retard = estEnRetard(t), quand = retard ? (ecartJours(t.date) === 1 ? 'depuis hier' : 'depuis ' + jourCourt(t.date)) : '';
  const meta = [quand ? `<span class="retard">${esc(quand)}</span>` : '', t.heure ? esc(heureTexte(t.heure)) : '', t.liste ? esc(nomListe(t.liste)) : '', puceDossier(t.projet), puceTags(t.tags)].filter(Boolean).join(' ');
  return `<li class="ligne-jour tache${t.fait ? ' fait' : ''}">
    <input type="checkbox" class="coche" data-action="tache-cocher" data-id="${esc(t.id)}"${t.fait ? ' checked' : ''} aria-label="${t.fait ? 'Décocher' : 'Cocher'} : ${esc(t.nom)}">
    <span class="corps" ${ouvrir('taches', t.id)}><span class="t" ${ouvrir('taches', t.id)} ${BOUTON}>${esc(t.nom)}</span>${meta ? `<span class="s">${meta}</span>` : ''}</span></li>`;
}

function page(){
  const j = aujourdhui(), rdv = evenementsDuJour(j), taches = tachesDuJour();
  const faites = DB.taches.filter(t => t.fait && jourDe(t.faitLe) === j && !taches.includes(t));
  const jour = `<section class="bloc jour">
    <div class="bloc-tete"><h2>Aujourd’hui</h2><a href="${lien('taches')}">Toutes les tâches ${ico('fleche', 14)}</a></div>
    ${rdv.length ? `<ul class="liste-jour">${rdv.map(ligneRdv).join('')}</ul>` : ''}
    ${taches.length || faites.length ? `<ul class="liste-jour">${[...taches, ...faites].map(ligneTache).join('')}</ul>`
      : !rdv.length ? '<p class="doux calme">Rien de prévu aujourd’hui.</p>' : ''}
    ${champAjout('aujourdhui-tache', 'Ajouter une tâche pour aujourd’hui…')}
  </section>`;

  const idees = ideesOuvertes().length, deps = sansCategorie().length;
  /* Les idées mènent à Idées, les dépenses sans catégorie à Finance › À catégoriser (25/11) */
  const ranger = idees || deps ? `<section class="bloc a-ranger"><div class="bloc-tete"><h2>À ranger</h2></div>
    <p>${[idees ? `<a href="${lien('idees')}">${esc(pluriel(idees, 'idée'))}</a>` : '', deps ? `<a href="${lien('finance', 'a-categoriser')}">${esc(pluriel(deps, 'dépense') + ' sans catégorie')}</a>` : ''].filter(Boolean).join(' · ')}</p></section>` : '';

  const annivs = anniversaires(30), docs = documentsARenouveler();
  const venir = annivs.length || docs.length ? `<section class="bloc a-venir"><div class="bloc-tete"><h2>À venir</h2></div><ul class="liste-venir">
    ${annivs.map(({c, j: n}) => { const age = ageFete(c.anniversaire, n);
      return `<li ${ouvrir('contacts', c.id)}>${ico('cadeau', 16)}<span ${ouvrir('contacts', c.id)} ${BOUTON}><b>${esc(c.nom)}</b> · ${n === 0 ? 'anniversaire aujourd’hui' : n === 1 ? 'anniversaire demain' : 'anniversaire dans ' + n + ' jours'}${age ? ' (' + age + ' ans)' : ''}</span></li>`; }).join('')}
    ${docs.map(({x, etat, jours}) => `<li class="${etat}" ${ouvrir('documents', x.id)}>${ico('papier', 16)}<span ${ouvrir('documents', x.id)} ${BOUTON}><b>${esc(x.titre)}</b> · ${esc(texteEcheance(jours))}</span></li>`).join('')}
  </ul></section>` : '';

  /* Finance : ce qui a été dépensé ce mois-ci (comptes pointés), par catégorie, comme sur l'accueil de la v4.9 */
  const ym = j.slice(0, 7), dep = depenses(dans(ym)), t = somme(dep);
  const finance = `<section class="bloc finance-jour"><div class="bloc-tete"><h2>Finance</h2><a href="${lien('finance')}">Ouvrir Finance ${ico('fleche', 14)}</a></div>
    <p class="gros-chiffre"><b>${esc(eur(t))}</b> dépensés ce mois-ci</p>${t ? parCategorie(dep, ym, {cliquable:false, max:6}) : ''}</section>`;
  /* PC : Aujourd'hui | Finance | À ranger, Météo et À venir ; téléphone : les uns sous les autres, dans cet ordre (24/11, 21/12) */
  return entete(jourEtMois(aujourdhui())) + `<div class="grille-jour">${jour}${finance}<div class="col-cote">${ranger}${tuileMeteo()}${venir}</div></div>`;
}

export default {
  id:'aujourdhui', nom:'Aujourd’hui', icone:'grille', couleur:'bleu', menu:10, onglet:10, styles:true,
  titre:() => 'Aujourd’hui',
  pages:{aujourdhui:page},
  /* Les prévisions arrivent après l'affichage : seule la tuile est redessinée (une tâche en cours de frappe reste) */
  apres:{aujourdhui:() => chargerMeteo().then(neuves => { const t = document.getElementById('tuile-meteo'); if(neuves && t) t.outerHTML = tuileMeteo(); })},
  actions:{
    /* « Ajouter une tâche pour aujourd'hui » : la phrase est lue comme une tâche (« appeler Paul 15h » garde l'heure), datée d'aujourd'hui sauf autre date écrite */
    'aujourdhui-tache':texte => {
      const c = lireCapture(texte, 'tache'), t = ajouter('taches', {...c.brut, date:c.brut.date || aujourdhui(), modif:maintenant()});
      modifie('ajout'); toast('Tâche ajoutée : ' + t.nom, [['Annuler', () => { DB.taches = DB.taches.filter(y => y !== t); modifie('annuler'); }]]);
    }
  }
};
