import firebase_admin
from firebase_admin import credentials, firestore
import os

_db = None

def get_db():
    global _db
    if _db is None:
        if not firebase_admin._apps:
            # Option 1: Use service account JSON file
            cred_path = os.path.join(os.path.dirname(__file__), "firebase-credentials.json")
            if os.path.exists(cred_path):
                cred = credentials.Certificate(cred_path)
                firebase_admin.initialize_app(cred)
            else:
                # Option 2: Use Application Default Credentials (for Cloud environments)
                firebase_admin.initialize_app()
        _db = firestore.client()
    return _db