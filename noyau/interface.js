/* LIFE PANEL v5 · noyau/interface.js
   La coquille de l'appli et les morceaux d'interface communs à toutes les sections :
   - cadre : les grandes sections en haut (PC, à partir de 1 100 px), le sous-menu de la section ouverte juste en dessous,
     une couleur par section ; sur téléphone et tablette, 4 sections en bas plus « Plus », le sous-menu qui défile en haut,
     et le bouton + ;
   - affichage de la page demandée (rendre), sections et compteurs à jour, titre de l'onglet ;
   - fiche (une grande tuile au centre, le site en arrière-plan ; Retour la ferme), confirmation, messages, ligne « ajouter vite » ;
   - un seul gestionnaire de clics ([data-action] → ACTIONS du registre) et les raccourcis clavier ;
   - thème : nuit ou jour, par l'icône en haut à droite (comme en v4.9). */
import {$, $$, esc} from './outils.js';
import {ico} from './icones.js';
import {lireAdresse, lien} from './adresses.js';
import {PAGES, ACTIONS, MODULES, dansLeMenu, dansLesOnglets, actionNoyau} from './modules.js';
import {pref, changerPref} from './preferences.js';

export const VERSION_APPLI = 'v5.0';
const LOGO = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="1.5"/><rect x="13" y="12" width="8" height="9" rx="2"/><rect x="3" y="15" width="8" height="6" rx="1.5"/></svg>`;
const teinte = m => m && m.couleur ? `var(--c-${m.couleur})` : 'var(--accent)';

/* --- Morceaux de page réutilisés par les modules --- */
export const entete = (titre, {sur = '', actions = ''} = {}) =>
  `<header class="entete"><div>${sur ? `<p class="sur-titre">${sur}</p>` : ''}<h1>${esc(titre)}</h1></div>${actions ? `<div class="entete-actions">${actions}</div>` : ''}</header>`;
export const vide = html => `<div class="vide">${html}</div>`;
/* Ce qu'une section contiendra, tant qu'elle n'est pas construite */
export const bientot = (lot, points) => `<section class="panneau bientot"><p class="sur-titre">Arrive au lot ${esc(lot)}</p>
  <ul>${points.map(p => `<li>${esc(p)}</li>`).join('')}</ul></section>`;
export const bouton = (texte, action, {icone = '', plein = false, attrs = ''} = {}) =>
  `<button type="button" class="btn${plein ? ' plein' : ''}" data-action="${esc(action)}" ${attrs}>${icone ? ico(icone, 16, 1.8) : ''}<span>${esc(texte)}</span></button>`;

/* Un bloc qu'on plie ou déplie d'une flèche (état gardé sur cet appareil) */
export const blocPliable = (id, titre, html, {droite = ''} = {}) => { const plie = !!pref('plie.' + id, false);
  return `<section class="bloc pliable${plie ? ' plie' : ''}"><div class="bloc-tete"><button type="button" class="tableau-plier" data-bloc-plier="${esc(id)}" aria-expanded="${!plie}">${ico('bas', 16, 2)}<span>${esc(titre)}</span></button>${droite}</div><div class="bloc-corps">${html}</div></section>`; };
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-bloc-plier]'); if(!b) return;
  const s = b.closest('.pliable'), plie = !s.classList.contains('plie'); s.classList.toggle('plie', plie); b.setAttribute('aria-expanded', !plie); changerPref('plie.' + b.dataset.blocPlier, plie); });

/* --- Les fenêtres : la fiche et la confirmation sont des <dialog> ouverts par showModal() ---
   Le navigateur fait le reste : la fenêtre au-dessus de tout, le fond inerte (souris, clavier, lecteurs d'écran), Échap
   et le geste retour, le clavier rendu à ce qui l'avait à la fermeture. Un clic à côté ferme (closedby="any") ; Safari ne
   connaît pas closedby : le même geste à la main (un appui et un relâchement tous deux sur le fond). */
const F = $('#fiche'), D = $('#dialogue'), T = $('#toast');
function fermerAuClicDehors(d){
  if(!d || 'closedBy' in HTMLDialogElement.prototype) return;
  let bas = null; d.addEventListener('pointerdown', e => { bas = e.target; });
  d.addEventListener('click', e => { if(e.target !== d || bas !== d) return; const r = d.getBoundingClientRect();
    if(e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); });
}
fermerAuClicDehors(F); fermerAuClicDehors(D);

/* --- Messages en bas de l'écran (avec, au besoin, « Annuler ») : un popover « manual », au-dessus de tout ---
   Le message ne part pas tant que la souris ou le clavier est dessus (le temps de lire, d'atteindre « Annuler ») ; caché,
   il n'est plus affiché du tout (hors du clavier) ; après « Annuler », le clavier revient d'où il venait.
   Une fenêtre ouverte rend inerte tout ce qui est hors d'elle : le message y entre le temps qu'elle est ouverte (placerToast),
   sinon « Annuler » ne répondrait plus. Lecteurs d'écran : ariaNotify() là où il existe, sinon la zone role="status". */
const NOTIFIE = 'ariaNotify' in Element.prototype;
if(T && NOTIFIE){ T.setAttribute('role', 'region'); T.setAttribute('aria-label', 'Messages'); T.removeAttribute('aria-live'); }   /* annoncé par ariaNotify : une zone nommée, plus une zone « live » */
let tToast, dureeToast = 0, retourToast = null, toastAffiche = false;
const montrerToast = () => { try { if(!T.matches(':popover-open')) T.showPopover(); } catch(e){} };
const cacherToast = () => { toastAffiche = false; try { T.hidePopover(); } catch(e){} };
const minuterToast = d => { clearTimeout(tToast); tToast = setTimeout(cacherToast, d); };
function placerToast(){
  if(!T) return;
  const ou = D.open ? D : F.open ? F : document.body;
  if(T.parentElement !== ou) ou.appendChild(T);   /* le déplacer le cache : il est remontré, au-dessus de la fenêtre */
  if(toastAffiche){ try { if(T.matches(':popover-open')) T.hidePopover(); } catch(e){} montrerToast(); }
}
if(T){
  const dessus = () => T.matches(':hover') || T.contains(document.activeElement);
  T.addEventListener('pointerenter', () => clearTimeout(tToast));
  T.addEventListener('focusin', e => { clearTimeout(tToast); if(!T.contains(e.relatedTarget)) retourToast = e.relatedTarget; });
  T.addEventListener('pointerleave', () => { if(toastAffiche && !dessus()) minuterToast(dureeToast); });
  T.addEventListener('focusout', e => { if(toastAffiche && !T.contains(e.relatedTarget) && !T.matches(':hover')) minuterToast(dureeToast); });
}
export function toast(message, actions = null){
  if(!T) return;
  T.innerHTML = `<span>${esc(message)}</span>`;
  (actions || []).forEach(([texte, faire]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'toast-btn'; b.textContent = texte;
    b.onclick = () => { const retour = retourToast; cacherToast(); faire();
      const ici = document.activeElement;
      if(ici === b || !ici || ici === document.body) (retour && document.contains(retour) && !retour.closest('[inert]') ? retour : F.open ? F : $('#vue')).focus(); };
    T.appendChild(b); });
  toastAffiche = true; retourToast = null; placerToast(); montrerToast();
  if(NOTIFIE) T.ariaNotify(message + (actions && actions.length ? '. Actions possibles.' : ''));
  else requestAnimationFrame(() => { const s = T.firstElementChild; if(s) s.textContent = message; });   /* un changement dans la zone affichée : annoncé */
  dureeToast = actions ? 8000 : Math.min(7000, Math.max(2600, String(message).length * 45));
  minuterToast(dureeToast);
}

/* --- Fiche : une grande tuile au centre de l'écran, le site en arrière-plan (sur téléphone : plein écran depuis le bas).
   Retour (Android) la ferme, comme Échap, la croix ou un clic à côté. --- */
let fiche = {ouverte:false, fermer:null};
export const ficheOuverte = () => fiche.ouverte;
export function ouvrirFiche({titre, html, apres = null, aLaFermeture = null, large = false, pied = ''}){
  const etaitOuverte = fiche.ouverte;
  if(etaitOuverte && fiche.fermer){ const suite = fiche.fermer; fiche.fermer = null; try { suite(); } catch(e){ console.error(e); } }
  fiche.ouverte = true; fiche.fermer = aLaFermeture;
  F.className = 'fiche' + (large ? ' large' : '');
  /* Tout le contenu dans une boîte neuve à chaque ouverture : les gestes branchés par « apres » partent avec elle */
  F.innerHTML = `<div class="fiche-boite"><div class="fiche-poignee" aria-hidden="true"></div><header class="fiche-tete"><h1 id="fiche-titre">${esc(titre)}</h1>
    <button type="button" class="icone-btn" data-action="fermer-fiche" aria-label="Fermer">${ico('fermer', 20)}</button></header>
    <div class="fiche-corps">${html}</div>${pied ? `<footer class="fiche-pied">${pied}</footer>` : ''}</div>`;
  if(!F.open) F.showModal();
  placerToast();
  if(!etaitOuverte && !(history.state && history.state.fiche)) history.pushState({fiche:true}, '');
  if(apres) try { apres(F.firstElementChild); } catch(e){ console.error(e); }
  const champ = F.querySelector('[autofocus]') || F.querySelector('.fiche-corps input, .fiche-corps textarea, .fiche-corps select, .fiche-corps button, .fiche-corps a') || F.querySelector('.fiche-tete button');
  if(champ) champ.focus();
}
export function fermerFiche({depuisHistorique = false} = {}){
  if(!fiche.ouverte) return;
  const suite = fiche.fermer;
  fiche.fermer = null;
  if(suite) try { suite(); } catch(e){ console.error(e); }   /* avant de fermer : un champ en cours de saisie est enregistré */
  fiche.ouverte = false;
  if(F.open) F.close();   /* le navigateur rend le clavier à ce qui l'avait avant la fiche */
  placerToast();
  setTimeout(() => { if(!fiche.ouverte) F.innerHTML = ''; }, 250);   /* après le fondu de sortie */
  if(!depuisHistorique && history.state && history.state.fiche) history.back();
  window.dispatchEvent(new Event('lifepanel:fiche-fermee'));   /* la synchro attend la fermeture pour appliquer ce qui vient d'ailleurs */
}
/* Fermée par le navigateur (clic à côté, geste retour) : le même chemin que la croix. Vérifier F.open : une fiche
   rouverte aussitôt (une fiche en remplace une autre) ne doit pas se refermer à l'arrivée de cet évènement. */
F.addEventListener('close', () => { if(fiche.ouverte && !F.open) fermerFiche(); });

/* --- Une ligne pour ajouter vite : une phrase, Entrée. action = nom d'une action du registre, appelée avec le texte.
   mentions : « @ » propose les contacts et « # » les tags pendant la frappe (noyau/mentions.js), pour le journal --- */
export const champAjout = (action, texte, {id = '', donnees = {}, mentions = false} = {}) => {
  const f = `<form class="ajout" data-ajout="${esc(action)}"${Object.entries(donnees).map(([k, v]) => ` data-${esc(k)}="${esc(v)}"`).join('')} autocomplete="off">${ico('plus', 16, 2)}
  <input type="text" name="texte" ${id ? `id="${esc(id)}"` : ''} placeholder="${esc(texte)}" aria-label="${esc(texte)}" enterkeyhint="done"${mentions ? ' data-mentions role="combobox" aria-autocomplete="list" aria-expanded="false"' : ''}></form>`;
  return mentions ? `<div class="avec-suggestions">${f}<ul class="suggestions" role="listbox" hidden></ul></div>` : f;
};

/* --- Confirmation (calme, au centre, par-dessus une fiche s'il y en a une) : renvoie true ou false --- */
export function confirmer({titre, texte = '', oui = 'Confirmer', non = 'Annuler', danger = false}){
  return new Promise(ok => {
    let fini = false;
    D.innerHTML = `<h1 id="dialogue-titre">${esc(titre)}</h1>${texte ? `<p>${esc(texte)}</p>` : ''}
      <div class="dialogue-boutons"><button type="button" class="btn" data-r="non">${esc(non)}</button>
      <button type="button" class="btn plein${danger ? ' danger' : ''}" data-r="oui">${esc(oui)}</button></div>`;
    const fin = r => { if(fini) return; fini = true;
      document.removeEventListener('keydown', touche, true); D.onclick = D.onclose = null;
      if(D.open) D.close(); placerToast(); D.innerHTML = ''; ok(r); };
    /* Échap ici ferme la confirmation seule (pas la fiche dessous) */
    const touche = e => { if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); fin(false); } };
    document.addEventListener('keydown', touche, true);
    D.onclick = e => { const b = e.target.closest('[data-r]'); if(b) fin(b.dataset.r === 'oui'); };
    D.onclose = () => { if(!D.open) fin(false); };   /* un clic à côté, le geste retour */
    D.showModal(); placerToast();
    /* Une suppression : le clavier sur « Annuler », pour qu'un Entrée de trop ne supprime rien */
    D.querySelector(danger ? '[data-r="non"]' : '[data-r="oui"]').focus();
  });
}

/* --- Thème : nuit (par défaut) ou jour, choisi par l'icône en haut à droite, gardé sur cet appareil --- */
export const themeChoisi = () => pref('theme') === 'jour' ? 'jour' : 'nuit';
export function appliquerTheme(t = themeChoisi()){
  document.documentElement.dataset.theme = t;
  const m = $('meta[name="theme-color"]'); if(m) m.content = t === 'jour' ? '#EDEBE7' : '#111A1E';
  $$('[data-action="theme"]').forEach(b => { const texte = t === 'jour' ? 'Passer au thème nuit' : 'Passer au thème jour';
    b.innerHTML = ico(t === 'jour' ? 'lune' : 'soleil', 19); b.title = texte; b.setAttribute('aria-label', texte); });
}

/* --- La coquille --- */
const compteur = m => { try { const n = m.compteur ? m.compteur() : 0; return n ? `<span class="nb">${n}</span>` : ''; } catch(e){ return ''; } };
const placeCompteur = id => `<span class="nb-place" data-compteur="${esc(id)}"></span>`;

export function construireCoquille(){
  const idees = MODULES.find(m => m.id === 'idees'), reglages = MODULES.find(m => m.id === 'reglages');
  $('#barre').innerHTML = `<a class="marque" href="${lien('aujourdhui')}" aria-label="Life Panel, aujourd’hui"><span class="logo">${LOGO}</span><b>Life Panel</b></a>
    <p class="titre-section" id="titre-section" aria-hidden="true"></p>
    <nav class="sections" aria-label="Sections">${dansLeMenu().map(m =>
      `<a href="${lien(m.id)}" data-nav="${esc(m.id)}" style="--c:${teinte(m)}"${m.depot ? ` data-depot="${esc(m.depot)}" data-section="${esc(m.id)}"` : ''}>${ico(m.icone, 17)}<span>${esc(m.nom)}</span>${placeCompteur(m.id)}</a>`).join('')}</nav>
    <div class="barre-droite">
      <button type="button" class="recherche" data-action="chercher" aria-label="Chercher" title="Chercher (Ctrl K)">${ico('chercher', 17)}<span>Chercher</span><kbd>Ctrl K</kbd></button>
      ${idees ? `<a class="icone-btn seul-tel avec-nb" href="${lien('idees')}" data-nav="idees" aria-label="Idées">${ico(idees.icone, 20)}${placeCompteur('idees')}</a>` : ''}
      <button type="button" class="btn plein masque-tel" data-action="noter" aria-label="Noter" title="Noter (C)">${ico('plus', 16, 2.2)}<span>Noter</span></button>
      <button type="button" class="icone-btn" data-action="tags" aria-label="Tags" title="Tags (T)">${ico('tag', 19)}</button>
      <button type="button" class="icone-btn masque-tel" data-action="aide" aria-label="Aide" title="Aide : raccourcis et glisser-déposer (?)">${ico('info', 19)}</button>
      <button type="button" class="icone-btn synchro" id="etat-synchro" data-action="synchro-maintenant" hidden>${ico('nuage', 19)}</button>
      <button type="button" class="icone-btn" data-action="theme"></button>
      ${reglages ? `<a class="icone-btn" href="${lien('reglages')}" data-nav="reglages" aria-label="Réglages" title="Réglages">${ico('reglages', 19)}</a>` : ''}
    </div>`;
  $('#onglets').innerHTML = dansLesOnglets().map(m => `<a href="${lien(m.id)}" data-onglet="${esc(m.id)}"${m.depot ? ` data-depot="${esc(m.depot)}" data-section="${esc(m.id)}"` : ''}>${ico(m.icone, 22)}<span>${esc(m.nomCourt || m.nom)}</span></a>`).join('')
    + `<button type="button" data-action="plus" data-onglet="plus">${ico('menu', 22)}<span>Plus</span>${placeCompteur('plus')}</button>`;
  $('#fab').innerHTML = ico('plus', 26, 2.2);
  appliquerTheme();
}

/* « Plus » (téléphone) : les sections qui ne sont ni dans les onglets du bas, ni déjà en icône en haut à droite (Idées ;
   les Réglages, eux, n'ont pas de place dans le menu) */
const horsOnglets = () => dansLeMenu().filter(m => typeof m.onglet !== 'number' && m.id !== 'idees');

let afficheeCle = '';
export function rendre(){
  const r = lireAdresse(new Set(PAGES.keys())), p = PAGES.get(r.nom), vue = $('#vue'), cle = r.nom + '/' + r.arg;
  if(!p){ vue.innerHTML = vide('Aucune section n’est chargée.'); return; }
  const m = p.module;
  try { vue.innerHTML = p.rendre(r); }
  catch(e){ console.error(e); vue.innerHTML = vide(`<b>Cette page n’a pas pu s’afficher.</b><br><small>${esc(e.message)}</small>`); }
  if(cle !== afficheeCle){ afficheeCle = cle; window.scrollTo(0, 0); vue.classList.remove('anim'); void vue.offsetWidth; vue.classList.add('anim'); }
  majCadre(m, r);
  if(p.apres) try { p.apres(r, vue); } catch(e){ console.error(e); }
  let titre = m.nom; try { if(m.titre) titre = m.titre(r) || titre; } catch(e){}
  document.title = titre + ' · Life Panel';
}
function majCadre(m, r){
  /* La couleur de la section ouverte : barre du haut, sous-menu, onglet actif, sur-titres */
  document.documentElement.style.setProperty('--section', teinte(m));
  document.documentElement.dataset.section = m.id;
  const ts = $('#titre-section'); if(ts) ts.innerHTML = ico(m.icone, 20) + `<span>${esc(m.nom)}</span>`;
  $$('[data-nav]').forEach(a => { const on = a.dataset.nav === m.id; a.classList.toggle('actif', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  const onglet = horsOnglets().some(x => x.id === m.id) ? 'plus' : m.id;   /* Idées, Réglages : aucun onglet, c'est leur icône en haut qui est marquée */
  $$('[data-onglet]').forEach(a => a.classList.toggle('actif', a.dataset.onglet === onglet));
  /* Sous-menu */
  let sm = []; try { sm = (typeof m.sousMenu === 'function' ? m.sousMenu(r) : m.sousMenu) || []; } catch(e){ console.error(e); }
  const s = $('#sous-menu'), arg = (r.arg || '').split('/')[0], actif = sm.some(([a]) => a === r.arg) ? r.arg : sm.some(([a]) => a === arg) ? arg : sm.length ? sm[0][0] : '';
  s.innerHTML = sm.map(([a, t, n]) => `<a href="${lien(m.id, a)}"${a === actif ? ' class="actif" aria-current="page"' : ''}>${esc(t)}${n ? `<span class="n">${n}</span>` : ''}</a>`).join('');
  s.hidden = !sm.length;
  /* Compteurs ; « Plus » additionne ceux des sections qu'il contient */
  $$('[data-compteur]').forEach(x => { const id = x.dataset.compteur;
    if(id === 'plus'){ const n = horsOnglets().reduce((t, y) => { try { return t + (y.compteur ? y.compteur() || 0 : 0); } catch(e){ return t; } }, 0); x.innerHTML = n ? `<span class="nb">${n}</span>` : ''; return; }
    const y = MODULES.find(z => z.id === id); x.innerHTML = y ? compteur(y) : ''; });
}

/* « Plus » (téléphone) : les autres sections, dans une fiche */
function ouvrirPlus(){
  ouvrirFiche({titre:'Toutes les sections', html:`<nav class="liste-plus" aria-label="Autres sections">${horsOnglets().map(m =>
    `<a href="${lien(m.id)}" style="--c:${teinte(m)}"><span class="pastille-section">${ico(m.icone, 20)}</span><span>${esc(m.nom)}</span>${compteur(m)}</a>`).join('')}</nav>`});
}

/* --- Un seul gestionnaire de clics --- */
export function brancherActions(){
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]'); if(!el || el.disabled) return;
    const a = e.target.closest('a[href]'); if(a && a !== el && el.contains(a)) return;   /* un lien dans une ligne cliquable (puce d'un dossier) : le lien d'abord */
    const f = ACTIONS.get(el.dataset.action); if(!f) return;
    e.preventDefault();
    try { f(el, e); } catch(x){ console.error(x); toast('Un problème est survenu : ' + x.message); }
  });
  /* Une ligne cliquable (data-action sur un élément qui n'est pas un bouton) s'ouvre aussi par Entrée, et par Espace si elle
     se présente comme un bouton (role="button"), comme un vrai bouton : Entrée à l'appui, Espace au relâchement */
  const cliquable = x => x.matches && x.matches('[data-action][tabindex]:not(button):not(a):not(input)');
  document.addEventListener('keydown', e => {
    if(!cliquable(e.target)) return;
    if(e.key === 'Enter'){ e.preventDefault(); e.target.click(); }
    else if(e.key === ' ' && e.target.matches('[role="button"]')) e.preventDefault();   /* la page ne défile pas */
  });
  document.addEventListener('keyup', e => { if(e.key === ' ' && cliquable(e.target) && e.target.matches('[role="button"]')){ e.preventDefault(); e.target.click(); } });
  window.addEventListener('popstate', () => { if(fiche.ouverte && !(history.state && history.state.fiche)) fermerFiche({depuisHistorique:true}); });
  actionNoyau('fermer-fiche', () => fermerFiche());
  actionNoyau('aller-contenu', () => $('#vue').focus());   /* le lien d'évitement (index.html) */
  /* Les lignes « ajouter vite » : Entrée envoie le texte à l'action de la section, puis le champ se vide et garde le curseur */
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-ajout]'); if(!f) return;
    e.preventDefault();
    const champ = f.querySelector('input, textarea'), texte = (champ.value || '').trim(), a = ACTIONS.get(f.dataset.ajout);
    if(!texte || !a) return;
    champ.value = '';   /* vidé avant l'action : la page se redessine tout de suite et le curseur revient dans la ligne */
    try { if(a(texte, f) === false) champ.value = texte; } catch(x){ console.error(x); champ.value = texte; toast('Un problème est survenu : ' + x.message); }
    const meme = f.dataset.ajout && document.querySelector(`[data-ajout="${f.dataset.ajout}"] input`); if(meme) meme.focus();
  });
  actionNoyau('plus', ouvrirPlus);
  actionNoyau('theme', () => { const t = themeChoisi() === 'jour' ? 'nuit' : 'jour'; changerPref('theme', t); appliquerTheme(t); });
  /* Remplacée par la recherche quand elle sera construite (lot 7) ; « noter » vient de noyau/capture.js */
  actionNoyau('chercher', () => toast('La recherche arrive au lot 7.'));
}

/* --- Clavier : Ctrl K ou / chercher · C noter · T les tags · ? l'aide · 1 à 8 les sections · Échap ferme --- */
export function brancherClavier(){
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && fiche.ouverte){ e.preventDefault(); fermerFiche(); return; }
    const champ = e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]');
    const action = nom => { e.preventDefault(); const f = ACTIONS.get(nom); if(f) f(null, e); };
    if((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') return action('chercher');
    if(champ || e.ctrlKey || e.metaKey || e.altKey || fiche.ouverte || D.open) return;
    if(e.key === '/') return action('chercher');
    if(e.key === 'c' || e.key === 'C') return action('noter');
    if(e.key === 't' || e.key === 'T') return action('tags');
    if(e.key === '?') return action('aide');
    if(/^[1-9]$/.test(e.key)){ const m = dansLeMenu()[Number(e.key) - 1]; if(m){ e.preventDefault(); location.hash = lien(m.id); } }
  });
}
