# 🤖 WhatsApp Sales Assistant for MSMEs

A full-stack AI-powered sales assistant that lets customers discover products on a website and communicate via WhatsApp — with smart, multilingual AI replies, stock awareness, and a rich admin dashboard.

```
Website → WhatsApp → AI → Firestore → Insights → Admin Dashboard
```

---

## 📁 Folder Structure

```
whatsapp-sales-assistant/
├── backend/
│   ├── main.py                  # FastAPI app entry point
│   ├── firebase_client.py       # Firestore connection
│   ├── ai_engine.py             # Rule-based AI: intent, entities, replies
│   ├── requirements.txt
│   ├── .env.example
│   └── routes/
│       ├── webhook.py           # POST /webhook — Twilio WhatsApp handler
│       ├── products.py          # CRUD /products + restock notifications
│       ├── inquiries.py         # GET/PUT /inquiries
│       ├── orders.py            # GET/PUT /orders
│       └── insights.py          # GET /insights — analytics engine
│
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── package.json
    └── src/
        ├── main.jsx
        ├── App.jsx              # Router + Admin layout
        ├── api.js               # API helper functions
        ├── index.css            # Global styles + Tailwind
        └── pages/
            ├── StorePage.jsx         # Public product catalogue
            ├── InquiriesPage.jsx     # Admin: conversations
            ├── ProductsAdminPage.jsx # Admin: product & stock mgmt
            ├── OrdersPage.jsx        # Admin: order tracking
            └── InsightsPage.jsx      # Admin: analytics charts
```

---

## ⚙️ Firestore Data Structure

```
products/
  {product_id}/
    id, name, price, stock, image_url, created_at

inquiries/
  {uuid}/
    id, customer_id, product_id, quantity,
    status (new|replied|confirmed), last_message, timestamp

orders/
  {order_id}/
    id, inquiry_id, customer_id, product_id, quantity,
    status (confirmed|processing|shipped|delivered|cancelled), timestamp

waiting_list/
  {uuid}/
    id, customer_id, product_id, timestamp

sessions/
  {customer_phone}/
    product_id, quantity, language, stage
```

---

## 🔧 Setup — Step by Step

### 1. Firebase Firestore Setup

1. Go to https://console.firebase.google.com
2. Create a new project → Enable **Firestore Database** (native mode)
3. Go to **Project Settings → Service Accounts**
4. Click **Generate new private key** → download the JSON file
5. Save it as `backend/firebase-credentials.json`
6. In Firestore, create these collections manually (or let the app create them):
   - `products`, `inquiries`, `orders`, `waiting_list`, `sessions`

### 2. Twilio WhatsApp Sandbox Setup

1. Sign up at https://twilio.com
2. Go to **Messaging → Try it out → Send a WhatsApp message**
3. Follow instructions to join the sandbox (send a WhatsApp to the sandbox number)
4. Note your:
   - **Account SID** (starts with AC…)
   - **Auth Token**
   - **Sandbox number** (usually +14155238886)
5. In the Twilio Console → Sandbox settings, set:
   - **When a message comes in** → `https://YOUR_DOMAIN/webhook`
   - Method: `POST`

> For local dev, use **ngrok**: `ngrok http 8000`
> Then set the webhook URL to `https://YOUR_NGROK_URL/webhook`

### 3. OpenAI (for Voice Transcription — Optional)

1. Get an API key from https://platform.openai.com
2. Add it to `.env` as `OPENAI_API_KEY`
3. If not using voice, voice messages will gracefully fail and skip

---

## 🚀 Running the Backend

```bash
cd backend

# Copy env file and fill in your credentials
cp .env.example .env
# Edit .env with your actual keys

# Create a virtual environment
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the server
uvicorn main:app --reload --port 8000
```

API will be at: **http://localhost:8000**
Interactive docs: **http://localhost:8000/docs**

---

## 🚀 Running the Frontend

```bash
cd frontend

# Install dependencies
npm install

# Create env file
echo "VITE_API_URL=http://localhost:8000" > .env
echo "VITE_WA_NUMBER=+14155238886" >> .env

# Run dev server
npm run dev
```

Frontend will be at: **http://localhost:5173**

---

## 🔄 End-to-End Flow

```
1. Customer visits http://localhost:5173
2. Sees product grid — clicks "Chat on WhatsApp" on a product
3. WhatsApp opens pre-filled: "Hi, I'm interested in Rice (ID: PROD123)"
4. Twilio receives message → POST /webhook
5. AI extracts: product_id=PROD123, intent=inquiry, language=en
6. Fetches product from Firestore
   - If in stock → asks "How many units do you need?"
   - If out of stock → adds to waiting_list, sends notification message
7. Customer replies with quantity (e.g. "3")
8. AI calculates total, sends: "Total: ₹150. Reply YES to confirm."
9. Customer replies YES → order created in Firestore
10. Admin sees everything in the dashboard at /admin/inquiries
```

---

## 🌐 Multilingual Support

The AI engine auto-detects:
- **English** (default)
- **Tamil** (தமிழ்) — Unicode range U+0B80–U+0BFF
- **Hindi** (हिन्दी) — Unicode range U+0900–U+097F

All replies (stock alerts, order confirmations, restock notifications) are sent in the detected language.

---

## 🎙️ Voice Message Handling

When a customer sends a voice note:
1. Twilio sends `MediaUrl0` + `MediaContentType0: audio/ogg`
2. Backend downloads the audio using Twilio credentials
3. Audio is sent to **OpenAI Whisper** for transcription
4. Transcribed text is processed exactly like a text message

---

## 📊 Insights Engine

The `/insights` endpoint generates from Firestore data:

| Metric | Source |
|--------|--------|
| Top Products | Count inquiries grouped by product_id |
| Peak Hours | Group inquiry timestamps by hour (0–23) |
| OOS Demand | Count waiting_list entries by product_id |
| Summary Stats | Count inquiries, orders, confirmed orders |

---

## 🔔 Restock Notification Flow

When admin updates a product's stock from **0 → any positive number**:
1. Backend queries `waiting_list` for that `product_id`
2. Sends WhatsApp notification to each customer
3. Cleans up those entries from `waiting_list`

---

## 🌍 Deployment

### Backend (Railway / Render / EC2)
```bash
# Set environment variables in your hosting provider's dashboard
# Deploy using: uvicorn main:app --host 0.0.0.0 --port $PORT
```

### Frontend (Vercel / Netlify)
```bash
npm run build
# Deploy the dist/ folder
# Set env variable: VITE_API_URL=https://your-backend.railway.app
```

### Update Twilio Webhook
Set to: `https://your-backend.railway.app/webhook`

---

## 🛠️ API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /webhook | Twilio WhatsApp webhook |
| GET | /products | List all products |
| POST | /products | Create product |
| PUT | /products/{id} | Update product / restock |
| DELETE | /products/{id} | Delete product |
| GET | /inquiries | List all inquiries |
| PUT | /inquiries/{id}/status | Update inquiry status |
| GET | /orders | List all orders |
| PUT | /orders/{id}/status | Update order status |
| GET | /insights | Get analytics data |

---

## ✅ Checklist Before Going Live

- [ ] Firebase credentials JSON placed at `backend/firebase-credentials.json`
- [ ] `.env` filled with Twilio SID, Auth Token, and WhatsApp number
- [ ] Twilio sandbox joined and webhook URL set
- [ ] At least one product added via admin dashboard
- [ ] ngrok / public URL configured for Twilio (dev) or deployment done (prod)
- [ ] Tested full flow: website → WhatsApp → AI reply → order