"""Catalog retrieval: binary TF-IDF cosine across aliases, gated by pack and barcode."""
from collections import Counter
from decimal import Decimal
from math import log, sqrt

from normalize import Pack, fold, gtin, tokens, unpack


class Matcher:
    def __init__(self, products: list[dict]):
        self.index = {}
        self.codes = {}
        frequency = Counter()
        for p in products:
            pid = p["id"]
            code = gtin(p["barcode"])
            if not code or code in self.codes or pid in self.index:
                raise ValueError("Katalogda geçersiz veya yinelenen barkod/ürün.")
            self.codes[code] = pid
            names = {tokens(n) for n in [p["name"], *p.get("aliases", [])]}
            brand = tokens(p["brand"])
            variants = names | {name | brand for name in names}
            frequency.update(set.union(set(), *variants))
            size = Pack(1, Decimal(str(p["size"])), "pcs" if p["unit"] == "adet" else p["unit"])
            self.index[pid] = (brand, variants, size)
        self.idf = {w: 1 + log((len(products) + 1) / (n + 1)) for w, n in frequency.items()}
        self.unseen = 1 + log(len(products) + 1)

    def _norm2(self, words):
        return sum(self.idf.get(w, self.unseen) ** 2 for w in sorted(words))

    def _cosine(self, q, item):
        same = q & item
        if not same:
            return 0.0
        return min(1.0, self._norm2(same) / sqrt(self._norm2(q) * self._norm2(item)))

    def match(self, data: dict) -> dict:
        text, code = data.get("text", ""), data.get("barcode", "")
        if not isinstance(text, str) or not isinstance(code, str) or len(text) > 256 or len(code) > 32:
            raise ValueError("Metin en çok 256, barkod en çok 32 karakter olmalı.")
        text, code = text.strip(), code.strip()
        if not text and not code:
            raise ValueError("Ürün metni veya barkod gerekli.")
        if not code and text.isascii() and text.isdigit() and len(text) in (8, 12, 13, 14):
            code, text = text, ""
        if code and not gtin(code):
            return outcome("reject", "Barkod biçimi veya kontrol hanesi geçersiz.")
        known = self.codes.get(gtin(code)) if code else None
        try:
            pack, description = unpack(fold(text))
        except ValueError:
            return outcome("review", "Ambalaj bilgisi belirsiz veya geçersiz.")
        query = tokens(description)
        if known:
            brand, variants, size = self.index[known]
            if pack and size != pack:
                return outcome("reject", "Barkod ile ambalaj çelişiyor.")
            if query and query not in variants and query != brand:
                if any(query in v for pid, (_, v, _) in self.index.items() if pid != known):
                    return outcome("reject", "Barkod başka bir ürünün adına ait.")
                return outcome("review", "Barkod bulundu ancak açıklama doğrulanamadı.", [(known, .55)])
            return outcome("match", "Barkod katalogda tek bir ürüne ait.", [(known, 1.0)])

        hits, conflicts = [], False
        for pid, (brand, variants, size) in self.index.items():
            # A shared brand alone is insufficient even with a matching size.
            if not any((query & name) - brand for name in variants):
                continue
            exact = query in variants
            if pack and pack != size:
                conflicts |= exact
                continue
            lexical = max(self._cosine(query, v) for v in variants)
            if lexical < .35:
                continue
            score = .75 * lexical + .20 * bool(pack) + .05 * (brand <= query)
            hits.append((pid, min(.99, round(score, 4))))
        hits.sort(key=lambda h: (-h[1], h[0]))
        if not hits:
            reason = "Paket miktarı veya birimi uyuşmuyor." if conflicts else "Güvenilir ürün adayı bulunamadı."
            return outcome("reject", reason)
        first, top = hits[0]
        if code:
            return outcome("review", "Bu barkod katalogda yok. Ürünü doğrulayın.", hits)
        if not pack:
            return outcome("review", "Paket bilgisi eksik. Gramajı veya barkodu doğrulayın.", hits)
        if query not in self.index[first][1] or top < .94:
            return outcome("review", "Yalnızca kısmi metin eşleşmesi var. Marka ve çeşidi doğrulayın.", hits)
        if len(hits) > 1 and top - hits[1][1] < .08:
            return outcome("review", "Birden fazla yakın aday var. Barkodu doğrulayın.", hits)
        return outcome("match", f"Ürün adı ve paket eşleşti ({pack.label()}).", hits)


def outcome(decision: str, reason: str, hits=()) -> dict:
    """Similarity is not a probability. Only accepted decisions expose an actionable id."""
    return {
        "productId": hits[0][0] if decision == "match" else None,
        "confidence": hits[0][1] if hits else 0.0,
        "decision": decision,
        "reasons": [reason],
        "candidates": [{"productId": pid, "score": score} for pid, score in hits[:3]],
    }
