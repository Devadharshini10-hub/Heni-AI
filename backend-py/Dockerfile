FROM python:3.11-slim

WORKDIR /app

# Tesseract is a system binary, not a pip package — pytesseract is just a wrapper
# around it. Needed for OCR fallback on scanned/image-only PDF pages.
RUN apt-get update && apt-get install -y --no-install-recommends \
    tesseract-ocr \
    libgl1 \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir --timeout 120 --retries 5 -r requirements.txt

# Pre-download the embedding model at build time (not first-request time).
# This makes the image build slower but the container start instant.
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('all-MiniLM-L6-v2')"

COPY . .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
