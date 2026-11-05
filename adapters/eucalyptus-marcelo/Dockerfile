# O contexto de build é a raiz do repositório do painel; o clone do Marcelo é copiado
# de ../externos/marcelo-tcc pelo compose (build.additional_contexts).
FROM python:3.12-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends gdal-bin && rm -rf /var/lib/apt/lists/*
COPY --from=marcelo pyproject.toml /marcelo/pyproject.toml
COPY --from=marcelo codigo /marcelo/codigo
COPY --from=marcelo dados/processados /marcelo/dados/processados
COPY --from=marcelo dados/anotacoes /marcelo/dados/anotacoes
RUN pip install --no-cache-dir /marcelo fastapi uvicorn python-multipart
COPY main.py test_adapter.py ./
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
