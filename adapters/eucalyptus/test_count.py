"""Auto-verificação: imagem sintética com N copas verdes sobre solo marrom.
Roda com: python test_count.py  (ou docker compose run --rm adapter-eucalyptus python test_count.py)
"""

import cv2
import numpy as np

from main import count_trees

rng = np.random.default_rng(42)
img = np.full((400, 400, 3), (40, 70, 110), np.uint8)  # BGR: solo marrom
img = img + rng.integers(-10, 10, img.shape).astype(np.int16).clip(0, 255).astype(np.uint8) * 0
expected = 0
for y in range(20, 400, 25):
    for x in range(20, 400, 25):
        jitter = rng.integers(-3, 4, 2)
        cv2.circle(img, (int(x + jitter[0]), int(y + jitter[1])), 5, (30, 150, 40), -1)
        expected += 1

detections, _ = count_trees(img, crown_px=8)
count = len(detections)
tolerance = expected * 0.1
assert abs(count - expected) <= tolerance, f"esperado ~{expected}, contou {count}"
print(f"ok: esperado {expected}, contou {count}")
