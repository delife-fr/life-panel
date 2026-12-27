/* LIFE PANEL v5 · noyau/drive.js — Google Drive (24/11) : lister les dossiers et les fichiers du Drive, et les gérer
   (26/11 : déplacer, créer un dossier, renommer, mettre à la corbeille de Google Drive, l'en sortir pour « Annuler »).
   Connexion : la page de Google (OAuth 2.0, « token » : rien à garder de secret), qui renvoie sur LIFE PANEL avec un accès
   valable une heure, gardé dans ce navigateur seulement (jamais dans les données ni sur GitHub). Après une heure, un clic
   « Reconnecter » suffit (Google se souvient de l'accord). L'identifiant d'appli (client ID) n'est pas un secret : il dit
   seulement à Google que c'est l'appli de panel.alexishocini.fr (projet Google Cloud « LIFE PANEL », statut Test).
   Les fichiers vont directement du navigateur à Google ; dans les données, seuls un document LIFE PANEL et son lien
   (driveId) sont gardés quand on range un fichier dans un dossier. */
import {DB, modifie} from './donnees.js';

export const CLIENT_ID = '990794844085-lpcf137s0i5e1f6ghn6vavasj78o93a8.apps.googleusercontent.com';
const PORTEE = 'https://www.googleapis.com/auth/drive';   /* lire et renommer (le nom se change aussi dans Drive) */
const API = 'https://www.googleapis.com/drive/v3';
const CLE = 'lifepanel.drive', CLE_ETAT = 'lifepanel.drive-etat';
export const drive = {fichiers:null, dossiers:null, racine:'', lu:0, enCours:null, erreur:''};
export const DOSSIER_DRIVE = 'application/vnd.google-apps.folder';

export class ErreurDrive extends Error { constructor(code, statut = 0){ super(code); this.code = code; this.statut = statut; } }
export const messageDrive = e => !(e instanceof ErreurDrive) ? String((e && e.message) || e)
  : e.code === 'jeton' ? 'la connexion à Google a expiré : reconnecte-toi.'
  : e.code === 'reseau' ? 'pas de réseau.'
  : e.code === 'absent' ? 'il n’est plus dans le Drive (actualise la liste).'
  : e.statut === 403 ? 'Google refuse l’accès (API Drive activée ? compte ajouté comme utilisateur test ?).'
  : 'réponse inattendue de Google (' + e.statut + ').';

const lireJeton = () => { try { return JSON.parse(localStorage.getItem(CLE) || 'null'); } catch(e){ return null; } };
const jeton = () => { const j = lireJeton(); return j && j.jeton && j.expire > Date.now() + 60000 ? j : null; };
export const driveConnecte = () => !!jeton();
export const driveExpire = () => { const j = lireJeton(); return !!(j && j.jeton) && !jeton(); };   /* connecté une fois, accès à renouveler */
export const finAcces = () => (jeton() || {}).expire || 0;

/* Vers la page de Google ; on revient ensuite à la page d'où l'on part */
export function connecterDrive(){
  const o = new Uint8Array(16); crypto.getRandomValues(o);
  const etat = [...o].map(x => x.toString(16).padStart(2, '0')).join('');
  try { sessionStorage.setItem(CLE_ETAT, JSON.stringify({etat, retour:location.hash || '#/carnet/documents'})); } catch(e){}
  /* l'adresse de retour doit être exactement celle enregistrée dans Google Cloud : https://panel.alexishocini.fr, sans « / » final */
  const p = new URLSearchParams({client_id:CLIENT_ID, redirect_uri:location.origin, response_type:'token',
    scope:PORTEE, include_granted_scopes:'true', state:etat});
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + p);
}
/* Le retour de Google (#access_token=…&state=…), lu au démarrage avant le premier affichage : 'ok', 'refuse', 'erreur' ou null.
   L'état tiré au hasard au départ doit revenir à l'identique : sinon l'accès est ignoré (jamais celui d'un autre site). */
export function lireRetourGoogle(){
  const h = location.hash;
  if(!/^#(?:.*&)?(access_token|error)=/.test(h)) return null;
  const q = new URLSearchParams(h.slice(1)); let attendu = null;
  try { attendu = JSON.parse(sessionStorage.getItem(CLE_ETAT) || 'null'); sessionStorage.removeItem(CLE_ETAT); } catch(e){}
  const retour = attendu && typeof attendu.retour === 'string' && /^#\/[\w/?=&%.-]*$/.test(attendu.retour) ? attendu.retour : '#/carnet/documents';
  history.replaceState(null, '', location.pathname + location.search + retour);   /* l'accès ne reste jamais dans l'adresse */
  if(!attendu || q.get('state') !== attendu.etat) return 'erreur';
  if(q.get('error')) return q.get('error') === 'access_denied' ? 'refuse' : 'erreur';
  const t = q.get('access_token'), s = Number(q.get('expires_in')) || 3600;
  if(!t) return 'erreur';
  try { localStorage.setItem(CLE, JSON.stringify({jeton:t, expire:Date.now() + s * 1000})); } catch(e){ return 'erreur'; }
  drive.lu = 0;
  return 'ok';
}
export function deconnecterDrive(){ try { localStorage.removeItem(CLE); } catch(e){} drive.fichiers = drive.dossiers = null; drive.racine = ''; drive.lu = 0; }

async function appel(chemin, {method = 'GET', corps = null} = {}){
  const j = jeton(); if(!j) throw new ErreurDrive('jeton');
  let r;
  try { r = await fetch(API + chemin, {method, cache:'no-store', headers:{Authorization:'Bearer ' + j.jeton, ...(corps ? {'Content-Type':'application/json'} : {})}, body:corps ? JSON.stringify(corps) : null}); }
  catch(e){ throw new ErreurDrive('reseau'); }
  if(r.status === 401){ try { localStorage.setItem(CLE, JSON.stringify({...j, expire:0})); } catch(e){} throw new ErreurDrive('jeton'); }
  if(!r.ok) throw new ErreurDrive('reponse', r.status);
  return r.json();
}
/* Tous les dossiers et fichiers de mon Drive (pas la corbeille, pas ce qu'on m'a partagé), avec leur dossier parent :
   l'arbre se construit ici, sans une requête par dossier. Gardés 2 minutes ; renvoie true si la liste vient d'être relue
   (la page se redessine alors). */
export async function listerDrive(force = false){
  if(!driveConnecte()) return false;
  if(drive.enCours) return drive.enCours;
  if(!force && drive.fichiers && Date.now() - drive.lu < 120000) return false;
  drive.enCours = (async () => {
    try {
      if(!drive.racine) drive.racine = (await appel('/files/root?fields=id')).id;   /* « Mon Drive » */
      const l = []; let page = '';
      do {
        const p = new URLSearchParams({q:"trashed = false and 'me' in owners",
          fields:'nextPageToken,files(id,name,mimeType,modifiedTime,webViewLink,parents)', pageSize:'1000', orderBy:'name'});
        if(page) p.set('pageToken', page);
        const r = await appel('/files?' + p); l.push(...(r.files || [])); page = r.nextPageToken || '';
      } while(page && l.length < 20000);
      drive.dossiers = l.filter(f => f.mimeType === DOSSIER_DRIVE); drive.fichiers = l.filter(f => f.mimeType !== DOSSIER_DRIVE);
      drive.lu = Date.now(); drive.erreur = '';
      majNoms();
      return true;
    } catch(e){ drive.erreur = messageDrive(e); drive.lu = Date.now(); return true; }
    finally { drive.enCours = null; }
  })();
  return drive.enCours;
}
/* L'identifiant du fichier dans un lien Google Drive (…/file/d/ID/view, docs.google.com/document/d/ID/edit, …?id=ID) ; '' sinon */
export function idDuLien(url){
  let u; try { u = new URL(url); } catch(e){ return ''; }
  if(!/^(drive|docs)\.google\.com$/.test(u.hostname)) return '';
  const m = u.pathname.match(/\/d\/([\w-]{10,})/) || String(u.searchParams.get('id') || '').match(/^([\w-]{10,})$/);
  return m ? m[1] : '';
}
/* Un fichier renommé dans Drive : son document LIFE PANEL prend le nouveau nom. Seulement une fiche reliée depuis l'appli
   (driveId) : une fiche reconnue par son lien (idDuLien) garde le titre que l'utilisateur lui a donné. */
function majNoms(){
  const parId = new Map(drive.fichiers.map(f => [f.id, f])); let n = 0;
  DB.documents.forEach(d => { const f = d.driveId && parId.get(d.driveId); if(f && f.name !== d.titre){ d.titre = f.name; n++; } });
  if(n) modifie('noms drive');
}
/* Un dossier ou un fichier du Drive (d'après la dernière liste lue), et son dossier parent (« Mon Drive » sinon) */
export const elementDrive = id => (drive.dossiers || []).find(x => x.id === id) || (drive.fichiers || []).find(x => x.id === id) || null;
export const parentDrive = f => (f && Array.isArray(f.parents) && f.parents[0]) || drive.racine;
const chemin = id => '/files/' + encodeURIComponent(id);
/* Renommer dans Drive (un fichier ou un dossier ; aussi depuis la fiche d'un document lié) */
export async function renommerDrive(id, nom){
  await appel(chemin(id) + '?fields=id,name', {method:'PATCH', corps:{name:nom}});
  const f = elementDrive(id); if(f) f.name = nom;
}
/* Déplacer dans un autre dossier ; renvoie les anciens parents (pour « Annuler ») */
export async function deplacerDrive(id, vers){
  const f = elementDrive(id); if(!f) throw new ErreurDrive('absent');
  const avant = Array.isArray(f.parents) ? f.parents.slice() : [];
  if(avant.length === 1 && avant[0] === vers) return avant;
  const p = new URLSearchParams({addParents:vers, fields:'id,parents'}); if(avant.length) p.set('removeParents', avant.join(','));
  const r = await appel(chemin(id) + '?' + p, {method:'PATCH', corps:{}});
  f.parents = r.parents || [vers];
  return avant;
}
/* Un nouveau dossier dans un dossier du Drive */
export async function creerDossierDrive(nom, parent){
  const f = await appel('/files?fields=id,name,mimeType,modifiedTime,webViewLink,parents', {method:'POST', corps:{name:nom, mimeType:DOSSIER_DRIVE, parents:[parent || drive.racine]}});
  (drive.dossiers || (drive.dossiers = [])).push(f);
  return f;
}
/* Dans la corbeille de Google Drive (30 jours), ou en dehors (« Annuler » : relire ensuite la liste, listerDrive(true),
   pour retrouver tout ce qu'il contenait) ; un dossier y emporte tout ce qu'il contient */
export async function corbeilleDrive(id, dedans = true){
  await appel(chemin(id) + '?fields=id,trashed', {method:'PATCH', corps:{trashed:dedans}});
  if(!dedans) return;
  const partis = new Set([id]); let encore = true;
  while(encore){ encore = false; (drive.dossiers || []).forEach(d => { if(!partis.has(d.id) && partis.has(parentDrive(d))){ partis.add(d.id); encore = true; } }); }
  drive.dossiers = (drive.dossiers || []).filter(d => !partis.has(d.id));
  drive.fichiers = (drive.fichiers || []).filter(f => !partis.has(f.id) && !partis.has(parentDrive(f)));
}
export const lienFichier = f => f.webViewLink || 'https://drive.google.com/file/d/' + encodeURIComponent(f.id) + '/view';
/* Libellés courts d'un fichier Drive (colonne Type). Rien n'est écrit dans les données : le type se calcule à l'affichage. */
const LIBELLES_MIME = {
  'application/pdf':'PDF', 'image/jpeg':'JPG', 'image/png':'PNG', 'image/gif':'GIF', 'image/webp':'WEBP', 'image/heic':'HEIC', 'image/heif':'HEIF',
  'image/svg+xml':'SVG', 'image/tiff':'TIFF', 'image/bmp':'BMP', 'text/plain':'TXT', 'text/html':'HTML', 'text/csv':'CSV', 'text/markdown':'MD',
  'application/json':'JSON', 'application/zip':'ZIP', 'application/x-zip-compressed':'ZIP', 'application/gzip':'GZ', 'application/x-7z-compressed':'7Z',
  'application/msword':'DOC', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'DOCX',
  'application/vnd.ms-excel':'XLS', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'XLSX',
  'application/vnd.ms-powerpoint':'PPT', 'application/vnd.openxmlformats-officedocument.presentationml.presentation':'PPTX',
  'application/vnd.oasis.opendocument.text':'ODT', 'application/vnd.oasis.opendocument.spreadsheet':'ODS', 'application/vnd.oasis.opendocument.presentation':'ODP',
  'application/vnd.google-apps.document':'Docs', 'application/vnd.google-apps.spreadsheet':'Sheets', 'application/vnd.google-apps.presentation':'Slides',
  'application/vnd.google-apps.drawing':'Dessin', 'application/vnd.google-apps.form':'Formulaire', 'application/vnd.google-apps.script':'Script',
  'application/vnd.google-apps.shortcut':'Raccourci', 'video/mp4':'MP4', 'video/quicktime':'MOV', 'video/webm':'WEBM', 'audio/mpeg':'MP3', 'audio/mp4':'M4A', 'audio/wav':'WAV'
};
let indexFichiers = null;
const parId = () => {
  if(!drive.fichiers) return null;
  if(!indexFichiers || indexFichiers.lu !== drive.lu) indexFichiers = {lu:drive.lu, map:new Map(drive.fichiers.map(f => [f.id, f]))};
  return indexFichiers.map;
};
export function mimeFichier(x){
  if(!x) return '';
  if(x.mimeType) return x.mimeType;
  const f = x.driveId && parId() && parId().get(x.driveId);
  return (f && f.mimeType) || '';
}
export function libelleType(mime, nom){
  if(mime && LIBELLES_MIME[mime]) return LIBELLES_MIME[mime];
  const ext = String(nom || '').match(/\.([A-Za-z0-9]{1,5})$/);
  if(ext) return ext[1].toUpperCase();
  if(!mime) return '';
  const brut = /^(image|video|audio)\//.test(mime) ? mime.split('/')[1] : mime.split('/').pop().split('.').pop();
  const court = String(brut || '').replace(/^x-/, '').split('+')[0];
  return court && court.length <= 8 ? court.toUpperCase() : 'Fichier';
}
/* Une fiche créée dans LIFE PANEL (sans driveId) n'a pas de type : la colonne affiche un tiret. */
export const typeDocument = x => !x || !x.driveId ? '' : (libelleType(mimeFichier(x), x.titre) || 'Fichier');
/* Les fichiers du Drive qui ne sont pas encore des documents LIFE PANEL : des lignes « virtuelles » du tableau Documents */
export function fichiersSansDocument(){
  const lies = new Set(DB.documents.map(d => d.driveId).filter(Boolean));
  return (drive.fichiers || []).filter(f => !lies.has(f.id)).map(f => ({id:'drive:' + f.id, titre:f.name, url:lienFichier(f), driveId:f.id, mimeType:f.mimeType || '', virtuel:true,
    tags:[], projet:null, attributs:[], modif:f.modifiedTime || ''}));
}
