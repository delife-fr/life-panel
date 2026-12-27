/* LIFE PANEL v5 · noyau/meteo.js
   La météo (21/12) : les prévisions d'Open-Meteo (gratuit, sans clé ; pour la France, les modèles de Météo-France), les
   villes suivies, la tuile de l'accueil et les icônes, partagées avec la section Météo (modules/meteo).
   Les villes sont dans les données (DB.meteo) : les mêmes sur tous les appareils. Les prévisions reçues restent sur cet
   appareil une demi-heure : elles s'affichent tout de suite, et sans réseau. Les heures sont celles de la ville choisie. */
import {esc, ilya} from './outils.js';
import {DB, modifie, formeMeteo, VILLE_DEPART} from './donnees.js';
import {lien} from './adresses.js';
import {ico} from './icones.js';

const API = 'https://api.open-meteo.com/v1/forecast', GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const FRAIS = 30 * 60e3, DELAI = 10e3, CLE = 'lifepanel-v5.meteo';

/* --- Les villes : la première est la principale ; la ville choisie est celle de la tuile et de la section --- */
export const villesMeteo = () => DB.meteo ? DB.meteo.villes : [VILLE_DEPART];
export const villeMeteo = () => { const l = villesMeteo(); return l.find(v => DB.meteo && v.id === DB.meteo.ville) || l[0]; };
export const copieVilles = () => DB.meteo ? JSON.parse(JSON.stringify(DB.meteo)) : null;
function changer(f, raison = 'meteo'){ const m = formeMeteo(copieVilles() || {}); f(m); DB.meteo = formeMeteo(m); modifie(raison); }
export const choisirVille = id => changer(m => { m.ville = id; });
export const villePrincipale = id => changer(m => { const i = m.villes.findIndex(v => v.id === id); if(i > 0) m.villes.unshift(...m.villes.splice(i, 1)); });
export const retirerVille = id => changer(m => { m.villes = m.villes.filter(v => v.id !== id); });
/* Une ville déjà suivie (à 1 km près) est choisie plutôt qu'ajoutée une deuxième fois */
export const ajouterVille = ({fuseau, ...v}) => changer(m => {   /* le fuseau ne sert pas à la météo : pas dans les données */
  const deja = m.villes.find(x => Math.abs(x.lat - v.lat) < .01 && Math.abs(x.lon - v.lon) < .01);
  if(deja) m.ville = deja.id; else { const id = v.id || 'v-' + Date.now().toString(36); m.villes.push({...v, id}); m.ville = id; }
});
export function remettreVilles(avant){ if(avant) DB.meteo = avant; else delete DB.meteo; modifie('annuler'); }

/* Les villes qui portent ce nom (« Athènes » → Athènes, Attique, Grèce), en français, et leur fuseau (« Heure de » d'un rendez-vous) */
export async function chercherVilles(nom){
  const q = new URLSearchParams({name:nom, count:8, language:'fr', format:'json'});
  const r = await fetch(GEO + '?' + q, {signal:AbortSignal.timeout(DELAI)});
  if(!r.ok) throw new Error('Open-Meteo ' + r.status);
  const j = await r.json();
  return (j && Array.isArray(j.results) ? j.results : []).map(x => ({nom:x.name,
    detail:[x.admin1 && x.admin1 !== x.name ? x.admin1 : '', x.country].filter(Boolean).join(', '), lat:x.latitude, lon:x.longitude, fuseau:x.timezone || ''}))
    .filter(x => x.nom && typeof x.lat === 'number' && typeof x.lon === 'number');
}

/* --- Les prévisions, gardées sur cet appareil (jamais dans les données ni la synchro) --- */
let memoire = null;
const cache = () => { if(!memoire){ try { memoire = JSON.parse(localStorage.getItem(CLE) || '{}') || {}; } catch(e){ memoire = {}; } } return memoire; };
const cleVille = v => v.lat + ',' + v.lon;
const enCours = new Map(), erreurs = new Set();
export const erreurMeteo = (v = villeMeteo()) => erreurs.has(cleVille(v));

async function demander(v){
  const q = new URLSearchParams({latitude:v.lat, longitude:v.lon, timezone:'auto', forecast_days:15,
    current:'temperature_2m,apparent_temperature,weather_code,is_day',
    hourly:'temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,is_day',
    daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset'});
  const r = await fetch(API + '?' + q, {signal:AbortSignal.timeout(DELAI)});
  if(!r.ok) throw new Error('Open-Meteo ' + r.status);
  const j = await r.json();
  if(!j || !j.hourly || !Array.isArray(j.hourly.time) || !j.daily || !Array.isArray(j.daily.time)) throw new Error('Open-Meteo : réponse inattendue');
  return j;
}
/* Demande les prévisions si celles gardées ont plus d'une demi-heure ; vrai quand il faut redessiner (nouvelles
   prévisions, ou une erreur alors qu'il n'y avait rien à montrer) */
export function chargerMeteo(v = villeMeteo(), forcer = false){
  const k = cleVille(v), avant = cache()[k];
  if(!forcer && avant && Date.now() - avant.t < FRAIS) return Promise.resolve(false);
  if(enCours.has(k)) return enCours.get(k);
  const p = demander(v).then(d => {
    const suivies = new Set(villesMeteo().map(cleVille)), c = cache();
    Object.keys(c).forEach(x => { if(!suivies.has(x)) delete c[x]; });   /* une ville retirée n'encombre plus l'appareil */
    c[k] = {t:Date.now(), d}; erreurs.delete(k);
    try { localStorage.setItem(CLE, JSON.stringify(c)); } catch(e){}
    return true;
  }, e => { console.warn(e); const neuf = !erreurs.has(k); erreurs.add(k); return !avant && neuf; })
    .finally(() => enCours.delete(k));
  enCours.set(k, p);
  return p;
}

/* --- Les codes du temps (WMO) : [icône le jour, texte le jour, icône la nuit, texte la nuit] --- */
const TEMPS = {0:['soleil', 'Ensoleillé', 'lune', 'Ciel dégagé'], 1:['eclaircie', 'Plutôt ensoleillé', 'nuitNuage', 'Peu nuageux'],
  2:['eclaircie', 'Éclaircies', 'nuitNuage', 'Partiellement nuageux'], 3:['nuage', 'Couvert'], 45:['brouillard', 'Brouillard'], 48:['brouillard', 'Brouillard givrant'],
  51:['pluie', 'Bruine légère'], 53:['pluie', 'Bruine'], 55:['pluie', 'Forte bruine'], 56:['pluie', 'Bruine verglaçante'], 57:['pluie', 'Bruine verglaçante'],
  61:['pluie', 'Pluie faible'], 63:['pluie', 'Pluie'], 65:['pluie', 'Forte pluie'], 66:['pluie', 'Pluie verglaçante'], 67:['pluie', 'Pluie verglaçante'],
  71:['neige', 'Neige faible'], 73:['neige', 'Neige'], 75:['neige', 'Forte neige'], 77:['neige', 'Grains de neige'],
  80:['pluie', 'Averses'], 81:['pluie', 'Averses'], 82:['pluie', 'Fortes averses'], 85:['neige', 'Averses de neige'], 86:['neige', 'Fortes averses de neige'],
  95:['orage', 'Orage'], 96:['orage', 'Orage et grêle'], 99:['orage', 'Orage et grêle']};
const temps = (code, jour) => { const x = TEMPS[code] || ['nuage', 'Nuageux']; return jour === 0 && x[2] ? {ic:x[2], texte:x[3]} : {ic:x[0], texte:x[1]}; };
const entier = x => typeof x === 'number' ? Math.round(x) || 0 : null;   /* jamais « -0° » */
const heureDe = s => typeof s === 'string' ? s.slice(11, 16) : '';

/* Ce que montrent la tuile et la section ; null tant que rien n'est reçu (ou si ce qui est gardé est trop vieux) */
export function previsions(v = villeMeteo()){
  const c = cache()[cleVille(v)]; if(!c) return null;
  const d = c.d, H = d.hourly, J = d.daily;
  const ici = new Date(Date.now() + (d.utc_offset_seconds || 0) * 1000).toISOString().slice(0, 13);   /* l'heure de la ville : « 2026-12-21T11 » */
  const i0 = H.time.findIndex(t => t.slice(0, 13) >= ici); if(i0 < 0) return null;
  const heure = i => ({jour:H.time[i].slice(0, 10), h:Number(H.time[i].slice(11, 13)), t:entier(H.temperature_2m[i]), r:entier(H.apparent_temperature[i]),
    p:entier(H.precipitation_probability[i]), mm:typeof H.precipitation[i] === 'number' ? H.precipitation[i] : 0, ...temps(H.weather_code[i], H.is_day[i])});
  /* « Maintenant » : la mesure du moment si elle a moins d'une heure, sinon la prévision de l'heure */
  const a = Date.now() - c.t < 3600e3 && d.current ? d.current : null;
  const actuel = a ? {t:entier(a.temperature_2m), r:entier(a.apparent_temperature), ...temps(a.weather_code, a.is_day)} : heure(i0);
  const jours = J.time.map((j, k) => ({jour:j, max:entier(J.temperature_2m_max[k]), min:entier(J.temperature_2m_min[k]), p:entier(J.precipitation_probability_max[k]),
    lever:heureDe(J.sunrise[k]), coucher:heureDe(J.sunset[k]), ...temps(J.weather_code[k], 1)})).filter(x => x.jour >= ici.slice(0, 10));
  const suivantes = n => { const l = []; for(let i = i0 + 1; i < H.time.length && l.length < n; i++) l.push(heure(i)); return l; };
  return {actuel, jours, suivantes, aujourdhui:jours[0] || {}, recu:new Date(c.t).toISOString(), ancien:Date.now() - c.t > 3 * 3600e3};
}

/* --- Ce qui s'affiche --- */
export const degres = t => t === null || t === undefined ? '—' : t + '°';
export const pluieTexte = p => p === null || p === undefined ? '' : p + ' %';
export const mmTexte = mm => mm >= .1 ? String(Math.round(mm * 10) / 10).replace('.', ',') + ' mm' : '';
export const classePluie = p => p >= 50 ? 'pluie-forte' : 'pluie-faible';
/* Prévisions gardées depuis plus de trois heures (pas de réseau) : on le dit, calmement */
export const noteAncienne = p => p && p.ancien ? `<p class="faible petit meteo-ancienne">Hors connexion : prévisions reçues ${esc(ilya(p.recu))}.</p>` : '';

/* Les icônes de la météo (dessins de Lucide, licence ISC) : chaque partie a sa couleur (composants.css) ; un titre
   (le temps qu'il fait) quand l'icône dit quelque chose que le texte à côté ne dit pas */
const NUAGE_HAUT = 'M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24';
const DESSINS = {
  soleil:'<circle class="m-sol" cx="12" cy="12" r="4"/><path class="m-sol" d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  lune:'<path class="m-lune" d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  eclaircie:'<path class="m-sol" d="M12 2v2M4.93 4.93l1.41 1.41M20 12h2M19.07 4.93l-1.41 1.41M15.95 12.65a4 4 0 0 0-5.93-4.13"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/>',
  nuitNuage:'<path class="m-lune" d="M10.19 8.5A6 6 0 0 1 16 4a1 1 0 0 0 6 6 6 6 0 0 1-3 5.2"/><path d="M13 16a3 3 0 1 1 0 6H7a5 5 0 1 1 4.9-6Z"/>',
  nuage:'<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  pluie:`<path d="${NUAGE_HAUT}"/><path class="m-eau" d="M16 14v6M8 14v6M12 16v6"/>`,
  neige:`<path d="${NUAGE_HAUT}"/><path class="m-neige" d="M8 15h.01M8 19h.01M12 17h.01M12 21h.01M16 15h.01M16 19h.01"/>`,
  orage:'<path d="M6 16.33A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.97"/><path class="m-sol" d="m13 12-3 5h4l-3 5"/>',
  brouillard:`<path d="${NUAGE_HAUT}"/><path d="M16 17H7M17 21H9"/>`,
  goutte:'<path class="m-eau" d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  coucher:'<path class="m-sol" d="M12 10V2M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l-1.41 1.41M22 22H2M16 6l-4 4-4-4M16 18a4 4 0 0 0-8 0"/>',
  lever:'<path class="m-sol" d="M12 2v8M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l-1.41 1.41M22 22H2M8 6l4-4 4 4M16 18a4 4 0 0 0-8 0"/>'
};
export const icoMeteo = (nom, t = 24, titre = '') => `<svg class="ic meteo-ic" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ${titre ? `role="img" aria-label="${esc(titre)}"` : 'aria-hidden="true"'}>${DESSINS[nom] || DESSINS.nuage}</svg>`;
export const pluieAvecGoutte = (p, t = 12) => p === null || p === undefined ? '' : `<span class="meteo-p ${classePluie(p)}">${icoMeteo('goutte', t)}<span><span class="sr">Pluie : </span>${p} %</span></span>`;

/* --- La tuile de l'accueil (maquette A) : maintenant, le maximum et le minimum du jour, les six prochaines heures --- */
export function tuileMeteo(){
  const v = villeMeteo(), p = previsions(v);
  const tete = `<div class="bloc-tete"><h2>Météo <span class="meteo-ville">${esc(v.nom)}</span></h2><a href="${lien('meteo')}">Ouvrir Météo ${ico('fleche', 14)}</a></div>`;
  if(!p) return `<section class="bloc tuile-meteo" id="tuile-meteo">${tete}<p class="doux">${erreurMeteo(v) ? 'Météo indisponible pour l’instant.' : 'Chargement de la météo…'}</p></section>`;
  const a = p.actuel, j = p.aujourdhui;
  return `<section class="bloc tuile-meteo" id="tuile-meteo">${tete}
    <div class="meteo-maintenant">${icoMeteo(a.ic, 44)}<span class="meteo-temp">${degres(a.t)}</span>
      <span class="meteo-etat"><span>${esc(a.texte)}</span><span class="faible">Ressenti ${degres(a.r)}</span></span>
      <span class="meteo-extremes"><span>Max <b>${degres(j.max)}</b></span><span>Min <b>${degres(j.min)}</b></span></span></div>
    <ol class="meteo-prochaines">${p.suivantes(6).map(h => `<li><span class="faible">${h.h} h</span>${icoMeteo(h.ic, 24, h.texte)}<b>${degres(h.t)}</b>${h.p === null ? '' : `<span class="${classePluie(h.p)}"><span class="sr">Pluie : </span>${h.p} %</span>`}</li>`).join('')}</ol>
    ${noteAncienne(p)}</section>`;
}
