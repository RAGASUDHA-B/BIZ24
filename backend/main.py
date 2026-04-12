from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse
import uvicorn
from routes import webhook, products, inquiries, orders, insights
from dotenv import load_dotenv
load_dotenv()

app = FastAPI(title="WhatsApp Sales Assistant API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(webhook.router, prefix="/webhook", tags=["Webhook"])
app.include_router(products.router, prefix="/products", tags=["Products"])
app.include_router(inquiries.router, prefix="/inquiries", tags=["Inquiries"])
app.include_router(orders.router, prefix="/orders", tags=["Orders"])
app.include_router(insights.router, prefix="/insights", tags=["Insights"])

@app.get("/")
def root():
    return {"status": "WhatsApp Sales Assistant API is running"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)