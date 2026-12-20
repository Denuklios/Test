#!/usr/bin/env python3
"""Erzeugt integration/DTFStudio-Knockout.atn (Photoshop-Aktionssatz) nach Adobe 'Photoshop File Formats', Kapitel Actions."""
import struct, sys, os

def u(s):                      # Unicode-String: Länge (inkl. Null) + UTF-16BE + Null
    b = (s + '\0').encode('utf-16-be'); return struct.pack('>I', len(s) + 1) + b
def idb(s):                    # ID: Länge 0 + 4 Zeichen, sonst Länge + String
    return (struct.pack('>I', 0) + s.encode('latin1')) if len(s) == 4 else struct.pack('>I', len(s)) + s.encode('latin1')
def key(k): return idb(k)
def tstr(s): return struct.pack('>I', len(s)) + s.encode('utf-8')

def desc(cls, items):          # Descriptor
    out = u('') + idb(cls) + struct.pack('>I', len(items))
    for k, t, v in items: out += key(k) + t.encode() + v
    return out
def V_long(n): return struct.pack('>i', n)
def V_doub(x): return struct.pack('>d', x)
def V_text(s): return u(s)
def V_bool(b): return bytes([1 if b else 0])
def V_enum(t, e): return idb(t) + idb(e)
def V_unit(unit, x): return unit.encode() + struct.pack('>d', x)
def V_objc(cls, items): return desc(cls, items)
def V_ref(parts):              # parts: (art, bytes)
    out = struct.pack('>I', len(parts))
    for kind, data in parts: out += kind.encode() + data
    return out
def R_prop(cls, prop): return ('prop', u('') + idb(cls) + idb(prop))
def R_enmr(cls, typ, en): return ('Enmr', u('') + idb(cls) + idb(typ) + idb(en))
def R_name(cls, name): return ('name', u('') + idb(cls) + u(name))
def R_clss(cls): return ('Clss', u('') + idb(cls))

def step(event, title, items=None, dialog=False):
    b = bytes([1, 1, 1 if dialog else 0, 0]) + b'TEXT' + tstr(event) + tstr(title)
    if items is None: return b + struct.pack('>i', 0)
    return b + struct.pack('>i', -1) + desc('null', items)

def action(idx, name, steps):
    return struct.pack('>H', idx) + bytes([0, 0]) + struct.pack('>H', 0) + u(name) + bytes([1]) + struct.pack('>I', len(steps)) + b''.join(steps)

CH = 'dtf_hart'
def lab(L, a, b): return ('LbCl', [('Lmnc', 'doub', V_doub(L)), ('A   ', 'doub', V_doub(a)), ('B   ', 'doub', V_doub(b))])

def knock_steps(L, a, b, fuzz=40, dialog=False, px=1):
    labd = lab(L, a, b)
    return [
        step('ClrR', 'Color Range', [('Fzns', 'long', V_long(fuzz)), ('Mnm ', 'Objc', V_objc(*labd)), ('Mxm ', 'Objc', V_objc(*labd)), ('colorModel', 'long', V_long(0))], dialog),
        # harte Kanten: Auswahl -> Kanal -> Schwellenwert 128 -> Auswahl laden -> Kanal löschen
        step('Mk  ', 'Make', [('Nw  ', 'Objc', V_objc('Chnl', [('Nm  ', 'TEXT', V_text(CH))])), ('Usng', 'obj ', V_ref([R_enmr('Chnl', 'Chnl', 'fsel')]))]),
        step('slct', 'Select', [('null', 'obj ', V_ref([R_name('Chnl', CH)])), ('MkVs', 'bool', V_bool(False))]),
        step('Thrs', 'Threshold', [('Lvl ', 'long', V_long(128))]),
        step('setd', 'Set', [('null', 'obj ', V_ref([R_prop('Chnl', 'fsel')])), ('T   ', 'obj ', V_ref([R_name('Chnl', CH)]))]),
        step('Dlt ', 'Delete', [('null', 'obj ', V_ref([R_name('Chnl', CH)]))]),
        step('slct', 'Select', [('null', 'obj ', V_ref([R_enmr('Chnl', 'Chnl', 'RGB ')])), ('MkVs', 'bool', V_bool(False))]),
        step('Expn', 'Expand', [('By  ', 'UntF', V_unit('#Pxl', px))]),
        step('Dlt ', 'Delete'),
        step('setd', 'Set', [('null', 'obj ', V_ref([R_prop('Chnl', 'fsel')])), ('T   ', 'enum', V_enum('Ordn', 'None'))]),
    ]

COLORS = [('Weiß', 100, 0, 0), ('Schwarz', 0, 0, 0), ('Grün 00FF00', 87.7, -86.2, 83.2), ('Magenta FF00FF', 60.3, 98.2, -60.8),
          ('Blau 0000FF', 32.3, 79.2, -107.9), ('Rot FF0000', 53.2, 80.1, 67.2), ('Gelb FFFF00', 97.1, -21.6, 94.5), ('Cyan 00FFFF', 91.1, -48.1, -14.1)]

acts = [action(1, '0 Hintergrund in Ebene wandeln', [step('setd', 'Set', [('null', 'obj ', V_ref([R_prop('Lyr ', 'Bckg')])), ('T   ', 'Objc', V_objc('Lyr ', [('Nm  ', 'TEXT', V_text('Ebene 0'))]))])]),
        action(2, '1 Knockout – Farbe mit Pipette wählen (scharf)', knock_steps(100, 0, 0, 40, dialog=True))]
for i, (n, L, a, b) in enumerate(COLORS):
    acts.append(action(3 + i, 'Knockout ' + n + ' (scharf)', knock_steps(L, a, b)))

data = struct.pack('>I', 16) + u('DTFStudio Knockout') + bytes([1]) + struct.pack('>I', len(acts)) + b''.join(acts)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'integration', 'DTFStudio-Knockout.atn')
open(out, 'wb').write(data); print('geschrieben', os.path.normpath(out), len(data), 'Bytes,', len(acts), 'Aktionen')
