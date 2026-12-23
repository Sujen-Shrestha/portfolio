"""Speaks the game's lines in one language and packs them into src/game/assets/voices-<language>.{mp3,json}.

Needs: pip install piper-tts, ffmpeg, and a voice (.onnx and .onnx.json) from https://huggingface.co/rhasspy/piper-voices
  ne: ne/ne_NP/google/medium    en: en/en_GB/vctk/medium
Run: python tools/voices/build.py ne path/to/ne_NP-google-medium.onnx
"""
import json, subprocess, sys, tempfile, wave
from pathlib import Path
from piper import PiperVoice, SynthesisConfig

# line: (text, speakers, speed, pitch). Several speakers give several takes;
# these are the ones a speech recogniser understood best.
NEPALI = {
    "mama": ("मामा आयो!", [0, 3, 7, 11], 0.95, 1.12),
    "mamarun": ("मामा आयो, भाग!", [0, 11, 9], 1.08, 1.12),
    "stop": ("ए, रोक!", [3, 5], 1.08, 0.94),
    "caught": ("पक्राउ परिस्!", [7, 0], 1.08, 0.94),
    "ouch": ("ऐया!", [16, 14, 9], 1.08, 1.1),
    "ammai": ("आम्मै!", [16, 11, 0], 1.08, 1.12),
    "phew": ("जोगियो!", [0, 11, 7], 1.08, 1.12),
    "hurray": ("हुर्रे!", [9, 5], 1.08, 1.18),
    "yes": ("यस्तो पो!", [14, 9, 7], 1.08, 1.1),
    "taunt": ("लौ खा!", [16, 14, 5], 1.08, 0.96),
    "taunt2": ("के हेरेको?", [7, 16, 14], 1.08, 0.98),
    "mine": ("मेरो भयो!", [14, 11, 9], 1.08, 1.1),
    "first": ("पहिलो!", [16, 9, 5], 1.08, 1.12),
    "nostart": ("स्टार्ट भएन!", [11, 7, 3], 1.08, 1.05),
    "help": ("बचाऊ!", [16, 11, 9], 1.08, 1.15),
    "three": ("तीन", [14, 11, 9], 1.08, 1.0), "two": ("दुई", [14, 11, 3], 1.08, 1.0), "one": ("एक", [16, 14, 9], 1.08, 1.0), "go": ("जाऊँ!", [11, 7, 5], 1.08, 1.08),
    "lakeside": ("लेकसाइड, लेकसाइड!", [7, 5], 1.08, 1.06), "barahi": ("ताल बाराही, ताल बाराही!", [3, 16], 1.08, 1.04),
    "falls": ("पाताले छाँगो, पाताले छाँगो!", [7, 11], 1.08, 1.06), "stupa": ("शान्ति स्तूप, शान्ति स्तूप!", [5, 3], 1.08, 1.04),
    "museum": ("संग्रहालय, संग्रहालय!", [11, 7], 1.08, 1.06), "temple": ("विन्ध्यवासिनी, विन्ध्यवासिनी!", [16, 3], 1.08, 1.04),
    "sarangkot": ("सराङकोट, सराङकोट!", [7, 5], 1.08, 1.06),
}
# Speakers 87, 92 and 26 have Indian accents, the nearest this voice has to Nepali English.
ENGLISH = {
    "mama": ("Cops!", [92, 26, 87], 1.0, 1.08),
    "mamarun": ("It's the cops, run!", [26, 92, 87], 1.0, 1.08),
    "stop": ("Hey, stop!", [92, 26], 1.0, 0.95),
    "caught": ("You're under arrest!", [92, 26], 1.0, 0.95),
    "ouch": ("Ouch!", [26, 92, 87], 1.0, 1.08),
    "ammai": ("Oh no!", [26, 92, 87], 1.0, 1.1),
    "phew": ("That was close!", [92, 26, 87], 1.0, 1.08),
    "hurray": ("Brilliant!", [26, 92, 87], 1.0, 1.1),
    "yes": ("Oh yes!", [92, 26, 87], 1.0, 1.08),
    "taunt": ("Take that!", [26, 92], 1.0, 0.97),
    "taunt2": ("What are you looking at?", [92, 26], 0.95, 0.98),
    "mine": ("It's mine now!", [26, 87], 1.0, 1.08),
    "first": ("First place!", [92, 26, 87], 1.0, 1.08),
    "nostart": ("Come on, start!", [26, 92, 87], 1.0, 1.05),
    "help": ("Help me!", [92, 26, 87], 1.0, 1.12),
    "three": ("Three!", [92, 26], 1.0, 1.0), "two": ("Two!", [92, 26], 1.0, 1.0), "one": ("One!", [92, 26], 1.0, 1.0), "go": ("Let's go!", [92, 26], 1.0, 1.06),
    "lakeside": ("Lakeside, Lakeside!", [26, 92], 0.95, 1.05), "barahi": ("Barahi Temple, Barahi Temple!", [92, 26], 0.95, 1.04),
    "falls": ("Davis Falls, Davis Falls!", [26, 92], 0.95, 1.05), "stupa": ("Peace Stupa, Peace Stupa!", [92, 26], 0.95, 1.04),
    "museum": ("Mountain Museum, Mountain Museum!", [26, 92], 0.95, 1.05), "temple": ("Old temple, old temple!", [92, 26], 0.95, 1.04),
    "sarangkot": ("Sarangkot, Sarangkot!", [26, 92], 0.95, 1.05),
}
GAP = 0.12
out = Path(__file__).resolve().parents[2] / "src/game/assets"
language, model = sys.argv[1:3]
LINES = {"ne": NEPALI, "en": ENGLISH}[language]
voice = PiperVoice.load(model)
tmp = Path(tempfile.mkdtemp())
marks, parts, at = {}, [], 0.0
for name, (text, speakers, speed, pitch) in LINES.items():
    for n, speaker in enumerate(speakers):
        raw, wav = tmp / "raw.wav", tmp / f"{name}-{n}.wav"
        with wave.open(str(raw), "wb") as w:
            voice.synthesize_wav(text, w, syn_config=SynthesisConfig(speaker_id=speaker, length_scale=speed))
        # Trim silence, lift the pitch, then press it hard so it carries like a shout.
        trim = "silenceremove=start_periods=1:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse"
        fx = f"{trim},asetrate=22050*{pitch},aresample=24000,highpass=f=170,equalizer=f=2600:t=q:w=1:g=5,acompressor=threshold=-24dB:ratio=6:attack=3:release=60:makeup=8,alimiter=limit=0.9"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", fx, "-ac", "1", "-ar", "24000", wav], check=True)
        with wave.open(str(wav)) as w: length = w.getnframes() / w.getframerate()
        marks.setdefault(name, []).append([round(at, 3), round(length, 3)])
        parts.append(wav); at += length + GAP
listing = tmp / "list.txt"
silence = tmp / "gap.wav"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", str(GAP), silence], check=True)
listing.write_text("".join(f"file '{p}'\nfile '{silence}'\n" for p in parts))
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listing, "-c:a", "libmp3lame", "-b:a", "40k", out / f"voices-{language}.mp3"], check=True)
(out / f"voices-{language}.json").write_text(json.dumps(marks) + "\n")
print(len(parts), "takes,", round(at, 1), "s")
