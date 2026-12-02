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
    if (trim((string)$o['description']) !== '') {
        $lines[0]['description'] .= "\n" . trim((string)$o['description']);
    }
    $cf = $db->prepare('SELECT expires_at, signed_at, signer_name FROM order_confirmations WHERE order_id = ? AND revoked_at IS NULL ORDER BY id DESC LIMIT 1');
    $cf->execute([$orderId]);
    $conf = $cf->fetch() ?: null;
    $incl = wf_default_incl($scheme, $cust);
    $calc = wf_inv_calc($lines, $scheme, (bool)$incl, '0');
    foreach ($lines as $k => $l) {
        $lines[$k]['amount'] = $calc['amounts'][$k];
    }
    // Preis je Stück nach Rabatt (Prozent in der Zeile oder fester Betrag als Minuszeile direkt darunter)
    foreach ($lines as $k => $l) {
        if ((float)$l['discount'] > 0 && $l['qty'] > 0) {
            $lines[$k]['eff_unit'] = (int)round($l['amount'] / $l['qty']);
        } elseif ($l['unit_price'] < 0 && $k > 0 && $lines[$k - 1]['unit_price'] > 0 && $lines[$k - 1]['qty'] > 0) {
            $lines[$k - 1]['eff_unit'] = (int)round(($lines[$k - 1]['amount'] + $l['amount']) / $lines[$k - 1]['qty']);
        }
    }
    return [
        'net' => $calc['net'], 'vat' => $calc['vat'], 'total' => $calc['total'], 'vat_dkk' => 0,
        'type' => 'offer', 'status' => 'final', 'id' => $orderId, 'number' => (string)$o['nr'],
        'issue_date' => date('Y-m-d'),
        'due_date' => $conf && !$conf['signed_at'] && $conf['expires_at'] ? substr((string)$conf['expires_at'], 0, 10) : date('Y-m-d', strtotime('+30 days')),
        'delivery_date' => (string)($o['due_date'] ?? ''),
        'customer_id' => (int)$cust['id'], 'customer_snap' => wf_customer_snap($cust), 'seller_snap' => $co,
        'currency' => (string)$o['currency'], 'vat_scheme' => $scheme, 'prices_incl' => $incl,
        'rate' => '0', 'rate_date' => '', 'rate_source' => '', 'note' => '', 'lang' => $lang, 'credit_of' => null,
        'lines' => $lines,
        'terms' => wf_confirm_terms($co, $lang, empty($cust['is_business'])),
        'accepted' => $conf && $conf['signed_at'] ? ['date' => substr((string)$conf['signed_at'], 0, 10), 'name' => (string)$conf['signer_name']] : null,
    ];
}
