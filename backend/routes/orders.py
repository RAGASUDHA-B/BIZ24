from fastapi import APIRouter
from firebase_client import get_db

router = APIRouter()

@router.get("")
def list_orders():
    db = get_db()
    docs = db.collection("orders").order_by("timestamp", direction="DESCENDING").limit(200).stream()
    return [{"id": d.id, **d.to_dict()} for d in docs]

@router.put("/{order_id}/status")
def update_order_status(order_id: str, status: str):
    db = get_db()
    db.collection("orders").document(order_id).update({"status": status})
    return {"message": "Order status updated"}