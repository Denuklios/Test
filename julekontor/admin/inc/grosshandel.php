<?php
/* Großhändler: Liste, Seiten-Analyse („Händler werden“-Seite und E-Mail finden), Anfrage-Mail, Ausfüll-Lesezeichen. */
declare(strict_types=1);

const GH_STATUS = [
    'neu'        => ['Noch nicht angefragt', ''],
    'angefragt'  => ['Angefragt', 'gold'],
    'aktiv'      => ['Freigeschaltet', 'green'],
    'abgelehnt'  => ['Abgelehnt', 'red'],
    'pause'      => ['Kein Interesse', ''],
];
const GH_LANGS = ['da' => 'Dänisch', 'de' => 'Deutsch', 'en' => 'Englisch'];

function gh_db(): PDO {
    $db = db();
    static $done = false;
    if (!$done) {
        $db->exec("CREATE TABLE IF NOT EXISTS gh_suppliers (
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            url TEXT NOT NULL DEFAULT '',
            country TEXT NOT NULL DEFAULT '',
            what TEXT NOT NULL DEFAULT '',
            reg_url TEXT NOT NULL DEFAULT '',
            email TEXT NOT NULL DEFAULT '',
            status TEXT NOT NULL DEFAULT 'neu',
            customer_no TEXT NOT NULL DEFAULT '',
            note TEXT NOT NULL DEFAULT '',
            catalog_key TEXT NOT NULL DEFAULT '',
            requested TEXT NOT NULL DEFAULT '',
            created TEXT NOT NULL DEFAULT '',
            updated TEXT NOT NULL DEFAULT '')");
        $done = true;
    }
    return $db;
}

/* Profil = Kontakt & Adresse der Website + was nur hier gebraucht wird (in settings) */
function gh_profile(): array {
    $c = web_site()['contact'] ?? [];
    $city = trim((string)($c['city'] ?? ''));
    $zip = preg_match('/^\s*(?:DK-?)?(\d{4,5})\s+(.+)$/u', $city, $m) ? $m[1] : '';
    $town = $zip !== '' ? trim($m[2]) : $city;
    $owner = (string)($c['owner'] ?? '');
    $p = [
        'company'  => setting('gh_company') ?: ($owner !== '' ? $owner : 'Julekontor'),
        'contact'  => setting('gh_contact'),
        'street'   => (string)($c['street'] ?? ''),
        'zip'      => $zip,
        'city'     => $town,
        'country'  => setting('gh_country') ?: 'Danmark',
        'cvr'      => preg_replace('/\D/', '', (string)($c['cvr'] ?? '')),
        'email'    => (string)($c['email'] ?? ''),
        'phone'    => (string)($c['phone'] ?? ''),
        'website'  => setting('gh_website') ?: 'https://julekontor.dk',
        'about_da' => setting('gh_about_da'),
        'about_de' => setting('gh_about_de'),
        'about_en' => setting('gh_about_en'),
    ];
    $p['vat'] = $p['cvr'] !== '' ? 'DK' . $p['cvr'] : '';
    [$p['first'], $p['last']] = gh_split_name($p['contact']);
    return $p;
}
function gh_split_name(string $n): array {
    $n = trim($n);
    if ($n === '') return ['', ''];
    $pos = mb_strrpos($n, ' ');
    return $pos === false ? [$n, ''] : [mb_substr($n, 0, $pos), mb_substr($n, $pos + 1)];
}
function gh_profile_missing(array $p): array {
    return array_keys(array_filter([
        'Ansprechpartner' => $p['contact'] === '', 'CVR-Nummer' => $p['cvr'] === '', 'E-Mail' => $p['email'] === '',
        'Straße' => $p['street'] === '', 'Postleitzahl und Ort' => $p['city'] === '',
    ]));
}

/* ---------- Seite abrufen ---------- */
function gh_fetch(string $url, int $timeout = 12): array {
    if (!preg_match('#^https?://#i', $url)) $url = 'https://' . ltrim($url, '/');
    $host = (string)parse_url($url, PHP_URL_HOST);
    if ($host === '' || !gh_public_host($host)) return ['ok' => false, 'error' => 'Adresse ungültig'];
    $body = ''; $final = $url; $code = 0; $err = '';
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 5,
            CURLOPT_TIMEOUT => $timeout, CURLOPT_CONNECTTIMEOUT => 8, CURLOPT_ENCODING => '',
            CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS, CURLOPT_REDIR_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
            CURLOPT_USERAGENT => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
            CURLOPT_HTTPHEADER => ['Accept: text/html,application/xhtml+xml', 'Accept-Language: da,de;q=0.9,en;q=0.8'],
        ]);
        $body = (string)curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $final = (string)curl_getinfo($ch, CURLINFO_EFFECTIVE_URL) ?: $url;
        $err = curl_error($ch);
        curl_close($ch);
    } else {
        $ctx = stream_context_create(['http' => ['timeout' => $timeout, 'follow_location' => 1, 'max_redirects' => 5, 'ignore_errors' => true,
            'header' => "User-Agent: Mozilla/5.0\r\nAccept-Language: da,de;q=0.9,en;q=0.8\r\n"]]);
        $body = (string)@file_get_contents($url, false, $ctx, 0, 3_000_000);
        $code = preg_match('#HTTP/\S+\s+(\d+)#', implode("\n", $http_response_header ?? []), $m) ? (int)$m[1] : 0;
    }
    if ($body === '' || $code >= 400 || $code === 0) return ['ok' => false, 'error' => $err ?: ('Seite antwortet nicht' . ($code ? " ($code)" : '')), 'url' => $final];
    $body = substr($body, 0, 3_000_000);
    if (!mb_check_encoding($body, 'UTF-8')) $body = mb_convert_encoding($body, 'UTF-8', 'Windows-1252');
    return ['ok' => true, 'html' => $body, 'url' => $final];
}
function gh_public_host(string $host): bool {
    if (preg_match('/^(localhost|.*\.local|.*\.internal)$/i', $host)) return false;
    $ip = filter_var($host, FILTER_VALIDATE_IP) ? $host : gethostbyname($host);
    if (!filter_var($ip, FILTER_VALIDATE_IP)) return true;   // nicht auflösbar: Abruf scheitert ohnehin
    return (bool)filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE);
}
function gh_abs(string $href, string $base): string {
    $href = trim(html_entity_decode($href, ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    if ($href === '' || preg_match('#^(javascript|mailto|tel|data):#i', $href) || $href[0] === '#') return '';
    if (preg_match('#^https?://#i', $href)) return $href;
    $b = parse_url($base);
    $root = ($b['scheme'] ?? 'https') . '://' . ($b['host'] ?? '');
    if (str_starts_with($href, '//')) return ($b['scheme'] ?? 'https') . ':' . $href;
    if ($href[0] === '/') return $root . $href;
    $dir = preg_replace('#/[^/]*$#', '/', $b['path'] ?? '/');
    return $root . $dir . $href;
}
function gh_text(string $s): string { return trim((string)preg_replace('/\s+/u', ' ', html_entity_decode(strip_tags($s), ENT_QUOTES | ENT_HTML5, 'UTF-8'))); }

/* Wörter, an denen man die Händler-/Registrierungsseite erkennt – je höher, desto passender */
const GH_REG_WORDS = [
    'bliv forhandler' => 9, 'blive forhandler' => 9, 'forhandler' => 5, 'forhandleransøgning' => 9, 'opret konto' => 4, 'b2b' => 5, 'engros' => 5,
    'händler werden' => 9, 'haendler-werden' => 9, 'händlerregistrierung' => 9, 'fachhändler' => 6, 'händler' => 5, 'wiederverkäufer' => 7, 'gewerbekunde' => 7, 'großhandel' => 4, 'registrieren' => 4, 'kundenkonto' => 2,
    'become a dealer' => 9, 'become a retailer' => 9, 'become a stockist' => 9, 'become a reseller' => 9, 'trade account' => 9, 'open an account' => 7,
    'wholesale' => 6, 'retailer' => 5, 'stockist' => 5, 'dealer' => 5, 'reseller' => 5, 'trade' => 3, 'register' => 4, 'sign up' => 3, 'create account' => 4, 'apply' => 2,
    'word dealer' => 9, 'dealer worden' => 9, 'wederverkoper' => 7, 'registreren' => 4, 'devenir revendeur' => 9, 'revendeur' => 5,
    'bli återförsäljare' => 9, 'återförsäljare' => 6, 'zostań dystrybutorem' => 9, 'hurt' => 3,
];
function gh_score(string $text, string $href): int {
    $t = mb_strtolower($text . ' ' . urldecode($href));
    $s = 0;
    foreach (GH_REG_WORDS as $w => $v) if (str_contains($t, $w)) $s = max($s, $v) + ($s ? 1 : 0);
    if (preg_match('#/(login|anmelden|signin)\b#', $t) && $s < 5) $s = max($s, 2);
    if (preg_match('/(händlersuche|storefinder|store-finder|store locator|find a (retailer|stockist|store|dealer)|where to buy|find forhandler|forhandlerliste|forhandlere i nærheden|find butik|hitta återförsäljare|hitta-aterforsaljare|händler in ihrer nähe|winkelzoeker|verkooppunten)/', $t)) $s -= 8;
    if (preg_match('/(cookie|privacy|datenschutz|privatliv|impressum|facebook|instagram|linkedin|youtube|pinterest)/', $t)) $s -= 6;
    return $s;
}

/* Analyse: Name, Beschreibung, beste Händlerseite, E-Mail-Adressen */
function gh_analyze(string $url): array {
    $r = gh_fetch($url);
    if (!$r['ok']) return ['ok' => false, 'error' => $r['error'], 'url' => $r['url'] ?? $url];
    $html = $r['html']; $base = $r['url'];
    $host = preg_replace('/^www\./', '', (string)parse_url($base, PHP_URL_HOST));
    $title = preg_match('#<title[^>]*>(.*?)</title>#is', $html, $m) ? gh_text($m[1]) : '';
    $desc = '';
    foreach (['og:description', 'description'] as $k)
        if (!$desc && preg_match('#<meta[^>]+(?:name|property)=["\']' . preg_quote($k, '#') . '["\'][^>]*content=["\']([^"\']*)#i', $html, $m)) $desc = gh_text($m[1]);
    if (!$desc && preg_match('#<meta[^>]+content=["\']([^"\']*)["\'][^>]*name=["\']description#i', $html, $m)) $desc = gh_text($m[1]);
    $site = preg_match('#<meta[^>]+property=["\']og:site_name["\'][^>]*content=["\']([^"\']*)#i', $html, $m) ? gh_text($m[1]) : '';
    $bad = '/^(logo|home|homepage|start|startseite|forside|welcome|velkommen|willkommen|index|shop)$/i';
    $name = '';
    foreach (array_merge([$site], preg_split('/\s+[\|\-–—:·]\s+/u', $title) ?: []) as $c) { $c = trim((string)preg_split("/\\s*[:|]\\s+/u", (string)$c)[0]); if ($c !== '' && !preg_match($bad, $c) && mb_strlen($c) <= 60) { $name = $c; break; } }
    if ($name === '') $name = ucfirst(preg_replace('/\.[a-z.]+$/', '', $host));

    $cands = [];
    if (preg_match_all('#<a\b([^>]*)>(.*?)</a>#is', $html, $ms, PREG_SET_ORDER)) {
        foreach ($ms as $a) {
            if (!preg_match('#href=["\']([^"\']+)#i', $a[1], $hm)) continue;
            $abs = gh_abs($hm[1], $base);
            if ($abs === '') continue;
            $txt = gh_text($a[2]) . ' ' . (preg_match('#(?:title|aria-label)=["\']([^"\']+)#i', $a[1], $tm) ? $tm[1] : '');
            $s = gh_score($txt, $abs);
            $sameSite = str_ends_with((string)parse_url($abs, PHP_URL_HOST), $host);
            if (!$sameSite) $s -= 2;
            if ($s >= 4 && (!isset($cands[$abs]) || $cands[$abs]['s'] < $s)) $cands[$abs] = ['url' => $abs, 'text' => mb_substr(trim($txt), 0, 80), 's' => $s];
        }
    }
    usort($cands, fn($a, $b) => $b['s'] <=> $a['s']);
    $cands = array_slice(array_values($cands), 0, 5);

    $emails = gh_emails($html, $host);
    /* Keine E-Mail auf der Startseite: die beste Händlerseite und die Kontaktseite noch ansehen */
    if (!$emails || !$cands) {
        $more = [];
        if ($cands) $more[] = $cands[0]['url'];
        if (preg_match_all('#<a\b[^>]*href=["\']([^"\']+)["\'][^>]*>(.*?)</a>#is', $html, $ms2, PREG_SET_ORDER))
            foreach ($ms2 as $a) if (preg_match('/(kontakt|contact)/i', $a[1] . ' ' . gh_text($a[2]))) { $u = gh_abs($a[1], $base); if ($u) { $more[] = $u; break; } }
        foreach (array_unique($more) as $u) {
            $r2 = gh_fetch($u, 8);
            if (!$r2['ok']) continue;
            $emails = array_values(array_unique(array_merge($emails, gh_emails($r2['html'], $host))));
        }
    }
    return ['ok' => true, 'url' => $base, 'host' => $host, 'name' => mb_substr($name, 0, 80), 'title' => $title,
            'desc' => mb_substr($desc, 0, 300), 'reg' => $cands, 'emails' => array_slice($emails, 0, 5)];
}
function gh_emails(string $html, string $host): array {
    $html = str_ireplace(['[at]', '(at)', ' [at] ', '&#64;', '%40'], '@', $html);
    preg_match_all('/[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}/i', $html, $m);
    $out = [];
    foreach (array_unique(array_map('strtolower', $m[0])) as $e) {
        if (preg_match('/\.(png|jpe?g|gif|webp|svg|js|css)$|sentry|example\.|wixpress|@2x|noreply|no-reply|privacy|gdpr|dpo@|dpo-|datenschutz|webmaster|cloudflare|google\.com|mysite\.com|domain\.|yourdomain|adresse@|mustermann|eksempel|deine@|%|^u00|^\d/', $e)) continue;
        $out[] = $e;
    }
    /* Adressen der eigenen Domain und mit passendem Wort zuerst */
    usort($out, function ($a, $b) use ($host) {
        $w = fn($e) => (str_ends_with($e, '@' . $host) || str_ends_with($e, '.' . $host) ? 4 : 0)
            + (preg_match('/^(sales|salg|verkauf|vertrieb|order|ordre|b2b|wholesale|trade|dealer|forhandler|handel|export|info|kontakt|contact)/', $e) ? 2 : 0);
        return $w($b) <=> $w($a);
    });
    return array_values($out);
}

/* ---------- Anfrage-Mail ---------- */
function gh_mail_text(array $p, array $s, string $lang): array {
    if (in_array(mb_strtolower($p['country']), ['danmark', 'dänemark', 'denmark'], true)) $p['country'] = ['da' => 'Danmark', 'de' => 'Dänemark', 'en' => 'Denmark'][$lang];
    $about = trim($p['about_' . $lang] ?? '');
    $addr = trim($p['street'] . "\n" . trim($p['zip'] . ' ' . $p['city']) . "\n" . $p['country']);
    $sig = trim(($p['contact'] ? $p['contact'] . "\n" : '') . $p['company'] . "\n" . $addr . "\n"
        . ($p['cvr'] ? 'CVR: ' . $p['cvr'] . ' (' . ($lang === 'de' ? 'USt-IdNr.' : ($lang === 'da' ? 'momsnr.' : 'VAT no.')) . ' ' . $p['vat'] . ")\n" : '')
        . ($p['phone'] ? 'Tel. ' . $p['phone'] . "\n" : '') . $p['email'] . "\n" . $p['website']);
    $n = $s['name'];
    if ($lang === 'da') {
        $subj = 'Forhandleransøgning – ' . $p['company'];
        $body = "Kære $n\n\nVi vil gerne oprettes som forhandler/erhvervskunde hos jer og købe jeres varer engros.\n\n"
            . ($about !== '' ? $about . "\n\n" : "Vi driver Julekontor – en gammeldags julebutik i Danmark med fysisk butik og webshop (julepynt, gaver og hobbymaterialer).\n\n")
            . "Vores oplysninger:\n" . gh_facts($p, 'da') . "\nSend os gerne adgang til jeres forhandlerportal, prisliste og betingelser (minimumsordre, levering til Danmark).\n\nPå forhånd tak.\n\nVenlig hilsen\n" . $sig;
    } elseif ($lang === 'de') {
        $subj = 'Anfrage Händlerkonto – ' . $p['company'];
        $body = "Sehr geehrte Damen und Herren,\n\nwir möchten gern als Wiederverkäufer/Geschäftskunde bei $n registriert werden und Ihre Ware im Großhandel beziehen.\n\n"
            . ($about !== '' ? $about . "\n\n" : "Wir betreiben das Julekontor – einen nostalgischen Weihnachtsladen in Dänemark mit Ladengeschäft und Online-Shop (Weihnachtsschmuck, Geschenke und Bastelbedarf).\n\n")
            . "Unsere Angaben:\n" . gh_facts($p, 'de') . "\nBitte schicken Sie uns den Zugang zu Ihrem Händlerportal, Ihre Preisliste und Ihre Konditionen (Mindestbestellwert, Lieferung nach Dänemark).\n\nVielen Dank im Voraus.\n\nMit freundlichen Grüßen\n" . $sig;
    } else {
        $subj = 'Trade account application – ' . $p['company'];
        $body = "Dear $n team,\n\nwe would like to open a trade/wholesale account with you and stock your products.\n\n"
            . ($about !== '' ? $about . "\n\n" : "We run Julekontor – a traditional Christmas shop in Denmark with a physical store and webshop (Christmas decorations, gifts and craft supplies).\n\n")
            . "Our details:\n" . gh_facts($p, 'en') . "\nPlease send us access to your trade portal, your price list and your terms (minimum order, delivery to Denmark).\n\nThank you in advance.\n\nKind regards\n" . $sig;
    }
    return [$subj, $body];
}
function gh_facts(array $p, string $l): string {
    $L = ['da' => ['Firma', 'Kontaktperson', 'Adresse', 'CVR-nr.', 'Momsnr.', 'Telefon', 'E-mail', 'Hjemmeside'],
          'de' => ['Firma', 'Ansprechpartner', 'Adresse', 'CVR-Nr. (Handelsregister DK)', 'USt-IdNr.', 'Telefon', 'E-Mail', 'Website'],
          'en' => ['Company', 'Contact person', 'Address', 'CVR no. (Danish company reg.)', 'VAT no.', 'Phone', 'Email', 'Website']][$l];
    $v = [$p['company'], $p['contact'], trim($p['street'] . ', ' . trim($p['zip'] . ' ' . $p['city']) . ', ' . $p['country'], ', '), $p['cvr'], $p['vat'], $p['phone'], $p['email'], $p['website']];
    $t = '';
    foreach ($L as $i => $k) if (trim((string)$v[$i]) !== '') $t .= '- ' . $k . ': ' . $v[$i] . "\n";
    return $t;
}
function gh_lang_for(string $country): string {
    return match ($country) { 'DK', 'NO' => 'da', 'DE', 'AT', 'CH' => 'de', default => 'en' };
}

/* ---------- Lesezeichen „Julekontor ausfüllen“ ---------- */
function gh_bookmarklet(array $p): string {
    $data = [
        'company' => $p['company'], 'first' => $p['first'], 'last' => $p['last'], 'name' => $p['contact'],
        'street' => $p['street'], 'zip' => $p['zip'], 'city' => $p['city'], 'country' => $p['country'],
        'cvr' => $p['cvr'], 'vat' => $p['vat'], 'email' => $p['email'], 'phone' => $p['phone'], 'web' => $p['website'],
    ];
    $js = <<<'JS'
(function(D){var A={organization:'company','given-name':'first','family-name':'last',name:'name',email:'email',tel:'phone','tel-national':'phone',
'postal-code':'zip','address-level2':'city','address-line1':'street','street-address':'street',country:'country','country-name':'country',url:'web'};
var R=[
['email',/e-?mail|epost/],['vat',/vat|ust-?id|\bust\b|moms|tax|btw|tva|\bnip\b|mwst|umsatzsteuer|iva\b/],
['cvr',/cvr|reg(istration)?.?(no|nr|num)|company.?(reg|no|nr|num)|handelsreg|firmanr|kvk|chamber|org(ani[sz]ation)?.?(no|nr|num)/],
['company',/company|firma|firm|business|virksomhed|unternehmen|bedrijf|soci[eé]t|shop.?name|store.?name|butik|organi[sz]ation/],
['first',/first|vorname|fornavn|given|voornaam|pr[eé]nom/],['last',/last.?name|lastname|nachname|efternavn|surname|family|achternaam|\bnom\b/],
['zip',/zip|postal|post.?code|plz|postnr|postnummer|postcode/],['city',/city|stadt|\bort\b|\bby\b|town|plaats|ville|\bstad\b/],
['country',/country|\bland\b|pays/],['phone',/phone|\btel|mobil|handy/],['web',/website|homepage|\burl\b|\bweb\b/],
['street',/street|stra(ss|ß)e|address|adresse|\bvej\b|adres|addr1|address1|line1/],
['name',/(^|\s)(name|navn|naam)(\s|$)|full.?name|kontaktperson|contact.?(person|name)|ansprech|your.?name|ihr.?name/]];
var n=0,els=[].slice.call(document.querySelectorAll('input,textarea,select'));
[].forEach.call(document.querySelectorAll('iframe'),function(f){try{els=els.concat([].slice.call(f.contentDocument.querySelectorAll('input,textarea,select')))}catch(x){}});
for(var i=0;i<els.length;i++){var e=els[i],t=(e.type||'').toLowerCase(),cs=getComputedStyle(e),vis=!!(e.offsetWidth||e.offsetHeight||e.getClientRects().length);
if(/hidden|submit|button|checkbox|radio|password|file|image|reset|search/.test(t)||e.disabled||e.readOnly||cs.display==='none'||cs.visibility==='hidden'||cs.opacity==='0')continue;
var ac=(e.getAttribute('autocomplete')||'').toLowerCase().split(/\s+/),key=null;if(ac.indexOf('username')>=0||ac.indexOf('current-password')>=0)continue;
for(var q=ac.length-1;q>=0&&!key;q--)if(A[ac[q]])key=A[ac[q]];
var lb='';if(e.id){var l=document.querySelector('label[for="'+CSS.escape(e.id)+'"]');if(l)lb=l.textContent}
if(!lb&&e.closest('label'))lb=e.closest('label').textContent;
var k=[e.name,e.id,e.placeholder,e.getAttribute('aria-label'),lb].join(' ').toLowerCase().replace(/[\[\]_\-]+/g,' ');
if(t==='email')k='email '+k;if(t==='tel')k='phone '+k;if(t==='url')k='web '+k;
if(/hausn|house.?n|husn/.test((e.name+' '+e.id).toLowerCase())||/hausnummer|house.?n|husnr|husnummer/.test(k)&&!/stra|street|vej|adress/.test(k))continue;
if(/zusatz|addition|address.?2|line.?2|login|signin|newsletter|coupon|voucher|gutschein|captcha|honey|\bhp\b|trap|confirm|wiederhol|repeat|gentag|search|suche|s(o|ø)g/.test(k))continue;
for(var j=0;j<R.length&&!key;j++)if(R[j][1].test(k))key=R[j][0];if(!key||!D[key])continue;if(!vis&&(key==='web'||key==='name'))continue;{
if(e.tagName==='SELECT'){for(var o=0;o<e.options.length;o++){var x=e.options[o];if(/denmark|dänemark|danmark|^dk$|danemark|denemarken/i.test(x.text+' '+x.value)&&key==='country'){e.value=x.value;break}}}
else if(!e.value){var s=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e),'value');s&&s.set?s.set.call(e,D[key]):e.value=D[key]}
e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));
e.style.outline='3px solid #2e7d32';n++}}
alert('Julekontor: '+n+' Felder ausgefüllt. Bitte prüfen, Pflicht-Häkchen setzen und absenden.')})(__DATA__)
JS;
    $js = str_replace('__DATA__', json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_APOS | JSON_HEX_QUOT), $js);
    return 'javascript:' . rawurlencode(preg_replace('/\n/', '', $js));
}

/* ---------- Auswahlliste ---------- */
function gh_catalog(): array {
    static $c = null;
    if ($c === null) $c = require __DIR__ . '/grosshandel-liste.php';
    return $c;
}
const GH_COUNTRIES = ['DK' => '🇩🇰 Dänemark', 'DE' => '🇩🇪 Deutschland', 'NL' => '🇳🇱 Niederlande', 'BE' => '🇧🇪 Belgien', 'SE' => '🇸🇪 Schweden',
    'GB' => '🇬🇧 Großbritannien', 'PL' => '🇵🇱 Polen', 'CZ' => '🇨🇿 Tschechien', 'SK' => '🇸🇰 Slowakei', 'EE' => '🇪🇪 Estland', 'US' => '🇺🇸 USA', '' => '🌍 Sonstige'];
const GH_CATS = ['deko' => 'Weihnachtsdeko', 'glas' => 'Glasschmuck & Kugeln', 'holz' => 'Holzkunst & Figuren', 'bastel' => 'Bastelbedarf',
    'band' => 'Bänder & Verpackung', 'kerzen' => 'Kerzen & Licht', 'wohn' => 'Wohnen & Geschenke', 'papier' => 'Papier & Servietten'];
