# Voice credits

The shouts in `src/game/assets/voices-*.mp3` are synthetic speech, made with [Piper](https://github.com/OHF-Voice/piper1-gpl).
The game credits both sources on its settings page; keep that line when changing the voices.

| Language | Voice | Trained on | Licence |
|---|---|---|---|
| Nepali | `ne_NP-google-medium` | [OpenSLR 43](https://www.openslr.org/43/) | CC BY-SA 4.0 |
| English | `en_GB-vctk-medium` | [VCTK 0.92](https://datashare.ed.ac.uk/handle/10283/3443) | CC BY 4.0 |

Rebuild with `python tools/voices/build.py ne path/to/ne_NP-google-medium.onnx`, or `en` and the English voice.
