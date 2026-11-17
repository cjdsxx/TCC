# Compilador LaTeX para o artigo (modelo IEEEtran). Uso no cabeçalho de artigo.tex.
FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends \
      texlive-latex-base texlive-latex-recommended texlive-latex-extra texlive-publishers \
      texlive-lang-portuguese texlive-fonts-recommended cm-super latexmk \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /artigo
