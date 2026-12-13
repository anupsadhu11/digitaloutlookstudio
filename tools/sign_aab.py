#!/usr/bin/env python3
"""Sign an .aab (or any jar/zip) with a v1 JAR signature using only Python + openssl.
Usage: sign_aab.py <in.aab> <out.aab> <keystore.p12> <password-file> [alias-name]
"""
import sys, os, zipfile, hashlib, base64, subprocess, tempfile

def wrap(line: bytes) -> bytes:
    # JAR manifest lines max 72 bytes; continuation lines start with a space.
    out = [line[:72]]
    rest = line[72:]
    while rest:
        out.append(b' ' + rest[:71]); rest = rest[71:]
    return b'\r\n'.join(out) + b'\r\n'

def b64(d): return base64.b64encode(d)

def main():
    src, dst, p12, pwfile = sys.argv[1:5]
    name = (sys.argv[5] if len(sys.argv) > 5 else 'UPLOAD').upper()[:8]
    zin = zipfile.ZipFile(src)
    entries = [i for i in zin.infolist() if not i.is_dir()]
    skip = lambda n: n.upper().startswith('META-INF/') and (n.upper().endswith(('.SF', '.RSA', '.DSA', '.EC')) or n.upper() == 'META-INF/MANIFEST.MF')
    entries = [i for i in entries if not skip(i.filename)]
    main_attrs = b'Manifest-Version: 1.0\r\nCreated-By: 1.0 (Digital Outlook Studio)\r\n\r\n'
    mf = bytearray(main_attrs)
    sf_sections = []
    for i in entries:
        d = hashlib.sha256(zin.read(i.filename)).digest()
        sec = wrap(b'Name: ' + i.filename.encode('utf-8')) + wrap(b'SHA-256-Digest: ' + b64(d)) + b'\r\n'
        mf += sec
        sf_sections.append(wrap(b'Name: ' + i.filename.encode('utf-8')) + wrap(b'SHA-256-Digest: ' + b64(hashlib.sha256(sec).digest())) + b'\r\n')
    mf = bytes(mf)
    sf = (b'Signature-Version: 1.0\r\n'
          + wrap(b'SHA-256-Digest-Manifest-Main-Attributes: ' + b64(hashlib.sha256(main_attrs).digest()))
          + wrap(b'SHA-256-Digest-Manifest: ' + b64(hashlib.sha256(mf).digest()))
          + b'Created-By: 1.0 (Digital Outlook Studio)\r\n\r\n' + b''.join(sf_sections))
    old = os.umask(0o077)
    with tempfile.TemporaryDirectory() as td:
        key = os.path.join(td, 'k.pem'); crt = os.path.join(td, 'c.pem'); sff = os.path.join(td, 's.sf'); sig = os.path.join(td, 's.der')
        subprocess.run(['openssl', 'pkcs12', '-in', p12, '-nocerts', '-nodes', '-passin', 'file:' + pwfile, '-out', key], check=True, capture_output=True)
        subprocess.run(['openssl', 'pkcs12', '-in', p12, '-clcerts', '-nokeys', '-passin', 'file:' + pwfile, '-out', crt], check=True, capture_output=True)
        open(sff, 'wb').write(sf)
        subprocess.run(['openssl', 'cms', '-sign', '-binary', '-noattr', '-nosmimecap', '-md', 'sha256', '-in', sff, '-signer', crt, '-inkey', key, '-outform', 'DER', '-out', sig], check=True, capture_output=True)
        rsa = open(sig, 'rb').read()
    os.umask(old)
    with zipfile.ZipFile(dst, 'w') as zout:
        def put(n, data):
            zi = zipfile.ZipInfo(n, date_time=(2026, 12, 13, 0, 0, 0)); zi.compress_type = zipfile.ZIP_DEFLATED
            zout.writestr(zi, data)
        put('META-INF/MANIFEST.MF', mf)
        put('META-INF/%s.SF' % name, sf)
        put('META-INF/%s.RSA' % name, rsa)
        for i in entries:
            zi = zipfile.ZipInfo(i.filename, date_time=i.date_time); zi.compress_type = i.compress_type; zi.external_attr = i.external_attr
            zout.writestr(zi, zin.read(i.filename))
    print('signed', dst)

if __name__ == '__main__':
    main()
