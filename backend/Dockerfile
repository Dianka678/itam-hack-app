FROM python:3.11-slim

WORKDIR /app

# Установка curl для проверок
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY ./app ./app

EXPOSE 8000

# Более простая команда запуска
CMD ["sh", "-c", "sleep 15 && uvicorn app.main:app --host 0.0.0.0 --port 8000"]