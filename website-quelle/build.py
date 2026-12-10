#!/usr/bin/env python3
"""Baut die Verkaufs-Website (DE, EN, DA) aus texte.py.

Aufruf:  python3 website-quelle/build.py
Schreibt: website/index.html, website/en/index.html, website/da/index.html
"""
import html
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from texte import SPRACHEN  # noqa: E402

ROOT = os.path.join(os.path.dirname(__file__), '..', 'website')
BASE = 'https://wunsch-fabrik.dk/'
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

    def price_html(key):
        now, was, _ = T['prices'][key]
        return f'{e(now)}' + (f' <s>{e(was)}</s>' if was else '')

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

    nav_ids = ['stickstudio', 'fraesstudio', 'laserstudio', idp, idf]
    nav = ''.join(f'<a href="#{i}">{e(t)}</a>' for i, t in zip(nav_ids, T['nav']))

    # ---------- Hero ----------
    lines = ''.join(
        f'<button class="hl" type="button" data-i="{i}" aria-label="{e(prods[i]["name"])}"><span class="no">0{i + 1}</span><span class="w">{e(w)}</span></button>'
        for i, w in enumerate(T['hero_lines']))
    trust = ''.join(f'<li><b>{e(a)}</b>' + (f' <span>{e(b)}</span>' if b else '') + '</li>' for a, b in T['trust'])
    hero_vids = ''.join(
        f'<video class="hv{" on" if i == 0 else ""}" data-i="{i}" muted playsinline preload="{"auto" if i == 0 else "metadata"}" poster="{P}media/{p["key"]}-bed.jpg" aria-label="{e(T["hero_caps"][i])}"><source src="{P}media/{p["key"]}-bed.mp4" type="video/mp4"></video>'
        for i, p in enumerate(prods))
    hero_tabs = ''.join(
        f'<button type="button" class="tab{" on" if i == 0 else ""}" data-i="{i}"><img src="{P}img/{p["key"]}.png" alt="" width="22" height="22"><span>{e(p["name"])}</span><i class="bar"><i></i></i></button>'
        for i, p in enumerate(prods))
    ticker_items = ''.join(f'<span>{e(t)}</span>' for t in T['ticker'])

    # ---------- Programme ----------
    chapters = []
    for i, p in enumerate(prods):
        k = p['key']
        feats = ''.join(f'<li><span class="n">{i + 1}.{j + 1}</span><p><b>{e(a)}</b> {e(b)}</p></li>' for j, (a, b) in enumerate(p['feats']))
        stats = ''.join(f'<div><b>{e(v)}</b><span>{e(l)}</span></div>' for v, l in p['stats'])
        now, was, _ = T['prices'][k]
        chapters.append(f'''
  <section class="chapter c-{k}{' flip' if i % 2 else ''}" id="{p['id']}" aria-labelledby="h-{k}">
    <div class="wrap">
      <div class="ch-head reveal">
        <span class="ch-no" aria-hidden="true">0{i + 1}</span>
        <div>
          <div class="kicker"><img src="{P}img/{k}.png" alt="" width="28" height="28">{e(p['kicker'])}</div>
          <h2 id="h-{k}">{e(p['name'])}</h2>
          <p class="tag">{e(p['tag'])}</p>
        </div>
      </div>
      <div class="ch-body">
        <figure class="screen reveal">
          <div class="chrome"><i></i><i></i><i></i><span>{e(p['name'])}</span><em class="rec">REC</em></div>
          <video muted playsinline loop preload="none" poster="{P}media/{k}-app.jpg" aria-label="{e(p['cap'])}"><source src="{P}media/{k}-app.mp4" type="video/mp4"></video>
          <figcaption><span class="mono">{e(p['cap'])}</span><span class="stats">{stats}</span></figcaption>
        </figure>
        <div class="ch-text">
          <ol class="feats reveal">{feats}</ol>
          <p class="machines reveal">{e(p['machines'])}</p>
          <div class="ch-buy reveal">
            <div class="from"><strong>{e(now)}</strong>{f' <s>{e(was)}</s>' if was else ''}<span>{e(T['once'])} · {e(T['incl'])}</span></div>
            <a class="btn" href="#{idp}" data-download="{k}">{e(T['try_free'])}</a>
          </div>
        </div>
      </div>
    </div>
  </section>''')

    # ---------- Gemeinsam ----------
    common = ''.join(f'<li class="reveal"><span class="cn">0{j + 1}</span>{icon(ic)}<h3>{e(h)}</h3><p>{e(t)}</p></li>' for j, (ic, h, t) in enumerate(T['common']))

    # ---------- Preise ----------
    tags = []
    for i, p in enumerate(prods):
        k = p['key']
        now, was, ren = T['prices'][k]
        lis = ''.join(f'<li>{e(x)}</li>' for x in T['price_feats'][k])
        stamp = f'<span class="stamp" aria-label="{e(T["intro"])}"><span>{e(T["intro"])}</span></span>' if was else ''
        tags.append(f'''
      <article class="ptag reveal{' hot' if was else ''}">
        <span class="hole" aria-hidden="true"></span>{stamp}
        <header><img src="{P}img/{k}.png" alt="" width="40" height="40"><h3>{e(p['name'])}</h3></header>
        <div class="amount">{e(now)}{f'<s>{e(was)}</s>' if was else ''}</div>
        <p class="note">{e(T['once'])} · {e(T['incl'])}</p>
        <ul>{lis}</ul>
        <a class="btn solid" href="#" data-buy="{k}">{e(T['buy'].format(p['name']))}</a>
        <a class="btn" href="#" data-download="{k}">{e(T['try_free'])}</a>
        <p class="renew">{e(T['renew'].format(ren))}</p>
      </article>''')

    steps = ''.join(f'<li class="reveal"><span class="sn">{j + 1}</span><h3>{e(h)}</h3><p>{e(t)}</p></li>' for j, (h, t) in enumerate(T['steps']))

    plates = ''.join(
        f'<div class="plate reveal"><h3><img src="{P}img/{p["key"]}.png" alt="" width="24" height="24">{e(p["name"])}</h3><dl>'
        + ''.join(f'<dt>{e(a)}</dt><dd>{e(b)}</dd>' for a, b in T['specs'][p['key']]) + '</dl></div>'
        for p in prods)

    faq = ''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in T['faq'])
    finals = ''.join(f'<a class="btn solid" href="#" data-download="{p["key"]}">{e(T["final_try"].format(p["name"]))}</a>' for p in prods)
    legal = ''.join(f'<a href="{LEGAL}{slug}{T["legal_q"]}">{e(t)}</a>' for t, slug in T['legal'])
    foot_prog = ''.join(f'<a href="#{p["id"]}">{e(p["name"])}</a>' for p in prods) + f'<a href="#{idp}">{e(T["nav"][3])}</a>'

    return f'''<!doctype html>
<html lang="{T['lang']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(T['title'])}</title>
<meta name="description" content="{e(T['desc'])}">
<meta name="theme-color" content="#1f2427">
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
<script>document.documentElement.classList.add('js')</script>
{redirect}<link rel="stylesheet" href="{P}style.css">
</head>
<body>
<a class="skip" href="#main">{e(T['skip'])}</a>

<header class="top" id="top">
  <div class="wrap bar">
    <a class="logo" href="#main" aria-label="Wunsch-Fabrik">
      <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 1v9M16 22v9M1 16h9M22 16h9" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="16" r="3" fill="#c8642f"/></svg>
      <span>Wunsch-Fabrik</span>
    </a>
    <nav class="nav" aria-label="{e(T['menu'])}">{nav}</nav>
    <div class="lang" aria-label="{e(T['choose_lang'])}">{langs}</div>
    <a class="btn solid sm" href="#{idp}"><span class="long">{e(T['nav_cta'])}</span><span class="short">{e(T['nav_cta_short'])}</span></a>
  </div>
</header>

<main id="main">
  <section class="hero" aria-label="{e(T['hero_eyebrow'])}">
    <div class="grid-bg" aria-hidden="true"></div>
    <div class="wrap hero-in">
      <div class="hero-copy">
        <p class="eyebrow"><span class="dot"></span>{e(T['hero_eyebrow'])}</p>
        <h1 class="hlines">{lines}</h1>
        <p class="lead">{e(T['hero_lead'])}</p>
        <div class="cta">
          <a class="btn solid lg" href="#{idp}">{e(T['hero_cta1'])}</a>
          <a class="btn ghost lg" href="#stickstudio">{e(T['hero_cta2'])} <span aria-hidden="true">↓</span></a>
        </div>
        <ul class="trust">{trust}</ul>
      </div>
      <div class="bed-wrap">
        <div class="bed" aria-live="off">
          <div class="ruler rx" aria-hidden="true"></div><div class="ruler ry" aria-hidden="true"></div>
          <div class="bed-screen">{hero_vids}
            <div class="cross" aria-hidden="true"><i></i><i></i></div>
            <div class="readout mono" aria-hidden="true">X <b class="rx-v">000.0</b> Y <b class="ry-v">000.0</b></div>
          </div>
          <div class="bed-cap mono"><span class="cap-t">{e(T['hero_caps'][0])}</span><span class="real">● {e(T['hero_real'])}</span></div>
        </div>
        <div class="tabs" role="tablist">{hero_tabs}</div>
      </div>
    </div>
    <div class="ticker" aria-hidden="true"><div class="tk">{ticker_items}{ticker_items}</div></div>
  </section>
{''.join(chapters)}

  <section class="common dark" aria-labelledby="h-common">
    <div class="wrap">
      <p class="eyebrow reveal">{e(T['common_eyebrow'])}</p>
      <h2 id="h-common" class="big reveal">{e(T['common_title'])}</h2>
      <ul class="cgrid">{common}</ul>
    </div>
  </section>

  <section class="pricing" id="{idp}" data-section="prices" aria-labelledby="h-prices">
    <div class="wrap">
      <div class="sec-head">
        <p class="eyebrow reveal">{e(T['prices_eyebrow'])}</p>
        <h2 id="h-prices" class="big reveal">{e(T['prices_title'])}</h2>
        <p class="sub reveal">{e(T['prices_lead'])}</p>
      </div>
      <div class="ptags">{''.join(tags)}
      </div>
    </div>
  </section>

  <section class="steps" aria-labelledby="h-steps">
    <div class="wrap">
      <p class="eyebrow reveal">{e(T['steps_eyebrow'])}</p>
      <h2 id="h-steps" class="big reveal">{e(T['steps_title'])}</h2>
      <div class="track">
        <svg class="path" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 20 H1000" /></svg>
        <ol>{steps}</ol>
      </div>
    </div>
  </section>

  <section class="specs" aria-labelledby="h-specs">
    <div class="wrap">
      <p class="eyebrow reveal">{e(T['specs_eyebrow'])}</p>
      <h2 id="h-specs" class="big reveal">{e(T['specs_title'])}</h2>
      <div class="plates">{plates}</div>
      <p class="sys reveal">{T['sysreq']}</p>
    </div>
  </section>

  <section class="faq" id="{idf}" aria-labelledby="h-faq">
    <div class="wrap faq-in">
      <div class="faq-head"><p class="eyebrow">{e(T['faq_eyebrow'])}</p><h2 id="h-faq" class="big">{e(T['faq_title'])}</h2></div>
      <div class="faq-list">{faq}</div>
    </div>
  </section>

  <section class="final dark" aria-labelledby="h-final">
    <div class="final-vids" aria-hidden="true">
      {''.join(f'<video muted playsinline loop preload="none" poster="{P}media/{p["key"]}-bed.jpg"><source src="{P}media/{p["key"]}-bed.mp4" type="video/mp4"></video>' for p in prods)}
    </div>
    <div class="wrap final-in">
      <h2 id="h-final" class="huge reveal">{e(T['final_title'])}</h2>
      <p class="reveal">{e(T['final_lead'])}</p>
      <div class="cta reveal">{finals}</div>
    </div>
  </section>
</main>

<footer class="foot">
  <div class="wrap">
    <div class="fgrid">
      <div>
        <a class="logo" href="#main"><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 1v9M16 22v9M1 16h9M22 16h9" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="16" r="3" fill="#c8642f"/></svg><span>Wunsch-Fabrik</span></a>
        <p>{e(T['foot_tag'])}</p>
        <p id="addr" class="mono">{e(T['foot_addr'])}</p>
      </div>
      <div><h4>{e(T['foot_programs'])}</h4>{foot_prog}</div>
      <div><h4>{e(T['foot_legal'])}</h4>{legal}</div>
    </div>
    <div class="copy mono"><span>© <span id="year">2026</span> Wunsch-Fabrik</span><span>{e(T['vat'])}</span><a href="#top">{e(T['top'])} ↑</a></div>
  </div>
</footer>

<script src="{P}links.js"></script>
<script src="{P}site.js"></script>
</body>
</html>
'''


def main():
    for T in SPRACHEN:
        d = os.path.join(ROOT, T['path'])
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(page(T))
        print('geschrieben:', os.path.normpath(os.path.join(d, 'index.html')))


if __name__ == '__main__':
    main()
