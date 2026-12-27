"""Stateless offer retrieval and short, deterministic notification previews."""
import json
import math
from collections import Counter
from datetime import datetime, timedelta, timezone
from pathlib import Path

from matcher import Matcher


SEED = Path(__file__).resolve().parents[1] / "fixtures" / "seed.json"
MAX_AGE = timedelta(hours=24)


def timestamp(value) -> datetime:
    if isinstance(value, str) and "T" in value and len(value) <= 40:
        try:
            dt = datetime.fromisoformat(value)
            if dt.utcoffset() == timedelta(0):
                return dt.astimezone(timezone.utc)
        except (ValueError, OverflowError):
            pass
    raise ValueError("UTC zaman damgası gerekli. Örnek 2026-12-27T12:00:00Z")


def text_id(value) -> bool:
    return isinstance(value, str) and 0 < len(value.strip()) <= 100 and value.isprintable()


def ids(data, name) -> set[str]:
    values = data.get(name, [])
    if not isinstance(values, list) or len(values) > 1000 or not all(map(text_id, values)):
        raise ValueError(f"{name} geçerli kimlikler içeren bir liste olmalı.")
    return set(values)


def valid_radius(value) -> bool:
    return type(value) in (int, float) and 0 < value <= 100_000 and math.isfinite(value)


def money(value) -> bool:
    return type(value) is int and 0 < value <= 100_000_000


def euros(cents: int) -> str:
    return f"{cents // 100},{cents % 100:02d} €"


class Engine:
    def __init__(self, seed=None):
        seed = seed if seed is not None else json.loads(SEED.read_text(encoding="utf-8"))
        self.stores = {s["id"]: s for s in seed["stores"]}
        self.products = {p["id"]: p for p in seed["products"]}
        self.matcher = Matcher(seed["products"])

    def check(self, offer: dict, wanted: set, radius, members: set, now: datetime) -> str:
        """Shared fail-closed gate. Explanations use fixed strings, never untrusted source text."""
        pid, sid = offer.get("productId"), offer.get("storeId")
        if not text_id(offer.get("id")) or not text_id(pid) or not text_id(sid):
            return "Teklif, ürün veya şube kimliği eksik."
        if pid not in self.products or sid not in self.stores:
            return "Ürün veya şube katalogda yok."
        if pid not in wanted:
            return "Takip edilen ürünlerden biri değil."
        source = offer.get("source")
        if (offer.get("status") != "published" or not isinstance(source, str)
                or not 0 < len(source.strip()) <= 160 or not source.isprintable()):
            return "Kaynağı belirtilmiş, yayımlanmış teklif gerekli."
        if offer.get("stock") != "yes":
            return "Stok yok." if offer.get("stock") == "no" else "Stok doğrulanamadı."
        if type(offer.get("membership")) is not bool:
            return "Üyelik koşulu belirsiz."
        if offer["membership"] and sid not in members:
            return "Bu şubede geçerli üyelik gerekli."
        if self.stores[sid]["distanceM"] > radius:
            return "Seçilen yarıçap dışında."
        price, ref = offer.get("priceCents"), offer.get("regularCents")
        if not (money(price) and money(ref) and price < ref and offer.get("currency", "EUR") == "EUR"):
            return "Geçerli bir EUR fiyat avantajı yok."
        try:
            updated = timestamp(offer.get("updatedAt"))
            end = timestamp(offer.get("endsAt"))
            if "startsAt" in offer and timestamp(offer["startsAt"]) > now:
                return "Teklif henüz başlamadı."
        except ValueError:
            return "Geçerlilik zamanı doğrulanamadı."
        if not updated <= now < end:
            return "Teklif süresi doldu veya güncelleme gelecekte."
        if now - updated >= MAX_AGE:
            return "Fiyat bilgisi en az 24 saatlik."
        return ""

    def rank(self, data: dict) -> dict:
        now = timestamp(data.get("asOf"))
        wanted = ids(data, "productIds")
        members = ids(data, "memberStoreIds")
        radius = data.get("radiusM")
        if not valid_radius(radius):
            raise ValueError("radiusM pozitif ve en fazla 100.000 metre olmalı.")
        offers = data.get("offers")
        if not isinstance(offers, list) or len(offers) > 1000:
            raise ValueError("En fazla 1.000 teklif içeren bir liste gerekli.")
        if any(not isinstance(o, dict) or not text_id(o.get("id")) for o in offers):
            raise ValueError("Her teklifin bir kimliği olmalı.")
        if len({o["id"] for o in offers}) != len(offers):
            raise ValueError("Aynı teklif kimliği birden fazla gönderilemez.")

        excluded, results, allowed = [], [], []
        for offer in offers:
            reason = self.check(offer, wanted, radius, members, now)
            if reason:
                excluded.append({"offerId": offer["id"], "reason": reason})
            else:
                allowed.append(offer)

        # Never choose silently between conflicting records for an identical product/branch.
        pairs = Counter((o["storeId"], o["productId"]) for o in allowed)
        for offer in allowed:
            sid, pid = offer["storeId"], offer["productId"]
            if pairs[sid, pid] > 1:
                excluded.append({"offerId": offer["id"], "reason": "Aynı şube ve ürün için çakışan teklifler."})
                continue
            store = self.stores[sid]
            ref, price = offer["regularCents"], offer["priceCents"]
            saving, distance = ref - price, store["distanceM"]
            age = now - timestamp(offer["updatedAt"])
            # Relative discount, absolute savings (capped at €3), proximity and freshness.
            score = (.40 * saving / ref + .25 * min(saving / 300, 1)
                     + .25 * (1 - distance / radius) + .10 * (1 - age / MAX_AGE))
            reasons = [
                f"Takip listesinde · {distance} m",
                f"Normal fiyata göre {euros(saving)} avantaj (%{100 * saving / ref:.1f})".replace(".", ","),
                f"{int(age.total_seconds() // 60)} dk önce güncellendi",
            ]
            if offer["membership"]:
                reasons.append("Üye fiyatı")
            results.append({"offerId": offer["id"], "score": round(score, 5), "reasons": reasons})
        results.sort(key=lambda r: (-r["score"], r["offerId"]))
        return {"results": results, "excluded": excluded}

    def draft(self, data: dict) -> dict:
        now = timestamp(data.get("asOf"))
        members = ids(data, "memberStoreIds")
        offer, alert = data.get("offer"), data.get("alert")
        if not isinstance(offer, dict) or not isinstance(alert, dict):
            raise ValueError("offer ve alert nesneleri gerekli.")
        pid, target, radius = alert.get("productId"), alert.get("targetCents"), alert.get("radiusM")
        if alert.get("enabled") is not True:
            reason = "Alarm kapalı."
        elif not (text_id(pid) and money(target) and valid_radius(radius)):
            reason = "Alarmın ürün, hedef fiyat veya mesafe koşulu eksik."
        else:
            reason = self.check(offer, {pid}, radius, members, now)
            if not reason and offer["priceCents"] > target:
                reason = "Fiyat hedefin üzerinde."
        if reason:
            return {"eligible": False, "title": "", "body": "", "reasons": [reason]}

        product = self.products[pid]
        store = self.stores[offer["storeId"]]
        title = f"{product['brand']} {product['name']} · {product['size']} {product['unit']}"
        price = euros(offer["priceCents"]) + (" (üyelikle)" if offer["membership"] else "")
        return {"eligible": True, "title": title, "body": f"{price} · {store['name']} · {store['distanceM']} m",
                "reasons": [f"Hedef {euros(target)} karşılandı.", "Şube, stok ve geçerlilik koşulları uygun."]}
