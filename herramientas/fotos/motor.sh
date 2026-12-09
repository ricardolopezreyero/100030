#!/bin/bash
# RLR · Motor de fotos de 100030, de punta a punta (cada paso guarda lo hecho y retoma donde se quedó).
#   1 consultas.py + visual.py  DeepSeek: cómo buscar y cómo se ve cada producto (lotes de 40)
#   2 candidatas.py             hasta ~20 fotos por producto (Openverse, Open Food Facts, Wikimedia si deja)
#   3 evaluar.py relevancia     DeepSeek: ¿el título dice que es el producto? (lotes de 8 productos)
#     evaluar.py metricas       fondo blanco, nitidez, resolución, proporción
#     vision.py                 CLIP en la Mac: ¿la imagen ES el producto?
#     evaluar.py elegir         gana la más relevante con mejor fondo y calidad
#   4 armar.py                  1000×1000 fondo blanco + 360 para tarjetas + créditos
#   5 relleno.py                los que no tienen foto aprobada: tarjeta amarilla clara con su emoji y su nombre
set -e; cd "$(dirname "$0")"; PY=../../.venv-fotos/bin/python
python3 -u evaluar.py relevancia metricas
$PY -u vision.py 2>&1 | grep -v Warning
python3 -u evaluar.py elegir
python3 -u armar.py
python3 -u relleno.py
