import fitz,json,re
from pathlib import Path
from PIL import Image
root=Path('features/boards')
d=fitz.open(root/'documents/mathematics.pdf')
out=root/'documents/mathematics-questions'
out.mkdir(exist_ok=True)
chapters=json.loads((root/'data/mathematics-questions.json').read_text())
records={}; groups={c['id']:[] for c in chapters}; active=None
for i,p in enumerate(d):
 if not i: continue
 chapter=next(c for c in reversed(chapters) if c['page']<=i+1)
 lines=[(fitz.Rect(l['bbox']),l['spans']) for b in p.get_text('dict',flags=fitz.TEXTFLAGS_DICT & ~fitz.TEXT_PRESERVE_IMAGES)['blocks'] for l in b['lines']]
 lines.sort(key=lambda l:(round(l[0].y0,1),l[0].x0))
 events=[]
 for box,sp in lines:
  if not (38<box.y0<800 and box.x0<51):continue
  s=sp[0]; label=s['text'].strip()
  if re.fullmatch(r'(?:[A-Z][A-Z0-9.\-]*\d[A-Z0-9.\-]*|Paper Q\d+)',label) and 8.2<s['size']<8.4 and 'Bold' in s['font']:
   marks=next((m for b,spans in lines if abs(b.y0-box.y0)<2 for a in spans if (m:=re.fullmatch(r'(\d+) marks?( \(suggested\))?',a['text'].strip()))),None)
   if marks: events.append((box.y0,'card',(label,' '.join(a['text'].strip() for a in sp[1:] if a['bbox'][0]<460),int(marks[1]),bool(marks[2]))))
  elif (m:=re.match(r'Timed paper Q(\d+)',label)):events.append((box.y0,'ref','Paper Q'+m[1]))
  elif label.upper()==chapter['title'].upper() or label=='Assertion and reason choices':events.append((box.y0,'break',None))
 visuals=[fitz.Rect(x['bbox']) for x in p.get_image_info()]+[v['rect'] for v in p.get_drawings() if v['rect'].height>4]
 y=38
 for end,kind,value in events+[(800,'end',None)]:
  if active:
   body=[(b,''.join(s['text'] for s in sp).strip()) for b,sp in lines if y<=b.y0<end-2]
   media=[b for b in visuals if y<=b.y0<end-2]
   areas=[b for b,t in body if t]+media
   if areas:
    txt='\n'.join(t for _,t in body if t)
    if txt: active['text']+= ('\n' if active['text'] else '')+txt
    if media or active['images'] or any('\ufffd' in t for _,t in body):
     clip=fitz.Rect(46,max(y,min(b.y0 for b in areas)-3),550,min(end-1,max(b.y1 for b in areas)+3))
     pix=p.get_pixmap(matrix=fitz.Matrix(2.5,2.5),clip=clip,alpha=False)
     name=f"{active['id'].lower().replace(' ','-')}-{i+1}.webp"
     Image.frombytes('RGB',(pix.width,pix.height),pix.samples).save(out/name,quality=88)
     active['images'].append(name)
     active['parts'].append({'text':txt,'image':name})
     active['visualText']+=('\n' if active['visualText'] else '')+txt
    else:
     active['parts'].append({'text':txt})
  if kind=='end': break
  active=None
  if kind=='card':
   id,source,marks,suggested=value
   assert id not in records,id
   active=records[id]=dict(id=id,source=source,marks=marks,suggested=suggested,text='',images=[],visualText='',parts=[])
   groups[chapter['id']].append(id)
   y=end+14
  else:
   if kind=='ref':groups[chapter['id']].append(value)
   y=end+14
assert all(x in records for ids in groups.values() for x in ids)
print(len(records),[(k,len(v)) for k,v in groups.items()],sum(bool(r['images']) for r in records.values()))
print('missing', [q['id'] for q in records.values() if not q['text'] and not q['images']])
(root/'data/mathematics-practice.json').write_text(json.dumps({'records':records,'groups':groups},ensure_ascii=False,separators=(',',':'))+'\n')
