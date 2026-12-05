#!/usr/bin/env python3
"""Mini app "E'lonlar" bo'limiga kunlik post joylaydi: natijagacha necha kun qolgani + motivatsion gap.

/elon/qosh orqali joylanadi, shuning uchun bot orqali hamma foydalanuvchiga Telegram bildirishnomasi ham boradi
(alohida Telegram timer'i bilan birga ishlatmang — takror xabar bo'ladi).

Ishlatish:
    python3 tools/post/kunlik_elon.py                       # ko'rsatadi, hech narsa yubormaydi
    python3 tools/post/kunlik_elon.py --sinov 5145005581    # faqat shu Telegram ID'ga yuboradi, saqlanmaydi
    python3 tools/post/kunlik_elon.py --yubor               # haqiqiy e'lon (hamma ko'radi)

Kerak: BOT_TOKEN (X-Bot-Kalit shundan hosil bo'ladi), pip install pillow httpx
Ixtiyoriy: API (standart https://milliy-imtihon.onrender.com)
"""
import argparse
import base64
import datetime as dt
import hashlib
import os
import sys

import httpx

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kunlik_post as kp  # noqa: E402

API = os.environ.get("API", "https://milliy-imtihon.onrender.com").rstrip("/")


def tayyorla(sana, png):
    sar, mat = kp.chiz(sana, png)
    qoldi = (kp.natija_sanasi() - sana).days
    nat = kp.natija_sanasi()
    if qoldi > 0:
        sarlavha = f"⏳ Natijaga {qoldi} kun qoldi"
        kirish = (f"22-noyabrda o'tgan Milliy sertifikat natijalari 21 ish kunida, "
                  f"{nat.day}-{kp.OYLAR[nat.month - 1]} atrofida e'lon qilinadi.\n\n")
    else:
        sarlavha = "🎉 Natijalar e'lon qilinish kuni!"
        kirish = ""
    matn = kirish + "💬 " + (mat.replace("\n", " ") if not sar else f"{sar}. {mat}")
    return sarlavha, matn


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    p.add_argument("--sana", help="YYYY-MM-DD (standart: bugun, Toshkent)")
    p.add_argument("--yubor", action="store_true", help="haqiqiy e'lon joylash (hamma ko'radi)")
    p.add_argument("--sinov", type=int, metavar="TG_ID", help="faqat shu ID'ga yuboradi, e'lon saqlanmaydi")
    p.add_argument("--chiqish", default="/tmp/edutest-elon")
    a = p.parse_args()

    bugun = dt.datetime.now(dt.timezone(dt.timedelta(hours=5))).date()
    sana = dt.date.fromisoformat(a.sana) if a.sana else bugun
    if sana > kp.natija_sanasi():
        sys.exit("Natija sanasi o'tgan — joylanmadi")
    os.makedirs(a.chiqish, exist_ok=True)
    png = os.path.join(a.chiqish, f"{sana.isoformat()}.png")
    sarlavha, matn = tayyorla(sana, png)
    print(f"[{sana}] {sarlavha}\n{matn}\nrasm: {png}")
    if not (a.yubor or a.sinov):
        print("\n(Faqat ko'rish. Joylash uchun --sinov <ID> yoki --yubor)")
        return

    token = os.environ.get("BOT_TOKEN")
    if not token:
        sys.exit("BOT_TOKEN o'rnatilmagan")
    sarlavha_kalit = {"x-bot-kalit": hashlib.sha256(("bot-ichki:" + token).encode()).hexdigest()}

    if a.yubor:  # takror joylashdan saqlanish: shu sarlavha bugungi e'lonlar ichida bormi
        r = httpx.get(f"{API}/elon/royxat", timeout=60)
        r.raise_for_status()
        for e in r.json().get("elonlar", []):
            if e.get("sarlavha") == sarlavha and str(e.get("vaqt", "")).startswith(sana.isoformat()):
                print("Bu kun uchun e'lon allaqachon joylangan — o'tkazib yuborildi")
                return

    with open(png, "rb") as f:
        rasm = "data:image/png;base64," + base64.b64encode(f.read()).decode()
    data = {"sarlavha": sarlavha, "matn": matn, "rasm": rasm, "ustoz_id": a.sinov or 0}
    if a.sinov:
        data["sinov"] = True
    r = httpx.post(f"{API}/elon/qosh", json=data, headers=sarlavha_kalit, timeout=180)
    print(r.status_code, r.text[:300])
    r.raise_for_status()


if __name__ == "__main__":
    main()
