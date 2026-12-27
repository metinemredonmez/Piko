import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from engine import Engine, SEED
from evaluate import evaluate
from matcher import Matcher
from normalize import gtin


DEMO = json.loads(SEED.read_text(encoding="utf-8"))
AI = Engine(DEMO)
ITEMS = {o["id"]: o for o in DEMO["offers"]}
ALERT = next(a for a in DEMO["alerts"] if a["id"] == "a1")
NOW = DEMO["asOf"]


class ProductTests(unittest.TestCase):
    def test_evaluation_set(self):
        report = evaluate()
        self.assertEqual(report["mismatchedCaseNumbers"], [])
        self.assertEqual(report["blockedOffersRanked"] + report["blockedOffersEligibleForDraft"], 0)
        self.assertTrue(report["validOfferRanked"] and report["validOfferEligibleForDraft"])

    def test_every_catalog_barcode_with_padded_alias(self):
        for p in DEMO["products"]:
            with self.subTest(item=p["id"]):
                query = {"text": "", "barcode": p["barcode"].zfill(14)}
                self.assertEqual(AI.matcher.match(query)["productId"], p["id"])
        self.assertEqual(gtin("12345678"), "")
        self.assertEqual(gtin("00000000"), "")
        self.assertEqual(gtin("０１" * 7), "")

    def test_abstain_for_ambiguous_products_and_invalid_gtin(self):
        result = AI.matcher.match({"text": "Kora Filterkaffee"})
        self.assertEqual(result["decision"], "review")
        self.assertEqual({c["productId"] for c in result["candidates"]}, {"p1", "p11"})
        self.assertEqual(AI.matcher.match({"text": "Kora Filterkaffee 250g",
                                           "barcode": "2090000100014"})["decision"], "reject")
        self.assertEqual(AI.matcher.match({"text": "Vela Hafermilch", "barcode": "2090000100129"})["decision"], "reject")
        self.assertIsNone(AI.matcher.match({"text": "Kora decaf filter coffee 250g"})["productId"])

    def test_equal_candidates_with_distinct_codes(self):
        p = DEMO["products"][0]
        extra = dict(p, id="p20", barcode="4006381333931")
        matching = Matcher([p, extra]).match({"text": "Kora filtre kahve 250 g"})
        self.assertIsNone(matching["productId"])
        self.assertEqual(matching["decision"], "review")
        with self.assertRaises(ValueError):
            Matcher([p, dict(p, id="p20")])

    def test_pack_must_be_identical(self):
        for description in ("2×250g", "2 x 125 gram", "250g x 2", "2-pack 250g", "0.25l", "250 ml", "-250g"):
            with self.subTest(pack=description):
                self.assertIsNone(AI.matcher.match({"text": "Kora Filterkaffee " + description})["productId"])
        self.assertEqual(AI.matcher.match({"text": "Hof Bio Eier 6er"})["productId"], "p6")

    def test_input_types(self):
        for data in [{}, {"text": []}, {"text": "a" * 257}, {"barcode": 17}]:
            with self.assertRaises(ValueError):
                AI.matcher.match(data)


class PolicyTests(unittest.TestCase):
    def setUp(self):
        self.rank = dict(offers=list(ITEMS.values()), productIds=["p1"], radiusM=1500,
                         memberStoreIds=[], asOf=NOW)
        self.draft = dict(offer=ITEMS["o1"], alert=ALERT, memberStoreIds=[], asOf=NOW)

    def test_personal_filter_stable_order_and_explanations(self):
        result = AI.rank(self.rank)
        self.assertEqual([r["offerId"] for r in result["results"]], ["o1", "o2"])
        self.assertEqual(len(result["excluded"]) + len(result["results"]), len(ITEMS))
        self.assertTrue(all(0 <= r["score"] <= 1 and r["reasons"] for r in result["results"]))
        reversed_input = dict(self.rank, offers=list(ITEMS.values())[::-1])
        self.assertEqual(result["results"], AI.rank(reversed_input)["results"])
        self.assertEqual([], AI.rank(dict(self.rank, productIds=[]))["results"])

    def test_price_and_distance_boundaries(self):
        for delta, eligible in ((-1, False), (0, True), (1, True)):
            alarm = dict(ALERT, targetCents=480 + delta, radiusM=350)
            self.assertEqual(AI.draft(dict(self.draft, alert=alarm))["eligible"], eligible)
            alarm = dict(ALERT, targetCents=480, radiusM=350 + delta)
            self.assertEqual(AI.draft(dict(self.draft, alert=alarm))["eligible"], eligible)

    def test_draft_member_conditions_are_displayed(self):
        payload = dict(self.draft, offer=ITEMS["o3"])
        self.assertFalse(AI.draft(payload)["eligible"])
        preview = AI.draft(dict(payload, memberStoreIds=["s3"]))
        self.assertTrue(preview["eligible"])
        for piece in ("4,90 €", "üyelikle", "1150 m", "Kiez Frisch"):
            self.assertIn(piece, preview["body"])

    def test_reject_untrusted_values_and_times(self):
        bad = [
            {"priceCents": True}, {"priceCents": 1.0}, {"priceCents": 0}, {"currency": "USD"},
            {"membership": "false"}, {"stock": None}, {"status": "unpublished"},
            {"endsAt": NOW}, {"endsAt": "2027-06-17T12:00:00"},
            {"updatedAt": "2026-12-26T12:00:00Z"}, {"updatedAt": "2026-12-27T12:00:01Z"},
            {"startsAt": "2026-12-27T13:00:00Z"}, {"productId": []}, {"storeId": "x"},
        ]
        for item in bad:
            with self.subTest(case=item):
                offer = dict(ITEMS["o1"], **item)
                self.assertFalse(AI.rank(dict(self.rank, offers=[offer]))["results"])
                reply = AI.draft(dict(self.draft, offer=offer))
                self.assertFalse(reply["eligible"] or reply["body"] or reply["title"])
                self.assertTrue(reply["reasons"])

    def test_alert_off_and_invalid_preferences(self):
        for changes in [{"enabled": False}, {"enabled": 1}, {"productId": "p2"},
                        {"targetCents": 50.5}, {"radiusM": -1}]:
            self.assertFalse(AI.draft(dict(self.draft, alert=dict(ALERT, **changes)))["eligible"])

    def test_invalid_payloads_and_duplicate_offer(self):
        with self.assertRaises(ValueError):
            AI.rank(dict(self.rank, offers=[ITEMS["o1"]] * 2))
        conflict = dict(ITEMS["o1"], id="other", priceCents=100)
        self.assertFalse(AI.rank(dict(self.rank, offers=[ITEMS["o1"], conflict]))["results"])
        for changes in [{"memberStoreIds": 7}, {"radiusM": 0}, {"offers": None}, {"asOf": 0}]:
            with self.assertRaises(ValueError):
                AI.rank(dict(self.rank, **changes))


if __name__ == "__main__":
    unittest.main()
