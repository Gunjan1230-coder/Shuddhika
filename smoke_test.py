"""
Real-model smoke test (run this once on your machine after `pip install -r requirements.txt`).

    python smoke_test.py path/to/onion.jpg

It loads app.py (which loads BOTH real models), calls /api/health and /api/predict in-process
with your image, and prints the real outputs. Exit code 0 = both models produced predictions.
"""
import json
import sys

import app as A


def main():
    if len(sys.argv) != 2:
        sys.exit("Usage: python smoke_test.py path/to/onion.jpg")
    client = A.app.test_client()

    health = client.get("/api/health")
    print("GET /api/health ->", health.status_code)
    print(json.dumps(health.get_json(), indent=2))

    with open(sys.argv[1], "rb") as f:
        resp = client.post("/api/predict", data={"image": (f, sys.argv[1])}, content_type="multipart/form-data")
    print("\nPOST /api/predict ->", resp.status_code)
    body = resp.get_json()
    print(json.dumps(body, indent=2))

    ok = resp.status_code == 200 and body["model_1"].get("status") == "ready" and body["model_2"].get("status") == "ready"
    print("\nRESULT:", "PASS – both models returned predictions" if ok else "FAIL – see errors above")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
