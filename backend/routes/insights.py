from fastapi import APIRouter
from collections import defaultdict
from firebase_client import get_db
from google import genai
import os

router = APIRouter()

# ── SAFE GEMINI CLIENT (DO NOT CREATE GLOBALLY) ─────────────────────────────
def get_gemini_client():
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError("GEMINI_API_KEY is missing in environment variables")

    return genai.Client(api_key=api_key)


@router.get("")
def get_insights():
    db = get_db()

    inquiries = [d.to_dict() for d in db.collection("inquiries").stream()]
    products  = {d.id: d.to_dict() for d in db.collection("products").stream()}

    product_counts = defaultdict(int)
    for inq in inquiries:
        pid = inq.get("product_id")
        if pid:
            product_counts[pid] += 1

    top_products = sorted(
        [{"product_id": k, "name": products.get(k, {}).get("name", k), "count": v}
         for k, v in product_counts.items()],
        key=lambda x: x["count"], reverse=True
    )[:10]

    hour_counts = defaultdict(int)
    for inq in inquiries:
        ts = inq.get("timestamp", "")
        if "T" in ts:
            try:
                hour = int(ts.split("T")[1][:2])
                hour_counts[hour] += 1
            except:
                pass

    peak_hours = [{"hour": h, "count": hour_counts[h]} for h in range(24)]

    waiting = [d.to_dict() for d in db.collection("waiting_list").stream()]
    oos_counts = defaultdict(int)
    for w in waiting:
        pid = w.get("product_id")
        if pid:
            oos_counts[pid] += 1

    out_of_stock = sorted(
        [{"product_id": k, "name": products.get(k, {}).get("name", k), "waiting": v}
         for k, v in oos_counts.items()],
        key=lambda x: x["waiting"], reverse=True
    )

    orders = [d.to_dict() for d in db.collection("orders").stream()]
    confirmed = sum(1 for o in orders if o.get("status") == "confirmed")

    return {
        "summary": {
            "total_inquiries": len(inquiries),
            "total_orders": len(orders),
            "confirmed_orders": confirmed,
            "products_out_of_stock": sum(1 for p in products.values() if p.get("stock", 0) == 0),
        },
        "top_products": top_products,
        "peak_hours": peak_hours,
        "out_of_stock_demand": out_of_stock,
    }


@router.get("/suggestions")
def get_ai_suggestions():
    db = get_db()

    inquiries = [d.to_dict() for d in db.collection("inquiries").stream()]
    products  = {d.id: d.to_dict() for d in db.collection("products").stream()}
    waiting   = [d.to_dict() for d in db.collection("waiting_list").stream()]
    orders    = [d.to_dict() for d in db.collection("orders").stream()]

    product_counts = defaultdict(int)
    for inq in inquiries:
        if inq.get("product_id"):
            product_counts[inq["product_id"]] += 1

    top = sorted(product_counts.items(), key=lambda x: x[1], reverse=True)[:3]
    top_named = [(products.get(k, {}).get("name", k), v) for k, v in top]

    hour_counts = defaultdict(int)
    for inq in inquiries:
        ts = inq.get("timestamp", "")
        if "T" in ts:
            try:
                hour = int(ts.split("T")[1][:2])
                hour_counts[hour] += 1
            except:
                pass

    peak_hour = max(hour_counts, key=hour_counts.get) if hour_counts else None

    summary = {
        "total_inquiries": len(inquiries),
        "total_orders": len(orders),
        "confirmed_orders": sum(1 for o in orders if o.get("status") == "confirmed"),
        "products_out_of_stock": sum(1 for p in products.values() if p.get("stock", 0) == 0),
        "top_products": top_named,
        "waiting_list_total": len(waiting),
        "peak_hour": f"{peak_hour}:00" if peak_hour is not None else "unknown",
    }

    prompt = f"""
You are a helpful business advisor for a small Indian shop (MSME)
that sells products via WhatsApp.

Their current business data:
- Total customer inquiries received: {summary['total_inquiries']}
- Total orders placed: {summary['total_orders']}
- Confirmed orders: {summary['confirmed_orders']}
- Products currently out of stock: {summary['products_out_of_stock']}
- Top products by inquiries: {summary['top_products']}
- Customers in waiting list: {summary['waiting_list_total']}
- Busiest hour of the day: {summary['peak_hour']}

Give exactly 4 short practical suggestions to help them sell more.
Be specific to their actual numbers.
Start each point with an emoji.
No intro or outro.
"""

    try:
        client = get_gemini_client()

        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=prompt
        )

        return {
            "suggestions": response.text,
            "source": "gemini"
        }

    except Exception as e:
        return {
            "suggestions": "Could not generate suggestions. Check Gemini setup.",
            "error": str(e)
        }