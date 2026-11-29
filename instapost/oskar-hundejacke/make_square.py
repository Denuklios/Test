from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
import os

SP = "/tmp/claude-0/-home-user-Test/16373ca9-e40a-5fef-904d-0348d430f0c2/scratchpad"
UP = "/root/.claude/uploads/16373ca9-e40a-5fef-904d-0348d430f0c2"
OUT = os.path.join(SP, "square"); os.makedirs(OUT, exist_ok=True)
W = H = 1080
BG = (26, 14, 46); ACC = (192, 132, 252); WHITE = (255, 255, 255); SOFT = (220, 205, 240)

def F(w, s): return ImageFont.truetype(os.path.join(SP, "dl", f"Poppins-{w}.woff"), s)

sitting = Image.open(f"{UP}/eb3a0acc-image.jpg").convert("RGB")
side    = Image.open(f"{UP}/48a80eb0-image.jpg").convert("RGB")
front   = Image.open(f"{UP}/886d6b04-image.jpg").convert("RGB")
logo    = Image.open(f"{SP}/dl/wf-logo-728.png").convert("RGBA")

def sharpen(im): return im.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))

def cover(img, w, h, cx=0.5, cy=0.5):
    s = max(w / img.width, h / img.height)
    im = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
    x = min(max(0, round(im.width * cx - w / 2)), im.width - w)
    y = min(max(0, round(im.height * cy - h / 2)), im.height - h)
    return sharpen(im.crop((x, y, x + w, y + h)))

def fade(c, top, height):
    g = Image.new("L", (1, height))
    for i in range(height): g.putpixel((0, i), int(255 * (i / height) ** 1.4))
    c.paste(Image.new("RGB", (W, height), BG), (0, top), g.resize((W, height)))

def put_logo(c, x=None, y=32, h=64):
    lg = logo.resize((round(logo.width * h / logo.height), h), Image.LANCZOS)
    pad = 14; bw, bh = lg.width + 2 * pad, h + 2 * pad
    x = W - bw - 32 if x is None else x
    box = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    ImageDraw.Draw(box).rounded_rectangle((0, 0, bw - 1, bh - 1), 18, fill=(255, 255, 255, 235))
    box.alpha_composite(lg, (pad, pad)); c.paste(box, (x, y), box)

def centered(d, y, text, font, fill):
    d.text(((W - d.textlength(text, font=font)) / 2, y), text, font=font, fill=fill)
    return y + font.getbbox(text)[3]

def footer(d):
    f = F("Medium", 20)
    d.text((32, H - 42), "@wunsch_fabrik_dk", font=f, fill=(200, 185, 225))
    t = "wunsch-fabrik.dk"; d.text((W - 32 - d.textlength(t, font=f), H - 42), t, font=f, fill=(200, 185, 225))

def pill(d, y, text, size=24):
    f = F("SemiBold", size); w = d.textlength(text, font=f)
    d.rounded_rectangle(((W - w) / 2 - 24, y, (W + w) / 2 + 24, y + size + 22), 24, fill=ACC)
    d.text(((W - w) / 2, y + 8), text, font=f, fill=BG)

# 1 Titel – Frontansicht
c = Image.new("RGB", (W, H), BG)
c.paste(cover(front, W, 820, cx=0.56), (0, 0)); fade(c, 640, 180)
d = ImageDraw.Draw(c)
y = centered(d, 800, "Oskars Jacke mit Namen", F("Bold", 54), WHITE) + 8
y = centered(d, y, "Oskars jakke med navn", F("Medium", 38), ACC) + 14
centered(d, y, "Hundejacke, persönlich bestickt · Hundejakke, personligt broderet", F("Medium", 22), SOFT)
put_logo(c); footer(d); c.save(f"{OUT}/1_Oskar_Titel.jpg", quality=93)

# 2 Sitzend – Kopf bis Pfoten, Name voll sichtbar
c = Image.new("RGB", (W, H), BG)
s = W / sitting.width
p = sharpen(sitting.resize((W, round(sitting.height * s)), Image.LANCZOS))
top = 615
c.paste(p.crop((0, top, W, top + 880)), (0, 0)); fade(c, 800, 80)
d = ImageDraw.Draw(c)
y = centered(d, 885, "Bereit für den Waldspaziergang", F("Bold", 46), WHITE) + 10
centered(d, y, "Klar til gåturen i skoven", F("Medium", 34), ACC)
put_logo(c); footer(d); c.save(f"{OUT}/2_Oskar_sitzend.jpg", quality=93)

# 3 Stick-Nahaufnahme
c = Image.new("RGB", (W, H), BG); d = ImageDraw.Draw(c)
y = centered(d, 130, "Dein Hund, sein Name", F("Bold", 58), WHITE) + 10
centered(d, y, "Din hund, dens navn", F("Medium", 40), ACC)
crop = side.crop((650, 305, 1030, 495)).resize((1000, 500), Image.LANCZOS)
crop = ImageEnhance.Contrast(crop.filter(ImageFilter.UnsharpMask(2, 90, 2))).enhance(1.05)
m = Image.new("L", crop.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, 999, 499), 34, fill=255)
fy = 320
d.rounded_rectangle((36, fy - 4, W - 36, fy + 504), 38, outline=ACC, width=4)
c.paste(crop, (40, fy), m)
y = centered(d, 865, "Dein Wunschname, direkt eingestickt", F("SemiBold", 32), WHITE) + 8
y = centered(d, y, "Dit ønskenavn, broderet direkte på", F("Medium", 28), ACC) + 18
centered(d, y, "Hergestellt in Vilsbæk · Lavet i Vilsbæk", F("Medium", 22), SOFT)
put_logo(c, x=32, y=32, h=56); footer(d); c.save(f"{OUT}/3_Oskar_Stick.jpg", quality=93)

# 4 Seitenansicht + Kontakt
c = Image.new("RGB", (W, H), BG)
c.paste(cover(side, W, 780, cx=0.57), (0, 0)); fade(c, 600, 180)
d = ImageDraw.Draw(c)
y = centered(d, 760, "Warm durch den Herbst", F("Bold", 54), WHITE) + 8
y = centered(d, y, "Varm gennem efteråret", F("Medium", 38), ACC) + 16
y = centered(d, y, "Auch für deinen Hund? · Også til din hund?", F("Medium", 26), WHITE) + 18
pill(d, y, "hej@wunsch-fabrik.dk")
put_logo(c); footer(d); c.save(f"{OUT}/4_Oskar_Herbst.jpg", quality=93)

names = ["1_Oskar_Titel", "2_Oskar_sitzend", "3_Oskar_Stick", "4_Oskar_Herbst"]
pv = Image.new("RGB", (2180, 540), "white")
for k, n in enumerate(names): pv.paste(Image.open(f"{OUT}/{n}.jpg").resize((540, 540)), (k * 547, 0))
pv.save(f"{SP}/square_preview.jpg", quality=88)
print("ok")
