#!/usr/bin/env bash
# Renderiza o filme (Cycles) e o mergulho (EEVEE) de cada ficha, um projeto por vez.
# Espera o modelo extra da Meshy de cada projeto chegar em design/meshy/. Uso: bash scripts/render-films.sh [slug...]
set -uo pipefail
cd "$(dirname "$0")/.."
slugs=("$@")
[ ${#slugs[@]} -eq 0 ] && slugs=(criptenv ateliesys atrio lene-studio-beauty autogiro nexa range77) # atrio: só o mergulho
declare -A extra=([criptenv]=criptenv-rack [ateliesys]=ateliesys-bell [lene-studio-beauty]=lene-studio-beauty-scissors
  [autogiro]=autogiro-key [nexa]=nexa-arm [range77]=range77-mouse)
for s in "${slugs[@]}"; do
  if [ -n "${extra[$s]:-}" ]; then
    until [ -f "design/meshy/${extra[$s]}/model.glb" ]; do sleep 30; done
  fi
  start=$(date +%s)
  blender -b --python scripts/make-film.py -- "$s" --samples 64 2>&1 | grep -iE "error|traceback" | head -5
  blender -b --python scripts/make-reels.py -- "$s" --dive 2>&1 | grep -iE "error|traceback" | head -5
  echo "$s pronto em $(( ($(date +%s) - start) / 60 )) min: $(ls public/static/projects/$s/film-w | wc -l) + $(ls public/static/projects/$s/film-t | wc -l) quadros de filme, $(ls public/static/projects/$s/dive-w | wc -l) + $(ls public/static/projects/$s/dive-t | wc -l) de mergulho"
done
