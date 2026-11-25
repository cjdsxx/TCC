# O contexto de build é esta pasta; o clone do Gabriel é copiado de ../externos/gabriel-acudevisao
# pelo compose (build.additional_contexts). Só o módulo de cálculo entra: a tela Streamlit fica de fora.
FROM python:3.12-slim
WORKDIR /app
RUN pip install --no-cache-dir opencv-python-headless numpy fastapi uvicorn python-multipart
COPY --from=gabriel reservoir_cv.py ./
COPY main.py test_adapter.py ./
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
