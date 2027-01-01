#!/usr/bin/env python3
"""Render Celestial Archive offline with a deterministic NumPy/OpenCV particle engine."""
from __future__ import annotations

import argparse
import json
import math
import shutil
import subprocess
import sys
import time
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPTS))
from make_audio import make_audio

W, H = 1080, 1384
FPS, DURATION = 30, 13.6
FRAME_COUNT = round(FPS * DURATION)
TAU = math.tau


def smooth(value: float) -> float:
    x = max(0.0, min(1.0, value))
    return x * x * (3.0 - 2.0 * x)


def project(x, y, z):
    yaw = 0.10
    co, si = math.cos(yaw), math.sin(yaw)
    xx = x * co - z * si
    zz = x * si + z * co
    cam = 9.8 - zz
    scale = 2250.0 / cam
    sx = W * 0.5 + xx * scale
    sy = H * 0.53 - (y - 2.70) * scale
    return sx, sy


def bgr_palette(rng: np.random.Generator, tone: str, count: int) -> np.ndarray:
    q = rng.random(count)
    out = np.zeros((count, 3), dtype=np.uint8)
    if tone == 'book':
        # indigo leather with fine antique-gold flecks
        blue = np.column_stack((70 + q * 38, 28 + q * 28, 15 + q * 43))
        gold = np.column_stack((70 + q * 65, 156 + q * 65, 198 + q * 45))
        mask = q > .84
        out[:] = np.clip(blue, 0, 255).astype(np.uint8)
        out[mask] = np.clip(gold[mask], 0, 255).astype(np.uint8)
    elif tone == 'page':
        parchment = np.column_stack((62 + q * 40, 96 + q * 45, 135 + q * 55))
        shade = np.column_stack((40 + q * 28, 65 + q * 38, 96 + q * 42))
        mask = q > .78
        out[:] = np.clip(parchment, 0, 255).astype(np.uint8)
        out[mask] = np.clip(shade[mask], 0, 255).astype(np.uint8)
    elif tone == 'green':
        leaf = np.column_stack((38 + q * 35, 75 + q * 74, 34 + q * 32))
        pale = np.column_stack((90 + q * 30, 140 + q * 45, 135 + q * 50))
        mask = q > .76
        out[:] = np.clip(leaf, 0, 255).astype(np.uint8)
        out[mask] = np.clip(pale[mask], 0, 255).astype(np.uint8)
    elif tone == 'stone':
        stone = np.column_stack((62 + q * 60, 92 + q * 58, 124 + q * 60))
        gilt = np.column_stack((82 + q * 52, 154 + q * 64, 211 + q * 40))
        mask = q > .76
        out[:] = np.clip(stone, 0, 255).astype(np.uint8)
        out[mask] = np.clip(gilt[mask], 0, 255).astype(np.uint8)
    else:
        gold = np.column_stack((67 + q * 45, 155 + q * 62, 225 + q * 28))
        muted = np.column_stack((70 + q * 36, 108 + q * 42, 164 + q * 38))
        mask = q > .71
        out[:] = np.clip(gold, 0, 255).astype(np.uint8)
        out[mask] = np.clip(muted[mask], 0, 255).astype(np.uint8)
    return out


def make_book_model(seed: int, opened: bool, count: int = 19000):
    rng = np.random.default_rng(seed + (211 if opened else 107))
    u = rng.random(count)
    v = rng.random(count)
    side = np.where(rng.random(count) < .5, -1.0, 1.0)
    x = np.zeros(count); y = np.zeros(count); z = np.zeros(count)
    tone = np.full(count, 'book', dtype=object)
    if not opened:
        masks = [u < .38, (u >= .38) & (u < .72), (u >= .72) & (u < .84), (u >= .84) & (u < .95), u >= .95]
        m = masks[0]
        x[m] = (rng.random(m.sum()) - .5) * 2.62
        y[m] = 1.04 + rng.random(m.sum()) * 1.88
        z[m] = .20 + (rng.random(m.sum()) - .5) * .035
        tone[m] = 'book'
        m = masks[1]
        n = m.sum(); edge = rng.integers(0, 4, n); along = rng.random(n)
        x[m] = np.where(edge < 2, (along - .5) * 2.54, np.where(edge == 2, -1.32, 1.32))
        y[m] = np.where(edge < 2, np.where(edge == 0, 1.0, 2.94), 1.06 + rng.random(n) * 1.82)
        z[m] = -.08 + rng.random(n) * .36
        tone[m] = np.where(rng.random(n) < .21, 'gold', 'page')
        m = masks[2]
        a = rng.random(m.sum()) * TAU
        x[m] = -1.31 + np.cos(a) * .11
        y[m] = 1.06 + rng.random(m.sum()) * 1.82
        z[m] = .10 + np.sin(a) * .14
        tone[m] = np.where(rng.random(m.sum()) < .56, 'gold', 'book')
        m = masks[3]
        a = rng.random(m.sum()) * TAU
        band = rng.random(m.sum()); radius = np.where(band < .22, .15, np.where(band < .58, .30, .47))
        x[m] = np.cos(a) * radius
        y[m] = 1.98 + np.sin(a) * radius * .72
        z[m] = .245 + x[m] * .18
        tone[m] = 'gold'
        m = masks[4]
        a = rng.integers(0, 16, m.sum()) * TAU / 16
        radius = .16 + rng.random(m.sum()) * .34
        x[m] = np.cos(a) * radius
        y[m] = 1.98 + np.sin(a) * radius * .72
        z[m] = .248 + x[m] * .18
        corner = rng.random(m.sum()) < .34
        x_idx = np.where(m)[0]
        x[x_idx[corner]] = rng.choice([-1, 1], corner.sum()) * (.98 + rng.random(corner.sum()) * .24)
        y[x_idx[corner]] = rng.choice([1.17, 2.79], corner.sum()) + (rng.random(corner.sum()) - .5) * .12
        tone[m] = 'gold'
    else:
        masks = [u < .48, (u >= .48) & (u < .68), (u >= .68) & (u < .83), (u >= .83) & (u < .92), u >= .92]
        m = masks[0]; a = rng.random(m.sum()); vv = rng.random(m.sum())
        x[m] = side[m] * (.055 + a * 1.29)
        y[m] = 1.08 + vv * 1.78
        z[m] = .12 + .16 * np.sin(a * np.pi * .82) + .035 * np.sin(vv * 8 + a * 4)
        tone[m] = 'page'
        m = masks[1]; n = m.sum(); line = rng.integers(0, 13, n); aa = rng.random(n)
        x[m] = side[m] * (.15 + aa * 1.16)
        y[m] = 1.20 + line * .127 + (rng.random(n) - .5) * .018
        z[m] = .29 + .11 * np.sin(aa * np.pi) + .018 * np.sin(line * 2.4)
        tone[m] = np.where(rng.random(n) < .29, 'gold', 'page')
        m = masks[2]
        x[m] = side[m] * (.07 + rng.random(m.sum()) * 1.32)
        y[m] = 1.01 + rng.random(m.sum()) * 1.88
        z[m] = -.02 + (rng.random(m.sum()) - .5) * .045
        tone[m] = np.where(rng.random(m.sum()) < .24, 'gold', 'book')
        m = masks[3]
        a = rng.random(m.sum()) * TAU; rr = .08 + rng.random(m.sum()) * .22
        x[m] = side[m] * (1.25 + np.cos(a) * rr)
        y[m] = np.where(rng.random(m.sum()) < .5, 1.18, 2.78) + np.sin(a) * rr * .8
        z[m] = .30; tone[m] = 'gold'
        m = masks[4]
        x[m] = (rng.random(m.sum()) - .5) * .13
        y[m] = 1.12 + rng.random(m.sum()) * 1.8
        z[m] = .31 + rng.random(m.sum()) * .025
        tone[m] = 'gold'
    x *= 1.16
    y = 1.98 + (y - 1.98) * 1.18
    z += x * .16 if not opened else x * .18
    rgb = np.zeros((count, 3), dtype=np.uint8)
    for key in ('book', 'page', 'gold'):
        idx = np.where(tone == key)[0]
        if len(idx): rgb[idx] = bgr_palette(rng, key, len(idx))
    size = rng.uniform(.65, 1.35, count) if opened else rng.uniform(.8, 2.25, count)
    return x, y, z, rgb, size


def make_tower_model(seed: int, count: int = 26000):
    rng = np.random.default_rng(seed + 431)
    q = rng.random(count); a = rng.random(count) * TAU; v = rng.random(count)
    x = np.zeros(count); y = np.zeros(count); z = np.zeros(count)
    tone = np.full(count, 'stone', dtype=object)
    cats = [q < .12, (q >= .12) & (q < .20), (q >= .20) & (q < .39), (q >= .39) & (q < .55),
            (q >= .55) & (q < .585), (q >= .585) & (q < .615), (q >= .615) & (q < .64),
            (q >= .64) & (q < .79), (q >= .79) & (q < .88), (q >= .88) & (q < .95), q >= .95]
    m = cats[0]; rr = np.where(q[m] < .045, 1.34 + rng.random(m.sum()) * .13,
                               np.where(q[m] < .08, 1.17 + rng.random(m.sum()) * .12, .96 + rng.random(m.sum()) * .18))
    x[m] = np.cos(a[m]) * rr; z[m] = np.sin(a[m]) * rr * .78; y[m] = .48 + rng.random(m.sum()) * .28
    tone[m] = np.where(rng.random(m.sum()) < .24, 'gold', 'stone')
    m = cats[1]; rr = np.sqrt(rng.random(m.sum())) * 1.18
    x[m] = np.cos(a[m]) * rr; z[m] = np.sin(a[m]) * rr * .80; y[m] = .78 + rng.random(m.sum()) * .15
    tone[m] = np.where(rng.random(m.sum()) < .8, 'green', 'gold')
    m = cats[2]; yy = .86 + v[m] * 3.04; rad = .32 - .045 * v[m] + .015 * np.sin(a[m] * 8)
    x[m] = np.cos(a[m]) * rad; z[m] = np.sin(a[m]) * rad; y[m] = yy
    tone[m] = np.where(rng.random(m.sum()) < .16, 'gold', 'stone')
    m = cats[3]; hh = rng.random(m.sum()); rad = .82 * np.power(1 - hh, .82) + .12 * np.exp(-hh * 38)
    x[m] = np.cos(a[m]) * rad; z[m] = np.sin(a[m]) * rad * .83; y[m] = 4.52 + hh * .95
    tone[m] = np.where((rng.random(m.sum()) < .20) | (np.abs(np.sin(a[m] * 8)) < .055), 'gold', 'book')
    m = cats[4]; level = rng.integers(0, 4, m.sum()); radius = np.where(level < 2, .78 + rng.random(m.sum()) * .07, .66 + rng.random(m.sum()) * .15)
    x[m] = np.cos(a[m]) * radius; z[m] = np.sin(a[m]) * radius * .84; y[m] = 3.86 + level * .12 + (rng.random(m.sum()) - .5) * .025
    tone[m] = np.where(rng.random(m.sum()) < .62, 'gold', 'stone')
    m = cats[5]; angle = rng.integers(0, 8, m.sum()) * TAU / 8; radius = .68
    x[m] = np.cos(angle) * radius; z[m] = np.sin(angle) * radius * .84; y[m] = 3.91 + v[m] * .56
    tone[m] = np.where(rng.random(m.sum()) < .7, 'gold', 'stone')
    m = cats[6]; aa = rng.random(m.sum()) * np.pi
    x[m] = .48 * np.cos(aa); z[m] = .56; y[m] = 3.91 + .39 * np.sin(aa); tone[m] = 'gold'
    m = cats[7]; radius = .52 + np.sqrt(rng.random(m.sum())) * .88
    x[m] = np.cos(a[m]) * radius; z[m] = np.sin(a[m]) * radius * .82
    tuft = rng.random(m.sum()); y[m] = .81 + tuft * .36 + .10 * np.sin(a[m] * 5 + tuft * 8)
    tone[m] = np.where(rng.random(m.sum()) < .88, 'green', 'gold')
    m = cats[8]; yy = .85 + v[m] * 3.18; ang = yy * 4.6 + a[m] * .12; rad = .37 + .025 * np.sin(yy * 8)
    x[m] = np.cos(ang) * rad; z[m] = np.sin(ang) * rad; y[m] = yy
    tone[m] = np.where(rng.random(m.sum()) < .7, 'green', 'gold')
    m = cats[9]; ang = rng.integers(0, 8, m.sum()) * TAU / 8; yy = 2.85 + v[m] * .95; rr = .335
    x[m] = np.cos(ang) * rr; z[m] = np.sin(ang) * rr; y[m] = yy; tone[m] = 'gold'
    m = cats[10]; fin = rng.random(m.sum()) < .55
    x[m] = (rng.random(m.sum()) - .5) * np.where(fin, 1.3, .12)
    z[m] = (rng.random(m.sum()) - .5) * np.where(fin, 1.1, .12)
    y[m] = np.where(fin, .7 + rng.random(m.sum()) * .35, 5.03 + rng.random(m.sum()) * .52)
    tone[m] = np.where(fin, 'green', 'gold')
    rgb = np.zeros((count, 3), dtype=np.uint8)
    for key in ('stone', 'green', 'gold', 'book'):
        idx = np.where(tone == key)[0]
        if len(idx): rgb[idx] = bgr_palette(rng, key, len(idx))
    size = rng.uniform(.75, 2.5, count)
    return x, y, z, rgb, size


def particle_layer(model):
    x, y, z, colors, sizes = model
    sx, sy = project(x, y, z)
    xi = np.round(sx).astype(np.int32); yi = np.round(sy).astype(np.int32)
    valid = (xi >= 2) & (xi < W - 2) & (yi >= 2) & (yi < H - 2)
    xi, yi, colors, sizes = xi[valid], yi[valid], colors[valid], sizes[valid]
    radii = np.clip(np.round((sizes - .65) * .8), 0, 2).astype(np.int32)
    image = np.zeros((H, W, 3), dtype=np.uint8)
    for radius in (0, 1, 2):
        mask = radii == radius
        if not np.any(mask): continue
        px, py, col = xi[mask], yi[mask], colors[mask]
        for dy in range(-radius, radius + 1):
            for dx in range(-radius, radius + 1):
                if dx * dx + dy * dy > radius * radius + .25: continue
                image[py + dy, px + dx] = col
    bloom = cv2.GaussianBlur(image, (0, 0), 7.0)
    return cv2.addWeighted(image, 1.0, bloom, .48, 0)


def world_points(points):
    x, y, z = np.asarray(points, dtype=np.float64).T
    sx, sy = project(x, y, z)
    return np.column_stack((sx, sy)).round().astype(np.int32)


def book_world_points(points):
    shaped = np.asarray(points, dtype=np.float64).copy()
    shaped[:, 0] *= 1.16
    shaped[:, 1] = 1.98 + (shaped[:, 1] - 1.98) * 1.18
    return world_points(shaped)


def draw_ellipse_world(img, rx, rz, y, color, thickness=1, start=0, end=TAU):
    angles = np.linspace(start, end, 120)
    points = [(math.cos(a) * rx, y, math.sin(a) * rz) for a in angles]
    cv2.polylines(img, [world_points(points)], False, color, thickness, cv2.LINE_AA)


def structure_layer():
    img = np.zeros((H, W, 3), dtype=np.uint8)
    # Broad stone plinth: layered elliptical steps and a planted circular garden.
    for y, rx, rz, shade in [(.43, 1.42, 1.10, (35, 29, 42)), (.53, 1.32, 1.02, (48, 39, 53)),
                              (.68, 1.20, .93, (34, 31, 43)), (.78, 1.06, .82, (25, 39, 40))]:
        pts = world_points([(math.cos(a) * rx, y, math.sin(a) * rz) for a in np.linspace(0, TAU, 140)])
        cv2.polylines(img, [pts], True, shade, 15 if y == .43 else 5, cv2.LINE_AA)
        cv2.polylines(img, [pts], True, (107, 143, 102) if y == .78 else (83, 68, 64), 2, cv2.LINE_AA)
    # Dark, solid octagonal stone shaft, not merely a wireframe.
    shaft = world_points([(-.45, .78, -.30), (.45, .78, -.30), (.36, 3.88, -.25), (-.36, 3.88, -.25)])
    cv2.fillPoly(img, [shaft], (27, 27, 41), cv2.LINE_AA)
    side = world_points([(.36, .78, -.25), (.45, .78, -.30), (.36, 3.88, -.25), (.28, 3.88, -.25)])
    cv2.fillPoly(img, [side], (40, 31, 43), cv2.LINE_AA)
    # Vertical carved flutes and capstones.
    for x in np.linspace(-.31, .31, 7):
        pts = world_points([(x, .88 + j * .08, -.40) for j in range(38)])
        cv2.polylines(img, [pts], False, (67, 57, 66), 2, cv2.LINE_AA)
    for y in (.92, 1.08, 3.72, 3.87):
        draw_ellipse_world(img, .43, .34, y, (109, 81, 59), 3, 0, math.pi)
    # Lantern chamber: octagonal balcony and a deep dark pavilion interior.
    for y, rx, rz, col, thick in [(3.78,.91,.70,(39,31,40),12),(3.86,.94,.72,(65,145,220),3),
                                   (3.94,.91,.69,(105,185,245),2),(4.02,.87,.66,(135,99,65),2)]:
        draw_ellipse_world(img, rx, rz, y, col, thick)
    chamber = world_points([(math.cos(a) * .67, 4.52, math.sin(a) * .55) for a in np.linspace(0, TAU, 100)])
    cv2.fillPoly(img, [chamber], (15, 13, 27), cv2.LINE_AA)
    cv2.polylines(img, [chamber], True, (58, 112, 170), 2, cv2.LINE_AA)
    # Eight supports and arch openings.
    for i in range(8):
        a = i * TAU / 8
        x, z = math.cos(a) * .66, math.sin(a) * .54
        p0, p1 = world_points([(x, 3.94, z), (x, 4.51, z)])
        cv2.line(img, tuple(p0), tuple(p1), (65, 120, 180), 5, cv2.LINE_AA)
        cv2.line(img, tuple(p0), tuple(p1), (105, 185, 245), 1, cv2.LINE_AA)
    for a in np.linspace(.15, math.pi - .15, 5):
        arch = [(math.cos(a) * .51, 3.94 + math.sin(a) * .40, .55)]
        for q in np.linspace(a, math.pi - a, 18):
            arch.append((math.cos(q) * .51, 3.94 + math.sin(q) * .40, .55))
        cv2.polylines(img, [world_points(arch)], False, (70, 145, 220), 2, cv2.LINE_AA)
    # Pitched pavilion roof with colored facets, carved eaves and gilt ribs.
    roof_base = [(math.cos(a) * .92, 4.49, math.sin(a) * .76) for a in np.linspace(0, TAU, 19)[:-1]]
    apex = world_points([(0, 5.48, 0)])[0]
    for i in range(18):
        p0 = world_points([roof_base[i]])[0]; p1 = world_points([roof_base[(i+1)%18]])[0]
        facet = np.array([apex, p0, p1], dtype=np.int32)
        shade = (31, 26, 51) if i % 2 else (44, 31, 59)
        cv2.fillConvexPoly(img, facet, shade, cv2.LINE_AA)
        cv2.polylines(img, [facet], False, (127, 94, 71), 1, cv2.LINE_AA)
        if i % 2 == 0:
            cv2.line(img, tuple(apex), tuple(p0), (65, 145, 220), 2, cv2.LINE_AA)
    eaves = world_points(roof_base + [(math.cos(a) * .86, 4.44, math.sin(a) * .70) for a in np.linspace(TAU, 0, 18)])
    cv2.polylines(img, [eaves], True, (85, 174, 241), 4, cv2.LINE_AA)
    cv2.polylines(img, [eaves], True, (155, 220, 255), 1, cv2.LINE_AA)
    # Roof tile arcs and roof pinstripes.
    for y in (4.72, 4.94, 5.14, 5.31):
        frac = (5.48 - y) / .99
        draw_ellipse_world(img, .92 * frac, .76 * frac, y, (122, 92, 83), 1)
    # Lancet windows and warm inner arches.
    for x in (-.21, 0, .21):
        pts = world_points([(x, 2.85, -.405), (x, 3.45, -.405)])
        cv2.line(img, tuple(pts[0]), tuple(pts[1]), (58, 105, 160), 7, cv2.LINE_AA)
        cv2.line(img, tuple(pts[0]), tuple(pts[1]), (70, 155, 245), 2, cv2.LINE_AA)
        arch = [(x + .11 * math.cos(a), 3.43 + .12 * math.sin(a), -.405) for a in np.linspace(math.pi, 0, 40)]
        cv2.polylines(img, [world_points(arch)], False, (74, 153, 245), 2, cv2.LINE_AA)
    # Staggered masonry joints.
    for row in range(9):
        y = .98 + row * .315
        r = .455 - .11 * ((y - .76) / 3.2)
        for j in range(6):
            a = (j + .5 + (row % 2) * .5) / 6 * math.pi
            p0 = world_points([(math.cos(a)*r, y, math.sin(a)*r*.88)])[0]
            p1 = world_points([(math.cos(a)*r, y+.315, math.sin(a)*r*.88)])[0]
            cv2.line(img, tuple(p0), tuple(p1), (75, 67, 70), 1, cv2.LINE_AA)
        draw_ellipse_world(img, r, r*.88, y, (92, 73, 62), 1, 0, math.pi)
    # Green climbing ivy, alternating leaves with visible stems.
    vine_points = []
    for i in range(180):
        v = i / 179; y = .78 + v * 3.12; a = y * 4.6 - .45; r = .405 - .035 * v
        vine_points.append((math.cos(a)*r, y, math.sin(a)*r*.92))
    cv2.polylines(img, [world_points(vine_points)], False, (50, 93, 53), 4, cv2.LINE_AA)
    for i in range(56):
        v = (i + .5) / 56; y = .84 + v * 3.0; a = v * TAU * 1.82 - .45; r = .405 - .035 * v
        x, z = math.cos(a)*r, math.sin(a)*r*.92
        px, py = project(x, y, z); side_sign = 1 if i % 2 == 0 else -1
        leaf = np.array([[int(px),int(py)], [int(px+side_sign*10),int(py-7)], [int(px+side_sign*8),int(py-19)], [int(px-2),int(py-12)]], dtype=np.int32)
        cv2.fillPoly(img, [leaf], (48 + i%5*3, 103 + i%4*6, 65 + i%3*5), cv2.LINE_AA)
        cv2.polylines(img, [leaf], True, (97, 142, 84), 1, cv2.LINE_AA)
    # Rich, low foliage bed around the pedestal rim.
    rng = np.random.default_rng(1207)
    for i in range(220):
        a = rng.random() * TAU; rad = .94 + rng.random() * .26
        x, z = math.cos(a)*rad, math.sin(a)*rad*.80
        sx, sy = project(x, .80 + rng.random()*.18, z)
        sx, sy = int(sx), int(sy)
        leaf_w = int(rng.integers(3, 9)); leaf_h = int(rng.integers(6, 15))
        poly = np.array([[sx,sy],[sx+leaf_w,sy-leaf_h//2],[sx+leaf_w//2,sy-leaf_h],[sx-leaf_w//2,sy-leaf_h//2]],np.int32)
        cv2.fillPoly(img,[poly],(38+int(rng.random()*28),82+int(rng.random()*55),43+int(rng.random()*25)),cv2.LINE_AA)
    # Bright balcony beadwork.
    for i in range(64):
        a = i / 64 * TAU; sx, sy = project(math.cos(a)*.91, 3.92, math.sin(a)*.67)
        cv2.circle(img, (int(sx),int(sy)), 2 if i%4==0 else 1, (130,200,255), -1, cv2.LINE_AA)
    # The finial and star-shaped jewel.
    tip = world_points([(0,5.60,0)])[0]
    cv2.line(img, (tip[0],tip[1]+13), (tip[0],tip[1]-20), (120,200,255), 2, cv2.LINE_AA)
    cv2.circle(img, (tip[0],tip[1]-20), 4, (150,220,255), -1, cv2.LINE_AA)
    return img


def draw_book_underlay(img, t):
    closed = 1.0 - smooth((t - 1.85) / .62)
    opened = smooth((t - 1.48) / .55) * (1.0 - smooth((t - 2.92) / .58))
    overlay = np.zeros_like(img)
    if t < 3.15:
        # The codex rests on a low, dark circular plinth with worn gilt edges.
        for y0, rx, rz, col, thick in [(.94,1.20,.82,(44,38,45),11),(.91,1.22,.84,(93,75,62),2),
                                       (.82,1.12,.76,(38,39,46),8),(.77,1.08,.73,(66,91,70),2)]:
            ring=book_world_points([(math.cos(a)*rx,y0,math.sin(a)*rz) for a in np.linspace(0,TAU,120)])
            cv2.polylines(overlay,[ring],True,col,thick,cv2.LINE_AA)
        alpha=1-smooth((t-2.25)/.85)
        img[:]=cv2.addWeighted(img,1,overlay,alpha,0)
        overlay[:]=0
    if closed > .001:
        cover = book_world_points([(-1.34,1.0,.04),(1.34,1.0,.04),(1.34,2.98,.04),(-1.34,2.98,.04)])
        front = book_world_points([(-1.27,1.05,.27),(1.27,1.05,.27),(1.27,2.91,.27),(-1.27,2.91,.27)])
        cv2.fillPoly(overlay,[cover],(17,13,27),cv2.LINE_AA)
        cv2.fillPoly(overlay,[front],(39,24,17),cv2.LINE_AA)
        cv2.polylines(overlay,[front],True,(80,150,220),3,cv2.LINE_AA)
        inner=book_world_points([(-1.16,1.17,.285),(1.16,1.17,.285),(1.16,2.79,.285),(-1.16,2.79,.285)])
        cv2.polylines(overlay,[inner],True,(53,85,132),2,cv2.LINE_AA)
        spine=book_world_points([(-1.31,1.1,.3),(-1.38,1.15,.3),(-1.38,2.82,.3),(-1.31,2.9,.3)])
        cv2.polylines(overlay,[spine],False,(70,115,165),3,cv2.LINE_AA)
        # The opening sun-seal and its radial engravings.
        cx,cy=project(0,1.98,.30); cx=int(cx);cy=int(cy)
        for r in (22,38,57): cv2.ellipse(overlay,(cx,cy),(r,int(r*.76)),0,0,360,(80,145,220),1,cv2.LINE_AA)
        for i in range(32):
            a=i*TAU/32; p0=(int(cx+math.cos(a)*19),int(cy+math.sin(a)*15));p1=(int(cx+math.cos(a)*63),int(cy+math.sin(a)*48))
            cv2.line(overlay,p0,p1,(65,115,180),1,cv2.LINE_AA)
        img[:] = cv2.addWeighted(img,1.0,overlay,closed,0)
    if opened > .001:
        overlay[:] = 0
        for side in (-1,1):
            page=book_world_points([(0,1.10,.31),(side*1.29,1.08,.22),(side*1.29,2.88,.22),(0,2.86,.31)])
            cv2.fillPoly(overlay,[page],(55,83,120),cv2.LINE_AA)
            cv2.polylines(overlay,[page],True,(112,170,222),2,cv2.LINE_AA)
            for line in range(12):
                y=1.30+line*.125
                p0=book_world_points([(side*.16,y,.32)])[0];p1=book_world_points([(side*1.10,y-.015,.23)])[0]
                cv2.line(overlay,tuple(p0),tuple(p1),(80,125,170),1,cv2.LINE_AA)
        img[:] = cv2.addWeighted(img,1.0,overlay,opened,0)


class ProceduralScene:
    def __init__(self, seed: int = 842713):
        self.seed = int(seed) & 0xffffffff or 1
        self.rng = np.random.default_rng(self.seed)
        self.closed = particle_layer(make_book_model(self.seed, False))
        self.opened = particle_layer(make_book_model(self.seed, True, count=7200))
        self.tower = particle_layer(make_tower_model(self.seed))
        self.structure = structure_layer()
        self.stars = [(int(self.rng.integers(0,W)),int(self.rng.integers(0,H)),float(self.rng.uniform(.15,.72)),float(self.rng.random()*TAU),int(self.rng.integers(1,3))) for _ in range(850)]
        self.sparkles = [(float(self.rng.uniform(-1.8,1.8)),float(self.rng.uniform(.4,5.7)),float(self.rng.uniform(-1.0,1.0)),float(self.rng.random()*TAU),float(self.rng.uniform(.55,2.0))) for _ in range(1100)]
        self.lanterns = [(float(self.rng.uniform(-1.65,1.65)),float(self.rng.uniform(2.6,5.7)),float(self.rng.uniform(-.95,.95)),float(self.rng.random()*TAU),float(self.rng.uniform(.65,1.05))) for _ in range(22)]
        self.background = self._make_background()
        yy,xx=np.mgrid[0:H,0:W]; dist=np.sqrt(((xx-W*.5)/(W*.77))**2+((yy-H*.48)/(H*.78))**2)
        self.vignette=np.clip(1-np.maximum(0,dist-.58)*.72, .48,1).astype(np.float32)[:,:,None]

    def _make_background(self):
        yy,xx=np.mgrid[0:H,0:W]
        vertical=np.clip(1-yy/H,0,1)
        img=np.zeros((H,W,3),np.uint8)
        img[:,:,0]=(10+vertical*3).astype(np.uint8)
        img[:,:,1]=(6+vertical*3).astype(np.uint8)
        img[:,:,2]=(5+vertical*9).astype(np.uint8)
        # Wide, soft nebula clouds.
        for cx,cy,rx,ry,strength in [(.52,.35,.36,.22,18),(.23,.57,.23,.18,9),(.79,.48,.25,.18,10),(.5,.78,.4,.14,7)]:
            d=((xx-W*cx)/(W*rx))**2+((yy-H*cy)/(H*ry))**2
            glow=np.exp(-d*2.8)*strength
            img[:,:,0]=np.clip(img[:,:,0]+glow*1.12,0,255)
            img[:,:,1]=np.clip(img[:,:,1]+glow*.50,0,255)
            img[:,:,2]=np.clip(img[:,:,2]+glow*.42,0,255)
        return img

    def _stars(self, frame, t):
        for x,y,alpha,phase,size in self.stars:
            tw=.36+.64*(math.sin(t*1.3+phase)**2)
            val=int(110+145*alpha*tw)
            cv2.circle(frame,(x+int(math.sin(t*.03+phase)*2),y),size,(val,val-12,val+4),-1,cv2.LINE_AA)

    def _spark_drift(self, frame, t):
        fade=smooth((t-2.2)/1.3)
        if fade<=0:return
        for x,y,z,phase,size in self.sparkles[::2]:
            drift=math.sin(t*.8+phase)*.035
            sx,sy=project(x+drift,y,z+math.cos(t*.7+phase)*.035)
            pulse=.25+.75*(math.sin(t*(1.1+phase*.05)+phase)**2)
            r=max(1,int(size*pulse))
            color=(int(20+20*fade),int(64+50*fade),int(142+65*fade))
            cv2.circle(frame,(int(sx),int(sy)),r,color,-1,cv2.LINE_AA)

    def _gold_stream(self, frame, t):
        start=smooth((t-8.9)/1.15)
        if start<=0:return
        pts=[]
        for i in range(360):
            u=i/359; y=4.45-u*4.0
            angle=u*TAU*2.45+t*.52
            rad=.12+.17*math.sin(u*math.pi)+.035*math.sin(u*20+t*2)
            width=(.045+.17*math.sin(u*math.pi))*(.4+.6*start)
            spread=(math.sin(u*14+t*1.8)*.25+math.cos(u*37+t*.9)*.08)*width
            x=math.cos(angle)*rad+math.cos(angle+math.pi/2)*spread
            z=math.sin(angle)*rad*.72+math.sin(angle+math.pi/2)*spread
            sx,sy=project(x,y,z);pts.append([int(sx),int(sy)])
        p=np.asarray(pts,np.int32)
        x0=max(0,int(p[:,0].min())-42);x1=min(W,int(p[:,0].max())+43)
        y0=max(0,int(p[:,1].min())-42);y1=min(H,int(p[:,1].max())+43)
        if x1<=x0 or y1<=y0:return
        local=np.zeros((y1-y0,x1-x0,3),np.uint8)
        shifted=p-np.array([x0,y0],np.int32)
        cv2.polylines(local,[shifted],False,(45,125,255),23,cv2.LINE_AA)
        glow=cv2.GaussianBlur(local,(0,0),12)
        roi=frame[y0:y1,x0:x1]
        cv2.addWeighted(roi,1,glow,.58*start,0,dst=roi)
        core=np.zeros_like(local)
        cv2.polylines(core,[shifted],False,(85,190,255),8,cv2.LINE_AA)
        cv2.polylines(core,[shifted],False,(175,235,255),2,cv2.LINE_AA)
        cv2.addWeighted(roi,1,core,.96*start,0,dst=roi)
        for k in range(20):
            idx=(k*17+int(t*36))%len(pts);x,y=pts[idx]
            cv2.circle(frame,(x,y),1,(140,220,255),-1,cv2.LINE_AA)

    def _lantern(self, frame, x,y,z,scale,t,alpha):
        drift=math.sin(t*.7+x*5)*.13
        sx,sy=project(x+drift,y+math.sin(t*.48+x*8)*.15,z+math.cos(t*.55+y)*.10)
        sx,sy=int(sx),int(sy);size=scale*(.65+235/250)
        flick=.88+.12*math.sin(t*5+x*10+y*7)
        radius=max(8,int(size*15))
        # Soft halo approximation built from nested antialiased disks, confined to the lantern ROI.
        cv2.circle(frame,(sx,sy),radius,(22,48,90),-1,cv2.LINE_AA)
        cv2.circle(frame,(sx,sy),int(radius*.62),(38,83,145),-1,cv2.LINE_AA)
        top=(sx-int(size*5),sy-int(size*9));bottom=(sx+int(size*7),sy+int(size*11))
        poly=np.array([[top[0],top[1]],[bottom[0],top[1]],[bottom[0],bottom[1]],[sx,sy+int(size*14)],[top[0],bottom[1]]],np.int32)
        cv2.fillPoly(frame,[poly],(62,158,255),cv2.LINE_AA)
        cv2.polylines(frame,[poly],True,(130,205,255),1,cv2.LINE_AA)
        cv2.rectangle(frame,(sx-int(size*2),sy-int(size*5)),(sx+int(size*2),sy+int(size*7)),(155,225,255),-1)
        cv2.ellipse(frame,(sx,sy-int(size*9)),(int(size*2.2),int(size*2.2)),0,180,360,(130,205,255),1,cv2.LINE_AA)

    def render(self, t: float):
        t=max(0,min(DURATION,t))
        frame=self.background.copy()
        self._stars(frame,t)
        draw_book_underlay(frame,t)
        # The initial cover opens as a smooth, luminous cross-dissolve.
        if t<2.6:
            q=smooth(t/2.6)
            book=cv2.addWeighted(self.closed,1-q,self.opened,q,0)
            frame[:]=cv2.addWeighted(frame,1,book,.38,0)
        else:
            collapse=smooth((t-3.05)/2.05);book_alpha=1-collapse
            if book_alpha>.002:
                sx=1-.12*collapse;sy=1-.82*collapse
                matrix=np.array([[sx,0,W*.5*(1-sx)],[0,sy,H*.87*(1-sy)]],np.float32)
                folded=cv2.warpAffine(self.opened,matrix,(W,H),flags=cv2.INTER_LINEAR)
                frame[:]=cv2.addWeighted(frame,1,folded,book_alpha*.38,0)
        growth=smooth((t-3.62)/3.75)
        structure_alpha=smooth((t-4.65)/2.55)
        if structure_alpha>.001:
            visible=self.structure.copy()
            if growth<.999:
                edge=int(project(0,.78+growth*4.78,0)[1]);visible[:max(0,edge-20),:]=0
            frame[:]=cv2.addWeighted(frame,1,visible,structure_alpha,0)
        if growth>.002:
            frontier=.78+growth*4.78
            edge=int(project(0,frontier,0)[1])
            if edge<H:
                visible=self.tower.copy()
                visible[:max(0,edge),:]=0
                frame[:]=cv2.addWeighted(frame,1,visible,.88,0)
        self._spark_drift(frame,t)
        # Base rings emerge as the plinth settles.
        ring_alpha=smooth((t-5.1)/1.8)
        if ring_alpha>.001:
            center=project(0,.52,0)
            for j in range(4):
                cv2.ellipse(frame,(int(center[0]),int(center[1]+j*10)),(150-j*13,34-j*2),0,0,360,(85,132,190),1,cv2.LINE_AA)
        self._gold_stream(frame,t)
        lantern_alpha=smooth((t-10.25)/1.0)
        if lantern_alpha>0:
            for p in self.lanterns:self._lantern(frame,*p[:3],p[4],t,lantern_alpha)
        # Finial and window glints.
        if t>6.9:
            a=smooth((t-6.9)/1.2);tip=project(0,5.60,0);pulse=.7+.3*math.sin(t*3.8)
            cv2.circle(frame,(int(tip[0]),int(tip[1])-20),7,(70,125,210),-1,cv2.LINE_AA)
        # Cinematic vignette keeps the eye on the illuminated sculpture.
        frame=(frame.astype(np.float32)*self.vignette).clip(0,255).astype(np.uint8)
        return frame


def probe_video(path: Path) -> dict:
    result=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration,size:stream=codec_type,codec_name,width,height,avg_frame_rate,nb_frames,pix_fmt,sample_rate,channels','-of','json',str(path)],check=True,capture_output=True,text=True)
    data=json.loads(result.stdout)
    streams=data['streams']
    video=next(s for s in streams if s['codec_type']=='video')
    audio=next(s for s in streams if s['codec_type']=='audio')
    if (video.get('width'),video.get('height')) != (W,H): raise RuntimeError('Unexpected output dimensions.')
    if video.get('codec_name')!='h264' or audio.get('codec_name')!='aac': raise RuntimeError('Unexpected codec.')
    if video.get('avg_frame_rate')!='30/1': raise RuntimeError('Output is not constant 30 fps.')
    if int(video.get('nb_frames',0))!=FRAME_COUNT: raise RuntimeError(f"Expected {FRAME_COUNT} frames; got {video.get('nb_frames')}.")
    if audio.get('channels')!=2 or audio.get('sample_rate')!='48000': raise RuntimeError('Audio is not 48 kHz stereo.')
    if abs(float(data['format']['duration'])-DURATION)>.04: raise RuntimeError('Output duration mismatch.')
    return data


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,default=ROOT/'dist'/'celestial-archive.mp4')
    parser.add_argument('--seed',type=int,default=842713)
    parser.add_argument('--crf',type=int,default=15)
    parser.add_argument('--preset',choices=['medium','slow','faster'],default='medium')
    args=parser.parse_args()
    if not 0<=args.crf<=40:parser.error('--crf must be 0..40')
    for tool in ('ffmpeg','ffprobe'):
        if not shutil.which(tool):raise SystemExit(f'Missing {tool}.')
    args.output.parent.mkdir(parents=True,exist_ok=True)
    audio=args.output.parent/'ambient.wav'
    make_audio(audio,DURATION,seed=args.seed)
    print('Building seeded particle models and architectural layers…',flush=True)
    scene=ProceduralScene(args.seed)
    command=['ffmpeg','-hide_banner','-loglevel','error','-y',
             '-f','rawvideo','-pixel_format','bgr24','-video_size',f'{W}x{H}','-framerate',str(FPS),'-i','pipe:0',
             '-i',str(audio),'-map','0:v:0','-map','1:a:0','-frames:v',str(FRAME_COUNT),
             '-c:v','libx264','-preset',args.preset,'-crf',str(args.crf),'-threads','4','-pix_fmt','yuv420p','-profile:v','high',
             '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
             '-c:a','aac','-b:a','192k','-ar','48000','-ac','2','-t',str(DURATION),'-movflags','+faststart',str(args.output)]
    print(f'Rendering {FRAME_COUNT} deterministic frames at {FPS} fps…',flush=True)
    started=time.time()
    proc=subprocess.Popen(command,stdin=subprocess.PIPE,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
    poster=None
    try:
        for index in range(FRAME_COUNT):
            t=index/FPS
            frame=scene.render(t)
            if index==round(12.8*FPS):poster=frame.copy()
            proc.stdin.write(frame.tobytes())
            if (index+1)%60==0:print(f'  {index+1}/{FRAME_COUNT} frames ({(index+1)/FPS:.1f}s timeline)',flush=True)
        proc.stdin.close()
        stderr=proc.stderr.read().decode('utf-8','replace')
        status=proc.wait()
        if status:raise RuntimeError(f'FFmpeg encode failed: {stderr[-4000:]}')
    except Exception:
        if proc.poll() is None:proc.kill()
        raise
    if poster is not None:
        poster_path=args.output.parent/'poster.jpg'
        cv2.imwrite(str(poster_path),poster,[cv2.IMWRITE_JPEG_QUALITY,94])
    metadata=probe_video(args.output)
    # A full decode is a separate quality gate, not merely a metadata check.
    decode=subprocess.run(['ffmpeg','-v','error','-i',str(args.output),'-f','null','-'],capture_output=True,text=True)
    if decode.returncode:raise RuntimeError('Full decode validation failed: '+decode.stderr[-3000:])
    print(f'RENDER_OK {args.output} ({time.time()-started:.1f}s)')
    print(json.dumps(metadata,indent=2))

if __name__=='__main__':main()
