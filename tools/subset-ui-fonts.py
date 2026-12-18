"""Rebuild the optional UI-only WOFF2 subsets. Ordinary builds use the checked-in files.

Install fonttools and brotli, then run from the project root:
python tools/subset-ui-fonts.py ResourceHanRoundedCN-Regular.ttf LXGWWenKai-Medium.ttf 'NotoSerifSC[wght].ttf'
See NOTICE.md for the upstream sources and references/ for the licenses.
"""
import argparse
from pathlib import Path
import re
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

def characters():
    used = set()
    for folder in ['src', 'hd/src', 'web/client']:
        for file in Path(folder).rglob('*'):
            if file.suffix in {'.js', '.mjs', '.html', '.css'}:
                used.update(re.findall(r'[\u2e80-\u9fff\uf900-\ufaff\uff01-\uff60]', file.read_text('utf-8')))
    # Western punctuation, numbers, key legends and symbols stay in the host UI font.
    used.update('，。、！？：；「」《》【】（）～')
    return set(map(ord, used))

def generate(path, label, needed, weight=None):
    font = TTFont(path, recalcTimestamp=False)
    print(label, font['name'].getDebugName(1), font['name'].getDebugName(5))
    missing = needed - font.getBestCmap().keys()
    if missing:
        print('System fallback:', ''.join(map(chr, sorted(missing))))
    options = subset.Options()
    options.layout_features = []
    options.hinting = False
    options.name_IDs = [0, 5, 7, 8, 9, 11, 13, 14]
    options.drop_tables += ['DSIG', 'STAT', 'BASE', 'vhea', 'vmtx']
    cut = subset.Subsetter(options=options)
    cut.populate(unicodes=needed)
    cut.subset(font)
    if weight is not None:
        # Keep a single optical weight. Subset first so rebuilding uses little memory.
        instantiateVariableFont(font, {'wght': weight}, inplace=True)
    name = 'JLH Interface ' + label.title()
    ps = name.replace(' ', '') + '-Regular'
    names = font['name']
    for k,v in [(1,name),(2,'Regular'),(3,ps+' 1.0'),(4,name),(6,ps)]:
        names.removeNames(nameID=k)
        names.setName(v, k, 3, 1, 0x409)
    for k in [16,17,18,21,22,25]:
        names.removeNames(nameID=k)
    font['OS/2'].usWeightClass=400
    font.flavor='woff2'
    dest=Path('assets/ui-type')/(label+'.woff2')
    dest.parent.mkdir(exist_ok=True)
    font.save(dest)
    check=TTFont(dest)
    assert needed - check.getBestCmap().keys() == missing
    print('Wrote',dest,len(check.getBestCmap()),'code points',dest.stat().st_size,'bytes')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ['round','kai','serif']:
        parser.add_argument(name,type=Path)
    args=parser.parse_args()
    needed=characters()
    generate(args.round,'round',needed)
    generate(args.kai,'kai',needed)
    generate(args.serif,'serif',needed,490)
