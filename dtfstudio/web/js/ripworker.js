/* DTFStudio – RIP im Hintergrund (Web Worker). */
'use strict';
importScripts('/engine/bluenoise.js', '/engine/color.js', '/engine/halftone.js', '/engine/escp2.js', '/engine/profiles.js', '/engine/rip.js', '/engine/white.js');

self.onmessage = (e) => {
  const msg = e.data;
  try {
    if (msg.type === 'rip') {
      const job = msg.job;
      job.profile = DTF.profiles.byId(job.profileId);
      job.mode = job.profile.modes.find((m) => m.id === job.modeId) || job.profile.modes[0];
      job.channels = DTF.profiles.channelsFor(job.profile, job.slotUse);
      // Weißmasken je Motiv (auf Bildauflösung) erzeugen
      const wcache = new Map();
      for (const it of job.items) {
        if (wcache.has(it.key)) { it.white = wcache.get(it.key); continue; }
        if (!it.white) {
          const wm = DTF.white.makeWhite(it.rgba, it.srcW, it.srcH, Object.assign({}, job.white, { dpi: it.srcW / (it.srcWmm / 25.4) }));
          it.white = wm.white;
          DTF.white.applyRules(it.rgba, it.white, it.srcW, it.srcH, it.rules, 'both');
        }
        wcache.set(it.key, it.white);
      }
      let last = 0;
      const res = DTF.rip.ripToEscp2(job, (chunk) => self.postMessage({ type: 'chunk', data: chunk }, [chunk.buffer]), (f) => {
        const now = Date.now(); if (now - last > 200 || f === 1) { last = now; self.postMessage({ type: 'progress', value: f }); }
      });
      self.postMessage({ type: 'done', result: { bytes: res.bytes, ink: res.ink, passes: res.passes, widthPx: res.widthPx, heightPx: res.heightPx, leadMm: res.leadRows / job.mode.vres * 25.4 } });
    }
    if (msg.type === 'raw') { // Wartung / Testmuster
      const bytes = DTF.escp2.maintenance[msg.name]();
      self.postMessage({ type: 'chunk', data: bytes }, [bytes.buffer]);
      self.postMessage({ type: 'done', result: { bytes: bytes.length } });
    }
  } catch (err) {
    self.postMessage({ type: 'error', message: err && err.message || String(err) });
  }
};
