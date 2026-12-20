"""Build a static motion index from the IA's existing public-reader export.
No services, model inference or private app tables. Run from any directory.
"""
import argparse
import base64
import csv
from collections import Counter, defaultdict
import gzip
import json
from pathlib import Path
import re
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
DEFAULT = Path.home() / 'Desktop' / 'IB' / 'Cs' / 'debate' / 'debateDBWebsite' / 'data'
RAW = Path.home() / 'Desktop' / 'ChineseDebateDataset' / 'Chinese_Debate_Documents' / 'data' / '_train_raw.jsonl'
GROUPS = ['赛前', '立论', '驳论', '质询', '小结', '自由辩论', '结辩', '评委点评', '主席', '其他']
TOPICS = {
    '科技':r'人工智能|ChatGPT|AIGC|大模型|机器人|算法|科技|技术|虚拟|基因|元宇宙|数字|互联网|网络(?!暴力)|电子游戏|短视频|社交媒体|自媒体|大数据|智能手机|信息化|电商|直播带货|AI(?![a-z])',
    '教育':r'教育|校园|老师|学生|应试|学校|高考|补课|大学|读书|少年|未成年|留学|学历|学业|支教|师生|学习|升学|学区|择校|中考|课堂|成绩|学术|教师|家长|读研|专业|考研',
    '情感':r'恋爱|爱情|婚|恋人|感情|异性|伴侣|亲密|表白|情侣|暗恋|亲情|家庭|父母|子女|友情|友谊|朋友|真爱|分手|失恋|亲子|相爱|爱人|爱恨|爱一个人|婚姻',
    '文化':r'文化|文学|文艺|历史|作家|阅读|艺术|诗|电影|影视|小说|偶像|明星|娱乐|审美|传统|西游记|三国|红楼梦|水浒|哪吒|武侠|英雄|综艺|悲剧|喜剧|音乐|流行|粉丝|辩论|体育|竞技|广告|媒体|记者|新闻',
    '经济':r'经济|消费|商业|财富|钱|资本|工资|金钱|收入|贸易|就业|工作|职场|加班|企业|劳动|创业|打工|职业|市场|工厂|公司|老板|员工|贫富|阶层|大厂|失业|生产|行业|求职',
    '社会':r'社会|公共|政府|司法|法[律治院]|合法|犯罪|死刑|国家|当今中国|政策|制度|人权|公平|歧视|政治|女性|男性|女权|性别|战争|人口|环境|医疗|养老|生育|自由|正义|道德|责任|暴力|公民|权益|城市|农村|贫困|舆论|民主|安全|平等|交通|霸凌|安乐死|动物|权利',
    '人生':r'人生|生活|自己|自我|理想|快乐|幸福|遗憾|奋斗|年轻人|成长|焦虑|世界|孤独|意义|真实|真相|梦想|现实|生命|人性|价值|善良|选择|青春|成功|改变|困惑|认知|勇气|失败|痛苦|努力|天赋|内耗|后悔|命运|后世|人应|信仰',
}
def plain(s):
    return re.sub(r'\s+', ' ', unicodedata.normalize('NFC', s or '')).strip()

def key(s):
    # Keep negation and word order. Only equate slash-separated binary alternatives.
    s = unicodedata.normalize('NFKC',s).lower().replace('/','还是')
    return re.sub(r'[^\w\u3400-\u9fff]+|_', '', s)

def categories(topic):
    if re.search('网红|麦琪的礼物|四大名著|侠之大者',topic):
        return ['文化']
    if '孝' in topic:
        return ['情感','文化']
    return [t for t, pat in TOPICS.items() if re.search(pat,topic,re.I)] or ['其他']

def cleaned(s):
    s = re.sub(r'^\s*说话人\s*\d+\s+\d{1,2}:\d\d(?::\d\d)?\s*','',s)
    return plain(s.replace('\x07',''))

def encode(obj):
    return json.dumps(obj,ensure_ascii=False,separators=(',',':'))

def save(path,content):
    payload=content.encode('utf8')
    if path.exists() and path.read_bytes()==payload:
        return
    path.write_bytes(payload)

def build(source, raw, out):
    names=Counter()
    with raw.open(encoding='utf8') as f:
        for line in f:
            if line.strip():
                names[json.loads(line)['source_file']]+=1
    dest=out/'data'/'matches'
    dest.mkdir(parents=True,exist_ok=True)
    motions={}
    ids=set()
    review=[]
    stats=Counter()
    for row in sorted(json.loads((source/'index.json').read_bytes()),key=lambda r:r['id']):
        i=row['id']
        assert type(i) is int and i>0 and i not in ids
        ids.add(i)
        with gzip.open(source/'debates'/f'{i}.json.gz','rt',encoding='utf8') as f:
            doc=json.load(f)
        assert all(doc[k]==row[k] for k in ('id','topic','teamPro','teamCon'))
        title=re.sub(r'^(?:本场)?辩题[：:]\s*','',plain(doc['topic'])).strip(' ？?。')
        if not names[doc['sourceFile']]:
            review.append([i,'missing_source'])
            continue
        if len(key(title))<4 or re.search(r'\.(?:docx?|wav|aac|mp[34])\b|转写结果|未识别|未提及|^未知|^\d+-【',title,re.I):
            review.append([i,'invalid_title'])
            continue
        blocks=[]
        for b in doc['blocks']:
            turns=[]
            for t in b['turns']:
                ps=list(filter(None,(cleaned(s) for s in t['paras'])))
                if ps:
                    turns.append([t['t'] or '',ps])
            if not turns:
                continue
            assert b['group'] in GROUPS
            blocks.append(dict(label=plain(b['title']),group=b['group'],side=b['side'],time=b['start'] or '',turns=turns))
        if not blocks:
            review.append([i,'no_content'])
            continue
        stats['blocks']+=len(blocks)
        stats['turns']+=sum(len(b['turns']) for b in blocks)
        labels=list(dict.fromkeys(b['group'] for b in blocks))
        pro,con=map(plain,(doc['teamPro'],doc['teamCon']))
        if re.match(r'^\d+月\d+日\s+\S+个人组\s+',pro) and title[:6] in pro:
            pro=pro.rsplit(' ',1)[-1]
            stats['stripped_team_prefix']+=1
        m=dict(id=i,pro=pro,con=con,round=plain(doc['round']),groups=labels,
               size=sum(len(p) for b in blocks for _,ps in b['turns'] for p in ps),
               openings=[sum(len(p) for b in blocks if b['group']=='立论' and b['side']==side for _,ps in b['turns'] for p in ps) for side in ['正方','反方']])
        g=motions.setdefault(key(title),dict(title=title,variants=[],matches=[]))
        if title not in g['variants']:
            g['variants'].append(title)
        g['matches'].append(m)
        # A JS wrapper permits offline file:// reading and deployment at any Pages base path.
        text=encode(dict(id=i,title=title,blocks=blocks)).encode('utf8')
        payload=base64.b64encode(gzip.compress(text,compresslevel=5,mtime=0)).decode('ascii')
        save(dest/f'{i}.js',f'window.readMatch({i},"{payload}");\n')
    if not motions:
        raise ValueError('No matching files. Check the two input paths.')
    active=set()
    for g in motions.values():
        g['tags']=categories(g['title'])
        g['pairs']=[]
        # Prefer a named university match as the first example in a group.
        g['matches'].sort(key=lambda m:(not ('大学' in m['pro'] and '大学' in m['con']),-min(m['openings'])//250,m['id']))
        for j,m in enumerate(g['matches']):
            active.add(str(m['id']))
            for n in g['matches'][:j]:
                if m['pro'] and m['con'] and m['pro']!=m['con'] and (m['pro'],m['con'])==(n['con'],n['pro']):
                    if min(m['openings']+n['openings'])>=250:
                        g['pairs'].append([n['id'],m['id']])
                    else:
                        stats['short_pair_candidates']+=1
        stats['pairs']+=len(g['pairs'])
    # Fail closed on stale data, never delete source files.
    extra={p.stem for p in dest.glob('*.js')}-active
    if extra:
        raise ValueError(f'Output contains stale match IDs. Rebuild in a fresh folder: {sorted(extra)[:10]}')
    stats.update(source=len(ids),matches=len(active),motions=len(motions),excluded=len(review))
    catalog=dict(stats=stats,motions=list(motions.values()))
    save(out/'data/index.js','window.catalog='+encode(catalog)+';\n')
    save(out/'data/report.json',json.dumps({'counts':dict(stats),'review':review},ensure_ascii=False,indent=2)+'\n')
    with (out/'data/motions.csv').open('w',encoding='utf-8-sig',newline='') as file:
        w=csv.writer(file,lineterminator='\n')
        w.writerow(['motion','variants','topics','match_count','match_ids','auto_pair_count'])
        for g in sorted(motions.values(),key=lambda x:-len(x['matches'])):
            cells=[g['title'],' | '.join(g['variants']),' '.join(g['tags']),str(len(g['matches'])),
                   ' '.join(str(m['id']) for m in g['matches']),str(len(g['pairs']))]
            w.writerow([("'"+v if v.startswith(('=','+','-','@')) else v) for v in cells])
    print(dict(stats), 'review',review[:10])

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--source',type=Path,default=DEFAULT)
    ap.add_argument('--raw',type=Path,default=RAW)
    ap.add_argument('--out',type=Path,default=ROOT/'docs')
    args=ap.parse_args()
    build(args.source,args.raw,args.out)
