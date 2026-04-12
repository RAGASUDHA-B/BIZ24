from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
import uuid
from datetime import datetime
from twilio.rest import Client
import os

from firebase_client import get_db
from ai_engine import generate_restock_notification

router = APIRouter()

TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID", "")
TWILIO_AUTH_TOKEN  = os.getenv("TWILIO_AUTH_TOKEN", "")
TWILIO_FROM        = os.getenv("TWILIO_WHATSAPP_FROM", "whatsapp:+14155238886")

class ProductCreate(BaseModel):
    name: str
    price: float
    stock: int
    image_url: Optional[str] = ""

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    price: Optional[float] = None
    stock: Optional[int] = None
    image_url: Optional[str] = None

@router.get("")
def list_products():
    db = get_db()
    docs = db.collection("products").stream()
    return [{"id": d.id, **d.to_dict()} for d in docs]

@router.get("/{product_id}")
def get_product(product_id: str):
    db = get_db()
    doc = db.collection("products").document(product_id).get()
    if not doc.exists:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"id": doc.id, **doc.to_dict()}

@router.post("")
def create_product(product: ProductCreate):
    db = get_db()
    product_id = "PROD" + str(uuid.uuid4())[:6].upper()
    data = {
        "id": product_id,
        "name": product.name,
        "price": product.price,
        "stock": product.stock,
        "image_url": product.image_url or "",
        "created_at": datetime.utcnow().isoformat(),
    }
    db.collection("products").document(product_id).set(data)
    return data

@router.put("/{product_id}")
def update_product(product_id: str, update: ProductUpdate):
    db = get_db()
    ref = db.collection("products").document(product_id)
    doc = ref.get()
    if not doc.exists:
        raise HTTPException(status_code=404, detail="Product not found")

    old_data    = doc.to_dict()
    old_stock   = old_data.get("stock", 0)
    update_data = {k: v for k, v in update.dict().items() if v is not None}
    new_stock   = update_data.get("stock", old_stock)

    ref.update(update_data)

    # ── Restock notification ──────────────────────────────────────────────────
    if old_stock == 0 and new_stock > 0:
        product_name = update_data.get("name", old_data.get("name", product_id))
        waiting = db.collection("waiting_list").where("product_id", "==", product_id).stream()
        twilio_client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
        notified = []
        for w in waiting:
            w_data = w.to_dict()
            customer_id = w_data.get("customer_id")
            if customer_id and customer_id not in notified:
                msg = generate_restock_notification(product_name)
                try:
                    twilio_client.messages.create(
                        body=msg,
                        from_=TWILIO_FROM,
                        to=f"whatsapp:{customer_id}",
                    )
                    notified.append(customer_id)
                except Exception as e:
                    print(f"Notification error for {customer_id}: {e}")
            db.collection("waiting_list").document(w.id).delete()

    return {"id": product_id, **{**old_data, **update_data}}

@router.delete("/{product_id}")
def delete_product(product_id: str):
    db = get_db()
    db.collection("products").document(product_id).delete()
    return {"message": "Product deleted"}