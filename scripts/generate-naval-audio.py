"""Generate original, noncombat environmental game sounds. Python standard library."""
import math,random,wave,struct
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'apps/web/public/audio'
rate=22050
for name,duration in [('water-splash',1.2),('timber-crack',.7),('fire-crackle',1.6),('ship-submerge',2.1),('stone-fall',1.3)]:
 rng=random.Random(730+len(name));low=slow=0;impulse=0;values=[]
 for i in range(int(duration*rate)):
  t=i/rate;n=rng.uniform(-1,1);low+=.075*(n-low);slow+=.012*(n-slow)
  if name=='water-splash':
   env=(1-math.exp(-t*95))*math.exp(-t*4);v=(n-low)*env*.55+low*math.exp(-t*2)*1.4
  elif name=='ship-submerge':
   env=math.sin(math.pi*t/duration)**1.4;v=(low*2+slow*5+(n-low)*.13)*env
  else:
   rate_hit={'timber-crack':27,'fire-crackle':17,'stone-fall':35}[name]
   if rng.random()<rate_hit/rate:impulse=rng.uniform(.3,1)
   impulse*=math.exp(-1/(rate*({'timber-crack':.024,'fire-crackle':.012,'stone-fall':.038}[name])))
   env=math.sin(math.pi*t/duration)**.5
   v=((n-low)*.7+low*2.5)*impulse*env
  values.append(v)
 peak=max(abs(v) for v in values) or 1
 with wave.open(str(out/(name+'.wav')),'wb') as f:
  f.setnchannels(1);f.setsampwidth(2);f.setframerate(rate)
  f.writeframes(b''.join(struct.pack('<h',int(v/peak*24000)) for v in values))
