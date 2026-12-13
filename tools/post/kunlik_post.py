#!/usr/bin/env python3
"""EduTest: har kunlik rasmli e'lon posti (motivatsiya / imtihon maslahati).

Ishlatish:
    python3 tools/post/kunlik_post.py                 # bugungi post
    python3 tools/post/kunlik_post.py --sana 2026-12-01
    python3 tools/post/kunlik_post.py --hammasi 30    # keyingi 30 kunlik postlar
    python3 tools/post/kunlik_post.py --mode morning|evening   # kanal voronkasi (tools/post/voronka.py)

Natija: tools/post/chiqish/<sana>.png (1080x1350) va <sana>.txt (izoh matni).
Kerak: pip install pillow
"""
import argparse
import datetime as dt
import os
import sys

from PIL import Image, ImageDraw, ImageFont

W, H = 1080, 1350
BU = os.path.dirname(os.path.abspath(__file__))
FONT_PAPKALAR = [
    "/usr/share/fonts/opentype/inter",
    "/usr/share/fonts/truetype/dejavu",
    "/System/Library/Fonts/Supplemental",  # macOS (mahalliy sinov uchun)
    os.path.join(BU, "shrift"),
]
HAFTA = ["Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba", "Yakshanba"]
OYLAR = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust",
         "sentabr", "oktabr", "noyabr", "dekabr"]

# Milliy sertifikat imtihoni 22-noyabrda o'tgan; natija 21 ish kunida e'lon qilinadi.
IMTIHON = dt.date(2026, 11, 22)
ISH_KUNLARI = 21
BAYRAMLAR = {dt.date(2026, 12, 8)}  # Konstitutsiya kuni (dam olish kuni)


def natija_sanasi():
    s, n = IMTIHON, 0
    while n < ISH_KUNLARI:
        s += dt.timedelta(days=1)
        if s.weekday() < 5 and s not in BAYRAMLAR:
            n += 1
    return s


# Tasdiqlangan kunlik matnlar (sarlavhasiz). Sana bo'yicha; bo'lmasa MASLAHATLAR ishlatiladi.
MATNLAR = {
    dt.date(2026, 11, 29): "Imtihon tugadi, eng qiyin qismi ortda qoldi. Endi kutish boshlandi, u ham o'zicha imtihon.",
}

# Natijagacha qolgan kun soni -> (aforizm, muallif). Manba: Aforizmlar.pdf (Kimyo kitobi).
MOTIVLAR = {
    22: ("Ilm bu – yo'lchi yulduz. Uning ortidan ergashganlar hech qachon adashmaydi.", "Abu Nasr Farobiy"),
    21: ("Sening eplay olmasligingni aytayotganlar o'z imkoniyat chegaralaridan kelib chiqyaptilar, senikidan emas!", "Ayman Yog'iy"),
    20: ("Haqiqiy boylik ilmdir, chunki uni hech kim o'g'irlolmaydi.", "Aristotel"),
    19: ("Har safar yiqilish hayotda uchrab turadigan holat, muhimi turib ketishda.", "Nelson Mandela"),
    18: ("Dunyoda ilmdir ganji bebaho, Kimki bilim egasi o'sha podsho.", "Alisher Navoiy"),
    17: ("Kim o'qimasa, hayot unga o'qituvchilik qiladi. Lekin u darslar juda og'ir bo'ladi.", "Mark Tven"),
    16: ("Kurashmasang yutqazasan, balki yo'qotasan, balki yutasan. Ammo taslim bo'lsang, allaqachon yo'qotgan bo'lasan!", "«Chuqur»dan"),
    15: ("Bugun o'rganmagan odam, ertaga pushaymon bo'ladi.", "Viktor Gyugo"),
    14: ("Biror narsani bilmayman deyish, uni o'rganishning boshlanishidir.", "Suqrot"),
    13: ("Ilm o'rganish, dunyoni o'zgartirish uchun o'zingizni o'zgartirishdir.", "Mahatma Gandi"),
    12: ("Fan chegaralar bilan emas, faqat bizning tasavvurimiz bilan cheklanadi.", "Isaak Nyuton"),
    11: ("Yengilsang emas, voz kechsang yutqazasan!", "«Chuqur»dan"),
    10: ("Ko'p yaxshi so'zlar aytishingiz mumkin, lekin qilgan ishingiz kimligingizni ko'rsatadi.", "Hasan Basriy"),
    9: ("Umid dunyodan ustun!", "«Chuqur»dan"),
    8: ("Ishlagan temir zanglamaydi!", "Zang bosgan abituriyent"),
    7: ("Yaxshi savol berish ham ilmning yarmini egallashdir.", "Tomas Fuller"),
    6: ("Dunyo asli bir kundir, o'sha bir kun bugundir!", "Bitta katta odam"),
    5: ("Biz hali yengilmadik!", "Ikki olgan, lekin ruhi tushmagan abituriyent"),
    4: ("Eng yaxshisi hali oldinda...", "«Hayot ko'prigi»dan"),
    3: ("Suv kabi bo'l!", "Bryus Li"),
    2: ("Arslon ketsa, qoplon keladi...", "Aslan Akbey"),
    1: ("Umidlar yashatadi!", "«Chuqur»dan"),
    0: ("Har bir inson o'z kelajagining arxitektoridir.", "Salynust"),
}

# Har kun boshqa fon: (yuqori rang, pastki rang) — hammasi oq matn o'qiladigan to'q ranglar
PALITRALAR = [
    ((30, 58, 138), (29, 78, 216)),    # ko'k
    ((6, 78, 59), (16, 140, 100)),     # zumrad
    ((88, 28, 135), (147, 51, 234)),   # binafsha
    ((154, 52, 18), (234, 88, 12)),    # to'q sariq
    ((15, 23, 42), (51, 65, 85)),      # grafit
    ((131, 24, 67), (219, 39, 119)),   # pushti
    ((19, 78, 94), (14, 165, 190)),    # moviy
    ((127, 29, 29), (220, 38, 38)),    # qizil
]

# (sarlavha, matn) — kun tartibi bilan aylanadi (kun raqami % uzunlik)
MASLAHATLAR = [
    ("Kichik qadam", "Kuniga 20 ta test yechish — oyiga 600 ta. Muntazamlik katta natija beradi."),
    ("Xatolar ustida ishla", "Noto'g'ri javobni yozib bor. Xato — eng yaxshi o'qituvchi."),
    ("Vaqtni boshqar", "Testni soat bilan yech. Imtihonda tezlik ham bilim kabi muhim."),
    ("Avval osonini", "Qiyin savolda tiqilib qolma. Osonlarini yech, keyin qaytib kel."),
    ("Uyqu — bilim", "Imtihon oldidan 7-8 soat uxla. Charchagan miya xato qiladi."),
    ("Bugun boshla", "\"Ertaga boshlayman\" — eng qimmat so'z. Bugun 1 ta mavzu tugat."),
    ("Qayta takrorla", "O'rgangan mavzuni 1, 3 va 7 kundan keyin takrorla — xotirada mustahkam qoladi."),
    ("Formulani yoz", "O'qima — yozib chiq. Qo'lda yozilgan formula esda uzoq qoladi."),
    ("Maqsading aniq bo'lsin", "Necha ball kerak? Raqamni yozib, ko'rinadigan joyga qo'y."),
    ("Telefonni chetga", "25 daqiqa diqqat, 5 daqiqa dam. Pomodoro usuli sinab ko'r."),
    ("O'zingni solishtirma", "Kecha o'zingdan yaxshi bo'lish — yagona to'g'ri musobaqa."),
    ("Savolni oxirigacha o'qi", "Ko'p xato shoshilishdan chiqadi. \"EMAS\", \"FAQAT\" so'zlariga e'tibor ber."),
    ("Suv ich", "Miya ishlashi uchun suv kerak. O'qish stolida doim bir stakan suv bo'lsin."),
    ("Boshqalarga tushuntir", "Mavzuni do'stingga tushuntira olsang — o'zlashtirgan bo'lasan."),
    ("Zaif mavzuni top", "Test natijasida eng ko'p xato qilgan mavzuni belgilab, o'sha bilan boshla."),
    ("Charchasang — dam ol", "Dam olish — bekorchilik emas. Yuguring, sayr qiling, qaytib o'qing."),
    ("Rejang bo'lsin", "Ertalab kun rejasini yoz: 3 ta asosiy vazifa. Kechqurun belgilab chiq."),
    ("Savol berishdan uyalma", "Tushunmagan joyingni so'ra. Bir savol — bir haftalik vaqt tejaydi."),
    ("Sinov imtihoni", "Haftada bir marta to'liq variantni imtihon sharoitida yech."),
    ("Ishon", "Sen o'ylagandan ko'ra kuchliroqsan. Davom et — natija albatta keladi."),
    ("Ertalab o'qi", "Eng qiyin mavzuni ertalab o'qi — miya eng tetik vaqtda."),
    ("Ko'p emas, sifatli", "10 soat shunchaki o'tirgandan ko'ra 3 soat chuqur ishlash yaxshi."),
    ("Yozma ishga tayyorlan", "Masala yechimini bosqichma-bosqich yoz — har bosqichga ball beriladi."),
    ("Sabr", "Natija bir kunda kelmaydi. Ammo har bir kun hisobga olinadi."),
    ("Javobni tekshir", "Vaqt qolsa, belgilagan javoblaringni bir bor qayta ko'rib chiq."),
    ("Rejimni saqla", "Har kuni bir vaqtda o'qi. Odat — iroda zaiflashganda ham ishlaydi."),
    ("Keraksizdan qoch", "Ijtimoiy tarmoq vaqti rejalashtirilmasa, soatlarni yutib yuboradi."),
    ("Jadvalni yodlama, tushun", "Mantiqni anglagan odam formulani unutmaydi."),
    ("Bugungi g'alaba", "Bugun nimani o'rgandingiz? Bitta narsa bo'lsa ham — bu g'alaba."),
    ("Birga o'qish", "Maqsadi o'xshash do'st bilan savol-javob qilib turing."),
    ("Imtihon kuni", "Hujjat, ruchka, suv — kechasi tayyorlab qo'y. Xotirjam bo'l."),
]


def shrift(nom, olcham):
    nomlar = {
        "qalin": ["Inter-ExtraBold.otf", "Inter-Bold.otf", "DejaVuSans-Bold.ttf", "Arial Bold.ttf"],
        "oddiy": ["Inter-Medium.otf", "Inter-Regular.otf", "DejaVuSans.ttf", "Arial.ttf"],
    }[nom]
    for papka in FONT_PAPKALAR:
        for n in nomlar:
            yol = os.path.join(papka, n)
            if os.path.exists(yol):
                return ImageFont.truetype(yol, olcham)
    return ImageFont.load_default()


def qatorlarga(draw, matn, font, maks):
    sozlar, qatorlar, joriy = matn.split(), [], ""
    for s in sozlar:
        sinov = (joriy + " " + s).strip()
        if draw.textlength(sinov, font=font) <= maks:
            joriy = sinov
        else:
            qatorlar.append(joriy)
            joriy = s
    if joriy:
        qatorlar.append(joriy)
    return qatorlar


def gradient(palitra=PALITRALAR[0]):
    img = Image.new("RGB", (W, H))
    px = img.load()
    a, b = palitra
    for y in range(H):
        t = y / (H - 1)
        c = tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
        for x in range(W):
            px[x, y] = c
    return img


def chiz(sana, yol):
    kun = sana.toordinal()
    qoldi_ = (natija_sanasi() - sana).days
    if sana in MATNLAR:
        sarlavha, matn = "", MATNLAR[sana]
    elif qoldi_ in MOTIVLAR:
        sarlavha, matn = "", "“%s”\n— %s" % MOTIVLAR[qoldi_]
    else:
        sarlavha, matn = MASLAHATLAR[kun % len(MASLAHATLAR)]
    palitra = PALITRALAR[qoldi_ % len(PALITRALAR)]
    img = gradient(palitra).convert("RGBA")

    deko = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(deko)
    d.ellipse((W - 520, -260, W + 260, 520), fill=(255, 255, 255, 22))
    d.ellipse((-300, H - 480, 420, H + 240), fill=(255, 255, 255, 18))
    img = Image.alpha_composite(img, deko)
    d = ImageDraw.Draw(img)

    PAD = 90
    # yuqori: brend + sana
    d.text((PAD, 90), "EduTest", font=shrift("qalin", 52), fill="white")
    sana_matn = f"{HAFTA[sana.weekday()]}, {sana.day}-{OYLAR[sana.month - 1]}"
    f = shrift("oddiy", 36)
    d.text((W - PAD - d.textlength(sana_matn, font=f), 102), sana_matn, font=f, fill=(199, 210, 254))

    # belgi
    d.rounded_rectangle((PAD, 300, PAD + 150, 316), radius=8, fill=(250, 204, 21))
    y = 380
    if sarlavha:
        d.text((PAD, 350), "KUNLIK MASLAHAT", font=shrift("qalin", 34), fill=(250, 204, 21))
        y = 430
        fs = shrift("qalin", 92)
        for q in qatorlarga(d, sarlavha, fs, W - 2 * PAD):
            d.text((PAD, y), q, font=fs, fill="white")
            y += 112
        y += 30
        fm, rang, qadam = shrift("oddiy", 48), (224, 231, 255), 70
    else:  # faqat matn: katta va ko'zga tashlanadigan
        fm, rang, qadam = shrift("qalin", 68), "white", 92
    asosiy, _, muallif = matn.partition("\n")
    if muallif:  # uzun aforizm bloka tegmasin: shrift sig'guncha kichrayadi
        for olcham in range(68, 40, -4):
            fm, qadam = shrift("qalin", olcham), int(olcham * 1.35)
            fa = shrift("oddiy", max(34, olcham - 22))
            qa = qatorlarga(d, asosiy, fm, W - 2 * PAD)
            qm = qatorlarga(d, muallif, fa, W - 2 * PAD)
            if y + len(qa) * qadam + 20 + len(qm) * int(fa.size * 1.4) <= H - 430 - 40:
                break
        for q in qa:
            d.text((PAD, y), q, font=fm, fill=rang)
            y += qadam
        y += 20
        for q in qm:
            d.text((PAD, y), q, font=fa, fill=(250, 204, 21))
            y += int(fa.size * 1.4)
    else:
        for q in qatorlarga(d, asosiy, fm, W - 2 * PAD):
            d.text((PAD, y), q, font=fm, fill=rang)
            y += qadam

    # past: natijagacha qolgan kun
    nat = natija_sanasi()
    qoldi = (nat - sana).days
    y0 = H - 430
    d.rounded_rectangle((PAD, y0, W - PAD, H - 70), radius=48, fill="white")
    fn = shrift("qalin", 190)
    ik = shrift("oddiy", 36)
    ink = palitra[0]
    if qoldi > 0:
        d.text((PAD + 50, y0 + 38), "MILLIY SERTIFIKAT NATIJASIGACHA", font=shrift("qalin", 34), fill=(220, 38, 38))
        d.text((PAD + 50, y0 + 70), str(qoldi), font=fn, fill=ink)
        x = PAD + 50 + d.textlength(str(qoldi), font=fn) + 30
        d.text((x, y0 + 150), "kun qoldi", font=shrift("qalin", 72), fill=ink)
        d.text((PAD + 50, y0 + 262), f"Natijalar {nat.day}-{OYLAR[nat.month - 1]} atrofida e'lon qilinadi", font=ik, fill=(71, 85, 105))
    else:
        d.text((PAD + 50, y0 + 100), "Natijalar e'lon qilinish kuni keldi!", font=shrift("qalin", 58), fill=ink)
        d.text((PAD + 50, y0 + 200), "Rasmiy manbalarni kuzatib boring", font=ik, fill=(71, 85, 105))

    img.convert("RGB").save(yol, "PNG")
    return sarlavha, matn


def izoh(sana, sarlavha, matn):
    nat = natija_sanasi()
    qoldi = (nat - sana).days
    bosh = (f"⏳ Milliy sertifikat natijasiga {qoldi} kun qoldi!\n"
            f"(22-noyabr imtihoni natijalari 21 ish kunida, {nat.day}-{OYLAR[nat.month - 1]} atrofida e'lon qilinadi)\n\n") if qoldi > 0 else ""
    return (bosh + f"💡 Kunlik maslahat — {sana.day}-{OYLAR[sana.month - 1]}\n\n"
            f"{(sarlavha + chr(10)) if sarlavha else ''}{matn}\n\n"
            "#edutest #milliysertifikat #tayyorgarlik")


def _qabul_qiluvchilar():
    """Botdan ro'yxatdan o'tganlarning Telegram ID'lari (Supabase).
    Kerak: SUPABASE_URL, SUPABASE_KEY, TG_USERS_TABLE, TG_USERS_COLUMN (Telegram ID ustuni)."""
    import httpx
    url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("SUPABASE_KEY")
    jadval = os.environ.get("TG_USERS_TABLE")
    ustun = os.environ.get("TG_USERS_COLUMN")
    if not (url and key and jadval and ustun):
        sys.exit("SUPABASE_URL, SUPABASE_KEY, TG_USERS_TABLE, TG_USERS_COLUMN o'rnatilmagan")
    ids, qadam, boshi = set(), 1000, 0
    while True:
        r = httpx.get(f"{url}/rest/v1/{jadval}", params={"select": ustun},
                      headers={"apikey": key, "Authorization": f"Bearer {key}",
                               "Range": f"{boshi}-{boshi + qadam - 1}"}, timeout=60)
        if r.status_code not in (200, 206):
            sys.exit(f"Supabase xatosi: {r.status_code} {r.text[:200]}")
        qator = r.json()
        for x in qator:
            v = x.get(ustun)
            if v not in (None, ""):
                ids.add(str(v))
        if len(qator) < qadam:
            return sorted(ids)
        boshi += qadam


def telegramga_yubor(png, matn, hammaga=False):
    """Rasmni yuboradi. hammaga=False: TG_POST_CHAT_ID (kanal/guruh/test uchun).
    hammaga=True: botdan ro'yxatdan o'tgan hamma foydalanuvchiga."""
    import time
    import httpx
    token = os.environ.get("TG_BOT_TOKEN")
    if not token:
        sys.exit("TG_BOT_TOKEN o'rnatilmagan")
    if hammaga:
        qabul = _qabul_qiluvchilar()
    else:
        chat = os.environ.get("TG_POST_CHAT_ID")
        if not chat:
            sys.exit("TG_POST_CHAT_ID o'rnatilmagan")
        qabul = [chat]
    api = f"https://api.telegram.org/bot{token}/sendPhoto"
    foto, ok, xato = None, 0, 0  # birinchi yuborishdan keyin file_id qayta ishlatiladi
    for chat in qabul:
        for urinish in range(3):
            if foto:
                r = httpx.post(api, data={"chat_id": chat, "photo": foto, "caption": matn[:1024]}, timeout=60)
            else:
                with open(png, "rb") as f:
                    r = httpx.post(api, data={"chat_id": chat, "caption": matn[:1024]},
                                   files={"photo": ("post.png", f, "image/png")}, timeout=60)
            if r.status_code == 429:  # Telegram tezlik chegarasi
                time.sleep(r.json().get("parameters", {}).get("retry_after", 5) + 1)
                continue
            break
        if r.status_code == 200:
            ok += 1
            if not foto:
                foto = r.json()["result"]["photo"][-1]["file_id"]
        else:
            xato += 1  # masalan 403: foydalanuvchi botni bloklagan
            if not hammaga:
                sys.exit(f"Telegram xatosi: {r.status_code} {r.text[:200]}")
        time.sleep(0.06)  # sekundiga ~15 ta, chegaradan past
    print(f"Telegram: yuborildi {ok}, bajarilmadi {xato}")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    p.add_argument("--sana", help="YYYY-MM-DD (standart: bugun)")
    p.add_argument("--hammasi", type=int, metavar="N", help="N kunlik postlarni ketma-ket yasash")
    p.add_argument("--telegram", action="store_true", help="Yasalgan postni Telegramga yuborish")
    p.add_argument("--hammaga", action="store_true", help="--telegram bilan: botdagi hamma foydalanuvchiga")
    p.add_argument("--chiqish", default=os.path.join(BU, "chiqish"))
    p.add_argument("--mode", choices=["morning", "evening"],
                   help="kanal voronkasi: morning = Kun savoli (08:00), evening = Top-5 reyting (20:00)")
    p.add_argument("--dry-run", action="store_true", help="--mode bilan: Telegramga yubormay, faqat ko'rsatish")
    a = p.parse_args()

    if a.mode:
        import voronka
        return voronka.bajar(a.mode, a.dry_run)

    boshi = dt.date.fromisoformat(a.sana) if a.sana else dt.date.today()
    os.makedirs(a.chiqish, exist_ok=True)
    for i in range(a.hammasi or 1):
        s = boshi + dt.timedelta(days=i)
        png = os.path.join(a.chiqish, f"{s.isoformat()}.png")
        sar, mat = chiz(s, png)
        with open(os.path.join(a.chiqish, f"{s.isoformat()}.txt"), "w", encoding="utf-8") as f:
            f.write(izoh(s, sar, mat))
        print(png)
        if a.telegram:
            if s > natija_sanasi():
                print("Natija sanasi o'tgan — yuborilmadi")
            else:
                telegramga_yubor(png, izoh(s, sar, mat), a.hammaga)


if __name__ == "__main__":
    sys.exit(main())
