<?php
/**
 * Gutscheine (aus den Spielen und der Weihnachts-Geschenkesuche der Website) automatisch erkennen und einlösen.
 *
 * Die Codes (WF-XXXX-XXXX) liegen in der Website-Datenbank (Tabelle game_vouchers, angelegt von
 * spiele/gutschein_api.php). Egal woher ein Auftrag kommt – Webshop, Anfrageformular, Mail an Lina
 * oder Angebot von Kalle –, ein genannter Code wird hier geprüft, genau EINMAL eingelöst und als
 * Rabatt in die Positionen des Auftrags geschrieben. Probleme (unbekannt, schon eingelöst,
 * abgelaufen, Mindestbestellwert) stehen als Hinweis in den Notizen des Auftrags.
 */

require_once __DIR__ . '/events.php';

/** Alle Gutscheincodes in einem Text (Groß-/Kleinschreibung egal). */
function wf_voucher_codes(string $text): array
{
    if (!preg_match_all('/\bWF-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}\b/i', $text, $m)) {
        return [];
    }
    return array_values(array_unique(array_map('strtoupper', $m[0])));
}

/** Summe der Positionen nach Rabatt (wie itemTotal in der App). */
function wf_voucher_items_total(array $items): float
{
    $sum = 0.0;
    foreach ($items as $i) {
        $g = (float)($i['qty'] ?? 0) * (float)($i['price'] ?? 0);
        $d = (float)($i['disc'] ?? 0);
        $sum += max(0, ($i['disc_type'] ?? 'pct') === 'abs' ? $g - $d : $g * (1 - min(100, $d) / 100));
    }
    return round($sum, 2);
}

/**
 * Sucht Codes in $text und löst den ersten gültigen für den Auftrag ein.
 * Gibt eine kurze Beschreibung zurück (oder null, wenn kein Code im Text steht).
 */
function wf_voucher_apply(PDO $db, int $orderId, string $text, string $source, ?PDO $siteDb = null): ?array
{
    $codes = wf_voucher_codes($text);
    if (!$codes || !$orderId) {
        return null;
    }
    $st = $db->prepare('SELECT id, nr, notes, items, currency FROM orders WHERE id = ?');
    $st->execute([$orderId]);
    $o = $st->fetch();
    if (!$o) {
        return null;
    }
    $notes = (string)$o['notes'];
    $addNote = function (string $line) use ($db, $orderId, &$notes) {
        $notes = trim($notes . "\n" . $line);
        $db->prepare("UPDATE orders SET notes = ?, updated_at = datetime('now') WHERE id = ?")->execute([mb_substr($notes, 0, 5000), $orderId]);
    };
    $site = $siteDb ?? wf_events_site_db();
    $result = null;
    foreach ($codes as $code) {
        // für diesen Auftrag schon endgültig behandelt? (nur „Mindestbestellwert noch nicht erreicht“ wird später erneut geprüft)
        if (strpos($notes, "Gutschein $code eingelöst") !== false || (strpos($notes, $code) !== false && strpos($notes, "Gutschein $code (") === false)) {
            continue;
        }
        if (!$site) {
            $addNote("🎟️ Gutschein $code genannt ($source) – konnte nicht geprüft werden, bitte im Website-Admin unter Gutscheine nachsehen.");
            $result = ['code' => $code, 'ok' => false, 'why' => 'no_site'];
            continue;
        }
        try {
            $q = $site->prepare('SELECT code, percent, min_order, status, expires_at, redeemed_at, redeemed_note, (expires_at < NOW()) AS gone FROM game_vouchers WHERE code = ? LIMIT 1');
            $q->execute([$code]);
            $v = $q->fetch();
        } catch (Throwable $e) {
            $v = null;
        }
        if (!$v) {
            $addNote("⚠️ Gutscheincode $code ($source) ist unbekannt – kein Rabatt eingetragen.");
            $result = ['code' => $code, 'ok' => false, 'why' => 'unknown'];
            continue;
        }
        if ($v['status'] === 'redeemed') {
            $addNote("⚠️ Gutschein $code ($source) wurde schon eingelöst" . ($v['redeemed_at'] ? ' am ' . date('d.m.Y', strtotime((string)$v['redeemed_at'])) : '')
                . ($v['redeemed_note'] ? ' (' . $v['redeemed_note'] . ')' : '') . ' – kein Rabatt eingetragen.');
            $result = ['code' => $code, 'ok' => false, 'why' => 'used'];
            continue;
        }
        if ($v['status'] !== 'open' || (int)$v['gone'] === 1) {
            $addNote("⚠️ Gutschein $code ($source) ist " . ($v['status'] === 'void' ? 'gesperrt' : 'abgelaufen (' . date('d.m.Y', strtotime((string)$v['expires_at'])) . ')') . ' – kein Rabatt eingetragen.');
            $result = ['code' => $code, 'ok' => false, 'why' => 'expired'];
            continue;
        }
        $items = json_decode((string)$o['items'], true) ?: [];
        $total = wf_voucher_items_total($items);
        $min = (float)$v['min_order'];
        if (!$items || ($min > 0 && $o['currency'] === 'DKK' && $total < $min)) {
            if (strpos($notes, "Gutschein $code (") === false) {
                $addNote("🎟️ Gutschein $code ({$v['percent']} %, ab " . (int)$min . " kr) genannt ($source) – Auftrag liegt bei " . number_format($total, 2, ',', '.') . ' kr, '
                    . 'darum noch NICHT eingelöst. Der Code bleibt für den Kunden gültig und wird beim nächsten Angebot erneut geprüft.');
            }
            $result = ['code' => $code, 'ok' => false, 'why' => 'min_order'];
            continue;
        }
        // genau einmal einlösen – gleichzeitige Versuche scheitern an status = 'open'
        $u = $site->prepare("UPDATE game_vouchers SET status = 'redeemed', redeemed_at = NOW(), redeemed_note = ? WHERE code = ? AND status = 'open'");
        $u->execute([mb_substr('Auftrag ' . $o['nr'] . ' (' . $source . ')', 0, 160), $code]);
        if ($u->rowCount() !== 1) {
            $addNote("⚠️ Gutschein $code ($source) wurde gerade anderweitig eingelöst – kein Rabatt eingetragen.");
            $result = ['code' => $code, 'ok' => false, 'why' => 'used'];
            continue;
        }
        $pct = (float)$v['percent'];
        foreach ($items as &$it) {
            if ((float)($it['disc'] ?? 0) == 0) {
                $it['disc'] = $pct;
                $it['disc_type'] = 'pct';
            }
        }
        unset($it);
        $newTotal = wf_voucher_items_total($items);
        $db->prepare("UPDATE orders SET items = ?, price = ?, updated_at = datetime('now') WHERE id = ?")
           ->execute([json_encode($items, JSON_UNESCAPED_UNICODE), $newTotal, $orderId]);
        $addNote("🎟️ Gutschein $code eingelöst ($source): " . rtrim(rtrim(number_format($pct, 2, ',', ''), '0'), ',') . " % Rabatt ist in allen Positionen eingetragen.");
        $db->prepare('INSERT INTO status_log (order_id, user_name, what) VALUES (?,?,?)')->execute([$orderId, 'Gutschein', 'voucher:' . $code]);
        return ['code' => $code, 'ok' => true, 'percent' => $pct, 'total' => $newTotal];
    }
    return $result;
}
