### Skill name

image-processing

### SKILL.md

````markdown
---
name: image-processing
description: Process, analyse and optimise images with Python (Pillow, OpenCV, NumPy, scikit-image) and Node (sharp) - resizing, format conversion (WebP/AVIF), color correction, background removal, thresholding, contour detection, OCR preparation, batch pipelines and web image optimisation. Use when the user needs to transform or inspect images, build an image pipeline, prepare datasets for vision models, or speed up images on a website.
license: MIT
compatibility: Python 3.10+ with Pillow/OpenCV, or Node.js 20+ with sharp.
metadata:
  title: "Image Processing"
  version: "1.0.0"
  author: "Nheb Panha"
  category: "imaging"
  tags: "image, opencv, pillow, sharp, webp, computer-vision, python"
---

# Image processing

## Pick the right tool

| Task | Python | Node |
|---|---|---|
| Resize, crop, convert, compress | Pillow | sharp |
| Vision ops (filters, contours, warps) | OpenCV (`cv2`) + NumPy | `@techstark/opencv-js` (avoid if possible) |
| Scientific measurement | scikit-image | – |
| Batch web optimisation | Pillow + `concurrent.futures` | sharp with a worker pool |

Check what the project already uses before adding a dependency.

## Ground rules

- **Never overwrite originals.** Write to a separate output folder; keep the source untouched.
- Preserve or deliberately strip metadata: strip EXIF GPS data from user uploads; keep ICC color profiles for photos.
- Apply EXIF orientation before processing (`ImageOps.exif_transpose`, sharp `.rotate()`).
- Know your color order: OpenCV loads **BGR**, Pillow and sharp use **RGB**.
- Work in 8-bit for display output and in float32 (0..1) for math-heavy steps; clip before converting back.
- Validate inputs: reject files whose decoded size exceeds a pixel limit (decompression bombs). Pillow: `Image.MAX_IMAGE_PIXELS`; sharp: `limitInputPixels`.

## Web optimisation recipe

```python
from pathlib import Path
from PIL import Image, ImageOps

def optimise(src: Path, out_dir: Path, widths=(480, 960, 1600)) -> list[Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    written = []
    with Image.open(src) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
        for w in widths:
            if w > im.width:
                continue
            h = round(im.height * w / im.width)
            resized = im.resize((w, h), Image.Resampling.LANCZOS)
            for fmt, opts in (("webp", {"quality": 80, "method": 6}), ("avif", {"quality": 55})):
                path = out_dir / f"{src.stem}-{w}.{fmt}"
                resized.save(path, fmt.upper(), **opts)
                written.append(path)
    return written
```

```js
import sharp from 'sharp'

export async function optimise(input, outBase) {
  const img = sharp(input, { limitInputPixels: 50_000_000 }).rotate()
  await Promise.all([480, 960, 1600].map(async (w) => {
    const r = img.clone().resize({ width: w, withoutEnlargement: true })
    await r.clone().webp({ quality: 80 }).toFile(`${outBase}-${w}.webp`)
    await r.clone().avif({ quality: 55 }).toFile(`${outBase}-${w}.avif`)
  }))
}
```

Serve with `<picture>` + `srcset`/`sizes`, explicit `width`/`height`, and `loading="lazy"` below the fold.

## Common OpenCV operations

```python
import cv2
import numpy as np

img = cv2.imread("input.jpg")                       # BGR uint8
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
blur = cv2.GaussianBlur(gray, (5, 5), 0)
_, mask = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
largest = max(contours, key=cv2.contourArea)
x, y, w, h = cv2.boundingRect(largest)
crop = img[y:y + h, x:x + w]
```

- Document scan: grayscale → blur → Canny → largest 4-point contour → `cv2.getPerspectiveTransform` + `warpPerspective`.
- OCR prep: upscale ×2, grayscale, adaptive threshold (`cv2.adaptiveThreshold`), deskew by the minimum-area rectangle angle.
- Lighting correction: CLAHE on the L channel in LAB space.

## Dataset preparation for vision models

- Keep a manifest (CSV/JSON) of source → output with the transform parameters; make the pipeline reproducible with fixed seeds.
- Resize with letterboxing when the model expects a fixed aspect ratio; record the scale and padding to map predictions back.
- Deduplicate near-identical images (perceptual hash) before splitting train/validation/test, so the splits don't leak.

## Verify

- Compare dimensions, file sizes and a visual spot-check of a sample before and after.
- For quality-sensitive work, report SSIM or PSNR (`skimage.metrics`) against the original.
``
````


### Other files

- `postman_rules.md` · 3681 bytes

_Unpacked from a skill-bundle by the bot. Edit the SKILL.md above to change it; to change these files, submit the skill again._

### Terms

- [x] I wrote this skill (or have the right to submit it), and it can be published in pphatdev/skills under the MIT License.
