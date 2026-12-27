"""Small, reproducible smoke set. No network, personal data or labeled production traffic."""
import json
from engine import Engine, SEED

# (description, optional GTIN, identifier to accept automatically, else abstain)
CASES = [
    ("Kora FİLTRE KAHVE 250 g", "", "p1"),
    ("Kora Filterkaffee 0,5 kg", "", "p11"),
    ("ground coffee 0.25kg", "", "p1"),
    ("Vela Hafermilch 1 L", "", "p2"),
    ("Vela YULAF SÜTÜ 100 cl", "", "p2"),
    ("Oliva extra virgin olive oil 0.75 l", "", "p3"),
    ("Grano Spaghetti 500g", "", "p4"),
    ("Ayla Joghurt 0,5 kg", "", "p5"),
    ("Hof 6'lı organik yumurta", "", "p6"),
    ("Sola bananas 1 kilogram", "", "p7"),
    ("Rosa Erdbeeren 250 g", "", "p8"),
    ("Nuss fındık kreması 350g", "", "p9"),
    ("Rein Waschmittel 1,5 L", "", "p10"),
    ("Alba Vollmilch 1000 ml", "", "p12"),
    ("", "2090000100013", "p1"),
    ("Kora Filtre kahve", "", None),
    ("Kora Filtre kahve 500g", "2090000100013", None),
    ("Vela Hafermilch 1000 g", "", None),
    ("Ayla yogurt 2×250g", "", None),
    ("Kora Filterkaffee 250 g x 2", "", None),
    ("Kora filter coffee 250 g", "2090000100014", None),
    ("Kora filter coffee 250 g", "4006381333931", None),
    ("Ayla light yogurt 500 g", "", None),
    ("süt 1 litre", "", None),
    ("Kora coffee 250g + 100 g", "", None),
    ("bilinmeyen ürün", "", None),
    ("Rosa çilek 250 ml", "", None),
    ("X markası filtre kahve 250 g", "", None),
]


def evaluate():
    demo = json.loads(SEED.read_text(encoding="utf-8"))
    e = Engine(demo)
    expected = sum(pid is not None for _, _, pid in CASES)
    accepted = correct = unsafe = 0
    failures = []
    for i, (text, code, pid) in enumerate(CASES, 1):
        result = e.matcher.match({"text": text, "barcode": code})
        guess = result["productId"]
        accepted += guess is not None
        correct += guess is not None and guess == pid
        unsafe += not pid and guess is not None
        if guess != pid:
            failures.append(i)

    context = {"asOf": demo["asOf"], "memberStoreIds": []}
    offer = next(o for o in demo["offers"] if o["id"] == "o1")
    alert = next(a for a in demo["alerts"] if a["id"] == "a1")
    blocked = [
        {"stock": "no"}, {"stock": "unknown"}, {"membership": True}, {"status": "pending"},
        {"status": "rejected"}, {"storeId": "s4"}, {"productId": "p2"}, {"source": ""},
        {"endsAt": demo["asOf"]}, {"priceCents": offer["regularCents"]}, {"updatedAt": "2020-01-01T00:00:00Z"},
    ]
    bad = [dict(offer, **changes, id=f"bad{i}") for i, changes in enumerate(blocked)]
    ranked = e.rank(dict(context, offers=bad + [offer], productIds=[alert["productId"]], radiusM=alert["radiusM"]))
    sent = sum(e.draft(dict(context, offer=o, alert=alert))["eligible"] for o in bad)
    return {
        "cases": len(CASES),
        "autoAccepted": accepted,
        "precision": round(correct / accepted, 4) if accepted else None,
        "recall": round(correct / expected, 4),
        "abstentionCases": len(CASES) - expected,
        "falseAcceptanceOnAbstentions": unsafe,
        "mismatchedCaseNumbers": failures,
        "blockedOfferCases": len(bad),
        "blockedOffersRanked": sum(r["offerId"] != offer["id"] for r in ranked["results"]),
        "blockedOffersEligibleForDraft": sent,
        "validOfferRanked": any(r["offerId"] == offer["id"] for r in ranked["results"]),
        "validOfferEligibleForDraft": e.draft(dict(context, offer=offer, alert=alert))["eligible"],
    }


if __name__ == "__main__":
    print(json.dumps(evaluate(), ensure_ascii=False, indent=2))
