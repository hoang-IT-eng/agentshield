FROM python:3.13-slim

WORKDIR /app

COPY pyproject.toml README.md LICENSE ./
COPY src/ ./src/
COPY benchmark/ ./benchmark/
COPY configs/ ./configs/
COPY playground/ ./playground/

RUN pip install --no-cache-dir ".[ui]"

EXPOSE 8501

CMD ["streamlit", "run", "playground/app.py", "--server.address=0.0.0.0", "--server.port=8501", "--server.headless=true"]
