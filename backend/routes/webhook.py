from fastapi import APIRouter, Request, Form
from fastapi.responses import PlainTextResponse
from twilio.twiml.messaging_response import MessagingResponse
from twilio.rest import Client
import os
import uuid
import tempfile
import httpx
from datetime import datetime

from firebase_client import get_db
from ai_engine import (
    detect_language, detect_intent,
    extract_product_id, extract_quantity,
    generate_reply, generate_order_confirmation
)

router = APIRouter()

TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID", "")
TWILIO_AUTH_TOKEN  = os.getenv("TWILIO_AUTH_TOKEN", "")
TWILIO_FROM        = os.getenv("TWILIO_WHATSAPP_FROM", "whatsapp:+14155238886")

def send_whatsapp(to: str, body: str):
    """Send a WhatsApp message via Twilio."""
    client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
    client.messages.create(body=body, from_=TWILIO_FROM, to=f"whatsapp:{to}")

async def transcribe_voice(media_url: str, account_sid: str, auth_token: str) -> str:
    """Download voice note and transcribe using OpenAI Whisper."""
    try:
        import openai
        async with httpx.AsyncClient() as client:
            resp = await client.get(media_url, auth=(account_sid, auth_token))
        with tempfile.NamedTemporaryFile(suffix=".ogg", delete=False) as f:
            f.write(resp.content)
            tmp_path = f.name
        with open(tmp_path, "rb") as audio_file:
            transcript = openai.Audio.transcribe("whisper-1", audio_file)
        return transcript["text"]
    except Exception as e:
        print(f"Transcription error: {e}")
        return ""

def get_or_create_session(db, customer_id: str) -> dict:
    """Load existing session state for a customer."""
    ref = db.collection("sessions").document(customer_id)
    doc = ref.get()
    if doc.exists:
        return doc.to_dict()
    return {"product_id": None, "quantity": None, "language": "en", "stage": "init"}

def save_session(db, customer_id: str, session: dict):
    db.collection("sessions").document(customer_id).set(session)

def store_inquiry(db, customer_id: str, product_id: str, quantity, message: str, status: str = "new") -> str:
    inquiry_id = str(uuid.uuid4())
    db.collection("inquiries").document(inquiry_id).set({
        "id": inquiry_id,
        "customer_id": customer_id,
        "product_id": product_id,
        "quantity": quantity,
        "status": status,
        "last_message": message,
        "timestamp": datetime.utcnow().isoformat(),
    })
    return inquiry_id

def create_order(db, inquiry_id: str, customer_id: str, product_id: str, quantity: int) -> str:
    order_id = str(uuid.uuid4())[:8].upper()
    db.collection("orders").document(order_id).set({
        "id": order_id,
        "inquiry_id": inquiry_id,
        "customer_id": customer_id,
        "product_id": product_id,
        "quantity": quantity,
        "status": "confirmed",
        "timestamp": datetime.utcnow().isoformat(),
    })
    return order_id

@router.post("", response_class=PlainTextResponse)
async def whatsapp_webhook(
    request: Request,
    From: str = Form(...),
    Body: str = Form(""),
    NumMedia: int = Form(0),
    MediaUrl0: str = Form(None),
    MediaContentType0: str = Form(None),
):
    db = get_db()
    customer_id = From.replace("whatsapp:", "")
    message_text = Body.strip()

    # ── Voice Handling ────────────────────────────────────────────────────────
    if NumMedia > 0 and MediaContentType0 and "audio" in MediaContentType0:
        transcribed = await transcribe_voice(
            MediaUrl0, TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN
        )
        message_text = transcribed if transcribed else message_text

    if not message_text:
        resp = MessagingResponse()
        resp.message("Sorry, I couldn't understand that. Please send a text message.")
        return PlainTextResponse(str(resp), media_type="text/xml")

    # ── Session & Language ────────────────────────────────────────────────────
    session   = get_or_create_session(db, customer_id)
    language  = detect_language(message_text)
    session["language"] = language

    # ── Extract entities ──────────────────────────────────────────────────────
    product_id = extract_product_id(message_text) or session.get("product_id")
    quantity   = extract_quantity(message_text) or session.get("quantity")
    intent     = detect_intent(message_text)

    # ── Fetch product ─────────────────────────────────────────────────────────
    product = None
    stock   = 0
    if product_id:
        prod_doc = db.collection("products").document(product_id).get()
        if prod_doc.exists:
            product = prod_doc.to_dict()
            stock   = product.get("stock", 0)

    # ── Order Confirmation flow ────────────────────────────────────────────────
    confirmed_words = ["yes", "confirm", "proceed", "ஆம்", "हाँ", "ha"]
    if any(w in message_text.lower() for w in confirmed_words) and session.get("stage") == "awaiting_confirmation":
        prod_id  = session.get("product_id")
        qty      = session.get("quantity")
        lang     = session.get("language", "en")
        if prod_id and qty:
            prod_doc = db.collection("products").document(prod_id).get()
            prod_data = prod_doc.to_dict() if prod_doc.exists else {}
            inquiry_id = store_inquiry(db, customer_id, prod_id, qty, message_text, "confirmed")
            order_id   = create_order(db, inquiry_id, customer_id, prod_id, qty)
            reply      = generate_order_confirmation(lang, prod_data.get("name", prod_id), order_id)
            session    = {"product_id": None, "quantity": None, "language": lang, "stage": "done"}
            save_session(db, customer_id, session)
            send_whatsapp(customer_id, reply)
            resp = MessagingResponse()
            return PlainTextResponse(str(resp), media_type="text/xml")

    # ── Waiting list if out of stock ──────────────────────────────────────────
    if product and stock == 0:
        wl_id = str(uuid.uuid4())
        db.collection("waiting_list").document(wl_id).set({
            "id": wl_id,
            "customer_id": customer_id,
            "product_id": product_id,
            "timestamp": datetime.utcnow().isoformat(),
        })

    # ── Generate reply ────────────────────────────────────────────────────────
    reply = generate_reply(intent, language, product, quantity if product else None, stock)

    # ── Determine new stage ───────────────────────────────────────────────────
    if product and stock > 0:
        if quantity is None:
            session["stage"] = "awaiting_quantity"
        else:
            session["stage"] = "awaiting_confirmation"
    session["product_id"] = product_id
    session["quantity"]   = quantity
    save_session(db, customer_id, session)

    # ── Store inquiry ─────────────────────────────────────────────────────────
    store_inquiry(db, customer_id, product_id, quantity, message_text)

    # ── Send reply ────────────────────────────────────────────────────────────
    send_whatsapp(customer_id, reply)
    resp = MessagingResponse()
    return PlainTextResponse(str(resp), media_type="text/xml")