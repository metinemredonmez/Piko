import http.client
import json
from pathlib import Path
import sys
from threading import Thread
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from engine import SEED
from server import make_server, MAX_BODY


class HTTPTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = make_server(0)
        cls.thread = Thread(target=cls.server.serve_forever, args=(0.05,), daemon=True)
        cls.thread.start()
        cls.seed = json.loads(SEED.read_text(encoding="utf-8"))

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=2)

    def request(self, path, data=None, content="application/json", length=None):
        con = http.client.HTTPConnection(*self.server.server_address, timeout=2)
        try:
            headers = {"Content-Type": content}
            if length is not None:
                headers["Content-Length"] = str(length)
            raw = data if isinstance(data, bytes) else json.dumps(data).encode()
            con.request("GET" if data is None else "POST", path, raw if data is not None else None, headers)
            res = con.getresponse()
            self.assertIn("application/json", res.getheader("Content-Type"))
            self.assertEqual("no-store", res.getheader("Cache-Control"))
            return res.status, json.loads(res.read())
        finally:
            con.close()

    def test_service(self):
        self.assertEqual(self.server.server_address[0], "127.0.0.1")
        self.assertTrue(self.request("/health")[1]["ok"])
        self.assertEqual(self.request("/match", {"text": "Kora Filterkaffee 250 g"})[1]["productId"], "p1")
        context = dict(asOf=self.seed["asOf"], memberStoreIds=[])
        status, ranking = self.request("/rank", dict(context, radiusM=1500, productIds=["p1"],
                                                      offers=self.seed["offers"]))
        self.assertEqual(status, 200)
        self.assertEqual(ranking["results"][0]["offerId"], "o1")
        status, preview = self.request("/draft", dict(context, offer=self.seed["offers"][0],
                                                      alert=self.seed["alerts"][0]))
        self.assertEqual(status, 200)
        self.assertTrue(preview["eligible"])
        self.assertIn("4,80 €", preview["body"])

    def test_oversized_body_is_refused_before_upload(self):
        status, result = self.request("/match", b"", length=MAX_BODY + 1)
        self.assertEqual(status, 413)
        self.assertIn("error", result)

    def test_bad_requests(self):
        for path, data, mime, status in [
            ("/unknown", {}, "application/json", 404),
            ("/match", b"{}", "text/plain", 415),
            ("/match", b"{", "application/json", 400),
            ("/match", b'{"text":NaN}', "application/json", 400),
            ("/rank", [], "application/json", 400),
            ("/draft", {}, "application/json", 400),
        ]:
            with self.subTest(path=path, expected=status):
                actual, result = self.request(path, data, mime)
                self.assertEqual(status, actual)
                self.assertIsInstance(result["error"], str)


if __name__ == "__main__":
    unittest.main()
