"""Turnuva salonu ve maç seslerini üretir → public/ses/*.mp3 (25.12 kullanıcı onaylı deneme videosunun sesleri).

Ham sesler `earshot` aracıyla yapılır (kayıt indirilmez, kredi harcanmaz); burada kırpılır, salon yankısı eklenir,
küçültülür. Kullanım (numpy + scipy + ffmpeg gerekir):
  1) earshot make --help  → HAM listesindeki her ses `<ham klasör>/<ad>.wav` olarak üretilir
  2) python scripts/ses-uret.py <ham klasör>
"""
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

# ham dosya adı → earshot tasarımı (sondaki rakam = seed)
HAM = {"clash": "clash/sword", "step": "step/wood", "stomp": "step/floorboard", "swing": "swing/blade", "app": "applause/audience",
       "cheer": "crowd/cheer", "murmur": "cafe/busy", "chime": "notify/pair"}
SR = 48000
RAW, OUT = Path(sys.argv[1]), Path(__file__).parent.parent / "public" / "ses"
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(7)


def load(name):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(RAW / f"{name}.wav"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float)
    return x / np.abs(x).max()


def filt(x, f, kind):
    return sosfilt(butter(2, f, kind, fs=SR, output="sos"), x)


def speed(x, r):
    return np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)


n = int(1.7 * SR)
ROOM = np.array([filt(filt(c, 3800, "low"), 180, "high") for c in rng.standard_normal((2, n)) * np.exp(-np.arange(n) / SR * 4.2)])
ROOM /= np.sqrt((ROOM**2).sum(1, keepdims=True))


def room(x, wet, tail=0.9):  # salon yankısı (mono), kuyruk yumuşak biter
    y = np.concatenate([x, np.zeros(int(tail * SR))])
    y = y + wet * fftconvolve(y, ROOM[0])[: len(y)]
    k = int(0.4 * SR)
    y[-k:] *= np.linspace(1, 0, k)
    return y


def save(name, x, peak=0.9, rate="48k"):
    x = x / np.abs(x).max() * peak
    tmp = OUT / f"_{name}.wav"
    wavfile.write(tmp, SR, (x.T * 32767).astype(np.int16))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-c:a", "libmp3lame", "-b:a", rate, "-map_metadata", "-1", str(OUT / f"{name}.mp3")], check=True)
    tmp.unlink()


def beep(d, f):
    t = np.arange(int(d * SR)) / SR
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.18 * np.sin(6 * np.pi * f * t)
    return x * np.minimum(1, t / 0.004) * np.minimum(1, (d - t) / 0.03) / 1.5


clash = [filt(load(f"clash{i}"), 1400, "high")[int(0.05 * SR):] for i in range(4)]
clash = [c / np.abs(c).max() for c in clash]
app, cheer = [load("app0"), load("app1")], [load("cheer0"), load("cheer1")]
for i in range(4):
    save(f"kilic-{i}", room(clash[i], 0.4))
    save(f"ayak-{i}", filt(load(f"step{i}"), 90, "high"))
for i in range(2):
    save(f"hamle-{i}", room(load(f"stomp{i}"), 0.18, 0.5))
    save(f"savur-{i}", load(f"swing{i}"))
    save(f"alkis-{i}", room(app[i], 0.25))
save("cihaz", room(beep(0.62, 2350), 0.25, 0.7))
save("cihaz-beyaz", room(beep(0.62, 1750), 0.25, 0.7))
save("anons", room(speed(load("chime"), 0.9), 0.8, 1.0))

final = np.zeros(int(6.2 * SR))
for x, at, g in [(cheer[0], 0, 0.55), (cheer[1], 0.15, 0.35), (app[0], 0.35, 0.5), (app[1], 1.45, 0.35), (app[0], 2.6, 0.3)]:
    i = int(at * SR)
    x = x[: len(final) - i]
    final[i : i + len(x)] += x * g
final[-int(1.5 * SR):] *= np.linspace(1, 0, int(1.5 * SR))
save("tezahurat", final)

# Salon: 20 sn'lik uğultu + uzak pistler. Uçları birbirine bağlı (dairesel) → döngüde ek yeri duyulmaz.
N = 20 * SR
far = np.zeros((2, N))


def put(x, t, g, pan):
    k = (int(t * SR) + np.arange(len(x))) % N
    far[0, k] += x * g * np.cos(pan * np.pi / 2)
    far[1, k] += x * g * np.sin(pan * np.pi / 2)


t = 0.3
while t < 19:
    pan = rng.uniform(0.05, 0.95)
    for j in range(rng.integers(1, 4)):
        put(speed(clash[rng.integers(4)], rng.uniform(0.95, 1.3)), t + j * rng.uniform(0.12, 0.3), rng.uniform(0.04, 0.085), pan)
    if rng.random() < 0.4:
        put(beep(0.5, rng.choice([2100, 2350, 2600])), t + rng.uniform(0.5, 0.8), 0.022, pan)
    if rng.random() < 0.2:
        put(app[1], t + 1, 0.09, pan)
    t += rng.uniform(1.0, 2.2)
circ = lambda x, h: np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(h, N), N)
mur = load("murmur")[:N]
hall = []
for ch, shift in ((0, 0), (1, 7 * SR)):
    m = np.tile(np.roll(mur, -shift), 2)
    m = filt(filt(m, 1500, "low"), 130, "high")[N:]
    f = filt(np.tile(far[ch], 2), 3000, "low")[N:]
    hall.append(m / np.sqrt((m**2).mean()) * 0.034 + 0.35 * f + circ(f, ROOM[ch]))
hall = np.array(hall)
print("salon tepe", np.abs(hall).max().round(3))
pad = SR // 4  # döngü 0.25–20.25 sn arasında çalınır; pay, mp3 kodlayıcının uçlara eklediği boşluğu dışarıda bırakır
save("salon", np.concatenate([hall[:, -pad:], hall, hall[:, :pad]], 1), 0.8, "72k")
print("toplam KB", sum(f.stat().st_size for f in OUT.glob("*.mp3")) // 1024)
