import {laden} from './figuren.js';
laden().then(()=>import('./game.js')).catch(e=>{document.body.append('Fehler beim Laden: '+e.message);console.error(e)});
