# Shuddhika – Onion Quality Grading (full project)

```
shuddhika-backend/    Flask API + models  (see its README)
shuddhika-frontend/   React (Vite) app    (see its README)
```

## Run both

**Terminal 1 – backend**
```bash
cd shuddhika-backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python smoke_test.py some_onion.jpg      # optional but recommended first check
python app.py                            # http://localhost:5000
```

**Terminal 2 – frontend** (Node 18+)
```bash
cd shuddhika-frontend
npm install
cp .env.example .env                     # VITE_API_URL=http://localhost:5000
npm run dev                              # http://localhost:5173
```

## Files to place manually
None – all model files are already in `shuddhika-backend/models/`. Only run the commands above.
