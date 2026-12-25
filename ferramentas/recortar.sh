#!/bin/sh
# Refaz vendor/three.js. Só é preciso ao trocar a versão ou usar algo novo do three.
#   npm i --no-save three@0.188.0 esbuild && sh ferramentas/recortar.sh
set -e
npx esbuild ferramentas/recorte-three.js --bundle --minify --format=esm --target=es2020 \
  --legal-comments=inline --outfile=vendor/three.js
