import {laden} from './figuren.js';
window.createImageBitmap=undefined;
const L=document.getElementById('lade');
laden().then(()=>import('./game.js')).then(()=>L.remove()).catch(e=>{L.textContent='Fehler beim Laden: '+e.message;console.error(e)});
