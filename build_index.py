# Build the "美女关注度指数" (付鹏 method) from scraped XHS keyword data
# Index = 财经类热度 vs 消费娱乐类热度 的相对比值 + 各关键词互动热度
import json, re
from datetime import datetime

d = json.load(open('xhs_keywords_data.json', encoding='utf-8'))

def parse_likes(s):
    s = str(s)
    if not s or s in ('赞', 'null'): return 0
    m = re.match(r'^([\d.]+)(万|w)?$', s)
    if not m: return 0
    v = float(m.group(1))
    return int(v * 10000) if m.group(2) else int(v)

def parse_time(n):
    # time field is ms epoch if present
    if n.get('time'):
        return datetime.fromtimestamp(n['time'] / 1000)
    t = n.get('timeText', '')
    now = datetime(2026, 11, 30, 14, 30)
    if '分钟前' in t:
        from datetime import timedelta
        return now - timedelta(minutes=int(re.sub(r'\D', '', t) or 1))
    if '小时前' in t: 
        h = int(re.sub(r'\D', '', t) or 1); from datetime import timedelta; return now - timedelta(hours=h)
    if '天前' in t:
        dd = int(re.sub(r'\D', '', t) or 1); from datetime import timedelta; return now - timedelta(days=dd)
    if '昨天' in t: from datetime import timedelta; return now - timedelta(days=1)
    m = re.match(r'(\d{2})-(\d{2})', t)
    if m: return datetime(2026, int(m.group(1)), int(m.group(2)))
    m = re.match(r'(\d{4})-(\d{2})-(\d{2})', t)
    if m: return datetime(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    return None

summary = {}
for kw, v in d.items():
    notes = v['notes']
    likes = [parse_likes(n['likes']) for n in notes]
    times = [parse_time(n) for n in notes]
    dated = [(t, l) for t, l in zip(times, likes) if t]
    recent30 = [l for t, l in dated if (datetime(2026, 11, 30) - t).days <= 30]
    summary[kw] = {
        'notes_scraped': len(notes),
        'total_likes': sum(likes),
        'avg_likes': round(sum(likes) / max(len(likes), 1), 1),
        'max_likes': max(likes) if likes else 0,
        'notes_recent30d': len(recent30),
        'likes_recent30d': sum(recent30),
    }

# 美女关注度指数: 财经类 / 消费娱乐类 相对热度
FIN = ['炒股', '基金', '黄金', '买房', '存款']
CONS = ['美妆', '穿搭', '旅游']
fin_heat = sum(summary[k]['total_likes'] for k in FIN)
cons_heat = sum(summary[k]['total_likes'] for k in CONS)
fin_notes = sum(summary[k]['notes_scraped'] for k in FIN)
cons_notes = sum(summary[k]['notes_scraped'] for k in CONS)
index = round(fin_heat / max(cons_heat, 1) * 100, 1)

print(json.dumps(summary, ensure_ascii=False, indent=1))
print()
print(f"财经类总互动: {fin_heat}, 笔记数: {fin_notes}")
print(f"消费娱乐类总互动: {cons_heat}, 笔记数: {cons_notes}")
print(f"美女关注度指数(财经/消费 x100): {index}")
json.dump({'summary': summary, 'index': index, 'fin_heat': fin_heat, 'cons_heat': cons_heat},
          open('xhs_index_summary.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
