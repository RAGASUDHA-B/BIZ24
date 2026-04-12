import re
from typing import Optional

# ─── Language Detection ───────────────────────────────────────────────────────
TAMIL_CHARS = re.compile(r'[\u0B80-\u0BFF]')
HINDI_CHARS  = re.compile(r'[\u0900-\u097F]')

def detect_language(text: str) -> str:
    if TAMIL_CHARS.search(text):
        return "ta"
    if HINDI_CHARS.search(text):
        return "hi"
    return "en"

# ─── Intent Detection ─────────────────────────────────────────────────────────
INQUIRY_KEYWORDS = [
    "interested", "want", "need", "price", "cost", "how much",
    "available", "stock", "details", "info", "விலை", "வேண்டும்", "चाहिए", "दाम"
]
ORDER_KEYWORDS = [
    "order", "buy", "purchase", "confirm", "yes", "proceed", "book",
    "ஆர்டர்", "வாங்க", "ஆம்", "हाँ", "खरीदना", "ऑर्डर"
]

def detect_intent(text: str) -> str:
    lower = text.lower()
    if any(k in lower for k in ORDER_KEYWORDS):
        return "order"
    if any(k in lower for k in INQUIRY_KEYWORDS):
        return "inquiry"
    return "inquiry"  # default

# ─── Entity Extraction ────────────────────────────────────────────────────────
def extract_product_id(text: str) -> Optional[str]:
    """Extract product ID from messages like 'ID: PROD001' or 'product PROD001'"""
    match = re.search(r'\bID[:\s]+([A-Z0-9]+)\b', text, re.IGNORECASE)
    if match:
        return match.group(1).upper()
    match = re.search(r'\b(PROD\d+)\b', text, re.IGNORECASE)
    if match:
        return match.group(1).upper()
    return None

def extract_quantity(text: str) -> Optional[int]:
    """Extract quantity from messages like '3 pieces', 'quantity 5', 'I need 2'"""
    patterns = [
        r'\b(\d+)\s*(pieces?|pcs?|units?|nos?|numbers?|qty|quantity)\b',
        r'\b(need|want|order|buy)\s+(\d+)\b',
        r'\bquantity[:\s]+(\d+)\b',
        r'^(\d+)$',  # just a number alone
    ]
    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            groups = [g for g in match.groups() if g and g.isdigit()]
            if groups:
                return int(groups[0])
    return None

# ─── Reply Generator ──────────────────────────────────────────────────────────
def generate_reply(
    intent: str,
    language: str,
    product: Optional[dict],
    quantity: Optional[int],
    stock: int,
) -> str:
    if product is None:
        msgs = {
            "en": "Sorry, I couldn't find that product. Please check the product ID and try again.",
            "ta": "மன்னிக்கவும், அந்த தயாரிப்பு கிடைக்கவில்லை. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.",
            "hi": "माफ़ कीजिए, वह उत्पाद नहीं मिला। कृपया फिर से प्रयास करें।",
        }
        return msgs.get(language, msgs["en"])

    name  = product["name"]
    price = product["price"]

    if stock == 0:
        msgs = {
            "en": f"Sorry, *{name}* is currently out of stock. We'll notify you as soon as it's back! 🔔",
            "ta": f"மன்னிக்கவும், *{name}* இப்போது கையிருப்பில் இல்லை. மீண்டும் கிடைக்கும்போது உங்களுக்கு தெரிவிக்கிறோம்! 🔔",
            "hi": f"माफ़ कीजिए, *{name}* अभी स्टॉक में नहीं है। जैसे ही यह वापस आएगा, हम आपको सूचित करेंगे! 🔔",
        }
        return msgs.get(language, msgs["en"])

    if quantity is None:
        msgs = {
            "en": f"Great choice! *{name}* is available at ₹{price} per unit. How many units do you need? 📦",
            "ta": f"சிறந்த தேர்வு! *{name}* ₹{price} ஒரு யூனிட்டுக்கு கிடைக்கிறது. எத்தனை யூனிட்கள் தேவை? 📦",
            "hi": f"बेहतरीन चुनाव! *{name}* ₹{price} प्रति यूनिट उपलब्ध है। आपको कितनी यूनिट चाहिए? 📦",
        }
        return msgs.get(language, msgs["en"])

    total = price * quantity
    msgs = {
        "en": f"✅ *Order Summary*\n\nProduct: {name}\nQty: {quantity} units\nPrice: ₹{price} each\n*Total: ₹{total}*\n\nReply *YES* to confirm your order!",
        "ta": f"✅ *ஆர்டர் சுருக்கம்*\n\nதயாரிப்பு: {name}\nஆர்டர் அளவு: {quantity} யூனிட்\nவிலை: ₹{price} ஒவ்வொன்றும்\n*மொத்தம்: ₹{total}*\n\nஆர்டர் உறுதிப்படுத்த *YES* என்று தட்டச்சு செய்யுங்கள்!",
        "hi": f"✅ *ऑर्डर सारांश*\n\nउत्पाद: {name}\nमात्रा: {quantity} यूनिट\nकीमत: ₹{price} प्रति यूनिट\n*कुल: ₹{total}*\n\nऑर्डर कन्फर्म करने के लिए *YES* टाइप करें!",
    }
    return msgs.get(language, msgs["en"])

def generate_order_confirmation(language: str, product_name: str, order_id: str) -> str:
    msgs = {
        "en": f"🎉 *Order Confirmed!*\n\nThank you! Your order for *{product_name}* has been placed.\nOrder ID: `{order_id}`\n\nOur team will contact you shortly.",
        "ta": f"🎉 *ஆர்டர் உறுதிப்படுத்தப்பட்டது!*\n\nநன்றி! *{product_name}* க்கான உங்கள் ஆர்டர் பதிவாகிவிட்டது.\nஆர்டர் ID: `{order_id}`\n\nஎங்கள் குழு விரைவில் உங்களை தொடர்பு கொள்ளும்.",
        "hi": f"🎉 *ऑर्डर कन्फर्म हो गया!*\n\nधन्यवाद! *{product_name}* का आपका ऑर्डर दर्ज हो गया है।\nऑर्डर ID: `{order_id}`\n\nहमारी टीम जल्द आपसे संपर्क करेगी।",
    }
    return msgs.get(language, msgs["en"])

def generate_restock_notification(product_name: str, language: str = "en") -> str:
    msgs = {
        "en": f"🔔 Great news! *{product_name}* is back in stock! Reply to place your order.",
        "ta": f"🔔 நல்ல செய்தி! *{product_name}* மீண்டும் கையிருப்பில் உள்ளது! ஆர்டர் செய்ய பதில் அனுப்பவும்.",
        "hi": f"🔔 अच्छी खबर! *{product_name}* फिर से स्टॉक में आ गया है! ऑर्डर देने के लिए जवाब दें।",
    }
    return msgs.get(language, msgs["en"])