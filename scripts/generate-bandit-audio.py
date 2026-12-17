"""Generate original, quiet bandit movement foley. No external samples."""
import math,random,wave,struct
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'apps/web/public/audio'
rate=22050
for name,grain in [('bandit-trail',.15),('bandit-gravel',.36),('bandit-grass',.23)]:
 rng=random.Random(712);duration=0.85;low=0;values=[]
 for i in range(int(rate*duration)):
  t=i/rate;noise=rng.uniform(-1,1);low+=grain*(noise-low)
  v=0
  for step in [.06,.23,.40,.57,.72]:
   age=t-step
   if 0<=age<.12:
    env=(1-math.exp(-age*180))*math.exp(-age*37)
    v+=env*(low*.75+math.sin(2*math.pi*(95*age-90*age*age))*.17)
  cloth=(noise-low)*.018*math.sin(math.pi*t/duration)**2*(.6+.4*math.sin(t*32))
  values.append(max(-1,min(1,v+cloth)))
 with wave.open(str(out/(name+'.wav')),'wb') as f:
  f.setparams((1,2,rate,0,'NONE','not compressed'))
  f.writeframes(b''.join(struct.pack('<h',int(v*32767)) for v in values))
