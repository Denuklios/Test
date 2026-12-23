/* Website-Chat mit Lina (KI-Assistentin der Wunsch-Fabrik).
 * Einbinden: <script src="lina-chat.js" defer></script>  – Server: auftraege/chat.php
 * Kein Cookie: Chat-Kennung und Verlauf liegen im Speicher des Browsers (14 Tage, „Neuer Chat“ löscht sofort),
 * damit ein später fertiges Angebot beim nächsten Besuch im Chat erscheint. */
(function () {
  'use strict';
  if (window.__linaChat) return;
  window.__linaChat = true;

  const API = 'auftraege/chat.php';
  const TTS = 'auftraege/tts.php';
  const IMG = 'auftraege/assets/lina-ki.jpg';
  const KEY = 'wf_chat';
  const MAXLEN = 800;
  const KEEP = 14 * 86400000;   // Chat 14 Tage im Browser aufheben

  const T = {
    de: {
      hello: 'Hej! Ich bin Lina, die KI-Assistentin der Wunsch-Fabrik 👋 Frag mich gern alles zu Stick, Druck, Gravur und Preisen – oder ich helfe dir, ein Angebot anzufragen.',
      sub: 'KI-Assistentin der Wunsch-Fabrik', tip: 'Fragen? Frag Lina 👋',
      note: 'Ich bin eine KI – meine Antworten sind unverbindlich. Bitte keine sensiblen Daten eingeben.', privacy: 'Datenschutz',
      ph: 'Schreib deine Frage …', send: 'Senden', close: 'Chat schließen', open: 'Chat mit Lina öffnen', reset: 'Neuer Chat',
      handoff: '✓ An meinen Kollegen Kalle aus der Angebotsabteilung weitergegeben.',
      err: 'Das hat leider nicht geklappt. Versuch es bitte nochmal oder schreib an hej@wunsch-fabrik.dk.',
      chips: ['Was kostet ein besticktes T-Shirt?', 'Ich möchte ein Angebot', 'Wie lange dauert eine Bestellung?'],
      spkOn: 'Lina spricht – zum Ausschalten tippen', spkOff: 'Lina vorlesen lassen', mic: 'Mit Lina sprechen', micStop: 'Gespräch beenden',
      listen: 'Ich höre zu …', micErr: 'Das Mikrofon ist nicht freigegeben. Du kannst es in den Browser-Einstellungen erlauben.',
    },
    da: {
      hello: 'Hej! Jeg er Lina, Wunsch-Fabriks KI-assistent 👋 Spørg mig gerne om broderi, tryk, gravering og priser – eller jeg hjælper dig med at få et tilbud.',
      sub: 'Wunsch-Fabriks KI-assistent', tip: 'Spørgsmål? Spørg Lina 👋',
      note: 'Jeg er en KI – mine svar er uforpligtende. Skriv venligst ingen følsomme oplysninger.', privacy: 'Privatlivspolitik',
      ph: 'Skriv dit spørgsmål …', send: 'Send', close: 'Luk chat', open: 'Åbn chat med Lina', reset: 'Ny chat',
      handoff: '✓ Givet videre til min kollega Kalle i tilbudsafdelingen.',
      err: 'Det lykkedes desværre ikke. Prøv igen eller skriv til hej@wunsch-fabrik.dk.',
      chips: ['Hvad koster en broderet T-shirt?', 'Jeg vil gerne have et tilbud', 'Hvor lang tid tager en bestilling?'],
      spkOn: 'Lina taler – tryk for at slå fra', spkOff: 'Lad Lina læse op', mic: 'Tal med Lina', micStop: 'Afslut samtale',
      listen: 'Jeg lytter …', micErr: 'Mikrofonen er ikke tilladt. Du kan tillade den i browserens indstillinger.',
    },
    en: {
      hello: "Hi! I'm Lina, Wunsch-Fabrik's AI assistant 👋 Ask me anything about embroidery, printing, engraving and prices – or I'll help you request a quote.",
      sub: "Wunsch-Fabrik's AI assistant", tip: 'Questions? Ask Lina 👋',
      note: "I'm an AI – my answers are not binding. Please don't enter sensitive data.", privacy: 'Privacy policy',
      ph: 'Type your question …', send: 'Send', close: 'Close chat', open: 'Open chat with Lina', reset: 'New chat',
      handoff: '✓ Passed on to my colleague Kalle from our quotes team.',
      err: "Sorry, that didn't work. Please try again or write to hej@wunsch-fabrik.dk.",
      chips: ['How much is an embroidered T-shirt?', "I'd like a quote", 'How long does an order take?'],
      spkOn: 'Lina is speaking – tap to turn off', spkOff: 'Let Lina read aloud', mic: 'Talk to Lina', micStop: 'End conversation',
      listen: "I'm listening …", micErr: 'The microphone is blocked. You can allow it in your browser settings.',
    },
  };
  function lang() {
    let l = '';
    try { l = localStorage.getItem('wf_lang') || ''; } catch (e) { /* ohne Speicher */ }
    if (!T[l]) l = (document.documentElement.lang || '').slice(0, 2);
    return T[l] ? l : 'da';
  }
  const t = (k) => T[lang()][k];

  // ---- Zustand (nur Sitzungsspeicher) ----
  function load() {
    try {
      sessionStorage.removeItem(KEY);   // alte Fassung
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && /^[a-f0-9]{32}$/.test(s.sid) && Date.now() - (s.at || 0) < KEEP) return s;
      localStorage.removeItem(KEY);
    } catch (e) { /* neu */ }
    return null;
  }
  function fresh() {
    const b = new Uint8Array(16); crypto.getRandomValues(b);
    return { sid: Array.from(b, (x) => x.toString(16).padStart(2, '0')).join(''), msgs: [], open: false, at: Date.now(), wait: false };
  }
  let S = load() || fresh();
  const save = () => { try { if (S.msgs.length) { S.at = Date.now(); localStorage.setItem(KEY, JSON.stringify(S)); } else localStorage.removeItem(KEY); } catch (e) { /* egal */ } };

  // ---- Aussehen ----
  const css = `
  #linaBtn{position:fixed;right:1.8rem;bottom:1.8rem;z-index:210;width:62px;height:62px;border-radius:50%;padding:0;border:3px solid #8B2BE2;background:#EFE7FB;cursor:pointer;
    box-shadow:0 6px 24px rgba(139,43,226,.45);transition:transform .2s,box-shadow .2s;animation:linaIn .8s ease 1.2s both}
  #linaBtn:hover{transform:scale(1.07);box-shadow:0 8px 32px rgba(139,43,226,.65)}
  #linaBtn img{width:100%;height:100%;border-radius:50%;display:block;object-fit:cover}
  #linaBtn::after{content:'';position:absolute;right:1px;bottom:3px;width:13px;height:13px;border-radius:50%;background:#22c55e;border:2px solid #fff}
  #linaBtn.hide,body.noscroll #linaBtn{display:none}
  #linaBtn.new::before{content:'1';position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;border-radius:10px;background:#ef4444;color:#fff;font:700 12px/20px system-ui,sans-serif;text-align:center;border:2px solid #fff}
  @keyframes linaIn{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
  #linaTip{position:fixed;right:calc(1.8rem + 74px);bottom:calc(1.8rem + 12px);z-index:210;background:#fff;color:#2c0f52;font:600 .85rem/1.3 system-ui,sans-serif;
    padding:.55rem .85rem;border-radius:14px 14px 4px 14px;box-shadow:0 6px 24px rgba(0,0,0,.25);opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none;white-space:nowrap}
  #linaTip.show{opacity:1;transform:none}
  .ig-btn{right:calc(1.8rem + 74px)!important;bottom:1.8rem!important;width:62px!important;height:62px!important}
  .wa-btn:not([hidden]){right:calc(1.8rem + 144px)!important}
  #linaBox{position:fixed;right:1.5rem;bottom:1.5rem;z-index:400;width:370px;max-width:calc(100vw - 2rem);height:560px;max-height:calc(100vh - 3rem);
    display:none;flex-direction:column;background:#1b1726;color:#F0EEF5;border:1px solid rgba(168,85,247,.35);border-radius:20px;overflow:hidden;
    box-shadow:0 20px 60px rgba(0,0,0,.55);font:400 .93rem/1.45 system-ui,-apple-system,'Segoe UI',sans-serif}
  #linaBox.open{display:flex;animation:linaIn .25s ease both}
  #linaBox *{box-sizing:border-box}
  .lc-head{display:flex;align-items:center;gap:.7rem;padding:.8rem .9rem;background:linear-gradient(135deg,#2c0f52,#5b1fa0)}
  .lc-head img{width:42px;height:42px;border-radius:50%;border:2px solid #c9a6ff;background:#EFE7FB;flex:0 0 auto}
  .lc-head b{display:block;font-size:1rem}
  .lc-head small{display:block;font-size:.75rem;opacity:.8}
  .lc-head .sp{flex:1;min-width:0}
  .lc-head button{background:rgba(255,255,255,.12);border:0;color:#fff;width:32px;height:32px;border-radius:50%;cursor:pointer;font-size:1rem;flex:0 0 auto}
  .lc-head button:hover{background:rgba(255,255,255,.25)}
  .lc-note{font-size:.72rem;color:#b9b2c9;padding:.45rem .9rem;border-bottom:1px solid rgba(168,85,247,.18);background:#191424}
  .lc-note a{color:#c9a6ff}
  .lc-list{flex:1;overflow-y:auto;padding:.9rem;display:flex;flex-direction:column;gap:.55rem}
  .lc-m{max-width:85%;padding:.55rem .8rem;border-radius:16px;white-space:pre-wrap;word-wrap:break-word}
  .lc-m.a{background:#2a2438;align-self:flex-start;border-bottom-left-radius:5px}
  .lc-m.u{background:#8B2BE2;color:#fff;align-self:flex-end;border-bottom-right-radius:5px}
  .lc-m.x{align-self:center;background:rgba(34,197,94,.14);color:#9ee6b5;font-size:.8rem;text-align:center;border-radius:12px}
  .lc-m a{color:inherit;text-decoration:underline}
  .lc-dots{display:inline-flex;gap:4px;padding:.75rem .9rem}
  .lc-dots i{width:7px;height:7px;border-radius:50%;background:#b9b2c9;animation:lcDot 1.2s infinite}
  .lc-dots i:nth-child(2){animation-delay:.15s}.lc-dots i:nth-child(3){animation-delay:.3s}
  @keyframes lcDot{0%,60%,100%{opacity:.3;transform:none}30%{opacity:1;transform:translateY(-3px)}}
  .lc-chips{display:flex;flex-wrap:wrap;gap:.4rem;padding:0 .9rem .6rem}
  .lc-chips button{background:transparent;border:1px solid rgba(168,85,247,.5);color:#d8c2ff;border-radius:999px;padding:.35rem .7rem;font:inherit;font-size:.8rem;cursor:pointer}
  .lc-chips button:hover{background:rgba(139,43,226,.2)}
  .lc-in{display:flex;gap:.5rem;padding:.7rem;border-top:1px solid rgba(168,85,247,.18);align-items:flex-end}
  .lc-in textarea{flex:1;resize:none;min-height:42px;max-height:120px;padding:.6rem .8rem;border-radius:14px;border:1px solid rgba(168,85,247,.35);
    background:#120f1a;color:inherit;font:inherit;outline:none}
  .lc-in textarea:focus{border-color:#a855f7}
  .lc-in button{width:42px;height:42px;border-radius:50%;border:0;background:#8B2BE2;color:#fff;cursor:pointer;font-size:1.1rem;flex:0 0 auto}
  .lc-in button:disabled{opacity:.5;cursor:default}
  .lc-head .lc-spk[hidden]{display:none}
  .lc-head .lc-spk.on{background:#22c55e}
  .lc-in .lc-mic{background:#2a2438;border:1px solid rgba(168,85,247,.5)}
  .lc-in .lc-mic[hidden]{display:none}
  .lc-in .lc-mic.on{background:#ef4444;border-color:#ef4444;animation:lcPulse 1.2s infinite}
  @keyframes lcPulse{0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,.6)}50%{box-shadow:0 0 0 8px rgba(239,68,68,0)}}
  @media (max-width:560px){
    #linaBtn{right:1rem;bottom:1rem;width:56px;height:56px}
    #linaTip{right:calc(1rem + 66px);bottom:calc(1rem + 10px)}
    .ig-btn{right:calc(1rem + 66px)!important;bottom:1rem!important;width:56px!important;height:56px!important}
    .ig-btn svg{width:28px;height:28px}
    .wa-btn:not([hidden]){right:calc(1rem + 132px)!important}
    #linaBox{right:0;bottom:0;width:100vw;max-width:100vw;height:85vh;max-height:85vh;border-radius:20px 20px 0 0}
    #linaBox.kb{border-radius:0}
    #linaBox.kb .lc-note{display:none}
    #linaBox.kb .lc-chips{display:none}
    html.lc-lock,html.lc-lock body{overflow:hidden;overscroll-behavior:none}
  }`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (s) => esc(s)
    .replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
    .replace(/(^|[\s(])([\w.+-]+@[\w-]+\.[\w.-]+\w)/g, '$1<a href="mailto:$2">$2</a>');

  const btn = document.createElement('button');
  btn.id = 'linaBtn'; btn.type = 'button';
  btn.innerHTML = `<img src="${IMG}" alt="Lina">`;
  const tip = document.createElement('div'); tip.id = 'linaTip';
  const box = document.createElement('div'); box.id = 'linaBox'; box.setAttribute('role', 'dialog');
  box.innerHTML = `<div class="lc-head"><img src="${IMG}" alt=""><div class="sp"><b>Lina</b><small class="lc-sub"></small></div>
      <button type="button" class="lc-spk" title="" hidden>🔈</button><button type="button" class="lc-reset" title="">↺</button><button type="button" class="lc-close" title="">✕</button></div>
    <div class="lc-note"></div><div class="lc-list" aria-live="polite"></div><div class="lc-chips"></div>
    <form class="lc-in"><button type="button" class="lc-mic" hidden>🎙</button><textarea rows="1" maxlength="${MAXLEN}"></textarea><button type="submit">➤</button></form>`;
  document.body.append(btn, tip, box);
  const $ = (s) => box.querySelector(s);
  const list = $('.lc-list'), ta = $('textarea'), sendBtn = $('.lc-in button[type=submit]'), spk = $('.lc-spk'), mic = $('.lc-mic');
  let busy = false;

  function texts() {
    btn.setAttribute('aria-label', t('open')); btn.title = t('open');
    tip.textContent = t('tip');
    $('.lc-sub').textContent = t('sub');
    $('.lc-close').title = t('close'); $('.lc-close').setAttribute('aria-label', t('close'));
    $('.lc-reset').title = t('reset'); $('.lc-reset').setAttribute('aria-label', t('reset'));
    box.setAttribute('aria-label', 'Lina – ' + t('sub'));
    $('.lc-note').innerHTML = esc(t('note')) + (typeof window.openLegal === 'function' ? ` <a href="#" class="lc-priv">${esc(t('privacy'))}</a>` : '');
    ta.placeholder = talking ? t('listen') : t('ph'); sendBtn.title = t('send'); sendBtn.setAttribute('aria-label', t('send'));
    voiceUi();
  }

  // ---- Stimme: Lina spricht (Stimme kommt von unserem eigenen PC), Besucher spricht (Spracherkennung des Browsers) ----
  const au = new Audio();
  let canVoice = false, playing = 0, talking = false, rec = null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const browserVoice = () => lang() === 'da' && 'speechSynthesis' in window && speechSynthesis.getVoices().some((v) => /^da/i.test(v.lang));
  const voiceOk = () => (canVoice && lang() !== 'da') || browserVoice();
  function voiceUi() {
    spk.hidden = !voiceOk();
    spk.classList.toggle('on', !!S.voice);
    spk.textContent = S.voice ? '🔊' : '🔈';
    spk.title = S.voice ? t('spkOn') : t('spkOff'); spk.setAttribute('aria-label', spk.title);
    mic.hidden = !SR;
    mic.classList.toggle('on', talking);
    mic.title = talking ? t('micStop') : t('mic'); mic.setAttribute('aria-label', mic.title);
  }
  function unlock() { try { au.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; au.play().catch(() => {}); } catch (e) { /* egal */ } }
  function stopVoice() { playing++; try { au.pause(); } catch (e) { /* egal */ } if ('speechSynthesis' in window) speechSynthesis.cancel(); }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function playUrl(url, run) {
    return new Promise((res) => {
      if (run !== playing) return res();
      au.onended = au.onerror = () => res();
      au.src = url; au.play().catch(() => res());
    });
  }
  async function speak(id, text, l) {
    const run = ++playing;
    if (l === 'da' || !id) {
      if (!browserVoice() || l !== 'da') return;
      await new Promise((res) => {
        const u = new SpeechSynthesisUtterance(text.replace(/https?:\/\/\S+/g, ''));
        u.lang = 'da-DK'; u.voice = speechSynthesis.getVoices().find((v) => /^da/i.test(v.lang)) || null;
        u.onend = u.onerror = () => res(); speechSynthesis.speak(u);
      });
      return;
    }
    let next = 0;
    const end = Date.now() + 90000;
    while (run === playing && Date.now() < end) {
      let s = null;
      try { s = await (await fetch(`${TTS}?a=st&sid=${S.sid}&id=${id}`, { cache: 'no-store' })).json(); } catch (e) { /* nochmal */ }
      if (s && s.ok && s.parts > next) {
        await playUrl(`${TTS}?a=get&sid=${S.sid}&id=${id}&part=${next}`, run);
        next++;
        continue;
      }
      if (s && (s.failed || (s.done && next >= s.parts) || s.ok === false)) break;
      await sleep(600);
    }
  }
  async function checkVoice() {
    try { const j = await (await fetch(TTS + '?a=on', { cache: 'no-store' })).json(); canVoice = !!(j && j.voice); } catch (e) { canVoice = false; }
    if (!voiceOk() && S.voice && lang() !== 'da') { /* PC gerade aus: Lina schreibt nur */ }
    voiceUi();
  }
  function listen() {
    if (!SR || !talking || busy) return;
    stopVoice();
    rec = new SR();
    rec.lang = { de: 'de-DE', da: 'da-DK', en: 'en-GB' }[lang()];
    rec.interimResults = true; rec.maxAlternatives = 1;
    let heard = '';
    rec.onresult = (e) => { heard = Array.from(e.results).map((r) => r[0].transcript).join(' '); ta.value = heard; };
    rec.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { talking = false; S.msgs.push({ r: 'a', t: t('micErr') }); save(); draw(); } };
    rec.onend = () => { rec = null; ta.value = ''; if (heard.trim()) send(heard); else { talking = false; texts(); } };
    try { rec.start(); } catch (e) { talking = false; }
    texts();
  }
  function draw() {
    const all = [{ r: 'a', t: t('hello') }, ...S.msgs];
    list.innerHTML = all.map((m) => `<div class="lc-m ${m.r}">${fmt(m.r === 'x' ? t('handoff') : m.t)}</div>`).join('')
      + (busy ? '<div class="lc-m a lc-dots"><i></i><i></i><i></i></div>' : '');
    list.scrollTop = list.scrollHeight;
    $('.lc-chips').innerHTML = S.msgs.length ? '' : t('chips').map((c) => `<button type="button">${esc(c)}</button>`).join('');
    sendBtn.disabled = busy;
    voiceUi();
  }
  // Handy: Fenster immer genau in den sichtbaren Bereich über der Tastatur legen (Kopf bleibt oben sichtbar)
  const vv = window.visualViewport;
  const mobile = () => window.innerWidth <= 560;
  function fit() {
    if (!vv || !box.classList.contains('open') || !mobile()) { box.style.top = box.style.height = box.style.maxHeight = ''; box.classList.remove('kb'); return; }
    const kb = vv.height < window.innerHeight * 0.75;            // Tastatur offen
    box.classList.toggle('kb', kb);
    if (!kb) { box.style.top = box.style.height = box.style.maxHeight = box.style.bottom = ''; return; }
    box.style.maxHeight = 'none'; box.style.height = vv.height + 'px';
    box.style.top = Math.max(0, vv.offsetTop) + 'px'; box.style.bottom = 'auto';
    list.scrollTop = list.scrollHeight;
  }
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
  function open(on) {
    S.open = on; save();
    box.classList.toggle('open', on); btn.classList.toggle('hide', on); tip.classList.remove('show');
    if (on) btn.classList.remove('new');
    if (on) { texts(); draw(); checkVoice(); if (!mobile()) setTimeout(() => ta.focus(), 50); }   // Handy: Tastatur erst beim Antippen
    document.documentElement.classList.toggle('lc-lock', on && mobile());
    fit();
    if (!on) { talking = false; if (rec) rec.abort(); stopVoice(); }
  }
  async function send(text) {
    text = text.trim().slice(0, MAXLEN);
    if (!text || busy) return;
    S.msgs.push({ r: 'u', t: text }); busy = true; save(); draw();
    stopVoice();
    if (S.voice) unlock();
    let reply = t('err'), handoff = false, tts = 0, rl = lang();
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sid: S.sid, text, lang: lang(), page: location.pathname, voice: !!S.voice }) });
      const j = await r.json();
      if (j && j.ok && j.reply) { reply = j.reply; handoff = !!j.handoff; tts = j.tts || 0; rl = j.lang || rl; }
    } catch (e) { /* Fehlertext bleibt */ }
    busy = false;
    S.msgs.push({ r: 'a', t: reply });
    if (handoff) { S.msgs.push({ r: 'x', t: '' }); S.wait = true; }
    save(); draw();
    if (handoff) setTimeout(poll, 20000);
    if (S.voice) await speak(tts, reply, rl);
    if (talking) listen();
  }

  // Wartet der Kunde auf ein Angebot im Chat: regelmäßig nachsehen, ob es fertig ist (auch beim nächsten Besuch)
  async function poll() {
    if (!S.wait || busy) return;
    try {
      const r = await fetch(API + '?sid=' + S.sid, { cache: 'no-store' });
      if (r.status === 404) { S.wait = false; save(); return; }
      const j = await r.json();
      if (j && j.ok && Array.isArray(j.msgs)) {
        if (j.msgs.length > S.msgs.length) {
          S.msgs = j.msgs; save(); draw();
          if (!S.open) btn.classList.add('new');
        }
        S.wait = !!j.waiting; save();
      }
    } catch (e) { /* später nochmal */ }
    if (S.wait) setTimeout(poll, S.open ? 20000 : 60000);
  }

  btn.addEventListener('click', () => open(true));
  $('.lc-close').addEventListener('click', () => open(false));
  $('.lc-reset').addEventListener('click', () => { if (busy) return; const v = S.voice; stopVoice(); S = fresh(); S.open = true; S.voice = v; save(); draw(); ta.focus(); });
  spk.addEventListener('click', () => { S.voice = !S.voice; if (S.voice) unlock(); else stopVoice(); save(); voiceUi(); });
  mic.addEventListener('click', () => {
    if (talking) { talking = false; if (rec) rec.abort(); stopVoice(); texts(); return; }
    talking = true;
    if (voiceOk() && !S.voice) { S.voice = true; save(); }   // wer spricht, will auch eine gesprochene Antwort
    if (S.voice) unlock();
    listen();
  });
  if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => voiceUi();
  $('.lc-note').addEventListener('click', (e) => { if (e.target.closest('.lc-priv')) { e.preventDefault(); window.openLegal('datenschutz'); } });
  $('.lc-chips').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) send(b.textContent); });
  $('.lc-in').addEventListener('submit', (e) => { e.preventDefault(); const v = ta.value; ta.value = ''; ta.style.height = ''; send(v); });
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('.lc-in').requestSubmit(); } });
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.open) open(false); });

  texts();
  if (S.open) open(true);
  if (S.wait) setTimeout(poll, 1500);
  // Einmal pro Besuch kurz „Fragen? Frag Lina“ zeigen
  try {
    if (!sessionStorage.getItem('wf_chat_tip') && !S.open) {
      setTimeout(() => { if (S.open) return; texts(); tip.classList.add('show'); sessionStorage.setItem('wf_chat_tip', '1'); setTimeout(() => tip.classList.remove('show'), 6000); }, 9000);
    }
  } catch (e) { /* egal */ }
})();
