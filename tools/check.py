"""Validate the generated archive locally without the source databases."""
import base64
from collections import Counter
import gzip
import json
from pathlib import Path

root=Path(__file__).resolve().parents[1]/'docs'
data=root/'data'
cat=json.loads((data/'index.js').read_text('utf8').removeprefix('window.catalog=').strip().removesuffix(';'))
counts=Counter()
seen=set()
for group in cat['motions']:
    assert group['title'] and group['tags']
    counts['motions']+=1
    local={}
    for m in group['matches']:
        i=m['id']
        assert i not in seen and m['pro'] and m['con']
        seen.add(i)
        local[i]=m
        s=(data/'matches'/f'{i}.js').read_text('utf8').strip()
        assert s.startswith(f'window.readMatch({i},"') and s.endswith('");')
        doc=json.loads(gzip.decompress(base64.b64decode(s.split('"')[1],validate=True)))
        assert set(doc)=={'title','id','blocks'}
        assert doc['id']==i and doc['title'] in group['variants']
        assert set(m['groups'])=={b['group'] for b in doc['blocks']}
        size=0
        for block in doc['blocks']:
            assert set(block)=={'label','group','side','time','turns'}
            counts['blocks']+=1
            for t,paras in block['turns']:
                assert paras and all(isinstance(p,str) and p for p in paras)
                size+=sum(map(len,paras))
                counts['turns']+=1
        assert size==m['size'] and size>0
        counts['matches']+=1
    for a,b in group['pairs']:
        u,v=local[a],local[b]
        assert u['pro']==v['con'] and v['pro']==u['con'] and u['pro']!=u['con']
        assert min(u['openings']+v['openings'])>=250
        counts['pairs']+=1
assert seen=={int(p.stem) for p in (data/'matches').glob('*.js')}
assert all(counts[k]==cat['stats'][k] for k in ('motions','matches','pairs','blocks','turns'))
print('Verified',dict(counts))
