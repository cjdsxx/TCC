#!/bin/sh
# Compila um .tex desta pasta (modelo IEEEtran) com Docker e deixa só o PDF aqui.
# Uso, a partir de docs/artigo:  sh compilar.sh [arquivo.tex]   (padrão: artigo.tex)
# Feche o PDF no leitor antes: o Windows não deixa gravar por cima de arquivo aberto.
set -e
cd "$(dirname "$0")"
NOME="$(basename "${1:-artigo.tex}" .tex)"
docker image inspect tcc-latex >/dev/null 2>&1 || docker build -t tcc-latex -f latex.Dockerfile .
MSYS_NO_PATHCONV=1 docker run --rm -e NOME="$NOME" -v "$(pwd -W 2>/dev/null || pwd):/artigo" tcc-latex sh -c '
  latexmk -pdf -interaction=nonstopmode -halt-on-error -outdir=/tmp/b "$NOME.tex" >/tmp/b.out 2>&1 \
    || { grep -n -A3 "^!" "/tmp/b/$NOME.log"; exit 1; }
  grep -E "undefined|Overfull|Output written" "/tmp/b/$NOME.log"
  grep -i "warning" "/tmp/b/$NOME.blg" || true
  cp "/tmp/b/$NOME.pdf" "/artigo/$NOME.pdf"'
