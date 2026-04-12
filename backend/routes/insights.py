from fastapi import APIRouter
from firebase_client import get_db

router = APIRouter()

@router.get("")
def list_inquiries():
    db = get_db()
    docs = db.collection("inquiries").order_by("timestamp", direction="DESCENDING").limit(200).stream()
    return [{"id": d.id, **d.to_dict()} for d in docs]

@router.put("/{inquiry_id}/status")
def update_inquiry_status(inquiry_id: str, status: str):
    db = get_db()
    db.collection("inquiries").document(inquiry_id).update({"status": status})
    return {"message": "Status updated"}