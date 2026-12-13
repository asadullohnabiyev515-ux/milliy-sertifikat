#!/usr/bin/env python3
"""Telegram kanal voronkasi: ertalabki "Kun savoli" va kechki "Top-5 reyting" postlari.

Ishlatish (kunlik_post.py orqali):
    python3 tools/post/kunlik_post.py --mode morning [--dry-run]
    python3 tools/post/kunlik_post.py --mode evening [--dry-run]

Muhit o'zgaruvchilari:
    BOT_TOKEN (yoki TG_BOT_TOKEN), CHANNEL_ID, BOT_USERNAME   — majburiy (dry-run'da shart emas)
    SUPABASE_URL, SUPABASE_KEY                                — holat va reyting uchun
    Ixtiyoriy: SERT_TABLE (standart "sertifikatlar"), SENT_TABLE (standart "kun_savoli_yuborilgan"),
               SERT_COLS="telegram_id,full_name,rasch_score,grade,created_at" (ustun nomlari)
Supabase bo'lmasa (mahalliy sinov) yuborilgan savollar tools/post/holat.json'da saqlanadi.
"""
import datetime as dt
import html
import json
import os
import random
import re
import sys

import httpx

BU = os.path.dirname(os.path.abspath(__file__))
KURSLAR = os.path.join(BU, "..", "..", "assets", "kurslar", "organik")
HOLAT = os.path.join(BU, "holat.json")
TASHKENT = dt.timezone(dt.timedelta(hours=5))
MIN_ISHTIROKCHI = 3


def env(*nomlar, majburiy=False):
    for n in nomlar:
        if os.environ.get(n):
            return os.environ[n]
    if majburiy:
        sys.exit(f"{' / '.join(nomlar)} o'rnatilmagan")
    return None


# ---------- Supabase ----------
def _sb():
    url, key = env("SUPABASE_URL"), env("SUPABASE_KEY")
    if not (url and key):
        return None
    return url.rstrip("/"), {"apikey": key, "Authorization": f"Bearer {key}"}


def _sb_xato(r, nima):
    if r.status_code >= 300:
        sys.exit(f"Supabase ({nima}) xatosi: {r.status_code} {r.text[:200]}")


def yuborilganlar():
    sb = _sb()
    if sb:
        url, h = sb
        jadval = env("SENT_TABLE") or "kun_savoli_yuborilgan"
        r = httpx.get(f"{url}/rest/v1/{jadval}", params={"select": "question_id", "limit": "100000"}, headers=h, timeout=60)
        _sb_xato(r, "o'qish")
        return {x["question_id"] for x in r.json()}
    if os.path.exists(HOLAT):
        return set(json.load(open(HOLAT, encoding="utf-8")))
    return set()


def belgila(qid, sana):
    sb = _sb()
    if sb:
        url, h = sb
        jadval = env("SENT_TABLE") or "kun_savoli_yuborilgan"
        r = httpx.post(f"{url}/rest/v1/{jadval}", json={"question_id": qid, "sana": sana.isoformat()},
                       headers={**h, "Prefer": "resolution=ignore-duplicates"}, timeout=60)
        _sb_xato(r, "yozish")
        return
    s = sorted(yuborilganlar() | {qid})
    json.dump(s, open(HOLAT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


# ---------- Savollar ----------
# Hisob-kitob savollarini aniqlash: o'lchov birliklari, "necha", Mr/zichlik/massa ulushi va h.k.
HISOB = re.compile(
    r"\d\s*(g|kg|mg|l|ml|mol|kmol|%|°C|K|kJ|atm)\b|n\.?\s?sh|necha|hajm|massa|zichlik|Mr\s*=|M\s*=|"
    r"unum|ulush|mol\b|miqdor|konsentratsiya|issiqlik|\d+\s*(g|ml|l)\b|formulasi.*aniqlang|hisobla|"
    r"qancha|yonganda|reaksiyaga kirishdi", re.I)


def nazariy_mi(bosqich_nom, q):
    if re.search(r"masala|formula", bosqich_nom, re.I):
        return False
    return not HISOB.search(q["savol"]) and not re.search(r"^[\d\s.,]+(g|l|ml|mol|%)?$", " ".join(map(str, q["variantlar"].values())).split(" ")[0])


def savollar_bazasi():
    """Rasmsiz, 4 variantli NAZARIY mashq savollari (hisob-kitob savollari chiqarib tashlanadi). ID: <mavzu>-<bosqich>-<savol> (Telegram start parametriga mos)."""
    natija = {}
    for fayl in sorted(os.listdir(KURSLAR)):
        if not fayl.endswith(".json"):
            continue
        d = json.load(open(os.path.join(KURSLAR, fayl), encoding="utf-8"))
        for bi, b in enumerate(d.get("bosqichlar", [])):
            for q in b.get("savollar", []):
                if q.get("rasm") or len(q.get("variantlar", {})) < 4 or not nazariy_mi(b["nom"], q):
                    continue
                natija[f"{d['id']}-{bi}-{q['id']}"] = (d["nom"], q)
    return natija


def tanla(baza, ishlatilgan, sana):
    bosh = sorted(set(baza) - ishlatilgan)
    if not bosh:  # hammasi ishlatilgan — aylanish qaytadan
        bosh = sorted(baza)
    return random.Random(sana.toordinal()).choice(bosh)


def savol_matni(sana, mavzu, q):
    e = html.escape
    qatorlar = [f"🧠 <b>KUN SAVOLI</b> · {sana.day:02d}.{sana.month:02d}.{sana.year}",
                f"📚 <i>{e(mavzu)}</i>", "", f"<b>{e(q['savol'])}</b>", ""]
    qatorlar += [f"<b>{h})</b> {e(str(v))}" for h, v in sorted(q["variantlar"].items())]
    qatorlar += ["", "🤔 Javobingiz qaysi? Pastdagi tugma orqali tekshiring 👇"]
    return "\n".join(qatorlar)


# ---------- Telegram ----------
def yubor(matn, tugma_matn, tugma_url, dry):
    if dry:
        print(matn, f"\n[{tugma_matn}] -> {tugma_url}", sep="\n")
        return
    token = env("BOT_TOKEN", "TG_BOT_TOKEN", majburiy=True)
    r = httpx.post(f"https://api.telegram.org/bot{token}/sendMessage", timeout=60, json={
        "chat_id": env("CHANNEL_ID", majburiy=True), "text": matn, "parse_mode": "HTML",
        "disable_web_page_preview": True,
        "reply_markup": {"inline_keyboard": [[{"text": tugma_matn, "url": tugma_url}]]}})
    if r.status_code != 200:
        sys.exit(f"Telegram xatosi: {r.status_code} {r.text[:200]}")
    print("Kanalga yuborildi")


def bot_username(dry):
    u = env("BOT_USERNAME", majburiy=not dry) or "BOT_USERNAME"
    return u.lstrip("@")


# ---------- Rejimlar ----------
def ertalab(dry):
    sana = dt.datetime.now(TASHKENT).date()
    baza = savollar_bazasi()
    qid = tanla(baza, yuborilganlar(), sana)
    mavzu, q = baza[qid]
    yubor(savol_matni(sana, mavzu, q), "💡 Javobni tekshirish va AI yechimni ko‘rish",
          f"https://t.me/{bot_username(dry)}?start=q_{qid}", dry)
    if not dry:
        belgila(qid, sana)


def daraja(ball):
    for chegara, d in ((70, "A+"), (65, "A"), (60, "B+"), (55, "B"), (50, "C+"), (46, "C")):
        if ball >= chegara:
            return d
    return "—"


def top5(qatorlar, ustun):
    """Har foydalanuvchining eng yuqori bali bo'yicha Top-5; (ro'yxat, ishtirokchilar_soni)."""
    eng = {}
    for x in qatorlar:
        try:
            ball = float(x[ustun["ball"]])
        except (TypeError, ValueError):
            continue
        kim = x.get(ustun["id"]) or x.get(ustun["ism"])
        if kim not in eng or ball > eng[kim][1]:
            eng[kim] = ((x.get(ustun["ism"]) or "Ishtirokchi").strip(), ball, x.get(ustun["daraja"]) or daraja(ball))
    return sorted(eng.values(), key=lambda t: -t[1])[:5], len(eng)


def kechqurun(dry, qatorlar=None):
    cols = (env("SERT_COLS") or "telegram_id,full_name,rasch_score,grade,created_at").split(",")
    ustun = dict(zip(("id", "ism", "ball", "daraja", "vaqt"), cols))
    if qatorlar is None:
        sb = _sb() or sys.exit("SUPABASE_URL va SUPABASE_KEY kerak")
        url, h = sb
        boshi = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=24)).isoformat()
        r = httpx.get(f"{url}/rest/v1/{env('SERT_TABLE') or 'sertifikatlar'}", headers=h, timeout=60,
                      params={"select": ",".join(cols), ustun["vaqt"]: f"gte.{boshi}", "limit": "10000"})
        _sb_xato(r, "reyting")
        qatorlar = r.json()
    royxat, soni = top5(qatorlar, ustun)
    if soni < MIN_ISHTIROKCHI:
        print(f"Bugun {soni} kishi test yechgan (kamida {MIN_ISHTIROKCHI} kerak) — post yuborilmadi")
        return
    e = html.escape
    qat = ["🏆 <b>BUGUNGI MILLIY SERTIFIKAT SINOV REYTINGI (TOP-5)</b>", ""]
    for i, (ism, ball, d) in enumerate(royxat):
        qat.append(f"{i + 1}. {e(ism)} — <b>{ball:.1f} ball</b> (Daraja: {e(str(d))})")
    qat += ["", "Ertaga sizning ismingiz ham shu ro‘yxatda bo‘lishi mumkin! Hoziroq sinov testini topshiring 👇"]
    yubor("\n".join(qat), "🧪 Test topshirish va sertifikat olish", f"https://t.me/{bot_username(dry)}", dry)


def bajar(mode, dry=False):
    (ertalab if mode == "morning" else kechqurun)(dry)
