<?php
/** Öffentlicher Schlüssel für desktop/license-public.pem (darf jeder sehen). */
require __DIR__ . '/lib.php';
if (!lic_db()) { http_response_code(503); exit('Datenbank nicht erreichbar'); }
header('Content-Type: text/plain; charset=utf-8');
header('Content-Disposition: inline; filename="license-public.pem"');
echo lic_public_pem();
