"""Removes everything from the PNG files that is not picture (Exif, software names, text, dates). Pixels stay untouched.
usage: python3 tools/clean_png.py [folder ...]   (default: assets public/art)"""
import os, struct, sys
KEEP = {b'IHDR', b'PLTE', b'tRNS', b'IDAT', b'IEND'}
n = saved = 0
for root in sys.argv[1:] or ['assets', 'public/art']:
    for d, _, fs in os.walk(root):
        for f in fs:
            if not f.lower().endswith('.png'): continue
            p = os.path.join(d, f); b = open(p, 'rb').read()
            if b[:8] != b'\x89PNG\r\n\x1a\n': print('not a PNG', p); continue
            out, i = [b[:8]], 8
            while i < len(b):
                l, t = struct.unpack('>I4s', b[i:i + 8])
                if t in KEEP: out.append(b[i:i + 12 + l])
                i += 12 + l
                if t == b'IEND': break
            c = b''.join(out)
            if len(c) != len(b): open(p + '.tmp', 'wb').write(c); os.replace(p + '.tmp', p); n += 1; saved += len(b) - len(c)
print(n, 'files cleaned,', saved, 'bytes removed')
