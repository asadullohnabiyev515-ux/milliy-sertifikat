#!/usr/bin/env python3
"""Kurslar kontentini qurish: ../milliy-imtihon/kurslar/manba/** → assets/kurslar/**
(ochiq: nazariya va savollar, javobsiz) + ../milliy-imtihon/kurslar/javoblar/** (yopiq)

  python3 tools/kurslar/qurish.py

- assets/kurslar/kurslar.json         — bo'limlar va mavzular katalogi
- assets/kurslar/<bolim>/<mavzu>.json — bosqichlar (nazariya bloklari, mashq savollari)
- assets/kurslar/<bolim>/<mavzu>-<n>.pdf — har bir nazariy bosqichning PDF varianti
- ../milliy-imtihon/kurslar/katalog.json — server uchun mavzular tartibi (eslatma va hisobotlar)

Manbada to'g'ri javob har doim birinchi variant ("tf" bilan boshlanganlari —
to'g'ri/noto'g'ri tasdiqlar); bu yerda variantlar savol matniga
bog'liq barqaror tartibda aralashtiriladi (har qurishda bir xil natija).
"""
import hashlib, importlib.util, json, os, random, sys

ILDIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# Savol manbalari va to'g'ri javoblar YOPIQ backend reposida (milliy-imtihon) turadi —
# bu repo ochiq (GitHub Pages), shuning uchun bu yerga javoblar yozilmaydi.
BACKEND = os.environ.get("KURS_BACKEND", os.path.join(os.path.dirname(ILDIZ), "milliy-imtihon"))
MANBA = os.path.join(BACKEND, "kurslar", "manba")
JAVOBLAR = os.path.join(BACKEND, "kurslar", "javoblar")
CHIQISH = os.path.join(ILDIZ, "assets", "kurslar")
HARFLAR = "ABCD"

# Bo'limlar va mavzular tartibi. "fayl" yo'q mavzu ilovada "Tez orada" bo'lib turadi.
KATALOG = [
    {"id": "organik", "nom": "Organik kimyo", "tavsif": "Uglevodorodlar va ularning hosilalari", "mavzular": [
        # "required_referrals": PDF qo'llanma/mavzuni ochish uchun taklif qilinishi kerak bo'lgan do'stlar soni (0 — bepul)
        # "otilgan": darsda o'tib bo'lingan — ochiq turadi (bosqichlari ham), keyingi mavzu uchun shart emas
        {"id": "alkanlar", "required_referrals": 0, "nom": "Alkanlar", "fayl": "organik/alkanlar", "otilgan": True},
        {"id": "sikloalkanlar", "required_referrals": 1, "nom": "Sikloalkanlar"},
        {"id": "alkenlar", "required_referrals": 1, "nom": "Alkenlar"},
        {"id": "alkadiyenlar", "required_referrals": 0, "nom": "Alkadiyenlar va kauchuklar", "fayl": "organik/alkadiyenlar"},
        {"id": "alkinlar", "required_referrals": 1, "nom": "Alkinlar", "fayl": "organik/alkinlar"},
        {"id": "arenlar", "required_referrals": 1, "nom": "Arenlar", "fayl": "organik/arenlar"},
        {"id": "spirtlar", "required_referrals": 2, "nom": "Spirtlar", "fayl": "organik/spirtlar"},
        {"id": "fenollar", "required_referrals": 2, "nom": "Fenollar", "fayl": "organik/fenollar"},
        {"id": "aldegidlar", "required_referrals": 3, "nom": "Aldegidlar va ketonlar", "fayl": "organik/aldegidlar"},
        {"id": "kislotalar", "required_referrals": 3, "nom": "Karbon kislotalar", "fayl": "organik/kislotalar"},
        {"id": "efirlar", "required_referrals": 2, "nom": "Murakkab efirlar va yog'lar"},
        {"id": "uglevodlar", "required_referrals": 3, "nom": "Uglevodlar"},
        {"id": "aminlar", "required_referrals": 3, "nom": "Aminlar"},
        {"id": "oqsillar", "required_referrals": 3, "nom": "Aminokislotalar va oqsillar"},
    ]},
    {"id": "anorganik", "nom": "Anorganik kimyo", "tavsif": "Elementlar va ularning birikmalari", "mavzular": [
        {"id": "vodorod", "nom": "Vodorod va kislorod"},
        {"id": "galogenlar", "nom": "Galogenlar"},
        {"id": "oltingugurt", "nom": "Oltingugurt va uning birikmalari"},
        {"id": "azot", "nom": "Azot va fosfor"},
        {"id": "uglerod", "nom": "Uglerod va kremniy"},
        {"id": "ishqoriy", "nom": "Ishqoriy metallar"},
        {"id": "ishqoriyer", "nom": "Ishqoriy-yer metallar"},
        {"id": "alyuminiy", "nom": "Alyuminiy"},
        {"id": "temir", "nom": "Temir va uning birikmalari"},
        {"id": "dmetallar", "nom": "Mis, rux va boshqa d-metallar"},
    ]},
    {"id": "umumiy", "nom": "Umumiy kimyo", "tavsif": "Asosiy qonunlar, tuzilish va jarayonlar", "mavzular": [
        {"id": "tushunchalar", "nom": "Asosiy tushunchalar va qonunlar"},
        {"id": "atom", "nom": "Atom tuzilishi"},
        {"id": "davriy", "nom": "Davriy qonun va davriy sistema"},
        {"id": "boglanish", "nom": "Kimyoviy bog'lanish"},
        {"id": "gazlar", "nom": "Modda miqdori va gaz qonunlari"},
        {"id": "eritmalar", "nom": "Eritmalar va konsentratsiya"},
        {"id": "tezlik", "nom": "Reaksiya tezligi va kimyoviy muvozanat"},
        {"id": "dissotsiatsiya", "nom": "Elektrolitik dissotsiatsiya"},
        {"id": "oqr", "nom": "Oksidlanish-qaytarilish reaksiyalari"},
        {"id": "elektroliz", "nom": "Elektroliz"},
        {"id": "sinflar", "nom": "Anorganik moddalar sinflari"},
    ]},
]


def manba_yukla(yol):
    spec = importlib.util.spec_from_file_location("m", os.path.join(MANBA, yol + ".py"))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def javob_orinlari(bosqich_nom, n):
    """To'g'ri javob o'rinlari A/B/C/D bo'yicha teng taqsimlanadi (barqaror tartibda)."""
    orin = [i % 4 for i in range(n)]
    random.Random(hashlib.md5(bosqich_nom.encode()).hexdigest()).shuffle(orin)
    return orin


def tf_qur(i, tasdiq, togrimi, izoh):
    """To'g'ri/noto'g'ri savol: manbada ("tf", "tasdiq", True|False, "izoh")."""
    assert isinstance(togrimi, bool), tasdiq
    return {"id": i + 1, "tur": "tf", "savol": "To'g'ri yoki noto'g'ri? " + tasdiq,
            "variantlar": {"A": "To'g'ri", "B": "Noto'g'ri"}, "javob": "A" if togrimi else "B", "izoh": izoh}


def savol_qur(i, savol, variantlar, izoh, qosh=None, orin=0):
    assert len(variantlar) == 4 and len(set(variantlar)) == 4, savol
    xatolar = list(variantlar[1:])
    random.Random(hashlib.md5(savol.encode()).hexdigest()).shuffle(xatolar)
    tartib = xatolar[:orin] + [variantlar[0]] + xatolar[orin:]
    sv = {"id": i + 1, "savol": savol, "variantlar": dict(zip(HARFLAR, tartib)),
          "javob": HARFLAR[tartib.index(variantlar[0])], "izoh": izoh}
    if qosh and qosh.get("rasm"):
        assert os.path.exists(os.path.join(CHIQISH, qosh["rasm"])), qosh["rasm"]
        sv["rasm"] = qosh["rasm"]
    return sv


def pdf_kesib_ol(manba, yol):
    """Ustoz bergan tayyor PDF'dan sahifalar oralig'ini olib, bosqich PDF'i qiladi.
    manba = ("<manba/ ga nisbatan fayl>", birinchi_sahifa, oxirgi_sahifa)  (1 dan sanaladi)"""
    from pypdf import PdfReader, PdfWriter
    fayl, bosh, oxir = manba
    r, w = PdfReader(os.path.join(MANBA, fayl)), PdfWriter()
    for n in range(bosh - 1, oxir):
        w.add_page(r.pages[n])
    with open(yol, "wb") as fh:
        w.write(fh)


def pdf_yoz(yol, mavzu_nom, bosqich_nom, bloklar):
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.lib.units import mm
    from reportlab.lib import colors
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
    from xml.sax.saxutils import escape
    f = "/usr/share/fonts/truetype/dejavu/"
    for nom, fayl in [("DV", "DejaVuSans.ttf"), ("DVB", "DejaVuSans-Bold.ttf"), ("DVM", "DejaVuSansMono.ttf")]:
        if nom not in pdfmetrics.getRegisteredFontNames():
            pdfmetrics.registerFont(TTFont(nom, f + fayl))
    yashil = colors.HexColor("#2f8a73")
    s_sar = ParagraphStyle("sar", fontName="DVB", fontSize=18, leading=23, textColor=colors.HexColor("#10201c"), spaceAfter=2)
    s_ost = ParagraphStyle("ost", fontName="DV", fontSize=10, leading=14, textColor=yashil, spaceAfter=10)
    s_h = ParagraphStyle("h", fontName="DVB", fontSize=13, leading=17, textColor=yashil, spaceBefore=10, spaceAfter=4)
    s_p = ParagraphStyle("p", fontName="DV", fontSize=10.5, leading=15, spaceAfter=5)
    s_li = ParagraphStyle("li", parent=s_p, leftIndent=12, bulletIndent=2, spaceAfter=2)
    s_f = ParagraphStyle("f", fontName="DVM", fontSize=9.5, leading=13.5)
    hikoya = [Paragraph(escape(mavzu_nom), s_sar), Paragraph(escape(bosqich_nom) + " · EduTest kimyo kursi", s_ost)]
    for tur, qiymat in bloklar:
        if tur == "h":
            hikoya.append(Paragraph(escape(qiymat), s_h))
        elif tur == "p":
            hikoya.append(Paragraph(escape(qiymat), s_p))
        elif tur == "ul":
            for q in qiymat:
                hikoya.append(Paragraph(escape(q), s_li, bulletText="•"))
            hikoya.append(Spacer(1, 4))
        elif tur == "f":
            t = Table([[Paragraph(escape(q).replace(" ", "&nbsp;"), s_f)] for q in qiymat], colWidths=[170 * mm])
            t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#eef6f3")),
                                   ("LEFTPADDING", (0, 0), (-1, -1), 8), ("TOPPADDING", (0, 0), (-1, -1), 2),
                                   ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]))
            hikoya += [t, Spacer(1, 6)]
        elif tur == "rasmlar":
            from reportlab.platypus import Image
            katak = []
            for rasm, izoh in qiymat:
                im = Image(os.path.join(CHIQISH, rasm)); k = 70 * mm / im.drawWidth
                im.drawWidth *= k; im.drawHeight *= k
                katak.append([im, Paragraph(escape(izoh), s_p)])
            qatorlar = [sum(katak[i:i + 2], []) for i in range(0, len(katak), 2)]
            hikoya += [Table(qatorlar), Spacer(1, 6)]
        elif tur == "t":
            t = Table([[Paragraph(escape(c), s_p) for c in r] for r in qiymat])
            t.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#c9d6d2")),
                                   ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#e3f1ec"))]))
            hikoya += [t, Spacer(1, 6)]
        else:
            raise ValueError(tur)
    SimpleDocTemplate(yol, pagesize=A4, leftMargin=20 * mm, rightMargin=20 * mm, topMargin=18 * mm, bottomMargin=18 * mm,
                      title=f"{mavzu_nom} — {bosqich_nom}", author="EduTest").build(hikoya)


def main():
    katalog = []
    server_katalog = []  # backend uchun: mavzular tartibi va bosqich nomlari (eslatma/hisobotlar uchun)
    for b in KATALOG:
        bolim = {k: b[k] for k in ("id", "nom", "tavsif")}
        bolim["mavzular"] = []
        sk = {"id": b["id"], "mavzular": []}
        for m in b["mavzular"]:
            yozuv = {"id": m["id"], "nom": m["nom"]}
            if m.get("otilgan"):
                yozuv["otilgan"] = True
            if "required_referrals" in m:
                yozuv["required_referrals"] = m["required_referrals"]
            if "fayl" in m:
                src = manba_yukla(m["fayl"])
                bosqichlar = []
                kalit = {}  # yopiq: {bosqich_indeksi: {"coin", "savollar": {id: {"javob", "izoh"}}}}
                for n, bq in enumerate(src.BOSQICHLAR, 1):
                    if bq["tur"] == "nazariy":
                        pdf = f"{m['fayl']}-{n}.pdf"
                        os.makedirs(os.path.dirname(os.path.join(CHIQISH, pdf)), exist_ok=True)
                        if bq.get("pdf_manba"):
                            pdf_kesib_ol(bq["pdf_manba"], os.path.join(CHIQISH, pdf))
                        else:
                            pdf_yoz(os.path.join(CHIQISH, pdf), src.NOM, bq["nom"], bq["bloklar"])
                        bosqichlar.append({"tur": "nazariy", "nom": bq["nom"], "pdf": pdf,
                                           "bloklar": [[t, q] for t, q in bq["bloklar"]]})
                    else:
                        tanlov = [q for q in bq["savollar"] if q[0] != "tf"]
                        orin = iter(javob_orinlari(m["fayl"] + bq["nom"], len(tanlov)))
                        sv = [tf_qur(i, *q[1:]) if q[0] == "tf" else savol_qur(i, *q, orin=next(orin))
                              for i, q in enumerate(bq["savollar"])]
                        assert len(sv) >= 20, f"{m['fayl']}: {bq['nom']} — kamida 20 ta savol kerak"
                        kalit[str(n - 1)] = {"coin": bq["coin"],
                                             "savollar": {str(q["id"]): {"javob": q["javob"], "izoh": q["izoh"]} for q in sv}}
                        ochiq = [{k: v for k, v in q.items() if k not in ("javob", "izoh")} for q in sv]
                        bosqichlar.append({"tur": "mashq", "nom": bq["nom"], "coin": bq["coin"], "savollar": ochiq})
                with open(os.path.join(CHIQISH, m["fayl"] + ".json"), "w", encoding="utf-8") as fh:
                    json.dump({"id": m["id"], "nom": src.NOM, "tavsif": src.TAVSIF, "bosqichlar": bosqichlar},
                              fh, ensure_ascii=False, separators=(",", ":"))
                kyol = os.path.join(JAVOBLAR, m["fayl"] + ".json")
                os.makedirs(os.path.dirname(kyol), exist_ok=True)
                with open(kyol, "w", encoding="utf-8") as fh:
                    json.dump({"bosqichlar": kalit}, fh, ensure_ascii=False, indent=1)
                yozuv["fayl"] = m["fayl"] + ".json"
                yozuv["savollar"] = sum(len(x.get("savollar", [])) for x in bosqichlar)
                print(f"  {m['fayl']}: {len(bosqichlar)} bosqich, {yozuv['savollar']} savol")
                sk["mavzular"].append({"fayl": m["fayl"], "nom": m["nom"], "otilgan": bool(m.get("otilgan")),
                                       "required_referrals": m.get("required_referrals", 0),
                                       "bosqichlar": [{"tur": x["tur"], "nom": x["nom"]} for x in bosqichlar]})
            bolim["mavzular"].append(yozuv)
        katalog.append(bolim)
        server_katalog.append(sk)
    with open(os.path.join(CHIQISH, "kurslar.json"), "w", encoding="utf-8") as fh:
        json.dump({"bolimlar": katalog}, fh, ensure_ascii=False, indent=1)
    with open(os.path.join(BACKEND, "kurslar", "katalog.json"), "w", encoding="utf-8") as fh:
        json.dump({"bolimlar": server_katalog}, fh, ensure_ascii=False, indent=1)
    print("tayyor:", CHIQISH)


if __name__ == "__main__":
    sys.exit(main())
