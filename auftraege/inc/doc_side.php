<?php
// Rechnung/Kreditnota im Seitenleisten-Design (dunkle Leiste links, Inhalt auf Weiß). Wird aus wf_doc_html() eingebunden
// und nutzt deren Variablen ($i, $S, $C, $T, $e, $tr, $m, $p, $legal, $logoSrc, $draft, $isCredit, $numTxt, $hasDisc, $lineOff, $discTotal, $orig, $lang, $cur, $embed).
?><!doctype html>
<html lang="<?= $e($lang) ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title><?= $e($fname) ?></title>
<style>
@font-face{font-family:Outfit;font-weight:400;src:url(assets/fonts/outfit-latin-400-normal.woff2) format("woff2")}
@font-face{font-family:Outfit;font-weight:600;src:url(assets/fonts/outfit-latin-600-normal.woff2) format("woff2")}
@font-face{font-family:Outfit;font-weight:700;src:url(assets/fonts/outfit-latin-700-normal.woff2) format("woff2")}
@font-face{font-family:"Cormorant Garamond";font-weight:600;src:url(assets/fonts/cormorant-garamond-latin-600-normal.woff2) format("woff2")}
@font-face{font-family:"Cormorant Garamond";font-weight:700;src:url(assets/fonts/cormorant-garamond-latin-700-normal.woff2) format("woff2")}
@page{size:A4;margin:0}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
:root{--ink:#1b1622;--side:#2c0f52;--sideg:linear-gradient(180deg,#43177a 0%,#2c0f52 45%,#1e0a3a 100%);--p1:#8B2BE2;--p2:#A855F7;--p3:#c9a0ff;--line:#e6dcf3;--muted:#6b6479}
body{margin:0;background:#e9e6ef;font:9.6pt/1.5 Outfit,Arial,sans-serif;color:var(--ink)}
.bar{position:sticky;top:0;z-index:5;display:flex;gap:8px;justify-content:center;padding:10px;background:var(--ink)}
.bar button,.bar a{font:inherit;font-size:11pt;padding:8px 16px;border-radius:10px;border:1px solid var(--p1);background:var(--p1);color:#fff;text-decoration:none;cursor:pointer}
.bar a{background:transparent}
.page{width:210mm;min-height:297mm;margin:16px auto;background:#fff;display:grid;grid-template-columns:64mm 1fr;box-shadow:0 6px 30px rgba(0,0,0,.18);position:relative;overflow:hidden}
/* Seitenleiste */
.side{background:var(--sideg);color:#d9d2e6;padding:12mm 7mm 10mm 9mm;position:relative;overflow:hidden;font-size:8.6pt;line-height:1.55}
.side::before{content:"";position:absolute;left:-30mm;top:-30mm;width:90mm;height:90mm;border-radius:50%;background:radial-gradient(circle,rgba(168,85,247,.35),rgba(139,43,226,0) 70%)}
.side>*{position:relative}
.logowrap{position:relative;margin:-4mm -4mm 6mm;padding:4mm;background:radial-gradient(closest-side,rgba(255,255,255,.28),rgba(255,255,255,.08) 60%,rgba(255,255,255,0))}
.logowrap .logo{margin:0}
.logo{display:block;height:15mm;width:auto;max-width:46mm;object-fit:contain;margin-bottom:10mm;filter:drop-shadow(0 0 .8mm #fff) drop-shadow(0 0 3mm rgba(255,255,255,.7)) drop-shadow(0 0 7mm rgba(233,213,255,.55))}
.slogan{margin:-2mm 0 7mm;font-family:"Cormorant Garamond",Georgia,serif;font-weight:600;font-size:13pt;line-height:1.12;color:#f3e8ff}
.slogan::after{content:"";display:block;width:12mm;height:1mm;border-radius:1mm;background:linear-gradient(90deg,var(--p2),var(--p3));margin-top:3mm}
.qr{display:flex;gap:3mm;align-items:center;font-size:7.8pt;color:#d9d2e6;line-height:1.35}.qr i{flex:0 0 19mm;height:19mm;padding:1.6mm;background:#fff;border-radius:2mm;display:block}.qr i svg{display:block;width:100%;height:100%}.qr b{display:block;font-size:7.4pt;letter-spacing:.16em;text-transform:uppercase;color:var(--p3);font-weight:600;margin-bottom:.6mm}
.sec{padding:0 0 5mm;margin:0 0 5mm;border-bottom:1px solid rgba(201,160,255,.18)}
.sec:last-child{border-bottom:0}
.sec h4{margin:0 0 2mm;font-size:7.4pt;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:var(--p3)}
.sec b{color:#fff;font-weight:600}
.kv{display:grid;grid-template-columns:auto 1fr;gap:.6mm 3mm}.kv span{color:#a99fbb}.kv b{text-align:right;font-variant-numeric:tabular-nums}
.cust{white-space:pre-line}.cust b{white-space:normal;font-size:10pt}
.iban{color:#fff;font-weight:600;letter-spacing:.03em;word-break:break-word}
/* Inhalt */
.main{padding:13mm 13mm 10mm 11mm;display:flex;flex-direction:column;position:relative}
h1{margin:0;font-family:"Cormorant Garamond",Georgia,serif;font-weight:700;font-size:40pt;line-height:.95;color:var(--p1);letter-spacing:.01em}
.co{margin-top:2mm;font-size:8.4pt;letter-spacing:.32em;text-transform:uppercase;color:var(--muted)}
.rule{width:18mm;height:1.6mm;border-radius:1mm;background:linear-gradient(90deg,var(--p1),var(--p2));margin:4mm 0 0}
.ref{color:var(--muted);margin-top:4mm}
table.items{width:100%;border-collapse:collapse;margin-top:11mm}
.items th{text-align:left;font-size:7.6pt;font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:var(--p1);padding:0 1.6mm 2.6mm;border-bottom:1.6px solid var(--ink)}
.items td{padding:3.4mm 1.6mm;border-bottom:1px solid var(--line);vertical-align:top}
.items .no{width:7mm;color:var(--p2);font-weight:700;font-size:8pt;padding-top:3.8mm}
.items .d{font-weight:600}.items .d .dx{display:block;font-weight:400;font-size:.9em;opacity:.8;margin-top:1mm}
.items .n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.items td.amt{font-weight:600}
.sum{margin:5mm 0 0 auto;min-width:76mm;border-collapse:collapse}
.sum td{padding:1.6mm 1.6mm}.sum td.n{text-align:right;font-variant-numeric:tabular-nums}.sum tr.dtot td{color:#15803d;font-weight:600}.doff{color:#15803d;font-size:.82em}
.sum tr.g td{padding-top:3mm;border-top:1.6px solid var(--ink);font-size:14pt;font-weight:700;color:var(--p1)}
.sum tr.g td:first-child{font-size:10.5pt;color:var(--ink)}
.note{margin-top:7mm;white-space:pre-line;font-style:italic;color:#3d3549}
.legal{margin-top:4mm;padding:3mm 4mm;border-left:3px solid var(--p2);background:#f7f2fd;font-size:8.6pt}
.pay{margin-top:6mm;font-size:9pt;color:#3d3549}
.terms{margin-top:6mm;font-size:8.4pt;color:#3d3549}.terms h4{margin:0 0 2mm;font-size:7.6pt;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--p1)}.terms ol{margin:0;padding-left:5mm}.terms li{margin:0 0 1.2mm}.accept{font-weight:600;color:var(--p1);margin:3mm 0 0}
.end{margin-top:auto;padding-top:10mm;display:flex;justify-content:space-between;align-items:flex-end;gap:8mm}
.thanks{font-family:"Cormorant Garamond",Georgia,serif;font-weight:600;font-size:21pt;line-height:1.05;color:var(--ink)}
.thanks small{display:block;font-family:Outfit,Arial,sans-serif;font-size:8pt;letter-spacing:.2em;text-transform:uppercase;color:var(--p1);margin-top:2mm}
.sig{text-align:right;font-size:8.4pt;color:var(--muted)}.sig b{display:block;color:var(--ink);font-size:10.5pt}
.wm{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;font-size:46pt;font-weight:700;color:rgba(248,113,113,.18);transform:rotate(-24deg);z-index:3}
/* Fließ-Hülle: am Bildschirm unsichtbar; beim Drucken wiederholen thead/tfoot einen oberen/unteren Rand auf jeder Seite */
.flow,.flow>tbody,.flow>tbody>tr,.flow-c{display:contents}
.flow>thead,.flow>tfoot{display:none}
@media print{body{background:#fff}.bar{display:none}.page{margin:0;box-shadow:none;overflow:visible;min-height:0}
.page::after{content:"";position:fixed;left:0;top:0;bottom:0;width:64mm;background:var(--sideg);z-index:-1}
.main{display:block;padding:0 13mm 0 11mm}
.flow{display:table;width:100%;border-collapse:collapse;min-height:297mm}.flow>thead{display:table-header-group}.flow>tfoot{display:table-footer-group}.flow>tbody{display:table-row-group}.flow>tbody>tr{display:table-row}
.flow-c{display:table-cell;vertical-align:top;padding:0}.flow-sp{height:12mm;padding:0}
.items tr,.sum,.terms li,.end,.note,.legal{break-inside:avoid}.end{margin-top:0}}
@media screen and (max-width:820px){.page{width:auto;min-height:0;margin:0;grid-template-columns:1fr}.main{padding:7mm 6mm}.side{padding:8mm 6mm}}

/* Handy: Positionen als Karten statt breiter Tabelle (Druck/PDF unverändert) */
@media screen and (max-width:820px){
.items,.items tbody{display:block;width:100%}
.items tr:first-child{display:none}
.items tr{display:grid;grid-template-columns:9mm auto auto 1fr auto;column-gap:1.6mm;row-gap:1.6mm;padding:3.4mm 1mm;border-bottom:1px solid var(--line);align-items:baseline}
.items tr:nth-child(even){background:#fbf8fe}
.items td{display:block;border:0!important;padding:0!important;background:none!important;width:auto!important}
.items td.no{grid-row:1/span 2}
.items td.d{grid-column:2/-1;grid-row:1}
.items td.q{grid-column:2;grid-row:2;text-align:left;color:var(--muted)}
.items td.u{grid-column:3;grid-row:2;color:var(--muted)}
.items td.pr{grid-column:4;grid-row:2;text-align:left;color:var(--muted)}
.items td.pr::before{content:"× "}
.items td.dc{grid-column:2/-1;grid-row:3;text-align:left}
.items td.amt{grid-column:5;grid-row:2;font-size:1.08em}
.items .d .dx{line-height:1.45}
}
</style>
</head>
<body>
<?php if (!$embed): ?><div class="bar"><button onclick="print()">🖨 <?= $e(['da' => 'Gem som PDF / udskriv', 'en' => 'Save as PDF / print'][$lang] ?? 'PDF / Drucken') ?></button><?php if (empty($i['no_lang_links'])) foreach (WF_DOC_LANGS as $l): if ($l !== $lang): ?><a href="?id=<?= (int)$i['id'] ?>&amp;lang=<?= $l ?>"><?= strtoupper($l) ?></a><?php endif; endforeach; ?></div><?php endif; ?>
<div class="page">
<?php if ($draft): ?><div class="wm"><?= $e($T['draft']) ?></div><?php endif; ?>
  <aside class="side">
    <div class="logowrap"><img class="logo" src="<?= $e($logoSrc) ?>" alt=""></div>
    <div class="slogan"><?= $e(['da' => 'Så dit ønske ikke behøver at forblive et ønske', 'en' => "So your wish doesn't have to stay a wish"][$lang] ?? 'Damit dein Wunsch kein Wunsch bleiben muss') ?></div>
    <div class="sec"><h4><?= $e($T['to']) ?></h4><div class="cust"><?php
      $lines = array_filter([(string)($C['company'] ?? ''), (string)($C['name'] ?? '')]);
      if (($C['company'] ?? '') !== '' && ($C['name'] ?? '') === ($C['company'] ?? '')) {
          $lines = [$C['company']];
      }
      echo '<b>' . $e(array_shift($lines) ?? '') . '</b>';
      foreach ($lines as $ln) {
          echo "\n" . $e($ln);
      }
      if (trim((string)($C['address'] ?? '')) !== '') {
          echo "\n" . $e(str_replace(', ', "\n", trim((string)$C['address'])));
      }
      if (($C['country'] ?? 'DK') !== ($S['country'] ?? 'DK')) {
          echo "\n" . $e(wf_country_name($C['country'], $lang));
      }
      if (trim((string)($C['vat_id'] ?? '')) !== '') {
          $isDk = ($C['country'] ?? '') === 'DK';
          echo "\n" . $e(($isDk ? $T['cust_cvr'] : $T['vat_id']) . ': ' . ($isDk ? preg_replace('/^DK/', '', $C['vat_id']) : $C['vat_id']));
      }
    ?></div></div>
    <div class="sec"><h4><?= $e($docName) ?></h4><div class="kv">
      <span><?= $e($lblNo) ?></span><b><?= $e($numTxt) ?></b>
      <span><?= $e($lblDate) ?></span><b><?= $e(wf_doc_date($i['issue_date'], $lang)) ?></b>
      <?php if ($i['delivery_date'] && $i['delivery_date'] !== $i['issue_date']): ?><span><?= $e($lblDelivery) ?></span><b><?= $e(wf_doc_date($i['delivery_date'], $lang)) ?></b><?php endif; ?>
      <?php if (!$isCredit): ?><span><?= $e($lblDue) ?></span><b><?= $e(wf_doc_date($i['due_date'], $lang)) ?></b><?php endif; ?>
      <span><?= $e($T['customer_no']) ?></span><b><?= (int)$i['customer_id'] ?></b>
    </div></div>
    <?php if (!$isCredit && !$isOffer): ?><div class="sec"><h4><?= $e($T['pay_title']) ?></h4>
      <?php if (!empty($S['bank'])): ?><b><?= $e($S['bank']) ?></b><br><?php endif; ?>
      <?php if (!empty($S['reg_no'])): ?><?= $e($T['reg']) ?> <?= $e($S['reg_no']) ?> · <?= $e($T['acc']) ?> <?= $e($S['account_no']) ?><br><?php endif; ?>
      <?php if (!empty($S['iban'])): ?><?= $e($T['iban']) ?><br><span class="iban"><?= $e(trim(chunk_split(preg_replace('/\s+/', '', $S['iban']), 4, ' '))) ?></span><br><?php endif; ?>
      <?php if (!empty($S['bic'])): ?><?= $e($T['bic']) ?> <?= $e($S['bic']) ?><?php endif; ?>
    </div><?php endif; ?>
    <div class="sec"><h4><?= $e($S['name'] ?? '') ?></h4>
      <?php if (!empty($S['owner'])): ?><?= $e($S['owner']) ?><br><?php endif; ?>
      <?= $e($S['street'] ?? '') ?><br><?= $e(trim(($S['zip'] ?? '') . ' ' . ($S['city'] ?? ''))) ?> · <?= $e(wf_country_name($S['country'] ?? 'DK', $lang)) ?><br>
      <?= $e($T['cvr']) ?>: <?= $e($S['cvr'] ?? '') ?><br>
      <?php if ($T['own_vat'] !== '' && !empty($S['moms_registered'])): ?><?= $e($T['own_vat']) ?>: DK<?= $e($S['cvr'] ?? '') ?><br><?php endif; ?>
      <?php if (!empty($S['phone'])): ?><?= $e($S['phone']) ?><br><?php endif; ?>
      <?php if (!empty($S['email'])): ?><?= $e($S['email']) ?><br><?php endif; ?>
      <?php if (!empty($S['web'])): ?><?= $e($S['web']) ?><?php endif; ?>
    </div>
    <?php $qrSvg = @file_get_contents(__DIR__ . '/../assets/qr-web.svg'); if ($qrSvg): ?><div class="sec qr"><i><?= $qrSvg ?></i><span><b><?= $e(['da' => 'Se mere', 'en' => 'See more'][$lang] ?? 'Mehr sehen') ?></b><?= $e(['da' => 'Idéer, eksempler og priser på', 'en' => 'Ideas, examples and prices at'][$lang] ?? 'Ideen, Beispiele und Preise auf') ?> <span style="white-space:nowrap;color:#fff">wunsch-fabrik.dk</span></span></div><?php endif; ?>
  </aside>
  <main class="main"><table class="flow"><thead><tr><td class="flow-sp"></td></tr></thead><tfoot><tr><td class="flow-sp"></td></tr></tfoot><tbody><tr><td class="flow-c">
    <h1><?= $e($docName) ?></h1>
    <div class="co"><?= $e($S['name'] ?? '') ?></div>
    <div class="rule"></div>
    <?php if ($orig): ?><div class="ref"><?= $e($tr('refers', ['{n}' => $orig['number'], '{d}' => wf_doc_date($orig['issue_date'], $lang)])) ?></div><?php endif; ?>
    <table class="items">
      <tr><th></th><th><?= $e($T['desc']) ?></th><th class="n"><?= $e($T['qty']) ?></th><th class="n"><?= $e($T['price']) ?></th><?php if ($hasDisc): ?><th class="n"><?= $e($T['disc']) ?></th><?php endif; ?><th class="n"><?= $e($T['amount']) ?></th></tr>
      <?php foreach (array_values($i['lines']) as $k => $l): ?>
      <tr><td class="no"><?= sprintf('%02d', $k + 1) ?></td><td class="d"><?php $dl = explode("\n", (string)$l['description'], 2); ?><?= $e($dl[0]) ?><?php if (isset($dl[1])): ?><span class="dx"><?= nl2br($e($dl[1])) ?></span><?php endif; ?></td>
        <td class="n q"><?= $e(wf_doc_num((float)$l['qty'], $lang)) ?> <?= $e($T['units'][$l['unit']] ?? $l['unit']) ?></td>
        <td class="n pr"><?= $e(wf_doc_money((int)$l['unit_price'], '', $lang)) ?><?php if (isset($l['eff_unit'])): ?><br><small class="doff"><?= $e(wf_doc_money((int)$l['eff_unit'], '', $lang)) ?> <?= $e($T['each_disc']) ?></small><?php endif; ?></td><?php if ($hasDisc): ?><td class="n dc"><?php if ((float)$l['discount']): ?><?= $e(wf_doc_num((float)$l['discount'], $lang)) ?> %<br><small class="doff">−<?= $e(wf_doc_money($lineOff($l), '', $lang)) ?></small><?php endif; ?></td><?php endif; ?>
        <td class="n amt"><?= $e(wf_doc_money((int)$l['amount'], '', $lang)) ?></td></tr>
      <?php endforeach; ?>
    </table>
    <table class="sum">
      <?php if ($discTotal > 0): ?><tr class="dtot"><td><?= $e($T['disc_total']) ?></td><td class="n">−<?= $e($m($discTotal)) ?></td></tr><?php endif; ?>
      <tr><td><?= $e($T['net']) ?></td><td class="n"><?= $e($m((int)$i['net'])) ?></td></tr>
      <tr><td><?= $e($p ? $tr('vat', ['{p}' => $p]) : $T['vat0']) ?></td><td class="n"><?= $e($m((int)$i['vat'])) ?></td></tr>
      <tr class="g"><td><?= $e($isCredit ? $T['total_credit'] : $T['total']) ?></td><td class="n"><?= $e($m((int)$i['total'])) ?></td></tr>
    </table>
    <?php if (trim($i['note']) !== ''): ?><div class="note"><?= $e($i['note']) ?></div><?php endif; ?>
    <?php if ($legal): ?><div class="legal"><?= implode('<br>', array_map($e, $legal)) ?></div><?php endif; ?>
    <?php if ($isOffer): ?>
    <div class="terms"><h4><?= $e($T['terms']) ?></h4><ol><?php foreach ($i['terms'] ?? [] as $tl): ?><li><?= $e($tl) ?></li><?php endforeach; ?></ol>
      <p class="accept"><?= $e(!empty($i['accepted']) ? $tr('accepted', ['{d}' => wf_doc_date($i['accepted']['date'], $lang), '{n}' => $i['accepted']['name']]) : $T['offer_accept']) ?></p></div>
    <?php else: ?>
    <div class="pay"><?= $e($isCredit ? $T['credit_text'] : $tr('pay_text', ['{d}' => wf_doc_date($i['due_date'], $lang), '{n}' => $numTxt])) ?></div>
    <?php endif; ?>
    <div class="end">
      <div class="thanks"><?= $e($isOffer ? $T['offer_thanks'] : $T['thanks']) ?><small><?= $e($S['web'] ?? ($S['name'] ?? '')) ?></small></div>
      <?php if (!empty($S['owner'])): ?><div class="sig"><b><?= $e($S['owner']) ?></b><?= $e($S['name'] ?? '') ?></div><?php endif; ?>
    </div>
  </td></tr></tbody></table></main>
</div>
</body>
</html>
