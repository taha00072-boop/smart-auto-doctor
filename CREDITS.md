# Credits

Every file in this app that did not come from us, where it came from, under which licence,
and what we changed. Our own artwork (the mascot, the gauge mark, the app icons in `icons/`,
the inline icons drawn in `js/`) is not listed: it is ours.

## Photos

### `assets/hero-844.jpg`, `assets/hero-844.webp`

- Original: <https://www.pexels.com/photo/sleek-sports-car-in-modern-garage-at-night-28467949/> (Pexels photo 28467949, "A silver sports car parked in a modern garage under neon lights at night", by FBO Media, published 2024-09-16, 3448×5168).
- Licence: Pexels License, <https://www.pexels.com/license/> ("All photos and videos on Pexels are free to use." Attribution is not required; modification is allowed. The licence does not allow using the photo as part of a trade mark, design mark, trade name, business name or service mark.)
- Added to this repository: 2026-12-07.
- Modified: cropped to the portrait 780×1688 frame, resized and recompressed, warm colour grade, EXIF stripped. The car's own badge is covered by the app's gauge mark, and the app name is set on the image.
- Note: the photo shows a car maker's badge on the car's nose. It is part of the photographed car, not a mark of ours, and the app claims no affiliation with that maker. In the hero image we ship, that badge is covered by the app's own gauge mark, and the app name is set on the image. No third-party mark is used as our identity.

## Fonts

### `fonts/cairo-ar.woff2`, `fonts/cairo-lat.woff2`

- Cairo, by Mohamed Gaber and the Cairo Project Authors. <https://github.com/googlefonts/cairo>, <https://fonts.google.com/specimen/Cairo>.
- Licence: SIL Open Font License 1.1 (<https://openfontlicense.org>). Redistribution and web embedding are allowed; the font is not sold on its own.
- Added: 2026-12-06.
- Modified: subset to the Arabic and Latin ranges the app uses, converted to WOFF2.

## Speech recognition (runs inside the page, no server)

### `vendor/transformers.min.js`

- Transformers.js, Hugging Face. <https://github.com/huggingface/transformers.js>.
- Licence: Apache License 2.0.
- Added: 2026-12-07. Version: the build vendored on that date, unmodified.

### `vendor/ort/ort-wasm.wasm`, `vendor/ort/ort-wasm-simd.wasm`

- ONNX Runtime Web, Microsoft. <https://github.com/microsoft/onnxruntime>.
- Licence: MIT.
- Added: 2026-12-07. Version: the build vendored on that date, unmodified.

### `models/whisper-tiny/`, `models/whisper-base/`

- OpenAI Whisper, the `tiny` and `base` models. <https://github.com/openai/whisper>, <https://huggingface.co/openai/whisper-tiny>, <https://huggingface.co/openai/whisper-base>.
- Licence: MIT.
- Added: 2026-12-07.
- Modified: quantised ONNX exports of the encoder and the merged decoder, served from this site so the app can transcribe with no internet. The tokenizer and config files are the originals.

## Nothing else

No icon set, illustration pack, UI kit or stock photo is bundled beyond the above. If a new
external asset is added, it gets a line here in the same commit that adds it.
