"""Stack the frames from tools/layers.py into one WebP strip per layer.

    python tools/pack-layers.py FRAMES_DIR   (needs Pillow)
"""
import sys
from pathlib import Path
from PIL import Image

for layer in ("systems", "process", "people"):
    frames = [Image.open(p).convert("RGBA") for p in sorted((Path(sys.argv[1]) / layer).glob("*.png"))]
    width, height = frames[0].size
    strip = Image.new("RGBA", (width, height * len(frames)))
    for i, frame in enumerate(frames):
        strip.paste(frame, (0, i * height))
    target = Path("public/layers") / f"{layer}.webp"
    target.parent.mkdir(exist_ok=True)
    strip.save(target, quality=58, alpha_quality=70, method=6)
    print(target, strip.size, len(frames), "frames", target.stat().st_size // 1024, "KB")
