"""Small reader for the float32, ZIP-compressed EXR files that geo passes are saved in."""
import struct, zlib
import numpy as np
def read(path):
    b = open(path, 'rb').read(); i = 8; H = {}
    def cs(i): j = b.index(b'\0', i); return b[i:j].decode(), j + 1
    while b[i]:
        k, i = cs(i); t, i = cs(i); n, = struct.unpack_from('<i', b, i); H[k] = b[i + 4:i + 4 + n]; i += 4 + n
    i += 1; ch = []; c = H['channels']; j = 0
    while c[j]: e = c.index(b'\0', j); ch.append((c[j:e].decode(), struct.unpack_from('<i', c, e + 1)[0])); j = e + 17
    assert H['compression'][0] == 3 and all(t == 2 for _, t in ch), (H['compression'][0], ch)
    x0, y0, x1, y1 = struct.unpack('<4i', H['dataWindow']); w, h = x1 - x0 + 1, y1 - y0 + 1; out = np.zeros((h, len(ch), w), np.float32)
    for o in struct.unpack_from(f'<{(h + 15) // 16}q', b, i):
        y, n = struct.unpack_from('<ii', b, o); rows = min(16, h - (y - y0)); size = rows * w * len(ch) * 4; d = b[o + 8:o + 8 + n]
        if n < size:
            a = np.frombuffer(zlib.decompress(d), np.uint8).astype(np.int64); a[1:] -= 128; a = (np.cumsum(a) & 255).astype(np.uint8); m = (size + 1) // 2; r = np.empty(size, np.uint8); r[0::2] = a[:m]; r[1::2] = a[m:]; d = r.tobytes()
        out[y - y0:y - y0 + rows] = np.frombuffer(d, '<f4').reshape(rows, len(ch), w)
    return {n: out[:, k] for k, (n, _) in enumerate(ch)}
