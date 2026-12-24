"""Plain text to structured profile fields. Rule-based and offline.

Keyword and regex matching across English, Telugu and Hindi terms. The
`language` argument is accepted for the API but does not change matching.
Only fields that are found are returned; missing fields are not computed here.
"""

import re

from engine.guardrails import mask_sensitive
from engine.i18n import t

STATE_PATTERN = re.compile(r"andhra|\bap\b|ఆంధ్ర|आंध्र")

AGE_PATTERNS = [
    re.compile(r"\bi am (\d{1,2})\b"),
    re.compile(r"\b(\d{1,2}) years? old\b"),
    re.compile(r"\bage (\d{1,2})\b"),
    re.compile(r"\b(\d{1,2}) saal\b"),
    re.compile(r"(\d{1,2})\s*ఏళ్ల"),
    re.compile(r"(\d{1,2})\s*ఏళ్ళ"),
    re.compile(r"(\d{1,2})\s*ఏండ్ల"),
    re.compile(r"(\d{1,2})\s*సంవత్సరాలు"),
    re.compile(r"(\d{1,2})\s*సాల"),
    re.compile(r"(\d{1,2})\s*సంవత్సరాల"),
    re.compile(r"(\d{1,2})\s*साल"),
    re.compile(r"(\d{1,2})\s*वर्ष"),
    re.compile(r"వయస్సు\s*(\d{1,2})"),
    re.compile(r"ఉమ్ర?\s*(\d{1,2})"),
    re.compile(r"उम्र\s*(\d{1,2})"),
    re.compile(r"आयु\s*(\d{1,2})"),
]

LAKH_PATTERN = re.compile(r"(\d+(?:\.\d+)?)\s*(?:lakhs?|lacs?|లక్ష(?:లు)?|లక్షలు?|लाख)")
# Plain rupee amounts: "50000" or Indian comma grouping "1,50,000".
RUPEE_PATTERN = re.compile(r"(?<![\d.])(\d{1,3}(?:,\d{2,3})+|\d{4,8})(?![\d,])")
INCOME_KEYWORD_PATTERN = re.compile(
    r"income|earn|salary|per year|annual|rupees?|రూపాయలు|ఆదాయం|సంపాద|కుటుంబ|"
    r"రూపాయి|आय|कमाते|रुपये|रुपए|सालाना|रुपया"
)
# A number directly followed by these is not a rupee amount.
NOT_RUPEE_FOLLOWER = re.compile(r"\s*(?:acre|year|yr|%|month|day|ఏళ్ల|సాల|साल|वर्ष|ఎకరాలు|एकड़)")
INCOME_WINDOW_CHARS = 40

# Ordered: the highest level wins when several match.
EDUCATION_RULES = [
    (
        re.compile(
            r"\bm\.?sc\b|\bm\.?tech\b|\bm\.?a\b|\bm\.?com\b|postgraduat|masters|"
            r"పోస్ట్\s*గ్రాడ్యుయేట్|పోస్ట్\s*గ్రాడ్యుయేషన్|पोस्ट ग्रेजुएट|स्नातकोत्तर"
        ),
        "postgraduate",
    ),
    (
        re.compile(
            r"\bb\.?sc\b|\bb\.?tech\b|\bb\.?com\b|\bb\.?a\b|degree|graduat|"
            r"డిగ్రీ|డిగ్రీలు|डिग्री|स्नातक|डिग्री"
        ),
        "graduate",
    ),
    (
        re.compile(
            r"\bclass (?:11|12)\b|intermediate|inter 1st|inter 2nd|"
            r"తరగతి\s*(?:11|12)|11వ?\s*తరగతి|12వ?\s*తరగతి|"
            r"కక్ష\w*\s*(?:11|12)|कक्षा\s*(?:11|12)|1[12]व[ींँ]*\s*कक्षा|"
            r"कक्षा\s*1[12]|इंटरमीडिएट|ఇంటర్మీడియట్"
        ),
        "intermediate",
    ),
    (
        re.compile(r"\bclass (?:6|7|8|9|10)\b|తరగతి\s*(?:6|7|8|9|10)|कक्षा\s*(?:6|7|8|9|10)"),
        "secondary",
    ),
]

# Ordered: first match wins.
OCCUPATION_RULES = [
    (re.compile(r"farmer|farm|rythu|రైతు|किसान|రైతులు"), "farmer"),
    (re.compile(r"\bauto\b|autodriver|auto driver|ఆటో|ऑटो"), "auto_driver"),
    (
        re.compile(
            r"daily wage|coolie|labour|labor|construction work|కూలీ|కూలి|" r"मज़दूर|मजदूर|दिहाड़ी"
        ),
        "daily_wage",
    ),
    (re.compile(r"housewife|homemaker|house wife|గృహిణి|गृहिणी"), "homemaker"),
    (re.compile(r"retired|pensioner|పదవీ విరమణ|పింఛను|सेवानिवृत्त|पेंशन"), "retired"),
    (
        re.compile(
            r"self employed|self-employed|own business|shop|స్వయం ఉపాధి|స్వయంఉపాధి|"
            r"स्वरोज़गार|स्वरोजगार"
        ),
        "self_employed",
    ),
    (re.compile(r"salaried|salary job|employee|జీతం|వేతనం|वेतन"), "salaried"),
    (
        re.compile(
            r"student|study|studying|chaduvu|విద్యార్థి|చదువు|చదువుతున్న|" r"छात्र|पढ़|पढ़ता|पढ़ती"
        ),
        "student",
    ),
]

# Ordered: first match wins. The lookbehind stops "b.sc" from reading as SC.
CATEGORY_RULES = [
    (re.compile(r"(?<![\w.])sc\b|scheduled caste|షెడ్యూల్డ్\s*కులం|अनुसूचित जाति"), "SC"),
    (re.compile(r"(?<![\w.])st\b|scheduled tribe|షెడ్యూల్డ్\s*తెగ|अनुसूचित जनजाति"), "ST"),
    (re.compile(r"(?<![\w.])bc\b|backward class|బ్యాక్‌వర్డ్|पिछड़ा वर्ग"), "BC"),
    (re.compile(r"(?<![\w.])ocd?\b|open category|forward caste|ఓసీ|ఫార్వర్డ్|सामान्य वर्ग"), "OC"),
    (re.compile(r"\bews\b"), "EWS"),
    (re.compile(r"minority|muslim|christian|మైనారిటీ|अल्पसंख्यक"), "MINORITY"),
]

FEMALE_PATTERN = re.compile(
    r"woman|women|female|girl|mother|wife|widow|mahila|మహిళ|అమ్మ|స్త్రీ|"
    r"మహిళలు|విద్యార్థిని|అమ్మాయి|महिला|स्त्री|लड़की|छात्रा|माँ|माता"
)
MALE_PATTERN = re.compile(r"\bman\b|\bmale\b|\bboy\b|పురుషుడు|పురుషులు|पुरुष|लड़का")

LAND_PATTERN = re.compile(r"(\d+(?:\.\d+)?)\s*(?:acres?|ఎకరాలు?|ఎకరం|एकड़|एकड़)")

NO_BANK_PATTERN = re.compile(
    r"no bank account|(?:don'?t|do not|dont) have a bank account"
    r"|without a bank account|bank account no\b|"
    r"బ్యాంక్.*లేదు|బ్యాంక్ ఖాతా.*లేదు|"
    r"बैंक.*नहीं|बैंक खाता.*नहीं"
)
HAS_BANK_PATTERN = re.compile(
    r"have a bank account|bank account yes|" r"బ్యాంక్ ఖాతా.*ఉంది|बैंक खाता.*है"
)

RATION_CARD_PATTERN = re.compile(r"ration card|rice card|రేషన్ కార్డు|రైస్ కార్డు|राशन कार्ड")
NO_RATION_CARD_PATTERN = re.compile(
    r"\bno (?:ration|rice) card|without (?:a )?(?:ration|rice) card"
    r"|(?:don'?t|do not|dont) have a (?:ration|rice) card|"
    r"రేషన్.*లేదు|राशन.*नहीं"
)

DISABILITY_PATTERN = re.compile(r"disabled|disability|handicap|వికలాంగ|వికలాంగు|विकलांग")
NO_DISABILITY_PATTERN = re.compile(
    r"\bno disability|without (?:a )?disability|\bnot disabled"
    r"|(?:don'?t|do not|dont) have a disability|"
    r"వికలాంగ.*లేదు|विकलांग.*नहीं"
)


def _normalize_digits(text):
    """Convert Devanagari and Telugu digits to ASCII digits."""
    result = []
    for ch in text or "":
        cp = ord(ch)
        if 0x0966 <= cp <= 0x096F:  # Devanagari
            result.append(chr(cp - 0x0966 + 0x30))
        elif 0x0C66 <= cp <= 0x0C6F:  # Telugu
            result.append(chr(cp - 0x0C66 + 0x30))
        else:
            result.append(ch)
    return "".join(result)


def _find_state(lowered):
    if STATE_PATTERN.search(lowered):
        return "Andhra Pradesh"
    return None


def _find_age(lowered):
    for pattern in AGE_PATTERNS:
        for match in pattern.finditer(lowered):
            age = int(match.group(1))
            if 1 <= age <= 110:
                return age
    return None


def _find_income(lowered):
    for match in LAKH_PATTERN.finditer(lowered):
        return round(float(match.group(1)) * 100000)

    keywords = [m.start() for m in INCOME_KEYWORD_PATTERN.finditer(lowered)]
    if not keywords:
        return None
    for match in RUPEE_PATTERN.finditer(lowered):
        number_start = match.start(1)
        if not any(abs(keyword - number_start) <= INCOME_WINDOW_CHARS for keyword in keywords):
            continue
        if NOT_RUPEE_FOLLOWER.match(lowered, match.end(1)):
            continue
        return int(match.group(1).replace(",", ""))
    return None


def _find_education(lowered):
    for pattern, level in EDUCATION_RULES:
        if pattern.search(lowered):
            return level
    return None


def _find_occupation(lowered):
    for pattern, occupation in OCCUPATION_RULES:
        if pattern.search(lowered):
            return occupation
    return None


def _find_category(lowered):
    for pattern, category in CATEGORY_RULES:
        if pattern.search(lowered):
            return category
    return None


def _find_gender(lowered):
    female = FEMALE_PATTERN.search(lowered) is not None
    male = MALE_PATTERN.search(lowered) is not None
    if female and not male:
        return "female"
    if male and not female:
        return "male"
    return None


def _find_land(lowered):
    match = LAND_PATTERN.search(lowered)
    if match:
        return float(match.group(1))
    return None


def _find_bank(lowered):
    if NO_BANK_PATTERN.search(lowered):
        return False
    if HAS_BANK_PATTERN.search(lowered):
        return True
    return None


def _find_ration_card(lowered):
    if NO_RATION_CARD_PATTERN.search(lowered):
        return False
    if RATION_CARD_PATTERN.search(lowered):
        return True
    return None


def _find_disability(lowered):
    if NO_DISABILITY_PATTERN.search(lowered):
        return False
    if DISABILITY_PATTERN.search(lowered):
        return True
    return None


def extract_profile(text, language="en"):
    """Return {"profile": dict, "warnings": list} from free text.

    Only fields that could be found are included in "profile".
    """
    masked, found_types = mask_sensitive(text or "")
    warnings = []
    if found_types:
        warnings.append(t("sensitive_warning", language))

    masked = _normalize_digits(masked)
    lowered = masked.lower()
    profile = {}

    finders = [
        ("state", _find_state),
        ("age", _find_age),
        ("annual_family_income", _find_income),
        ("education_level", _find_education),
        ("occupation", _find_occupation),
        ("category", _find_category),
        ("gender", _find_gender),
        ("land_acres", _find_land),
        ("has_bank_account", _find_bank),
        ("has_ration_card", _find_ration_card),
        ("has_disability", _find_disability),
    ]
    for field, finder in finders:
        value = finder(lowered)
        if value is not None:
            profile[field] = value

    return {"profile": profile, "warnings": warnings}
