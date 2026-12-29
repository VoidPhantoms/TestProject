#!/usr/bin/env python3
"""Create an original, royalty-free procedural ambient bed for Celestial Archive."""
from __future__ import annotations
import argparse
import math
import wave
from pathlib import Path
import numpy as np


def make_audio(path: Path, duration: float = 13.6, sample_rate: int = 48000, seed: int = 842713) -> None:
    rng = np.random.default_rng(seed)
    n = int(round(duration * sample_rate))
    t = np.arange(n, dtype=np.float64) / sample_rate
    left = np.zeros(n, dtype=np.float64)
    right = np.zeros(n, dtype=np.float64)

    # A slow, warm subharmonic bed with no recognizable borrowed melody.
    breathe = 0.62 + 0.38 * np.sin(2 * np.pi * 0.075 * t - 0.8) ** 2
    for freq, amp, pan, phase in [
        (55.00, .095, -.28, .2), (82.41, .061, .22, 1.0),
        (110.00, .038, .06, 2.2), (164.81, .019, -.10, .7),
        (220.00, .010, .30, 1.4),
    ]:
        tone = amp * breathe * (np.sin(2*np.pi*freq*t + phase) + .22*np.sin(2*np.pi*freq*2.003*t + phase*.7))
        left += tone * (1-pan)*.72
        right += tone * (1+pan)*.72

    # Soft high-frequency air, interpolated from slow noise so it never sounds harsh.
    knots = rng.normal(0, 1, int(duration*35)+2)
    noise = np.interp(t, np.linspace(0, duration, len(knots)), knots)
    air_env = .012 * (.5 + .5*np.sin(2*np.pi*.11*t + 1.7))
    left += noise * air_env
    right += np.roll(noise, int(.013*sample_rate)) * air_env * .94

    # Delicate bell events align with the book opening, the tower forming, and lantern reveal.
    events = [
        (1.35, 659.25, .055), (2.75, 783.99, .060),
        (4.95, 987.77, .052), (6.85, 1174.66, .047),
        (8.95, 880.00, .050), (10.45, 1318.51, .045),
        (11.65, 987.77, .048), (12.55, 1567.98, .036),
    ]
    for onset, freq, amp in events:
        start = int(onset * sample_rate)
        length = min(n-start, int(2.25*sample_rate))
        if length <= 0:
            continue
        tt = np.arange(length, dtype=np.float64) / sample_rate
        env = np.exp(-tt*2.55) * (1-np.exp(-tt*45))
        bell = amp * env * (
            np.sin(2*np.pi*freq*tt) + .34*np.sin(2*np.pi*freq*2.71*tt + .2)
            + .16*np.sin(2*np.pi*freq*4.08*tt + .8)
        )
        pan = math.sin(onset*1.7) * .34
        left[start:start+length] += bell * (1-pan)
        right[start:start+length] += bell * (1+pan)

    # Long, quiet lift into the final reveal, then a gentle release.
    lift = .82 + .18*np.sin(np.pi*np.clip(t/duration, 0, 1))
    tail = np.ones(n, dtype=np.float64)
    fade_n = int(.55*sample_rate)
    tail[-fade_n:] = np.linspace(1, 0, fade_n)
    left *= lift*tail
    right *= lift*tail
    peak = max(float(np.max(np.abs(left))), float(np.max(np.abs(right))), 1e-9)
    scale = .78 / peak
    stereo = np.column_stack((left*scale, right*scale))
    pcm = np.clip(stereo*32767, -32768, 32767).astype('<i2')
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), 'wb') as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm.tobytes())


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path, default=Path('dist/ambient.wav'))
    parser.add_argument('--duration', type=float, default=13.6)
    parser.add_argument('--seed', type=int, default=842713)
    args = parser.parse_args()
    make_audio(args.output, args.duration, seed=args.seed)
    print(f'Wrote {args.output} ({args.duration:.2f}s, 48 kHz stereo)')

if __name__ == '__main__':
    main()
