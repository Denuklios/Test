/* Stripe-Import: liest die CSV-Liste aus dem Stripe-Dashboard und fasst sie je Monat zusammen.
   Geht mit beiden Stripe-Listen:
   - Berichte → „Saldoänderung aus Aktivität – aufgeschlüsselt“ (Balance change from activity – itemized),
     am besten mit den Spalten withheld_tax und fee_net_of_withheld_tax (Stripe Managed Payments)
   - Saldo → „Alle Aktivitäten“ exportieren (Spalten Type, Amount, Fee, Net, Created)
   Ergebnis je Monat: Verkäufe (Brutto inkl. der von Stripe einbehaltenen Steuer), einbehaltene Steuer, Stripe-Gebühren.
   Buchung: Einnahme = Verkäufe − einbehaltene Steuer (ohne dänische Moms, Rubrik C/B), Ausgabe = Gebühren (Ausland-Dienstleistung). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StripeImport = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  function splitLine(line, sep) {
    const out = []; let cur = '', q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === sep) { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur);
    return out.map((s) => s.trim());
  }
  // Stripe-Beträge: „299.00“ oder „1,234.56“ (Hauptwährung) → Øre/Cent
  function amt(s) {
    let t = String(s || '').replace(/[^\d,.\-]/g, '');
    if (!t) return 0;
    const lc = t.lastIndexOf(','), ld = t.lastIndexOf('.');
    if (lc > ld) t = t.replace(/\./g, '').replace(',', '.'); else t = t.replace(/,/g, '');
    const n = Number(t);
    return Number.isFinite(n) ? Math.round(n * 100) : 0;
  }
  function day(s) {
    const t = String(s || '').trim();
    let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/.exec(t);
    if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    if (/^\d{9,11}$/.test(t)) return new Date(Number(t) * 1000).toISOString().slice(0, 10);
    return '';
  }

  function parse(text) {
    const lines = String(text || '').replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) return { error: 'Die Datei enthält keine Buchungen.' };
    const sep = [',', ';', '\t'].sort((a, b) => splitLine(lines[0], b).length - splitLine(lines[0], a).length)[0];
    const cols = splitLine(lines[0], sep).map((h) => h.toLowerCase().replace(/\s+/g, '_').replace(/[()]/g, ''));
    const col = (...names) => { for (const n of names) { const i = cols.indexOf(n); if (i >= 0) return i; } return -1; };
    const I = {
      date: col('created_utc', 'created', 'created_date', 'created_utc_date', 'date'),
      cat: col('reporting_category', 'type'),
      cur: col('currency'),
      gross: col('gross', 'amount'),
      fee: col('fee'),
      net: col('net'),
      tax: col('withheld_tax'),
      feeNet: col('fee_net_of_withheld_tax'),
      id: col('balance_transaction_id', 'id'),
    };
    if (I.date < 0 || I.gross < 0 || I.cat < 0) {
      return { error: 'Das sieht nicht nach einer Stripe-Liste aus. Bitte in Stripe unter Berichte „Saldoänderung aus Aktivität (aufgeschlüsselt)“ als CSV herunterladen.' };
    }
    const rows = [];
    for (const l of lines.slice(1)) {
      const c = splitLine(l, sep);
      const date = day(c[I.date]);
      if (!date) continue;
      rows.push({
        id: I.id >= 0 ? c[I.id] : '', date, cat: String(c[I.cat] || '').toLowerCase(), currency: String(I.cur >= 0 ? c[I.cur] : 'dkk').toUpperCase() || 'DKK',
        gross: amt(c[I.gross]), fee: I.fee >= 0 ? amt(c[I.fee]) : 0, net: I.net >= 0 ? amt(c[I.net]) : 0,
        tax: I.tax >= 0 ? amt(c[I.tax]) : null, feeNet: I.feeNet >= 0 ? amt(c[I.feeNet]) : null,
      });
    }
    if (!rows.length) return { error: 'In der Datei wurden keine Buchungen mit Datum gefunden.' };
    return { rows, hasTax: I.tax >= 0 };
  }

  const SALE = /^(charge|payment|refund|payment_refund|dispute|dispute_reversal|adjustment|partial_capture_reversal|charge_failure|refund_failure)/;
  const PAYOUT = /^(payout|transfer|payout_reversal|payout_failure|topup)/;

  // je Monat (und Währung) zusammenfassen
  function months(rows) {
    const m = {};
    for (const r of rows) {
      if (PAYOUT.test(r.cat)) continue;
      const k = `${r.date.slice(0, 7)}|${r.currency}`;
      const x = m[k] || (m[k] = { key: r.date.slice(0, 7), currency: r.currency, last: r.date, count: 0, sales: 0, tax: 0, fees: 0, refunds: 0, disputes: 0 });
      if (r.date > x.last) x.last = r.date;
      if (SALE.test(r.cat)) {
        x.sales += r.gross;
        if (/^charge|^payment$/.test(r.cat)) x.count++;
        if (/refund/.test(r.cat)) x.refunds++;
        if (/^dispute$/.test(r.cat)) x.disputes++;
        // Stripe-Gebühr in der Spalte fee ist positiv (wird abgezogen); withheld_tax steckt bei Managed Payments mit darin
        const tax = r.tax != null ? r.tax : 0;
        x.tax += tax;
        x.fees += r.feeNet != null ? r.feeNet : r.fee - tax;
      } else {
        // eigene Gebühren-Buchungen (z. B. Stripe-Abrechnung, Rückbuchungsgebühr): netto ist negativ
        x.fees += -(r.net || r.gross);
      }
    }
    return Object.values(m).sort((a, b) => a.key.localeCompare(b.key)).map((x) => ({ ...x, income: x.sales - x.tax }));
  }

  return { parse, months, amt, day };
});
