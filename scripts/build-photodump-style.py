#!/usr/bin/env python3
"""Recolour OpenFreeMap's Positron vector style to the Shizudio paper palette.

Usage: python3 scripts/build-photodump-style.py
Writes public/photodump-style.json. Tiles stay on OpenFreeMap (free, no key,
CDN-backed); only the paint colours are ours. Re-run to regenerate.
"""
import json, urllib.request, pathlib

SRC = 'https://tiles.openfreemap.org/styles/positron'
OUT = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'photodump-style.json'

PAPER, INK, SOFT = '#f4f0e8', '#1c1714', '#4b4744'
FILL = {
    'background': PAPER, 'park': '#e8e8dc', 'water': '#d5dcdb', 'landcover_wood': '#e4e6d9',
    'landuse_residential': '#efebe2', 'building': '#e8e3d8', 'road_area_pier': PAPER,
    'aeroway-area': '#fffdf8',
}
LINE_SOFT = '#e3dccd'   # minor roads, paths, rail
LINE_CASING = '#d9d2c4'
LINE_INNER = '#fffdf8'

style = json.load(urllib.request.urlopen(urllib.request.Request(SRC, headers={'User-Agent': 'style-build/1.0'})))
for layer in style['layers']:
    lid, kind = layer['id'], layer['type']
    paint = layer.setdefault('paint', {})
    if kind in ('background', 'fill'):
        key = 'background-color' if kind == 'background' else 'fill-color'
        if lid in FILL: paint[key] = FILL[lid]
        if lid == 'building': paint['fill-outline-color'] = '#d9d3c6'
    elif kind == 'line':
        if lid == 'waterway': paint['line-color'] = '#c4cfce'
        elif lid.startswith('boundary'): paint['line-color'] = '#b8ad9b'
        elif lid in ('road_pier',): paint['line-color'] = PAPER
        elif lid.startswith('aeroway'): paint['line-color'] = '#e3dccd'
        elif 'casing' in lid: paint['line-color'] = LINE_CASING
        elif lid == 'tunnel_motorway_inner': paint['line-color'] = '#f1ece0'
        elif lid.endswith('motorway_inner') or lid.endswith('motorway_bridge_inner'):
            paint['line-color'] = ['interpolate', ['linear'], ['zoom'], 5.8, '#e8e1d2', 6, LINE_INNER]
        elif lid.endswith('major_inner'): paint['line-color'] = LINE_INNER
        elif lid.startswith('railway') and lid.endswith('dashline'): paint['line-color'] = '#faf7f1'
        elif lid.startswith('highway') or lid.startswith('railway'): paint['line-color'] = LINE_SOFT
    elif kind == 'symbol':
        if 'text-color' in paint:
            water = lid.startswith('water') or lid.startswith('waterway')
            major = lid.startswith('label_city') or lid.startswith('label_country')
            paint['text-color'] = '#7f8c8c' if water else INK if major else SOFT
            paint['text-halo-color'] = PAPER
            paint['text-halo-width'] = 1.4
            paint['text-halo-blur'] = 0.5

style['name'] = 'Shizudio Paper'
OUT.write_text(json.dumps(style, separators=(',', ':')))
print('wrote', OUT, OUT.stat().st_size, 'bytes')
