"""Mix the original CLEAR voice with a short ascending bell cue."""
from pathlib import Path
import wave

import numpy as np

root = Path(__file__).resolve().parents[1]
rate = 22050
with wave.open(str(root / 'scripts/assets/clear-voice-source.wav'), 'rb') as source:
    assert source.getframerate() == rate and source.getnchannels() == 1
    voice = np.frombuffer(source.readframes(source.getnframes()), dtype='<i2').astype(np.float64) / 32768

duration = 1.45
sound = np.zeros(round(rate * duration), dtype=np.float64)
start = round(.13 * rate)
sound[start:start + len(voice)] += voice * .72

for when, frequency in [(0, 587.33), (.12, 739.99), (.24, 880), (.39, 1174.66)]:
    length = round(.4 * rate)
    t = np.arange(length) / rate
    envelope = (1 - np.exp(-t * 80)) * np.exp(-t * 8)
    bell = (np.sin(2 * np.pi * frequency * t)
            + .35 * np.sin(2 * np.pi * frequency * 2 * t)
            + .12 * np.sin(2 * np.pi * frequency * 3 * t))
    offset = round(when * rate)
    sound[offset:offset + length] += bell * envelope * .12

fade = min(len(sound), round(.2 * rate))
sound[-fade:] *= np.linspace(1, 0, fade)
sound = np.clip(sound, -.95, .95)
destination = root / 'audio/clear.wav'
with wave.open(str(destination), 'wb') as output:
    output.setnchannels(1)
    output.setsampwidth(2)
    output.setframerate(rate)
    output.writeframes((sound * 32767).astype('<i2').tobytes())
print(destination)
