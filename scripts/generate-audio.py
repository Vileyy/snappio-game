#!/usr/bin/env python3
"""Synthesizes all SNAPPIO audio (original, CC0 / project-owned) from scratch.

Outputs compressed assets into assets/audio/:
  music/main_loop.m4a   - 40s seamless calm marimba/kalimba loop
  sfx/<name>.mp3        - 20 short UI/gameplay sound effects
                          (12 base + 8 per-theme surface variants)

Requirements: python3 (stdlib only) + ffmpeg (aac + libmp3lame).
Usage: python3 scripts/generate-audio.py
"""
import math
import os
import random
import struct
import subprocess
import tempfile
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "audio")
SFX_OUT = os.path.join(OUT, "sfx")
TMP = tempfile.mkdtemp(prefix="snappio-audio-")
SR = 32000  # music sample rate
SFX_SR = 44100
random.seed(7)


def write_wav(path, samples, sr, channels=1):
    """samples: list of floats in [-1, 1], interleaved if channels > 1."""
    with wave.open(path, "wb") as w:
        w.setnchannels(channels)
        w.setsampwidth(2)
        w.setframerate(sr)
        frames = bytearray()
        for s in samples:
            v = max(-1.0, min(1.0, s))
            frames += struct.pack("<h", int(v * 32767))
        w.writeframes(bytes(frames))


def encode(src, dst, codec_args):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", src, *codec_args, dst],
        check=True,
    )


def midi(n):
    return 440.0 * (2.0 ** ((n - 69) / 12.0))


# ----------------------------------------------------------------------------
# MUSIC
# ----------------------------------------------------------------------------
BPM = 96.0
BEAT = 60.0 / BPM
BAR = BEAT * 4
BARS = 16
DURATION = BAR * BARS  # 40.0 s
N = int(DURATION * SR)

# C major, warm and relaxing: Cmaj7 - Am7 - Fmaj7 - G6 (two bars each?) one bar each
PROGRESSION = [
    ("C", [48, 55, 60, 64, 67]),
    ("Am", [45, 52, 57, 60, 64]),
    ("F", [41, 48, 53, 57, 60]),
    ("G", [43, 50, 55, 59, 62]),
    ("C", [48, 55, 60, 64, 67]),
    ("Am", [45, 52, 57, 60, 64]),
    ("F", [41, 48, 53, 57, 60]),
    ("G", [43, 50, 55, 59, 64]),
]

# Precompute wavetable for soft pluck (kalimba-ish): fundamental + partials
PLUCK_PARTIALS = [(1.0, 1.0, 3.2), (2.0, 0.28, 5.5), (3.01, 0.12, 8.0), (4.2, 0.05, 12.0)]


def synth_pluck(freq, dur, amp=0.3):
    n = int(dur * SR)
    out = [0.0] * n
    w = 2.0 * math.pi * freq / SR
    attack = 0.004
    for i in range(n):
        t = i / SR
        env = min(1.0, t / attack)
        s = 0.0
        for mult, a, decay in PLUCK_PARTIALS:
            s += a * math.exp(-t * decay) * math.sin(w * mult * i)
        out[i] = s * env * amp
    return out


def synth_bell(freq, dur, amp=0.2):
    n = int(dur * SR)
    out = [0.0] * n
    w = 2.0 * math.pi * freq / SR
    parts = [(1.0, 1.0, 2.2), (2.76, 0.3, 4.5), (5.4, 0.12, 7.0)]
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.003) * math.exp(-t * 1.0)
        s = 0.0
        for mult, a, decay in parts:
            s += a * math.exp(-t * decay) * math.sin(w * mult * i)
        out[i] = s * env * amp
    return out


def mix_circular(left, right, start_idx, mono, pan=0.5):
    """Adds mono samples into circular stereo buffers (wraps -> seamless loop)."""
    gl = math.cos(pan * math.pi / 2.0)
    gr = math.sin(pan * math.pi / 2.0)
    n = len(left)
    for j, s in enumerate(mono):
        idx = (start_idx + j) % n
        left[idx] += s * gl
        right[idx] += s * gr


def build_music():
    left = [0.0] * N
    right = [0.0] * N
    rng = random.Random(42)

    # 1) Warm pad + bass (per bar, circularly wrapped so tails cross the loop seam)
    for bar in range(BARS):
        chord = PROGRESSION[bar % len(PROGRESSION)][1]
        bar_start = int(bar * BAR * SR)
        bar_len = int(BAR * SR)
        roots = [midi(chord[0]), midi(chord[0] - 12 + 12)]  # root & upper root
        bass_f = midi(chord[0] - 12)
        # pad chord: slow attack, release tail wraps around
        pad_len = int((BAR + 0.9) * SR)
        for note in chord[1:]:
            f = midi(note)
            detune = 1.0 + (rng.random() - 0.5) * 0.004
            w = 2.0 * math.pi * f * detune / SR
            for i in range(pad_len):
                t = i / SR
                env = min(1.0, t / 0.55) * min(1.0, max(0.0, (BAR + 0.9 - t) / 0.9))
                s = (math.sin(w * i) + 0.25 * math.sin(2 * w * i)) * env * 0.034
                idx = (bar_start + i) % N
                left[idx] += s * 0.95
                right[idx] += s * 0.95 * (1.0 + 0.02 * math.sin(i * 0.0003))
        # soft bass on beat 1 and 3
        for b in (0, 2):
            start = bar_start + int(b * BEAT * SR)
            dur = BEAT * 1.6
            n = int(dur * SR)
            w = 2.0 * math.pi * bass_f / SR
            for i in range(n):
                t = i / SR
                env = min(1.0, t / 0.02) * math.exp(-t * 2.2)
                s = (math.sin(w * i) + 0.18 * math.sin(2 * w * i)) * env * 0.2
                idx = (start + i) % N
                left[idx] += s
                right[idx] += s

        # 2) Arpeggio plucks in 8th notes, pentatonic/chord tones, kalimba pattern
        chord_high = [n + 12 for n in chord[1:]] + [chord[1] + 24]
        pattern = [0, 2, 1, 3, 2, 4, 1, 3]
        for step in range(8):
            if bar % 8 == 7 and step in (5, 7):
                continue
            note = chord_high[pattern[step] % len(chord_high)]
            if (bar * 8 + step) % 5 == 0:
                note += 12 if note + 12 <= 84 else 0
            start = bar_start + int(step * BEAT * 0.5 * SR)
            dur = 1.1
            mono = synth_pluck(midi(note), dur, amp=0.14 if step % 2 == 0 else 0.10)
            pan = 0.35 if step % 2 == 0 else 0.65
            mix_circular(left, right, start, mono, pan)
            # gentle feedback echo (dotted 8th) for space
            delay = int(BEAT * 0.75 * SR)
            mix_circular(left, right, (start + delay) % N, [s * 0.28 for s in mono], 1 - pan)

        # 3) Shaker on off-beats (very soft high-passed noise)
        for step in range(8):
            if step % 2 == 0:
                continue
            start = bar_start + int(step * BEAT * 0.5 * SR)
            n = int(0.07 * SR)
            last = 0.0
            for i in range(n):
                t = i / SR
                env = min(1.0, t / 0.004) * math.exp(-t * 48.0)
                noise = rng.uniform(-1, 1)
                hp = noise - last
                last = noise
                s = hp * env * 0.022
                idx = (start + i) % N
                left[idx] += s * 0.8
                right[idx] += s * 0.6

    # 4) Sparse bell melody (two 8-bar phrases), adds character without clutter
    melody_scale = [72, 74, 76, 79, 81, 84, 86, 88]  # C major pentatonic-ish
    phrase_a = [
        (0.0, 76), (1.5, 79), (2.5, 76), (4.0, 72), (5.5, 74), (6.5, 76),
        (8.0, 81), (9.5, 79), (10.5, 76), (12.0, 74), (13.5, 72), (14.5, 74),
    ]
    phrase_b = [
        (0.0, 79), (1.5, 81), (2.5, 84), (4.0, 81), (5.5, 79), (6.5, 76),
        (8.0, 74), (9.5, 76), (10.5, 79), (12.0, 72), (13.0, 74), (14.0, 76),
    ]
    for section, phrase in enumerate((phrase_a, phrase_b)):
        base = section * 8 * BAR
        for (beat_pos, note) in phrase:
            start = int((base + beat_pos * BEAT) * SR)
            mono = synth_bell(midi(note), 1.6, amp=0.075)
            mix_circular(left, right, start, mono, 0.5)
            mix_circular(left, right, (start + int(BEAT * 1.0 * SR)) % N, [s * 0.3 for s in mono], 0.3)
            mix_circular(left, right, (start + int(BEAT * 2.0 * SR)) % N, [s * 0.12 for s in mono], 0.7)

    # Gentle master: soft clip + normalize peak to 0.82 (keeps loop seamless)
    peak = max(max(abs(v) for v in left), max(abs(v) for v in right))
    gain = 0.82 / peak if peak > 0 else 1.0
    out = [0.0] * (N * 2)
    for i in range(N):
        out[2 * i] = math.tanh(left[i] * gain * 1.05)
        out[2 * i + 1] = math.tanh(right[i] * gain * 1.05)
    return out


def render_music_variant(bpm, bars, progression, melody_shift, seed):
    """Second/third original loop: shared synthesis with a different tempo/key."""
    beat = 60.0 / bpm
    bar = beat * 4
    n = int(round(bar * bars * SR))
    left = [0.0] * n
    right = [0.0] * n
    rng = random.Random(seed)
    for b in range(bars):
        chord = progression[b % len(progression)]
        bar_start = int(b * bar * SR)
        bass_f = midi(chord[0] - 12)
        pad_len = int((bar + 0.8) * SR)
        for note in chord[1:]:
            f = midi(note)
            detune = 1.0 + (rng.random() - 0.5) * 0.004
            w = 2.0 * math.pi * f * detune / SR
            for i in range(pad_len):
                t = i / SR
                env = min(1.0, t / 0.5) * min(1.0, max(0.0, (bar + 0.8 - t) / 0.8))
                sample = (math.sin(w * i) + 0.22 * math.sin(2 * w * i)) * env * 0.03
                idx = (bar_start + i) % n
                left[idx] += sample * (0.92 + 0.04 * math.sin(i * 0.0004))
                right[idx] += sample * (0.92 - 0.04 * math.sin(i * 0.0004))
        for bpos in (0, 2):
            start = bar_start + int(bpos * beat * SR)
            length = int(beat * 1.5 * SR)
            w = 2.0 * math.pi * bass_f / SR
            for i in range(length):
                t = i / SR
                env = min(1.0, t / 0.02) * math.exp(-t * 2.4)
                sample = (math.sin(w * i) + 0.15 * math.sin(2 * w * i)) * env * 0.18
                idx = (start + i) % n
                left[idx] += sample
                right[idx] += sample
        chord_high = [note + 12 + melody_shift for note in chord[1:]]
        if not chord_high:
            continue
        pattern = [0, 2, 1, 3, 2, 4, 1, 3]
        steps = 8 if bpm <= 100 else 16
        step_len = beat * (0.5 if steps == 8 else 0.25)
        for step in range(steps):
            note = chord_high[pattern[step % len(pattern)] % len(chord_high)]
            if (b * steps + step) % 7 == 0:
                note += 12 if note + 12 <= 88 else 0
            start = bar_start + int(step * step_len * SR)
            mono = synth_pluck(midi(note), 0.9, amp=0.12 if step % 2 == 0 else 0.085)
            pan = 0.32 if step % 2 == 0 else 0.68
            mix_circular(left, right, start, mono, pan)
            mix_circular(left, right, (start + int(beat * 0.75 * SR)) % n,
                         [v * 0.24 for v in mono], 1 - pan)
        for step in range(8, steps):
            # tiny offbeat click only in the brighter/faster variant
            if step % 2 == 0:
                continue
            start = bar_start + int(step * step_len * SR)
            mono = synth_bell(midi(chord_high[0] + 12), 0.18, amp=0.025)
            mix_circular(left, right, start, mono, 0.55 if step % 4 == 1 else 0.45)
    # sparse bell motif every 4 bars, shifted with the key
    motif = [(0.0, 76), (1.5, 79), (2.5, 76), (4.0, 72), (5.5, 74), (6.5, 76)]
    for phrase in range(max(1, bars // 4)):
        base = phrase * 4 * bar
        for beat_pos, note in motif:
            start = int((base + beat_pos * beat) * SR) % n
            mono = synth_bell(midi(note + melody_shift), 1.4, amp=0.065)
            mix_circular(left, right, start, mono, 0.5)
            mix_circular(left, right, (start + int(beat * SR)) % n,
                         [v * 0.28 for v in mono], 0.35)
    peak = max(max(abs(v) for v in left), max(abs(v) for v in right))
    gain = 0.82 / peak if peak > 0 else 1.0
    out = [0.0] * (n * 2)
    for i in range(n):
        out[2 * i] = math.tanh(left[i] * gain * 1.05)
        out[2 * i + 1] = math.tanh(right[i] * gain * 1.05)
    return out, n / SR


# ----------------------------------------------------------------------------
# SFX
# ----------------------------------------------------------------------------
def sfx(duration, fn, sr=SFX_SR):
    n = int(duration * sr)
    out = [0.0] * n
    for i in range(n):
        t = i / sr
        out[i] = fn(t, i, sr)
    peak = max(abs(v) for v in out) or 1.0
    return [v / peak * 0.85 for v in out]


def bell_tone(freq, t, decay=6.0, amp=1.0):
    w = 2 * math.pi * freq
    return amp * math.exp(-t * decay) * (
        math.sin(w * t) + 0.3 * math.exp(-t * decay * 1.8) * math.sin(2.76 * w * t)
    )


def chirp(f0, f1, dur, decay=9.0, partial=0.2):
    def fn(t, i, sr):
        x = min(1.0, t / dur)
        f = f0 * (f1 / f0) ** x
        # phase integral approximation for exponential sweep
        phase = 2 * math.pi * f0 * dur * ((f1 / f0) ** x - 1.0) / math.log(f1 / f0)
        return math.exp(-t * decay) * (math.sin(phase) + partial * math.sin(2 * phase))
    return fn


def build_sfx():
    import random as py_random

    def noise_burst(decay=30.0, seed=3):
        r = py_random.Random(seed)

        def fn(t, i, sr):
            return math.exp(-t * decay) * (r.uniform(-1, 1) * 0.6)
        return fn

    def sum_fn(*fns):
        def fn(t, i, sr):
            return sum(f(t, i, sr) for f in fns)
        return fn

    def shifted(delay, fn):
        def wrapped(t, i, sr):
            if t < delay:
                return 0.0
            return fn(t - delay, i, sr)
        return wrapped

    tap = sfx(0.12, sum_fn(
        lambda t, i, sr: math.exp(-t * 55) * math.sin(2 * math.pi * (700 + 400 * t) * t),
        lambda t, i, sr: math.exp(-t * 120) * math.sin(2 * math.pi * 1500 * t) * 0.25,
    ))
    select = sfx(0.16, sum_fn(
        chirp(520, 900, 0.16, 14.0, 0.15),
        shifted(0.02, lambda t, i, sr: 0.25 * math.exp(-t * 30) * math.sin(2 * math.pi * 1320 * t)),
    ))
    pick = sfx(0.08, sum_fn(
        lambda t, i, sr: math.exp(-t * 70) * math.sin(2 * math.pi * (1100 + 900 * t) * t),
    ))
    snap = sfx(0.3, sum_fn(
        lambda t, i, sr: math.exp(-t * 60) * math.sin(2 * math.pi * 220 * t) * 0.9,
        noise_burst(70.0, 5),
        shifted(0.015, lambda t, i, sr: bell_tone(1174.7, t, 14.0, 0.55)),
        shifted(0.015, lambda t, i, sr: bell_tone(1760.0, t, 16.0, 0.3)),
    ))
    # correct: 3-note rising bright arpeggio
    correct = sfx(0.5, sum_fn(
        lambda t, i, sr: bell_tone(783.99, t, 9.0, 0.8),
        shifted(0.075, lambda t, i, sr: bell_tone(987.77, t, 9.0, 0.85)),
        shifted(0.15, lambda t, i, sr: bell_tone(1318.5, t, 8.0, 0.9)),
    ))
    # wrong: gentle descending boop (not harsh)
    def low_boop(f, delay):
        def fn(t, i, sr):
            tt = t - delay
            if tt < 0:
                return 0.0
            env = min(1.0, tt / 0.01) * math.exp(-tt * 9.0)
            w = 2 * math.pi * f
            return env * (math.sin(w * tt) + 0.35 * math.sin(2 * w * tt) + 0.12 * math.sin(3 * w * tt))
        return fn
    wrong = sfx(0.36, sum_fn(low_boop(329.63, 0.0), low_boop(246.94, 0.11)))
    # complete: 6-note celebratory fanfare + shimmer
    notes = [72, 76, 79, 84, 88, 91]
    fns = []
    for idx, n in enumerate(notes):
        f = midi(n + 12 if idx >= 3 else n)
        fns.append(shifted(idx * 0.085, lambda t, i, sr, f=f: bell_tone(f, t, 4.5, 0.9)))
    for idx, f in enumerate([1568.0, 1975.5, 2349.3]):
        fns.append(shifted(0.55 + idx * 0.06, lambda t, i, sr, f=f: bell_tone(f, t, 5.0, 0.35)))
    fns.append(shifted(0.5, lambda t, i, sr: 0.25 * math.exp(-t * 3.0) * math.sin(2 * math.pi * 130.81 * t)))
    complete = sfx(1.9, sum_fn(*fns))

    def shimmer(t, i, sr, seed=9):
        r = py_random.Random(seed + i // 2000)
        return math.exp(-t * 5.5) * r.uniform(-1, 1) * 0.25
    star = sfx(0.42, sum_fn(
        shifted(0.0, lambda t, i, sr: bell_tone(1318.5, t, 8.0, 0.9)),
        shifted(0.07, lambda t, i, sr: bell_tone(1975.5, t, 10.0, 0.7)),
        shimmer,
    ))
    # transition: airy whoosh (smooth filtered noise)
    def whoosh(t, i, sr):
        x = t / 0.38
        env = math.sin(math.pi * min(1.0, x)) ** 1.6
        n = math.sin(i * 0.37) * math.sin(i * 0.113) * 0.5 + math.sin(i * 0.71) * 0.2
        return env * n * (0.4 + 0.6 * x)
    transition = sfx(0.38, whoosh)
    hint = sfx(0.6, sum_fn(
        shifted(0.0, lambda t, i, sr: bell_tone(1568.0, t, 9.0, 0.8)),
        shifted(0.1, lambda t, i, sr: bell_tone(2093.0, t, 9.0, 0.7)),
        shifted(0.2, lambda t, i, sr: bell_tone(2637.0, t, 9.0, 0.6)),
    ))
    pause = sfx(0.22, sum_fn(low_boop(523.25, 0.0), low_boop(392.0, 0.07)))
    resume = sfx(0.22, sum_fn(
        shifted(0.0, lambda t, i, sr: bell_tone(392.0, t, 14.0, 0.7)),
        shifted(0.07, lambda t, i, sr: bell_tone(523.25, t, 14.0, 0.8)),
    ))

    # Per-theme surface variants (wood / ceramic / fabric / airy).
    # One snap + one correct variant per profile keeps room feedback distinct
    # while reusing the same synthesis primitives and fixed seeds.
    def wood_knock(freq=168.0, decay=44.0, amp=1.0):
        def fn(t, i, sr):
            w = 2 * math.pi * freq
            body = math.exp(-t * decay) * (math.sin(w * t) + 0.35 * math.sin(2.3 * w * t))
            click = math.exp(-t * 180.0) * math.sin(2 * math.pi * 840.0 * t) * 0.3
            return amp * (body + click)
        return fn

    def soft_noise(decay=28.0, seed=27):
        r = py_random.Random(seed)
        x = 0.0

        def fn(t, i, sr):
            nonlocal x
            x += 0.06 * (r.uniform(-1, 1) - x)
            return math.exp(-t * decay) * x * 3.0
        return fn

    def airy_noise(seed=23):
        r = py_random.Random(seed)
        x = 0.0

        def fn(t, i, sr):
            nonlocal x
            x += 0.02 * (r.uniform(-1, 1) - x)
            env = min(1.0, t / 0.03) * math.exp(-t * 11.0)
            return env * x * 3.0 * (0.5 + 0.5 * math.sin(2 * math.pi * 5.0 * t))
        return fn

    snap_wood = sfx(0.24, sum_fn(
        wood_knock(168.0, 44.0),
        noise_burst(120.0, 11),
        shifted(0.012, lambda t, i, sr: bell_tone(880.0, t, 22.0, 0.25)),
    ))
    snap_ceramic = sfx(0.2, sum_fn(
        lambda t, i, sr: bell_tone(1480.0, t, 28.0, 0.8),
        shifted(0.012, lambda t, i, sr: bell_tone(2217.4, t, 34.0, 0.45)),
        noise_burst(170.0, 13),
    ))
    snap_fabric = sfx(0.22, sum_fn(
        lambda t, i, sr: math.exp(-t * 34.0) * math.sin(2 * math.pi * 124.0 * t),
        soft_noise(32.0, 17),
        shifted(0.03, lambda t, i, sr: bell_tone(440.0, t, 26.0, 0.18)),
    ))
    snap_airy = sfx(0.26, sum_fn(
        airy_noise(23),
        shifted(0.01, lambda t, i, sr: bell_tone(1174.66, t, 18.0, 0.55)),
        lambda t, i, sr: 0.25 * math.exp(-t * 30.0) * math.sin(2 * math.pi * 587.33 * t),
    ))

    correct_wood = sfx(0.52, sum_fn(
        lambda t, i, sr: bell_tone(523.25, t, 12.0, 0.7),
        shifted(0.07, lambda t, i, sr: bell_tone(659.25, t, 12.0, 0.8)),
        shifted(0.14, lambda t, i, sr: bell_tone(783.99, t, 11.0, 0.9)),
        wood_knock(196.0, 46.0, 0.35),
    ))
    correct_ceramic = sfx(0.42, sum_fn(
        lambda t, i, sr: bell_tone(1046.5, t, 15.0, 0.75),
        shifted(0.065, lambda t, i, sr: bell_tone(1318.5, t, 15.0, 0.8)),
        shifted(0.13, lambda t, i, sr: bell_tone(1568.0, t, 14.0, 0.85)),
        lambda t, i, sr: bell_tone(2217.4, t, 30.0, 0.2),
    ))
    correct_fabric = sfx(0.5, sum_fn(
        shifted(0.0, lambda t, i, sr: 0.85 * min(1.0, t / 0.012) * math.exp(-t * 8.0) * math.sin(2 * math.pi * 392.0 * t)),
        shifted(0.09, lambda t, i, sr: 0.9 * min(1.0, t / 0.012) * math.exp(-t * 8.0) * math.sin(2 * math.pi * 523.25 * t)),
        soft_noise(28.0, 27),
    ))
    correct_airy = sfx(0.55, sum_fn(
        lambda t, i, sr: bell_tone(1174.66, t, 10.0, 0.7),
        shifted(0.08, lambda t, i, sr: bell_tone(1567.98, t, 10.0, 0.75)),
        shifted(0.16, lambda t, i, sr: bell_tone(2093.0, t, 9.0, 0.8)),
        airy_noise(31),
    ))

    return {
        "tap": tap, "select": select, "pick": pick, "snap": snap, "correct": correct,
        "wrong": wrong, "complete": complete, "star": star, "transition": transition,
        "hint": hint, "pause": pause, "resume": resume,
        "snapWood": snap_wood, "snapCeramic": snap_ceramic,
        "snapFabric": snap_fabric, "snapAiry": snap_airy,
        "correctWood": correct_wood, "correctCeramic": correct_ceramic,
        "correctFabric": correct_fabric, "correctAiry": correct_airy,
    }


def main():
    os.makedirs(SFX_OUT, exist_ok=True)
    print("Synthesizing music loop (%.1fs)..." % DURATION)
    music = build_music()
    music_wav = os.path.join(TMP, "main_loop.wav")
    write_wav(music_wav, music, SR, channels=2)
    encode(music_wav, os.path.join(OUT, "main_loop.m4a"),
           ["-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart"])
    cozy_progression = [
        [50, 57, 62, 66, 69], [47, 54, 59, 62, 66],
        [43, 50, 55, 59, 62], [45, 52, 57, 61, 64],
    ]
    bright_progression = [
        [45, 52, 57, 60, 64], [41, 48, 53, 57, 60],
        [43, 50, 55, 59, 62], [40, 47, 52, 55, 59],
    ]
    variants = [
        ("cozy_loop", 80.0, 14, cozy_progression, 2, 77),
        ("bright_loop", 118.0, 20, bright_progression, 5, 91),
    ]
    for name, bpm, bars, progression, shift, seed in variants:
        print("Synthesizing %s..." % name)
        samples, duration = render_music_variant(bpm, bars, progression, shift, seed)
        wav = os.path.join(TMP, name + ".wav")
        write_wav(wav, samples, SR, channels=2)
        encode(wav, os.path.join(OUT, name + ".m4a"),
               ["-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart"])
        print("  %.1fs" % duration)
    print("Synthesizing SFX...")
    for name, samples in build_sfx().items():
        wav = os.path.join(TMP, name + ".wav")
        write_wav(wav, samples, SFX_SR, channels=1)
        encode(wav, os.path.join(SFX_OUT, name + ".mp3"),
               ["-c:a", "libmp3lame", "-b:a", "80k", "-ar", "44100", "-ac", "1"])
    print("Done. Files in", OUT)


if __name__ == "__main__":
    main()
