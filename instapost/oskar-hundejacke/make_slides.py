from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
import os

SP = "/tmp/claude-0/-home-user-Test/16373ca9-e40a-5fef-904d-0348d430f0c2/scratchpad"
UP = "/root/.claude/uploads/16373ca9-e40a-5fef-904d-0348d430f0c2"
OUT = os.path.join(SP, "out"); os.makedirs(OUT, exist_ok=True)
W, H = 1080, 1350
BG = (26, 14, 46)          # dunkles Violett
ACC = (192, 132, 252)      # helles Violett
WHITE = (255, 255, 255)

def F(w, s): return ImageFont.truetype(os.path.join(SP, "dl", f"Poppins-{w}.woff"), s)

portrait = Image.open(f"{UP}/9a1702ff-image.jpg").convert("RGB")   # sitzend, hochkant
side     = Image.open(f"{UP}/8a524054-image.jpg").convert("RGB")   # seitlich
front    = Image.open(f"{UP}/81667f2c-image.jpg").convert("RGB")   # schaut in Kamera
logo     = Image.open(f"{SP}/dl/wf-logo-728.png").convert("RGBA")

def cover(img, w, h, cx=0.5, cy=0.5):
    s = max(w / img.width, h / img.height)
    im = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
    x = min(max(0, round(im.width * cx - w / 2)), im.width - w)
    y = min(max(0, round(im.height * cy - h / 2)), im.height - h)
    return im.crop((x, y, x + w, y + h))

def fade(canvas, top, height):
    # Verlauf vom Foto ins Violett
    g = Image.new("L", (1, height))
    for i in range(height):
        g.putpixel((0, i), int(255 * (i / height) ** 1.4))
    g = g.resize((W, height))
    canvas.paste(Image.new("RGB", (W, height), BG), (0, top), g)

def put_logo(c, x=None, y=40, h=78):
    lg = logo.resize((round(logo.width * h / logo.height), h), Image.LANCZOS)
    pad = 18
    bw, bh = lg.width + 2 * pad, h + 2 * pad
    x = W - bw - 40 if x is None else x
    box = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    ImageDraw.Draw(box).rounded_rectangle((0, 0, bw - 1, bh - 1), 22, fill=(255, 255, 255, 235))
    box.alpha_composite(lg, (pad, pad))
    c.paste(box, (x, y), box)

def centered(d, y, text, font, fill):
    w = d.textlength(text, font=font)
    d.text(((W - w) / 2, y), text, font=font, fill=fill)
    b = font.getbbox(text)
    return y + b[3]

def ai_tag(d):
    t = "@wunsch_fabrik_dk"
    f = F("Medium", 22)
    d.text((40, H - 52), t, font=f, fill=(200, 185, 225))
    w = d.textlength("wunsch-fabrik.dk", font=f)
    d.text((W - 40 - w, H - 52), "wunsch-fabrik.dk", font=f, fill=(200, 185, 225))

def pill(d, y, text):
    f = F("SemiBold", 26)
    w = d.textlength(text, font=f)
    d.rounded_rectangle(((W - w) / 2 - 26, y, (W + w) / 2 + 26, y + 52), 26, fill=ACC)
    d.text(((W - w) / 2, y + 9), text, font=f, fill=BG)

def text_block(d, y, de, dk, de_size=60, dk_size=40):
    for line in de:
        y = centered(d, y, line, F("Bold", de_size), WHITE) + 8
    y += 12
    for line in dk:
        y = centered(d, y, line, F("Medium", dk_size), ACC) + 6
    return y

# ---------- Slide 1: Titel ----------
c = Image.new("RGB", (W, H), BG)
c.paste(cover(front, W, 1000, cx=0.56, cy=0.5), (0, 0))
fade(c, 780, 220)
d = ImageDraw.Draw(c)
text_block(d, 1030, ["Oskars Jacke mit Namen"], ["Oskars jakke med navn"], 62, 44)
centered(d, 1195, "Hundejacke, persönlich bestickt", F("Medium", 30), WHITE)
centered(d, 1235, "Hundejakke, personligt broderet", F("Medium", 30), (220, 205, 240))
put_logo(c); ai_tag(d)
c.save(f"{OUT}/slide1.jpg", quality=92)


# ---------- Slide 2: sitzend ----------
c = Image.new("RGB", (W, H), BG)
sc = W / portrait.width
p = portrait.resize((W, round(portrait.height * sc)), Image.LANCZOS)
p = p.filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))
top = 610
c.paste(p.crop((0, top, W, top + 1110)), (0, 0))
fade(c, 1020, 90)
d = ImageDraw.Draw(c)
text_block(d, 1115, ["Bereit für den Waldspaziergang"], ["Klar til gåturen i skoven"], 50, 40)
put_logo(c); ai_tag(d)
c.save(f"{OUT}/slide2.jpg", quality=92)

# ---------- Slide 3: Stick-Nahaufnahme ----------
c = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(c)
y = text_block(d, 190, ["Dein Hund, sein Name"], ["Din hund, dens navn"], 64, 44)
crop = side.crop((640, 300, 1040, 500))                        # Bereich mit dem Stick
crop = crop.resize((1000, 500), Image.LANCZOS)
crop = crop.filter(ImageFilter.UnsharpMask(radius=2, percent=90, threshold=2))
crop = ImageEnhance.Contrast(crop).enhance(1.05)
m = Image.new("L", crop.size, 0)
ImageDraw.Draw(m).rounded_rectangle((0, 0, crop.width - 1, crop.height - 1), 36, fill=255)
fy = 430
d.rounded_rectangle((36, fy - 4, W - 36, fy + crop.height + 4), 40, outline=ACC, width=4)
c.paste(crop, (40, fy), m)
y = fy + crop.height + 60
y = centered(d, y, "Dein Wunschname, direkt eingestickt", F("SemiBold", 36), WHITE) + 10
y = centered(d, y, "Dit ønskenavn, broderet direkte på", F("Medium", 32), ACC) + 30
centered(d, y, "Hergestellt in Vilsbæk · Lavet i Vilsbæk", F("Medium", 28), (220, 205, 240))
put_logo(c, x=40, y=40, h=62); ai_tag(d)
c.save(f"{OUT}/slide3.jpg", quality=92)

# ---------- Slide 3: Frontansicht ----------
c = Image.new("RGB", (W, H), BG)
c.paste(cover(side, W, 980, cx=0.57), (0, 0))
fade(c, 720, 260)
d = ImageDraw.Draw(c)
text_block(d, 1010, ["Warm durch den Herbst"], ["Varm gennem efteråret"], 60, 42)
y = centered(d, 1162, "Auch für deinen Hund? · Også til din hund?", F("Medium", 29), WHITE) + 22
pill(d, y, "hej@wunsch-fabrik.dk")
put_logo(c); ai_tag(d)
c.save(f"{OUT}/slide4.jpg", quality=92)

print("ok")
