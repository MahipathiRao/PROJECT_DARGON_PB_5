# Python API image. Small, non-root, one process.
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY api ./api
COPY engine ./engine
COPY reminders ./reminders
COPY data ./data

RUN useradd --create-home --uid 10001 appuser \
    && chown -R appuser:appuser /app
USER appuser

EXPOSE 8000

# 0.0.0.0 is correct here: the container port must be reachable from Docker.
CMD ["uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", "8000"]
