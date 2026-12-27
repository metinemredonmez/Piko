"""Small, auditable TR/DE/EN vocabulary. All quantities are per package."""
from dataclasses import dataclass
from decimal import Decimal
import re
import unicodedata


def fold(s: str) -> str:
    s = s.casefold().replace("ı", "i").replace("×", "x").replace("✕", "x")
    s = "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c))
    return re.sub(r"(?<=\d),(?=\d)", ".", s)


def gtin(raw: str) -> str:
    """Validate GS1 check digit, comparing different GTIN lengths as GTIN-14."""
    raw = raw.strip()
    if not raw.isascii() or not raw.isdigit() or len(raw) not in (8, 12, 13, 14) or len(set(raw)) == 1:
        return ""
    total = sum(int(c) * (3 if i % 2 == 0 else 1) for i, c in enumerate(raw[-2::-1]))
    return raw.zfill(14) if (-total) % 10 == int(raw[-1]) else ""


@dataclass(frozen=True)
class Pack:
    count: int
    quantity: Decimal
    unit: str

    def label(self) -> str:
        unit = "adet" if self.unit == "pcs" else self.unit
        return f"{self.count} × {self.quantity.normalize():f} {unit}"


_SIZE = re.compile(
    r"(?<![a-z0-9.])(?:(\d{1,3})\s*x\s*)?(\d{1,6}(?:\.\d{1,4})?)\s*"
    r"(kilogramm?|kg|gramm?s?|gr|g|millilit(?:er|re)s?|ml|cl|dl|lit(?:er|re)s?|lt|l|pcs?|stuck|adet)"
    r"(?:\s*x\s*(\d{1,3}))?(?![a-z0-9])"
)
_COUNT = re.compile(r"\b(?:pack of\s+(\d{1,3})|(\d{1,3})\s*[-'’]?(?:er|lu|li|pack))\b")


def unpack(text: str) -> tuple[Pack | None, str]:
    """Return (pack, remaining text). Reject ambiguous descriptors rather than summing packs."""
    sizes = list(_SIZE.finditer(text))
    counts = list(_COUNT.finditer(text))
    if len(sizes) > 1 or len(counts) > 1:
        raise ValueError("ambiguous_pack")
    if not sizes:
        if counts:
            amount = int(next(n for n in counts[0].groups() if n))
            if not amount:
                raise ValueError("invalid_pack")
            return Pack(1, Decimal(amount), "pcs"), _COUNT.sub(" ", text)
        return None, text
    before, size, unit, after = sizes[0].groups()
    reps = [n for n in [before, after] if n]
    if counts:
        reps.extend(n for n in counts[0].groups() if n)
    if len(reps) > 1:
        raise ValueError("ambiguous_pack")
    count = int(reps[0]) if reps else 1
    amount = Decimal(size)
    if not count or amount <= 0 or text[:sizes[0].start()].endswith("-"):
        raise ValueError("invalid_pack")
    if unit.startswith(("k", "g")):
        amount *= 1000 if unit.startswith("k") else 1
        base = "g"
    elif unit.startswith(("p", "s", "a")):
        base = "pcs"
    else:
        amount *= {"c": 10, "d": 100, "l": 1000, "m": 1}[unit[0]]
        base = "ml"
    return Pack(count, amount, base), _COUNT.sub(" ", _SIZE.sub(" ", text))


# Longest match first, whole terms only. A translation is not evidence for a new barcode.
_ALIASES = {
    "milk": ["sut", "sutu", "milch", "kuhmilch"],
    "oat": ["yulaf", "hafer"],
    "oat milk": ["hafermilch", "haferdrink", "oat drink"],
    "whole milk": ["vollmilch", "full fat milk", "tam yagli sut"],
    "light": ["low fat", "az yagli", "fettarm", "fettarme"],
    "lactosefree": ["lactose free", "laktosefrei", "laktozsuz", "laktosefreie"],
    "organic": ["organik", "bio"],
    "coffee": ["kahve", "kahvesi", "kaffee"],
    "ground": ["gemahlen", "ogutulmus"],
    "filter": ["filtre"],
    "filter coffee": ["filterkaffee"],
    "beans": ["cekirdek", "bohnen", "whole bean"],
    "decaf": ["kafeinsiz", "entkoffeiniert", "decaffeinated"],
    "tea": ["cay", "cayi", "tee"],
    "yogurt": ["yoghurt", "joghurt", "yogurtu"],
    "butter": ["tereyag", "tereyagi"],
    "cheese": ["kase", "peynir", "peyniri"],
    "bread": ["brot", "ekmek"],
    "pasta": ["makarna", "nudeln"],
    "rice": ["pirinc", "reis"],
    "water": ["su", "wasser"],
    "olive oil": ["zeytinyagi", "zeytin yagi", "olivenol"],
    "sunflower oil": ["aycicek yagi", "sonnenblumenol"],
    "extra virgin": ["natürel sizma", "naturel sizma", "nativ extra"],
    "oil": ["yag", "yagi", "ol"],
    "eggs": ["yumurta", "eier"],
    "detergent": ["deterjan", "deterjani", "waschmittel"],
    "chocolate": ["cikolata", "schokolade"],
}
_WORDS = {fold(alias): term for term, names in _ALIASES.items() for alias in names}
_MATCH = re.compile(r"\b(?:" + "|".join(map(re.escape, sorted(_WORDS, key=len, reverse=True))) + r")\b")


def tokens(text: str) -> frozenset[str]:
    text = re.sub(r"[^a-z0-9.]+", " ", fold(text))
    text = _MATCH.sub(lambda m: _WORDS[m.group()], text)
    return frozenset(re.findall(r"[a-z]+|\d+(?:\.\d+)?", text))
