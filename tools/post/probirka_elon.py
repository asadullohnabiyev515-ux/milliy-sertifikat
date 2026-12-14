#!/usr/bin/env python3
"""Probirkalar o'yini yangilangani haqida e'lon (qiyinlashgan, hamma 1-leveldan boshlaydi).

/elon/qosh orqali joylanadi (kunlik_elon.py bilan bir xil usul), bot orqali Telegram bildirishnomasi ham boradi.

Ishlatish:
    python3 tools/post/probirka_elon.py                       # faqat matnni ko'rsatadi, hech narsa yubormaydi
    python3 tools/post/probirka_elon.py --sinov 5145005581    # faqat shu Telegram ID'ga yuboradi, saqlanmaydi
    python3 tools/post/probirka_elon.py --yubor               # haqiqiy e'lon — HAMMA foydalanuvchiga boradi

DIQQAT: server hozircha auditoriyani ajratmaydi. Faqat o'yinchilarga yuborish uchun serverda
o'yinchilar ro'yxati (/sort/natija bazasi) bo'yicha alohida endpoint kerak — bu skriptda yo'q.

Kerak: BOT_TOKEN, pip install httpx
Ixtiyoriy: API (standart https://milliy-imtihon.onrender.com)
"""
import argparse
import datetime as dt
import hashlib
import os
import sys

import httpx

API = os.environ.get("API", "https://milliy-imtihon.onrender.com").rstrip("/")

SARLAVHA = "🧪 Probirkalar yangilandi!"
MATN = ("O'yin qiyinlashtirildi: endi har bir darajada faqat 1 ta bo'sh probirka bor, "
        "12-darajadan boshlab esa probirkalarning ichi yashirin (?).\n\n"
        "Hamma 1-leveldan qaytadan boshlaydi. O'yinga qayting, levelingizni oshiring "
        "va reytingdagi o'rningizni qaytaring! 🏆")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    p.add_argument("--yubor", action="store_true", help="haqiqiy e'lon joylash (hamma ko'radi)")
    p.add_argument("--sinov", type=int, metavar="TG_ID", help="faqat shu ID'ga yuboradi, e'lon saqlanmaydi")
    a = p.parse_args()

    print(f"{SARLAVHA}\n{MATN}")
    if not (a.yubor or a.sinov):
        print("\n(Faqat ko'rish. Joylash uchun --sinov <ID> yoki --yubor)")
        return

    token = os.environ.get("BOT_TOKEN")
    if not token:
        sys.exit("BOT_TOKEN o'rnatilmagan")
    sarlavha_kalit = {"x-bot-kalit": hashlib.sha256(("bot-ichki:" + token).encode()).hexdigest()}

    if a.yubor:  # takror joylashdan saqlanish: bugun shu sarlavha bilan e'lon bormi
        bugun = dt.datetime.now(dt.timezone(dt.timedelta(hours=5))).date().isoformat()
        r = httpx.get(f"{API}/elon/royxat", timeout=60)
        r.raise_for_status()
        for e in r.json().get("elonlar", []):
            if e.get("sarlavha") == SARLAVHA and str(e.get("vaqt", "")).startswith(bugun):
                print("Bugun e'lon allaqachon joylangan — o'tkazib yuborildi")
                return

    # Rasm yo'q (kunlik_elon.py rasm yuboradi) — serverda rasm majburiyligi tekshirilmagan.
    data = {"sarlavha": SARLAVHA, "matn": MATN, "ustoz_id": a.sinov or 0}
    if a.sinov:
        data["sinov"] = True
    r = httpx.post(f"{API}/elon/qosh", json=data, headers=sarlavha_kalit, timeout=180)
    print(r.status_code, r.text[:300])
    r.raise_for_status()


if __name__ == "__main__":
    main()
