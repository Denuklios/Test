<?php
/**
 * Stripe-Webhook (Stripe Managed Payments, Kauf über Stripe-Zahlungslinks):
 *   checkout.session.completed / async_payment_succeeded → Lizenz anlegen bzw. Updates verlängern, Schlüssel mailen
 *   charge.dispute.created  → Rückbuchung: Lizenz(en) dieser Zahlung sperren, Robert per Mail informieren
 *   charge.dispute.closed   → Rückbuchung gewonnen: Sperre wieder aufheben
 *   charge.refunded         → voll erstattet (z. B. Widerruf): Lizenz(en) sperren
 * Signatur-Geheimnis (whsec_…) und Zuordnung Zahlungslink → Programm stehen in der Lizenz-Verwaltung.
 * Adresse für Stripe: https://www.wunsch-fabrik.dk/software/lizenz/webhook.php
 */
require __DIR__ . '/lib.php';
if (!lic_db()) lic_json(['ok' => false], 503);

$raw = file_get_contents('php://input');
if (!lic_stripe_sig_ok($raw, $_SERVER['HTTP_STRIPE_SIGNATURE'] ?? '', lic_setting('st_secret'))) lic_json(['ok' => false, 'error' => 'signature'], 401);

$ev = json_decode($raw, true) ?: [];
try {
    lic_json(lic_stripe_event($ev));
} catch (Throwable $e) {
    error_log('Lizenz-Webhook: ' . $e->getMessage());
    lic_json(['ok' => false], 500);
}
