<?php
declare(strict_types=1);
require_once __DIR__ . '/invoice.php';
require_once __DIR__ . '/confirm.php';
require_once __DIR__ . '/catalog.php';

/**
 * Angebot zu einem Auftrag im Briefpapier der Rechnungen (wf_doc_html mit type 'offer'). Immer der aktuelle Stand des
 * Auftrags; wurde die letzte Online-Bestätigung unterschrieben, steht das auf dem Angebot. null = Auftrag/Kunde fehlt.
 */
function wf_offer_doc(PDO $db, int $orderId, ?string $lang = null): ?array
{
    $st = $db->prepare('SELECT * FROM orders WHERE id = ? AND deleted_at IS NULL');
    $st->execute([$orderId]);
    $o = $st->fetch();
    if (!$o) {
        return null;
    }
    $cs = $db->prepare('SELECT * FROM customers WHERE id = ?');
    $cs->execute([$o['customer_id']]);
    $cust = $cs->fetch();
    if (!$cust) {
        return null;
    }
    $lang = in_array($lang ?? '', WF_DOC_LANGS, true) ? $lang : wf_doc_lang_for($cust);
    $co = wf_company();
    $scheme = wf_scheme_auto($co, $cust);
    $price = (int)round((float)$o['price'] * 100);
    $items = json_decode((string)($o['items'] ?? '[]'), true) ?: [];
    $lines = wf_order_item_lines($db, $items, $lang);
    $sum = array_sum(array_map(fn($l) => (int)round($l['qty'] * $l['unit_price'] * (1 - $l['discount'] / 100)), $lines));
    if (!$lines || $sum !== $price) {
        // Gesamtpreis von Hand geändert oder keine Positionen: Positionen ohne Preis als Beschreibung, eine Preiszeile
        $qty = max(1, (int)$o['qty']);
        $even = $price % $qty === 0;
        $desc = trim($o['title'] . ($o['article'] !== '' ? ' · ' . $o['article'] : ''));
        if ($lines) {
            $desc .= "\n" . implode("\n", array_map(fn($l) => wf_doc_num((float)$l['qty'], $lang) . ' × ' . strtok($l['description'], "\n"), array_filter($lines, fn($l) => $l['unit_price'] > 0)));
        }
        $lines = [['description' => $desc, 'qty' => $even ? $qty : 1, 'unit' => 'stk', 'unit_price' => $even ? intdiv($price, $qty) : $price, 'discount' => 0, 'kind' => 'goods']];
    }
    // Beschreibung: bei einer Position unter die Position, bei mehreren als Text über der Summe (nicht an Position 1 hängen)
    $descNote = '';
    if (trim((string)$o['description']) !== '') {
        if (count($lines) === 1) {
            $lines[0]['description'] .= "\n" . trim((string)$o['description']);
        } else {
            $descNote = trim((string)$o['description']);
        }
    }
    $cf = $db->prepare('SELECT expires_at, signed_at, signer_name FROM order_confirmations WHERE order_id = ? AND revoked_at IS NULL ORDER BY id DESC LIMIT 1');
    $cf->execute([$orderId]);
    $conf = $cf->fetch() ?: null;
    $incl = wf_default_incl($scheme, $cust);
    return wf_offer_finish([
        'type' => 'offer', 'status' => 'final', 'id' => $orderId, 'number' => (string)$o['nr'],
        'issue_date' => date('Y-m-d'),
        'due_date' => $conf && !$conf['signed_at'] && $conf['expires_at'] ? substr((string)$conf['expires_at'], 0, 10) : date('Y-m-d', strtotime('+30 days')),
        'delivery_date' => (string)($o['due_date'] ?? ''),
        'customer_id' => (int)$cust['id'], 'customer_snap' => wf_customer_snap($cust), 'seller_snap' => $co,
        'currency' => (string)$o['currency'], 'vat_scheme' => $scheme, 'prices_incl' => $incl,
        'rate' => '0', 'rate_date' => '', 'rate_source' => '', 'note' => trim($descNote . "\n\n" . (!empty($o['notes_offer']) ? trim((string)$o['notes']) : '')), 'lang' => $lang, 'credit_of' => null,
        'lines' => $lines,
        'terms' => wf_confirm_terms($co, $lang, empty($cust['is_business'])),
        'accepted' => $conf && $conf['signed_at'] ? ['date' => substr((string)$conf['signed_at'], 0, 10), 'name' => (string)$conf['signer_name']] : null,
    ]);
}

/** Zeilenbeträge, Summen und Preis je Stück nach Rabatt (Prozent in der Zeile oder Minuszeile direkt darunter). */
function wf_offer_finish(array $i): array
{
    $calc = wf_inv_calc($i['lines'], $i['vat_scheme'], (bool)$i['prices_incl'], '0');
    foreach ($i['lines'] as $k => $l) {
        $i['lines'][$k]['amount'] = $calc['amounts'][$k];
    }
    foreach ($i['lines'] as $k => $l) {
        if ((float)$l['discount'] > 0 && $l['qty'] > 0) {
            $i['lines'][$k]['eff_unit'] = (int)round($l['amount'] / $l['qty']);
        } elseif ($l['unit_price'] < 0 && $k > 0 && $i['lines'][$k - 1]['unit_price'] > 0 && $i['lines'][$k - 1]['qty'] > 0) {
            $i['lines'][$k - 1]['eff_unit'] = (int)round(($i['lines'][$k - 1]['amount'] + $l['amount']) / $i['lines'][$k - 1]['qty']);
        }
    }
    return $i + ['net' => $calc['net'], 'vat' => $calc['vat'], 'total' => $calc['total'], 'vat_dkk' => 0];
}

/**
 * Angebot aus dem gesendeten (eingefrorenen) Stand einer Online-Bestätigung – genau das, was der Kunde per Link sieht.
 * Für den PDF-Knopf auf bestaetigung.php.
 */
function wf_offer_doc_from_conf(PDO $db, array $c): ?array
{
    $snap = json_decode((string)$c['snapshot'], true);
    if (!is_array($snap)) {
        return null;
    }
    $lang = in_array($c['lang'], WF_DOC_LANGS, true) ? $c['lang'] : 'da';
    $o = $db->prepare('SELECT customer_id FROM orders WHERE id = ?');
    $o->execute([$c['order_id']]);
    $cid = (int)$o->fetchColumn();
    $cs = $db->prepare('SELECT * FROM customers WHERE id = ?');
    $cs->execute([$cid]);
    $cust = $cs->fetch() ?: [];
    $sc = $snap['customer'] ?? [];
    $custSnap = ['name' => (string)($sc['name'] ?? ''), 'company' => (string)($sc['company'] ?? ''), 'address' => (string)($sc['address'] ?? ''),
        'country' => (string)($cust['country'] ?? 'DK'), 'vat_id' => (string)($cust['vat_id'] ?? ''), 'is_business' => (int)($cust['is_business'] ?? 0), 'email' => (string)($sc['email'] ?? '')];
    [$scheme, $incl] = match ($snap['vat'] ?? 'incl') {
        'excl' => ['dk', 0], 'rc' => ['eu_rc', 0], 'export' => ['export', 0], 'none' => ['novat', 0], default => ['dk', 1],
    };
    $lines = [];
    foreach ($snap['items'] ?? [] as $it) {
        $abs = ($it['disc_type'] ?? 'pct') === 'abs';
        $lines[] = ['description' => (string)$it['name'], 'qty' => (int)$it['qty'], 'unit' => 'stk', 'unit_price' => (int)round((float)$it['price'] * 100), 'discount' => $abs ? 0 : (float)$it['disc'], 'kind' => 'goods'];
        if ($abs && (float)$it['off'] > 0) {
            $lines[] = ['description' => wf_order_line_text('discount', $lang, ['{name}' => strtok((string)$it['name'], "\n")]), 'qty' => 1, 'unit' => 'stk', 'unit_price' => -(int)round((float)$it['off'] * 100), 'discount' => 0, 'kind' => 'goods'];
        }
    }
    $price = (int)round((float)($snap['price'] ?? 0) * 100);
    $sum = array_sum(array_map(fn($l) => (int)round($l['qty'] * $l['unit_price'] * (1 - $l['discount'] / 100)), $lines));
    if (!$lines || $sum !== $price) {
        $qty = max(1, (int)($snap['qty'] ?? 1));
        $even = $price % $qty === 0;
        $desc = trim((string)($snap['title'] ?? '') . (($snap['article'] ?? '') !== '' ? ' · ' . $snap['article'] : ''));
        if ($lines) {
            $desc .= "\n" . implode("\n", array_map(fn($l) => wf_doc_num((float)$l['qty'], $lang) . ' × ' . strtok($l['description'], "\n"), array_filter($lines, fn($l) => $l['unit_price'] > 0)));
        }
        $lines = [['description' => $desc, 'qty' => $even ? $qty : 1, 'unit' => 'stk', 'unit_price' => $even ? intdiv($price, $qty) : $price, 'discount' => 0, 'kind' => 'goods']];
    }
    $descNote = '';
    if (trim((string)($snap['description'] ?? '')) !== '') {
        if (count($lines) === 1) {
            $lines[0]['description'] .= "\n" . trim((string)$snap['description']);
        } else {
            $descNote = trim((string)$snap['description']);
        }
    }
    return wf_offer_finish([
        'type' => 'offer', 'status' => 'final', 'id' => (int)$c['order_id'], 'number' => (string)($snap['nr'] ?? ''),
        'issue_date' => (string)($snap['created'] ?? date('Y-m-d')), 'due_date' => (string)($snap['valid_until'] ?? ''), 'delivery_date' => (string)($snap['due_date'] ?? ''),
        'customer_id' => $cid, 'customer_snap' => $custSnap, 'seller_snap' => wf_company(),
        'currency' => (string)($snap['currency'] ?? 'DKK'), 'vat_scheme' => $scheme, 'prices_incl' => $incl,
        'rate' => '0', 'rate_date' => '', 'rate_source' => '', 'note' => trim($descNote . "\n\n" . (string)($snap['notes'] ?? '')), 'lang' => $lang, 'credit_of' => null,
        'lines' => $lines, 'terms' => (array)($snap['terms'] ?? []),
        'accepted' => $c['signed_at'] ? ['date' => substr((string)$c['signed_at'], 0, 10), 'name' => (string)$c['signer_name']] : null,
        'no_lang_links' => true,
    ]);
}
