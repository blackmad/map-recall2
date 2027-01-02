#!/usr/bin/env python3
# python3 sort.py <folder with jpgs> <answers.txt> [photos per call=5] [calls at once=3]. Reads photos with Mistral; resumes.
import sys,os,re,glob,subprocess,time
from concurrent.futures import ThreadPoolExecutor
D=os.path.abspath(sys.argv[1]);O=os.path.abspath(sys.argv[2]);N=int(sys.argv[3]) if len(sys.argv)>3 else 5;P=int(sys.argv[4]) if len(sys.argv)>4 else 3
brief=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'brief.md')).read()
have=dict(re.findall(r'^(\S+)=((?:[bp][otc]|[nx]))$',open(O).read(),re.M)) if os.path.exists(O) else {}
todo=[f for f in sorted(os.path.basename(x)[:-4] for x in glob.glob(D+'/*.jpg') if not os.path.basename(x).startswith('sheet')) if f not in have]
def call(b):
    pr=brief+'\nPhotos:\n'+'\n'.join(f'{D}/{k}.jpg' for k in b)
    c=['vibe','-p',pr,'--model','mistral-large-4-0','--approval-policy','smart-approve','--max-turns','12','--max-tokens','120000','--time-limit','240','--enabled-tools','read_file','--disabled-tools','agents*','--disabled-tools','*spawn*','--disabled-tools','search_tool*','--disabled-tools','*bash*']
    t=time.time()
    try:r=subprocess.run(c,cwd=D,capture_output=True,text=True,timeout=300)
    except subprocess.TimeoutExpired:return print('timeout',b[0])
    got=[(k,v) for k,v in re.findall(r'(\w+)(?:\.jpg)?\s*=\s*((?:[bp][otc]|[nx]))\b',r.stdout) if k in b]
    with open(O,'a') as f:f.write(''.join(f'{k}={v}\n' for k,v in dict(got).items()))
    print(b[0],len(dict(got)),'of',len(b),round(time.time()-t),'s',(r.stderr or '')[-200:] if len(got)<len(b) else '',flush=True)
B=[todo[i:i+N] for i in range(0,len(todo),N)]
with ThreadPoolExecutor(P) as ex:list(ex.map(call,B))
print('answers',len(re.findall('=',open(O).read())) if os.path.exists(O) else 0)
