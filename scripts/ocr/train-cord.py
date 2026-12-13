"""CORD v2, NAVER CLOVA, CC BY 4.0. Download only the annotation column."""
import duckdb,json,tempfile,subprocess,re,collections
from pathlib import Path
def fetch(url,tail=None):
 return subprocess.check_output(['curl.exe','-fsSL','--retry','2']+(['-r','-'+str(tail)] if tail else [])+[url])
def read(f):
 with tempfile.TemporaryDirectory() as tmp:
  p=Path(tmp)/'data.parquet'
  n=65536
  while True:
   block=fetch(f['url'],n)
   if len(block)!=n:raise ValueError(len(block))
   with p.open('wb') as out:
    out.write(b'PAR1');out.seek(f['size']-n);out.write(block)
   start=duckdb.execute("select min(coalesce(dictionary_page_offset,data_page_offset)) from parquet_metadata(?) where path_in_schema='ground_truth'",[str(p)]).fetchone()[0]
   if f['size']-start<=n:break
   n=f['size']-start
  return [json.loads(x[0]) for x in duckdb.execute('select ground_truth from read_parquet(?)',[str(p)]).fetchall()]
if __name__=='__main__':
 files=json.loads(fetch('https://datasets-server.huggingface.co/parquet?dataset=naver-clova-ix/cord-v2'))['parquet_files']
 stats=collections.defaultdict(collections.Counter)
 for split in ['train','test']:
  rows=[]
  for f in files:
   if f['split']==split:rows.extend(read(f))
  output=[]
  for r in rows:
   lines=[]
   for line in r['valid_line']:
    words=line['words']
    lines.append(' '.join(w['text'] for w in words))
    key=re.sub('[^a-z]','',''.join(w['text'] for w in words if w.get('is_key')).lower())
    if split=='train' and key:stats[key][line['category']]+=1
   output.append(['\n'.join(lines),[l for l in r['valid_line'] if l['category']=='total.total_price']])
  (Path(tempfile.gettempdir())/('cord-'+split+'-eval.json')).write_text(json.dumps(output))
  print(split,len(rows))
 model={}
 for key,hist in sorted(stats.items()):
  label,count=hist.most_common(1)[0]
  if count>=2 and count/sum(hist.values())>=.9 and label.startswith('total.') and len(key)>=2:
   model[key]=[label[6:],count]
 print(model)
 Path('src/ocr/cord-labels.json').write_text(json.dumps(model,indent=2))
