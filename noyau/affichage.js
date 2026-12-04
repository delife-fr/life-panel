/* LIFE PANEL v5 · noyau/affichage.js
   Les petits morceaux d'affichage que toutes les sections montrent de la même façon : la puce d'un dossier, les tags,
   un lien de document (site ou Drive), un téléphone, un e-mail. */
import {esc} from './outils.js';
import {nomDossier, couleurDossier, cheminDossier} from './calculs.js';
import {ico} from './icones.js';
import {normaliserLien} from './donnees.js';
import {lien} from './adresses.js';

/* Le dossier d'un élément (le « super tag ») : son petit carré de couleur et son nom ; un clic ouvre le dossier */
export const carreDossier = id => `<i class="carre" style="--c:var(--t-${couleurDossier(id)})" aria-hidden="true"></i>`;
export const puceDossier = id => id && nomDossier(id) ? `<a class="lien-dossier" href="${lien('dossiers', id)}" title="Ouvrir ${esc(cheminDossier(id).join(' › '))}">${carreDossier(id)}${esc(nomDossier(id))}</a>` : '';
export const puceTags = tags => (tags || []).map(t => `<span class="puce">#${esc(t)}</span>`).join('');

/* Un lien de document : une adresse web telle quelle ; « drive:PERSO/Assurance.pdf » (chemin dans Google Drive, v3.13)
   ouvre la recherche de Drive sur le nom du fichier, en attendant la connexion à Drive. */
export function adresseDocument(url){
  if(!url) return '';
  if(url.startsWith('drive:')){ const nom = url.slice(6).split('/').filter(Boolean).pop() || ''; return 'https://drive.google.com/drive/search?q=' + encodeURIComponent(nom.replace(/\.[a-z0-9]{1,8}$/i, '')); }
  return /^https?:\/\//i.test(url) ? url : '';
}
export function lienDocument(url){
  const h = adresseDocument(url); if(!h) return '';
  const texte = url.startsWith('drive:') ? 'Drive · ' + url.slice(6) : url.replace(/^https?:\/\/(www\.)?/i, '').slice(0, 60);
  return `<a class="lien-externe" href="${esc(h)}" target="_blank" rel="noopener noreferrer" title="${esc(url)}">${ico('externe', 13)}<span>${esc(texte)}</span></a>`;
}
export const lienTel = n => { const t = String(n || '').replace(/[^\d+]/g, ''); return n ? `<a class="lien-externe" href="tel:${esc(t)}">${esc(n)}</a>` : ''; };
export const lienMail = m => m ? `<a class="lien-externe" href="mailto:${esc(m)}">${esc(m)}</a>` : '';
/* Un lieu ou une adresse : un clic l'ouvre dans Google Maps (2/12) ; une adresse sur plusieurs lignes y part en une ligne */
export const adresseCarte = t => { const q = String(t || '').split('\n').map(s => s.trim()).filter(Boolean).join(', ');
  return q ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q) : ''; };
/* La valeur d'un attribut libre (2/12) : une adresse web ou un e-mail devient un lien ; sinon le texte tel quel */
export const genreValeur = v => { const t = String(v || '').trim(); return /^(https?:\/\/|www\.)\S+$/i.test(t) ? 'web' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t) ? 'mail' : ''; };
export const lienValeur = v => { const g = genreValeur(v), t = String(v || '').trim(); return g === 'web' ? lienDocument(normaliserLien(t)) : g === 'mail' ? lienMail(t) : ''; };
export const lienCarte = t => { const h = adresseCarte(t); return h ? `<a class="lien-externe" href="${esc(h)}" target="_blank" rel="noopener noreferrer" title="Ouvrir dans Google Maps">${ico('lieu', 13)}<span>${esc(String(t).trim().replace(/\s*\n\s*/g, ', '))}</span></a>` : ''; };
