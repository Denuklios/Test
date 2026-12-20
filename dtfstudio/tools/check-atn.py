#!/usr/bin/env python3
"""Liest eine .atn nach dem Adobe-Format und gibt sie lesbar aus (Selbsttest des Generators)."""
import struct, sys
d = open(sys.argv[1], 'rb').read(); p = 0
def r(f):
    global p; n = struct.calcsize(f); v = struct.unpack_from(f, d, p); p += n; return v if len(v) > 1 else v[0]
def ustr():
    n = r('>I'); s = d[p:p + 2 * n].decode('utf-16-be'); globals()['p'] += 2 * n; return s.rstrip('\0')
def idr():
    n = r('>I'); 
    if n == 0: s = d[p:p + 4].decode('latin1'); globals()['p'] += 4; return s
    s = d[p:p + n].decode('latin1'); globals()['p'] += n; return s
def value(t):
    if t in ('Objc', 'GlbO'): return descr()
    if t == 'long': return r('>i')
    if t == 'doub': return round(r('>d'), 3)
    if t == 'TEXT': return ustr()
    if t == 'bool': return bool(r('>B'))
    if t == 'enum': return (idr(), idr())
    if t == 'UntF': u_ = d[p:p + 4].decode(); globals()['p'] += 4; return (u_, r('>d'))
    if t == 'obj ':
        out = []
        for _ in range(r('>I')):
            k = d[p:p + 4].decode(); globals()['p'] += 4
            if k == 'prop': out.append((k, ustr(), idr(), idr()))
            elif k == 'Enmr': out.append((k, ustr(), idr(), idr(), idr()))
            elif k == 'name': out.append((k, ustr(), idr(), ustr()))
            elif k == 'Clss': out.append((k, ustr(), idr()))
            else: raise Exception('Ref ' + k)
        return out
    raise Exception('Typ ' + t)
def descr():
    ustr(); cls = idr(); items = []
    for _ in range(r('>I')):
        k = idr(); t = d[p:p + 4].decode(); globals()['p'] += 4; items.append((k, t, value(t)))
    return (cls, items)
assert r('>I') == 16; print('Satz:', ustr()); r('>B'); na = r('>I')
for _ in range(na):
    idx = r('>H'); r('>BB'); r('>H'); name = ustr(); r('>B'); ns = r('>I'); print(' Aktion', idx, name, '-', ns, 'Schritte')
    for _ in range(ns):
        ex, en, dlg, opt = r('>BBBB'); ident = d[p:p + 4].decode(); globals()['p'] += 4
        n = r('>I'); ev = d[p:p + n].decode(); globals()['p'] += n
        n = r('>I'); dn = d[p:p + n].decode(); globals()['p'] += n
        fl = r('>i'); ds = descr() if fl == -1 else None
        if len(sys.argv) > 2: print('   ', ev, dn, 'dialog' if dlg else '', ds)
assert p == len(d), (p, len(d)); print('OK: Datei vollständig und konsistent gelesen,', len(d), 'Bytes')
