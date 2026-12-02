# -*- coding: utf-8 -*-
# 生成"小红书美女关注度指数"可视化 Excel 工作簿（付鹏方法论）
import json, sys
sys.stdout.reconfigure(encoding='utf-8')
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from openpyxl.chart import BarChart, LineChart, Reference

data = json.load(open('xhs_index_summary.json', encoding='utf-8'))
raw = json.load(open('xhs_keywords_data.json', encoding='utf-8'))
summary = data['summary']

wb = Workbook()
# ---------- fonts / styles ----------
FONT = 'Arial'
f_title = Font(name=FONT, size=14, bold=True)
f_head = Font(name=FONT, size=10, bold=True, color='FFFFFF')
f_body = Font(name=FONT, size=10)
f_note = Font(name=FONT, size=9, italic=True, color='808080')
fill_head = PatternFill('solid', fgColor='1F4E79')
fill_fin = PatternFill('solid', fgColor='FCE4D6')
fill_cons = PatternFill('solid', fgColor='DDEBF7')
fill_idx = PatternFill('solid', fgColor='FFF2CC')
thin = Side(style='thin', color='BFBFBF')
border = Border(left=thin, right=thin, top=thin, bottom=thin)
center = Alignment(horizontal='center', vertical='center')

kw_order = ['炒股', '基金', '黄金', '买房', '存款', '美妆', '穿搭', '旅游']
cat = {k: '财经' for k in ['炒股', '基金', '黄金', '买房', '存款']}
cat.update({k: '消费娱乐' for k in ['美妆', '穿搭', '旅游']})

# ================= Sheet 1: 指数总览 =================
ws = wb.active
ws.title = '指数总览'
ws['A1'] = '小红书"美女关注度指数"（付鹏方法论）'
ws['A1'].font = f_title
ws['A2'] = '指数 = 财经类关键词总互动 ÷ 消费娱乐类总互动 × 100。指数越高 = 美女越在讨论投资 = 情绪见顶信号（"美女关注什么资产，那它必崩"）'
ws['A2'].font = f_note

ws['A4'] = '美女关注度指数'
ws['A4'].font = Font(name=FONT, size=12, bold=True)
ws['B4'] = '=ROUND((SUM(C9:C13)/SUM(C14:C16))*100,1)'
ws['B4'].font = Font(name=FONT, size=16, bold=True, color='C00000')
ws['B4'].fill = fill_idx
ws['B4'].alignment = center
ws['A5'] = '判读：指数显著走高（历史高位）→ 散户情绪过热 → 警惕顶部；指数低迷 → 散户未进场 → 市场尚有空间'
ws['A5'].font = f_note

# 明细表
hdr_row = 8
headers = ['关键词', '类别', '总互动(点赞)', '笔记数', '平均点赞', '最高点赞', '近30天笔记', '近30天互动']
for c, h in enumerate(headers, 1):
    cell = ws.cell(hdr_row, c, h)
    cell.font = f_head; cell.fill = fill_head; cell.border = border; cell.alignment = center

r = hdr_row + 1
for i, kw in enumerate(kw_order):
    s = summary[kw]
    ws.cell(r, 1, kw)
    ws.cell(r, 2, cat[kw])
    ws.cell(r, 3, s['total_likes'])
    ws.cell(r, 4, s['notes_scraped'])
    ws.cell(r, 5, f'=ROUND(C{r}/D{r},1)')
    ws.cell(r, 6, s['max_likes'])
    ws.cell(r, 7, s['notes_recent30d'])
    ws.cell(r, 8, s['likes_recent30d'])
    fill = fill_fin if cat[kw] == '财经' else fill_cons
    for c in range(1, 9):
        cell = ws.cell(r, c)
        cell.font = f_body; cell.border = border; cell.fill = fill
        if c >= 3: cell.alignment = center
    r += 1

# 合计行
ws.cell(r, 1, '财经类合计').font = f_head
ws.cell(r, 3, '=SUM(C9:C13)')
ws.cell(r, 4, '=SUM(D9:D13)')
ws.cell(r, 8, '=SUM(H9:H13)')
for c in range(1, 9):
    cell = ws.cell(r, c); cell.fill = fill_fin; cell.border = border; cell.font = Font(name=FONT, size=10, bold=True)
r += 1
ws.cell(r, 1, '消费娱乐类合计').font = f_head
ws.cell(r, 3, '=SUM(C14:C16)')
ws.cell(r, 4, '=SUM(D14:D16)')
ws.cell(r, 8, '=SUM(H14:H16)')
for c in range(1, 9):
    cell = ws.cell(r, c); cell.fill = fill_cons; cell.border = border; cell.font = Font(name=FONT, size=10, bold=True)

ws.cell(r + 2, 1, '数据来源：小红书网页版搜索结果（2026-11-30 抓取，每关键词前40-60条笔记）。互动量=点赞数，抓取自搜索结果API。').font = f_note

# 柱状图
ch = BarChart(); ch.type = 'bar'; ch.style = 10
ch.title = '各关键词总互动热度（点赞）'
data_ref = Reference(ws, min_col=3, min_row=hdr_row, max_row=hdr_row + 8)
cats_ref = Reference(ws, min_col=1, min_row=hdr_row + 1, max_row=hdr_row + 8)
ch.add_data(data_ref, titles_from_data=True)
ch.set_categories(cats_ref)
ch.height = 9; ch.width = 16
ch.legend = None
ws.add_chart(ch, 'J4')

for col, w in zip('ABCDEFGH', [14, 10, 14, 8, 10, 10, 11, 12]):
    ws.column_dimensions[col].width = w

# ================= Sheet 2: 原始笔记 =================
ws2 = wb.create_sheet('原始笔记数据')
h2 = ['关键词', '类别', '标题', '点赞', '评论', '收藏', '发布时间']
for c, h in enumerate(h2, 1):
    cell = ws2.cell(1, c, h)
    cell.font = f_head; cell.fill = fill_head; cell.border = border; cell.alignment = center
r = 2
for kw in kw_order:
    for n in raw[kw]['notes']:
        ws2.cell(r, 1, kw)
        ws2.cell(r, 2, cat[kw])
        ws2.cell(r, 3, n['title'][:60] or '(无标题)')
        ws2.cell(r, 4, n['likes'])
        ws2.cell(r, 5, n['comments'])
        ws2.cell(r, 6, n['collects'])
        ws2.cell(r, 7, n['timeText'])
        for c in range(1, 8):
            ws2.cell(r, c).font = f_body
            ws2.cell(r, c).border = border
        r += 1
ws2.auto_filter.ref = f'A1:G{r-1}'
for col, w in zip('ABCDEFG', [10, 10, 55, 8, 8, 8, 12]):
    ws2.column_dimensions[col].width = w
ws2.freeze_panes = 'A2'

# ================= Sheet 3: 方法论说明 =================
ws3 = wb.create_sheet('方法论')
ws3['A1'] = '"美女关注度指数"方法论（源自付鹏视频）'; ws3['A1'].font = f_title
lines = [
    '',
    '1. 核心逻辑：小红书以年轻女性用户为主。当美妆/穿搭/娱乐仍是主流话题时，说明散户（尤其女性散户）尚未大规模入场，市场未到情绪顶部。',
    '2. 反向信号：当财经话题（炒股/基金/黄金/买房/存款）在小红书的热度逼近甚至反超消费娱乐话题时，意味着最后一波散户正在进场——即"美女关注什么资产，那它必崩，这是铁律"。',
    '3. 指数构建：',
    '   - 财经类关键词：炒股、基金、黄金、买房、存款',
    '   - 消费娱乐类关键词：美妆、穿搭、旅游',
    '   - 指数 = 财经类总互动 ÷ 消费娱乐类总互动 × 100',
    '   - 互动量采用搜索结果页的点赞数（可见性最强的 engagement 指标）',
    '4. 本次读数（2026-11-30）：%s —— 财经热度仅为消费娱乐热度的约 1/5，表明小红书主战场仍是美妆穿搭，散户情绪远未过热。' % data['index'],
    '5. 局限性：单日快照；搜索结果按综合排序非全量；点赞≠讨论度。建议每周抓取一次形成时间序列后再判断趋势。',
]
for i, t in enumerate(lines, 2):
    c = ws3.cell(i, 1, t)
    c.font = f_body if i > 1 else f_body
    c.alignment = Alignment(wrap_text=True, vertical='top')
ws3.column_dimensions['A'].width = 110

wb.save('小红书美女关注度指数.xlsx')
print('saved')
