"""Create a portable GitHub export without Site identity, credentials, or browser state."""
from pathlib import Path
import argparse
import zipfile

ROOT=Path(__file__).resolve().parents[1]
FILES=['index.html','README.md','GITHUB-SETUP.md','THIRD-PARTY-NOTICES.md','package.json','.gitignore','.nojekyll','.github/workflows/pages.yml']
DIRECTORIES=['dist','tests','scripts']

def package(output):
    paths=[ROOT/name for name in FILES]
    for directory in DIRECTORIES:
        paths.extend(p for p in (ROOT/directory).rglob('*') if p.is_file() and '__pycache__' not in p.parts and p.suffix not in ['.pyc','.zip'])
    output=output.resolve();output.parent.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(output,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as archive:
        for path in sorted(set(paths)):
            if path.is_symlink():raise ValueError('Export source must not contain symbolic links.')
            archive.write(path,path.relative_to(ROOT).as_posix())
    with zipfile.ZipFile(output) as archive:
        assert archive.testzip() is None
        names=archive.namelist()
        assert 'index.html' in names and 'dist/index.html' in names and '.github/workflows/pages.yml' in names
        assert not any(name.startswith(('.git/','.openai/','.sites')) for name in names)
        assert len([name for name in names if name.endswith('.mp3')])==5
    print(f'{output}: {len(names)} files, {output.stat().st_size:,} bytes')

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--output',type=Path,required=True)
    package(parser.parse_args().output)
