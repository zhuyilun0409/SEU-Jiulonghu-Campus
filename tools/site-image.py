#!/usr/bin/env python3
"""Add the public game to a trusted apko Docker archive, without a Docker daemon."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import argparse
import gzip
import json
import tarfile


def digest(data):
    return sha256(data).hexdigest()


def encode(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')).encode('utf8')


def require(ok, why):
    if not ok:
        raise ValueError(why)


def add(tf, name, data=None):
    item = tarfile.TarInfo(name)
    item.mode = 0o755 if data is None else 0o644
    if data is None:
        item.type = tarfile.DIRTYPE
        tf.addfile(item)
    else:
        item.size = len(data)
        tf.addfile(item, BytesIO(data))


def application(root):
    # Include exactly the generated bundle and public assets. In particular,
    # never include the parent output directory, project metadata or saves.
    public = root / 'public'
    server = root / 'server.cjs'
    require((public / 'index.html').is_file() and server.is_file(), 'Run npm run build:site first')
    allowed = {'.bin', '.html', '.jpg', '.js', '.png', '.svg', '.txt', '.webmanifest', '.webp', '.woff2'}
    buf = BytesIO()
    with tarfile.open(fileobj=buf, mode='w') as tf:
        add(tf, 'app')
        for path in [server, public, *sorted(public.rglob('*'))]:
            require(not path.is_symlink() and not path.name.startswith('.'), 'Unexpected input ' + str(path))
            name = 'app/' + path.relative_to(root).as_posix()
            if path.is_dir():
                add(tf, name)
            else:
                require(path.is_file() and (path == server or path.suffix in allowed), 'Unexpected file ' + name)
                add(tf, name, path.read_bytes())
    return buf.getvalue()


def build(runtime, dest):
    with tarfile.open(runtime) as base:
        manifest, = json.load(base.extractfile('manifest.json'))
        config = json.load(base.extractfile(manifest['Config']))
        require(config['os'] == 'linux' and config['architecture'] == 'amd64', 'Expected linux/amd64')
        boot = config['config']
        require(boot['User'] == '10001' and boot['WorkingDir'] == '/app' and
                boot['Entrypoint'] == ['/usr/bin/node', '/app/server.cjs'], 'Unexpected runtime')
        layers = [base.extractfile(p).read() for p in manifest['Layers']]
        diff_ids = config['rootfs']['diff_ids']
        require(['sha256:' + digest(gzip.decompress(p)) for p in layers] == diff_ids,
                'Runtime layer checksums do not match')
    raw = application(Path('output/site-rooms'))
    diff_ids.append('sha256:' + digest(raw))
    config.setdefault('history', []).append({'created_by': 'COPY public and server.cjs /app/'})
    layers.append(gzip.compress(raw, compresslevel=6, mtime=0))
    data = encode(config)
    name = digest(data) + '.json'
    names = [digest(layer) + '.tar.gz' for layer in layers]
    index = [{'Config': name, 'RepoTags': ['seu-jiulonghu:local'], 'Layers': names}]
    dest.parent.mkdir(parents=True, exist_ok=True)
    with dest.open('xb') as out, gzip.GzipFile(fileobj=out, filename='', mode='wb', mtime=0, compresslevel=1) as gz:
        with tarfile.open(fileobj=gz, mode='w|') as tf:
            add(tf, 'manifest.json', encode(index))
            add(tf, name, data)
            for member, layer in zip(names, layers):
                add(tf, member, layer)
    print('Image', digest(dest.read_bytes()), dest.stat().st_size, 'bytes')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('runtime', type=Path, help='Local archive from apko build tools/site-runtime.yaml')
    parser.add_argument('dest', type=Path, help='New image.tar.gz')
    args = parser.parse_args()
    build(args.runtime, args.dest)
