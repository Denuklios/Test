#!/usr/bin/env python3
"""Baut die Verkaufs-Website (DE, EN, DA) aus texte.py.

Aufruf:  python3 website-quelle/build.py
Schreibt: website/index.html, website/en/index.html, website/da/index.html
"""
import html
import json
import subprocess
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from texte import SPRACHEN  # noqa: E402

ROOT = os.path.join(os.path.dirname(__file__), '..', 'website')
BASE = 'https://www.wunsch-fabrik.dk/software/'
LEGAL = 'https://studio.wunsch-fabrik.dk/legal/'
LANGS = [('de', ''), ('en', 'en/'), ('da', 'da/')]
OG = {'de': 'de_DE', 'en': 'en_GB', 'da': 'da_DK'}

e = html.escape

# schlichte Linien-Symbole (24er Raster, Strich 1.6) statt Emojis
ICONS = {
    'key': '<circle cx="8" cy="15" r="4.5"/><path d="M11.2 11.8 20 3m-3.5 3.5 2.5 2.5M14 9l2 2"/>',
    'plug': '<path d="M9 3v5m6-5v5M6 8h12v3a6 6 0 0 1-12 0V8zm6 9v4"/>',
    'eye': '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    'offline': '<path d="M7 18h10a4.5 4.5 0 0 0 .6-8.96A6 6 0 0 0 6.1 9.5 4.3 4.3 0 0 0 7 18z"/><path d="m3 3 18 18"/>',
    'devices': '<rect x="2" y="4" width="14" height="10" rx="1.5"/><path d="M6 18h6m-3-4v4"/><rect x="17" y="8" width="5" height="11" rx="1.2"/>',
    'globe': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"/>',
}


def icon(name, cls='ic'):
    return f'<svg class="{cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICONS[name]}</svg>'


def page(T):
    P = '../' if T['path'] else ''          # Pfad zu gemeinsamen Dateien
    prods = T['products']
    idp, idf = T['id_prices'], T['id_faq']

    def pr(key, kind, text):
        return f'<span data-price="{key}" data-kind="{kind}">{e(text)}</span>'

    def price_html(key):
        now, _, _ = T['prices'][key]
        return pr(key, 'buy', now)

    # ---------- Kopf ----------
    alt = '\n'.join(f'<link rel="alternate" hreflang="{l}" href="{BASE}{p}">' for l, p in LANGS)
    og_alt = '\n'.join(f'<meta property="og:locale:alternate" content="{OG[l]}">' for l, _ in LANGS if l != T['lang'])
    redirect = '''<script>
  // Erster Besuch ohne gespeicherte Sprachwahl: nach Browsersprache auf /da/ oder /en/ weiterleiten.
  // Deutsch bleibt hier. Suchmaschinen/Bots und Besucher ohne JavaScript werden nie umgeleitet.
  (function () {
    try { if (localStorage.getItem('wf-lang')) return; } catch (e) { return; }
    if (navigator.webdriver || /bot|crawl|spider|slurp|preview|lighthouse|facebookexternalhit|embedly/i.test(navigator.userAgent)) return;
    var l = ((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase().split('-')[0];
    if (l === 'de' || !l) return;
    location.replace(/^(da|nb|nn|no)$/.test(l) ? 'da/' : 'en/');
  })();
</script>
''' if T['lang'] == 'de' else ''

    def lang_link(l, p):
        here = l == T['lang']
        href = './' if here else (P + p) or './'
        return f'<a href="{href}" hreflang="{l}" lang="{l}"' + (' aria-current="page"' if here else '') + f'>{l.upper()}</a>'
    langs = ''.join(lang_link(l, p) for l, p in LANGS)

    nav_ids = ['stickstudio', 'fraesstudio', 'laserstudio', idp, T['id_overview'], idf]
    nav = ''.join(f'<a href="#{i}">{e(t)}</a>' for i, t in zip(nav_ids, T['nav']))

    # ---------- Hero ----------
    trust = ''.join(f'<li><b>{e(a)}</b>' + (f' <span>{e(b)}</span>' if b else '') + '</li>' for a, b in T['trust'])
    fallback_words = ''.join(f'<span>{e(w.upper())}</span>' for w in T['hero_lines'])
    band = ''.join(f'<span>{e(t)}</span>' for t in T['band'])
    DOC = {'stick': 'StickStudio', 'fraes': 'FraesStudio', 'laser': 'LaserStudio'}

    def manual(k):
        return f"{P}handbuch/{DOC[k]}-{T['manual_word']}.pdf"

    mini = ''.join(f'<li class="m-{p["key"]}"><a href="#{p["id"]}"><b>{e(p["name"])}</b><span>{e(T["short"][p["key"]])}</span><em>{price_html(p["key"])}</em></a></li>' for p in prods)
    facts = ''.join(f'<li><b>{e(a)}</b><span>{e(b)}</span></li>' for a, b in T['facts'])
    overview = ''.join(f"""
      <article class="ov ov-{p['key']}">
        <div class="ov-top mono"><span class="num">0{i + 1} · {e(p['kicker'])}</span><a class="man" href="{manual(p['key'])}" target="_blank" rel="noopener">{e(T['manual_word'])}</a></div>
        <h3><a href="#{p['id']}">{e(p['name'][:-6])}<em>Studio</em></a></h3>
        <p>{e(p['tag'])}</p>
        <ul>{''.join(f'<li>{e(x)}</li>' for x in T['points'][p['key']])}</ul>
        <div class="ov-buy"><div class="from"><strong>{price_html(p['key'])}</strong><span>{e(T['once'])} · {e(T['incl'])}</span></div><a class="go" href="#{idp}" data-download="{p['key']}">{e(T['try_free'])} →</a></div>
      </article>""" for i, p in enumerate(prods))

    # ---------- Kapitel ----------
    def feats_html(p):
        return ''.join(f'<li><span class="n mono">{j + 1:02d}</span><p><b>{e(a)}</b> {e(b)}</p></li>' for j, (a, b) in enumerate(p['feats']))

    def head_html(i, p):
        k = p['key']
        return f"""<div class="ch-head">
            <span class="ch-no" aria-hidden="true">0{i + 1}</span>
            <div class="kicker mono"><img src="{P}img/{k}.png" alt="" width="22" height="22">{e(p['kicker'])}</div>
            <h2 id="h-{k}">{e(p['name'])}</h2>
            <p class="tag">{e(p['tag'])}</p>
          </div>"""

    def buy_html(p):
        k = p['key']
        now, was, _ = T['prices'][k]
        return f"""<div class="ch-buy">
            <div class="from"><strong>{pr(k, 'buy', now)}</strong><span>{e(T['once'])} · {e(T['incl'])}</span></div>
            <a class="btn solid" href="#{idp}" data-download="{k}">{e(T['try_free'])}</a>
          </div>"""

    ps, pf, pl = prods
    hud_stick = f"""<div class="meter" data-meter="stick">
            <div class="count mono"><b class="m-n">0</b><span>/ <i class="m-t">9.907</i> {e(T['st_unit'])}</span></div>
            <div class="thread mono"><span class="lbl">{e(T['st_thread'])}</span><i class="sw"></i><span class="tn">–</span></div>
            <div class="segs"></div>
          </div>"""
    hud_fraes = f"""<div class="meter" data-meter="fraes">
            <div class="count mono"><b class="m-n">0</b><span>%</span></div>
            <div class="thread mono"><span class="lbl">{e(T['mi_op'])}</span><span class="tn">{e(T['mi_tool'])}</span></div>
            <div class="gc mono"><span>X <b class="gx">0.0</b></span><span>Y <b class="gy">0.0</b></span><span>Z <b class="gz">5.0</b></span><span>S <b>18000</b></span></div>
          </div>"""
    hud_laser = f"""<div class="meter" data-meter="laser">
            <div class="count mono"><b class="m-n">0</b><span>/ <i class="m-t">200</i> {e(T['la_row'])}</span></div>
            <div class="thread mono"><span class="lbl">{e(T['la_mode'])}</span><span class="tn">40 W · 3000 mm/min</span></div>
            <div class="bar"><i></i></div>
          </div>"""

    def chapter(i, p, stage, hud, real):
        k = p['key']
        return f"""
  <section class="chapter c-{k}" id="{p['id']}" aria-labelledby="h-{k}" data-scene="{k}">
    <div class="pin">
      <div class="stage">{stage}</div>
      <div class="ch-copy">
          {head_html(i, p)}
          {hud}
          <ol class="feats">{feats_html(p)}</ol>
          <p class="real mono">{e(real)}</p>
          {buy_html(p)}
      </div>
    </div>
  </section>"""

    chapters = (
        chapter(0, ps, f'<canvas class="cv-stitch" role="img" aria-label="{e(T["st_real"])}"></canvas>', hud_stick, T['st_real'])
        + chapter(1, pf, f'<canvas class="cv-mill" role="img" aria-label="{e(T["mi_real"])}" data-word="{e(T["mi_word"])}"></canvas>', hud_fraes, T['mi_real'])
        + chapter(2, pl, f'<canvas class="cv-laser" role="img" aria-label="{e(T["la_real"])}"></canvas>', hud_laser, T['la_real'])
    )

    # ---------- Echte Aufnahmen ----------
    reels = ''.join(f"""
      <div class="reel-row r-{p['key']}">
        <figure class="reel">
          <div class="chrome mono"><i></i><i></i><i></i><span>{e(p['name'])}</span><em>● REC</em></div>
          <video muted playsinline loop preload="none" poster="{P}media/{p['key']}-app.jpg" aria-label="{e(p['cap'])}"><source src="{P}media/{p['key']}-app.mp4" type="video/mp4"></video>
        </figure>
        <div class="reel-txt">
          <span class="rn mono">0{n + 1}</span>
          <h3>{e(p['name'])}</h3>
          <p>{e(p['cap'])}</p>
          <ul class="rstats mono">{''.join(f'<li><b>{e(v)}</b> {e(l)}</li>' for v, l in p['stats'])}</ul>
        </div>
      </div>""" for n, p in enumerate(prods))

    # ---------- Gemeinsam ----------
    common = ''.join(f'<li><span class="cn mono">0{j + 1}</span>{icon(ic)}<h3>{e(h)}</h3><p>{e(t)}</p></li>' for j, (ic, h, t) in enumerate(T['common']))

    # ---------- Preise (Typenschilder) ----------
    tags = []
    for i, p in enumerate(prods):
        k = p['key']
        now, was, ren = T['prices'][k]
        lis = ''.join(f'<li>{e(x)}</li>' for x in T['price_feats'][k])
        stamp = f'<span class="stamp mono">{e(T["intro"])}</span>' if was else ''
        tags.append(f"""
      <article class="plate-p{' hot' if was else ''}" data-tilt>
        <i class="screw s1"></i><i class="screw s2"></i><i class="screw s3"></i><i class="screw s4"></i>{stamp}
        <header><span class="mono">TYP {i + 1:02d} · WF-{k.upper()}</span><h3>{e(p['name'])}</h3></header>
        <div class="amount">{pr(k, 'buy', now)}</div>
        <p class="note mono">{e(T['once'])} · {e(T['incl'])}</p>
        <ul>{lis}</ul>
        <a class="btn solid" href="#" data-buy="{k}">{e(T['buy'].format(p['name']))}</a>
        <a class="btn line" href="#" data-download="{k}">{e(T['try_free'])}</a>
        <a class="manual mono" href="{manual(k)}" target="_blank" rel="noopener">{e(T['manual_label'])}</a>
        <p class="renew mono">{e(T['renew']).replace('{}', pr(k, 'renew', ren))}</p>
      </article>""")

    steps = ''.join(f'<li><span class="sn">{j + 1}</span><h3>{e(h)}</h3><p>{e(t)}</p></li>' for j, (h, t) in enumerate(T['steps']))

    plates = ''.join(
        f'<div class="spec"><h3><img src="{P}img/{p["key"]}.png" alt="" width="24" height="24">{e(p["name"])}</h3><dl>'
        + ''.join(f'<dt>{e(a)}</dt><dd>{e(b)}</dd>' for a, b in T['specs'][p['key']]) + '</dl></div>'
        for p in prods)

    faq_items = [(e(q), e(a)) for q, a in T['faq']]
    mq, ma = T['faq_manual']
    mlinks = ' · '.join(f'<a href="{manual(p["key"])}" target="_blank" rel="noopener">{e(p["name"])}</a>' for p in prods)
    faq_items.insert(6, (e(mq), ma.format(links=mlinks)))
    faq = ''.join(f'<details><summary><span>{q}</span><i aria-hidden="true"></i></summary><p>{a}</p></details>' for q, a in faq_items)
    finals = ''.join(f'<a class="btn solid" href="#" data-download="{p["key"]}">{e(T["final_try"].format(p["name"]))}</a>' for p in prods)
    legal = ''.join(f'<a href="{slug}.html">{e(t)}</a>' for t, slug in T['legal'])
    foot_prog = ''.join(f'<a href="#{p["id"]}">{e(p["name"])}</a>' for p in prods) + f'<a href="#{idp}">{e(T["nav"][3])}</a>'
    cfg = json.dumps({'lang': T['lang'], 'run': T['hud_run'], 'done': T['hud_done'], 'pal': None})

    return f'''<!doctype html>
<html lang="{T['lang']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(T['title'])}</title>
<meta name="description" content="{e(T['desc'])}">
<meta name="theme-color" content="#f2ede4">
<link rel="canonical" href="{T['url']}">
{alt}
<link rel="alternate" hreflang="x-default" href="{BASE}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Wunsch-Fabrik">
<meta property="og:title" content="{e(T['title'])}">
<meta property="og:description" content="{e(T['og_desc'])}">
<meta property="og:url" content="{T['url']}">
<meta property="og:image" content="{BASE}media/og.jpg">
<meta property="og:locale" content="{T['locale']}">
{og_alt}
<link rel="icon" href="{P}img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="{P}fonts/anton.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{P}fonts/inter-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{P}media/hero-{T['lang']}.json" as="fetch" crossorigin>
<script>document.documentElement.classList.add('js')</script>
{redirect}<link rel="stylesheet" href="{P}style.css">
</head>
<body>
<a class="skip" href="#main">{e(T['skip'])}</a>

<header class="top" id="top">
  <div class="bar">
    <a class="logo" href="#main" aria-label="Wunsch-Fabrik">
      <span class="dots" aria-hidden="true"><i class="d1"></i><i class="d2"></i><i class="d3"></i></span>
      <span>Wunsch-Fabrik</span>
    </a>
    <nav class="nav" aria-label="{e(T['menu'])}">{nav}</nav>
    <div class="lang" aria-label="{e(T['choose_lang'])}">{langs}</div>
    <a class="btn solid sm" href="#{idp}" data-download="all"><span class="long">{e(T['nav_cta'])}</span><span class="short">{e(T['nav_cta_short'])}</span></a>
  </div>
</header>

<main id="main">
  <section class="hero" aria-labelledby="h-hero">
    <div class="wrap hero-in">
      <div class="hero-copy">
        <p class="eyebrow mono"><span class="tri" aria-hidden="true"><i class="d1"></i><i class="d2"></i><i class="d3"></i></span>{e(T['hero_eyebrow'])}</p>
        <h1 id="h-hero"><span>{e(T['hero_h1'][0])}</span> <span class="o">{e(T['hero_h1'][1])}</span></h1>
        <p class="lead">{e(T['hero_lead2'])}</p>
        <ul class="mini">{mini}</ul>
        <div class="cta">
          <a class="btn solid lg" href="#{idp}" data-download="all">{e(T['hero_cta1'])} <span aria-hidden="true">→</span></a>
          <a class="btn line lg" href="#{T['id_overview']}">{e(T['hero_cta2'])}</a>
        </div>
        <ul class="facts">{facts}</ul>
      </div>
      <div class="bed">
        <div class="bed-bar mono"><span><i></i>{e(T['bed_title'])}</span><span class="mat">{e(T['bed_mat'])}</span></div>
        <div class="bed-stage">
          <canvas class="hero-gl" aria-hidden="true"></canvas>
          <div class="hero-fallback" aria-hidden="true">{fallback_words}</div>
          <div class="hud mono" aria-hidden="true"><span class="hud-s">{e(T['hud_run'])}</span><b class="hud-p">000%</b><span>X <b class="hud-x">000.0</b></span><span>Y <b class="hud-y">000.0</b></span><span>{e(T['hud_power'])} <b>40 W</b></span></div>
        </div>
        <div class="bed-foot mono"><span class="hint"><span class="ring"></span>{e(T['hero_hint'])}</span><a href="#laserstudio">{e(T['bed_more'])} ↓</a></div>
      </div>
    </div>
  </section>

  <div class="band mono" aria-hidden="true">{band}</div>

  <section class="overview" id="{T['id_overview']}" aria-label="{e(' · '.join(p['name'] for p in prods))}">
    <div class="wrap ov-grid">{overview}
    </div>
  </section>
{chapters}

  <section class="proof" aria-labelledby="h-proof">
    <div class="proof-head">
      <p class="eyebrow mono">{e(T['proof_eyebrow'])}</p>
      <h2 id="h-proof" class="big">{e(T['proof_title'])}</h2>
      <p class="sub">{e(T['proof_lead'])}</p>
    </div>
    <div class="reels">{reels}
    </div>
  </section>

  <section class="common" aria-labelledby="h-common">
    <div class="wrap">
      <p class="eyebrow mono">{e(T['common_eyebrow'])}</p>
      <h2 id="h-common" class="big split">{e(T['common_title'])}</h2>
      <ul class="cgrid">{common}</ul>
    </div>
  </section>

  <section class="pricing" id="{idp}" data-section="prices" aria-labelledby="h-prices">
    <div class="wrap">
      <div class="sec-head">
        <p class="eyebrow mono">{e(T['prices_eyebrow'])}</p>
        <h2 id="h-prices" class="big split">{e(T['prices_title'])}</h2>
        <p class="sub">{e(T['prices_lead'])}</p>
      </div>
      <div class="plates-p">{''.join(tags)}
      </div>
    </div>
  </section>

  <section class="steps" aria-labelledby="h-steps">
    <div class="wrap">
      <p class="eyebrow mono">{e(T['steps_eyebrow'])}</p>
      <h2 id="h-steps" class="big split">{e(T['steps_title'])}</h2>
      <ol class="track">{steps}</ol>
    </div>
  </section>

  <section class="specs" aria-labelledby="h-specs">
    <div class="wrap">
      <p class="eyebrow mono">{e(T['specs_eyebrow'])}</p>
      <h2 id="h-specs" class="big split">{e(T['specs_title'])}</h2>
      <div class="spec-grid">{plates}</div>
      <p class="sys">{T['sysreq']}</p>
    </div>
  </section>

  <section class="faq" id="{idf}" aria-labelledby="h-faq">
    <div class="wrap faq-in">
      <div class="faq-head"><p class="eyebrow mono">{e(T['faq_eyebrow'])}</p><h2 id="h-faq" class="big">{e(T['faq_title'])}</h2></div>
      <div class="faq-list">{faq}</div>
    </div>
  </section>

  <section class="final" aria-labelledby="h-final">
    <div class="wrap final-in">
      <h2 id="h-final" class="huge split">{e(T['final_title'])}</h2>
      <p>{e(T['final_lead'])}</p>
      <div class="cta">{finals}</div>
    </div>
  </section>
</main>

<footer class="foot">
  <div class="wrap">
    <div class="fgrid">
      <div>
        <a class="logo" href="#main"><span class="dots" aria-hidden="true"><i class="d1"></i><i class="d2"></i><i class="d3"></i></span><span>Wunsch-Fabrik</span></a>
        <p>{e(T['foot_tag'])}</p>
        <p id="addr" class="mono">{e(T['foot_addr'])}</p>
      </div>
      <div><h4>{e(T['foot_programs'])}</h4>{foot_prog}</div>
      <div><h4>{e(T['foot_legal'])}</h4>{legal}</div>
    </div>
    <div class="copy mono"><span>© <span id="year">2026</span> Wunsch-Fabrik</span><span>{e(T['vat'])}</span><a href="#top">{e(T['top'])} ↑</a></div>
  </div>
</footer>

<script>window.WF={cfg};window.WF.base='{P}';</script>
<script src="{P}links.js"></script>
<script type="module" src="{P}app.js"></script>
</body>
</html>
'''


def legal_page(T, slug):
    from recht import SEITEN, STAND
    P = '../' if T['path'] else ''
    title, parts = SEITEN[slug][T['lang']]
    body = ''.join(f'<h2>{h}</h2>' + ''.join(f'<p>{x}</p>' for x in ps) for h, ps in parts)
    links = ''.join(f'<a href="{sl}.html"' + (' aria-current="page"' if sl == slug else '') + f'>{e(t)}</a>' for t, sl in T['legal'])
    langs = ''.join(f'<a href="{(P + p) if l != T["lang"] else ""}{slug}.html" lang="{l}"' + (' aria-current="page"' if l == T['lang'] else '') + f'>{l.upper()}</a>' for l, p in LANGS)
    return f"""<!doctype html>
<html lang="{T['lang']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)} – Wunsch-Fabrik</title>
<meta name="robots" content="noindex, follow">
<meta name="theme-color" content="#f2ede4">
<link rel="icon" href="{P}img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="{P}style.css">
</head>
<body class="legal-page">
<header class="top solid"><div class="bar">
  <a class="logo" href="./"><span class="dots" aria-hidden="true"><i class="d1"></i><i class="d2"></i><i class="d3"></i></span><span>Wunsch-Fabrik</span></a>
  <div class="lang">{langs}</div>
  <a class="btn sm line" href="./">← {e({'de': 'Zur Startseite', 'en': 'Home', 'da': 'Forside'}[T['lang']])}</a>
</div></header>
<main class="legal wrap">
  <nav class="legal-nav mono">{links}</nav>
  <h1>{e(title)}</h1>
  {body}
  <p class="stand mono">{STAND[T['lang']]}</p>
</main>
</body>
</html>
"""


def main():
    import heropfade
    for T in SPRACHEN:
        heropfade.build(T['hero_lines'], os.path.join(ROOT, 'media', f"hero-{T['lang']}.json"))
    here = os.path.dirname(os.path.abspath(__file__))
    if os.path.isdir(os.path.join(here, 'node_modules')):
        subprocess.run(['npm', 'run', '--silent', 'build'], cwd=here, check=True)
    else:
        print('Hinweis: app.js nicht neu gebaut (vorher „npm install“ in website-quelle).')
    for T in SPRACHEN:
        d = os.path.join(ROOT, T['path'])
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(page(T))
        for _, slug in T['legal']:
            with open(os.path.join(d, slug + '.html'), 'w', encoding='utf-8') as f:
                f.write(legal_page(T, slug))
        print('geschrieben:', os.path.normpath(os.path.join(d, 'index.html')))


if __name__ == '__main__':
    main()
