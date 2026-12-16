"""Render four original Christmas-style instrumental loops (no external recordings)."""
from pathlib import Path
import math
import subprocess
import tempfile
import wave
import numpy as np

RATE=22050
ROOT=Path(__file__).resolve().parents[1]
TRACKS=[
 {'file':'evergreen-waltz','title':'Evergreen Waltz','tempo':84,'meter':3,'tone':'harp','melody':[
 [(72,1),(76,1),(79,1)],[(77,1.5),(76,.5),(74,1)],[(72,1),(69,1),(72,1)],[(71,2),(67,1)],
 [(69,1),(72,1),(77,1)],[(76,1),(74,1),(72,1)],[(74,1),(71,1),(67,1)],[(72,3)],
 [(76,1),(79,1),(84,1)],[(81,1.5),(79,.5),(77,1)],[(76,1),(72,1),(69,1)],[(71,2),(74,1)],
 [(77,1),(76,1),(74,1)],[(72,1),(76,1),(79,1)],[(74,1),(71,1),(67,1)],[(72,3)]],
 'chords':[(48,52,55),(53,57,60),(45,48,52),(43,47,50),(53,57,60),(48,52,55),(43,47,50),(48,52,55)]},
 {'file':'snowfall-lullaby','title':'Snowfall Lullaby','tempo':72,'meter':4,'tone':'soft','melody':[
 [(79,2),(76,2)],[(77,1),(76,1),(72,2)],[(74,2),(71,2)],[(72,4)],
 [(76,2),(79,2)],[(81,2),(77,2)],[(79,1),(76,1),(74,2)],[(72,4)]],
 'chords':[(48,52,55),(53,57,60),(43,47,50),(48,52,55),(45,48,52),(53,57,60),(43,47,50),(48,52,55)]},
 {'file':'santas-workshop','title':"Santa's Workshop",'tempo':138,'meter':4,'tone':'toy','melody':[
 [(72,.5),(76,.5),(79,1),(76,.5),(72,.5),(79,1)],[(81,.5),(79,.5),(77,1),(76,1),(74,1)],
 [(77,.5),(81,.5),(84,1),(81,.5),(77,.5),(84,1)],[(83,1),(79,1),(74,1),(71,1)],
 [(72,.5),(74,.5),(76,.5),(79,.5),(84,1),(79,1)],[(81,1),(77,.5),(76,.5),(74,1),(72,1)],
 [(74,.5),(77,.5),(79,1),(71,.5),(74,.5),(67,1)],[(72,1),(79,1),(84,2)]],
 'chords':[(48,52,55),(45,48,52),(53,57,60),(43,47,50),(48,52,55),(53,57,60),(43,47,50),(48,52,55)]},
 {'file':'north-pole-mystery','title':'North Pole Mystery','tempo':96,'meter':4,'tone':'mystery','melody':[
 [(76,1),(0,1),(79,1),(83,1)],[(81,2),(76,1),(0,1)],[(77,1),(81,1),(84,2)],[(83,1),(79,1),(76,2)],
 [(72,1),(0,1),(76,1),(79,1)],[(74,1),(77,1),(81,2)],[(71,1),(75,1),(78,1),(83,1)],[(76,3),(0,1)]],
 'chords':[(45,48,52),(45,48,52),(41,45,48),(40,43,47),(45,48,52),(38,41,45),(40,44,47),(45,48,52)]}
]

def render(spec):
 beat=60/spec['tempo'];meter=spec['meter'];bars=spec['melody'];repeats=3 if len(bars)==8 else 2
 seconds=len(bars)*repeats*meter*beat+1.4
 track=np.zeros((math.ceil(seconds*RATE),2),dtype=np.float64)
 rng=np.random.default_rng(20261215+spec['tempo'])
 def add(signal,start,pan=0):
  index=round(start*RATE);length=min(len(signal),len(track)-index)
  if length>0:
   track[index:index+length,0]+=signal[:length]*math.sqrt((1-pan)/2)
   track[index:index+length,1]+=signal[:length]*math.sqrt((1+pan)/2)
 def note(midi,start,duration,amplitude,pan=0,tone=None):
  if not midi:return
  tone=tone or spec['tone'];t=np.arange(round((duration+.7)*RATE))/RATE;f=440*2**((midi-69)/12)
  decay={'harp':.38,'soft':.85,'toy':.19,'mystery':.55}[tone]
  envelope=(1-np.exp(-t*(55 if tone=='soft' else 300)))*np.exp(-t/(duration*decay+.15))
  over={'harp':.12,'soft':.06,'toy':.32,'mystery':.2}[tone]
  sound=np.sin(2*np.pi*f*t)+over*np.sin(2*np.pi*f*2.003*t)*np.exp(-t*3)+.06*np.sin(2*np.pi*f*4.01*t)*np.exp(-t*5)
  add(sound*envelope*amplitude,start,pan)
 for repeat in range(repeats):
  for bar,melody in enumerate(bars):
   offset=(repeat*len(bars)+bar)*meter*beat;cursor=offset;chord=spec['chords'][bar%len(spec['chords'])]
   for midi,length in melody:
    note(midi,cursor,length*beat,.15 if spec['tone']!='soft' else .13,.12*(-1)**repeat)
    cursor+=length*beat
   t=np.arange(round(meter*beat*RATE))/RATE;env=np.minimum(t/.18,1)*np.minimum((meter*beat-t)/.25,1)
   for i,midi in enumerate(chord):
    f=440*2**((midi-69)/12);add(.022*np.sin(2*np.pi*f*t)*env,offset,(i-1)*.45)
   for tick in range(meter):
    midi=chord[tick%3]+(12 if spec['tone']!='mystery' else 0)
    note(midi,offset+tick*beat,.22,.04,(-1)**tick*.4,tone='harp')
   # High sleigh-bell shimmer gives every mood a Christmas texture.
   for tick in range(meter*(2 if spec['tone']=='toy' else 1)):
    t=np.arange(round(.14*RATE))/RATE;noise=rng.normal(0,1,len(t));noise=np.diff(noise,prepend=0)
    add(noise*np.exp(-t*40)*(.008 if spec['tone']=='toy' else .003),offset+tick*beat/(2 if spec['tone']=='toy' else 1),(-1)**tick*.55)
   if bar%2==0:note(chord[-1]+36,offset,.7,.02,.55,tone='soft')
 track[:round(.04*RATE)]*=np.linspace(0,1,round(.04*RATE))[:,None]
 track[-round(.7*RATE):]*=np.linspace(1,0,round(.7*RATE))[:,None]
 track*=.7/max(np.max(np.abs(track)),1e-9)
 output=ROOT/'dist/assets'/(spec['file']+'.mp3')
 with tempfile.TemporaryDirectory(prefix='pharma-christmas-') as temporary:
  wav=Path(temporary)/'track.wav'
  with wave.open(str(wav),'wb') as handle:
   handle.setnchannels(2);handle.setsampwidth(2);handle.setframerate(RATE);handle.writeframes((track*32767).astype('<i2').tobytes())
  subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-codec:a','libmp3lame','-q:a','4','-metadata','title='+spec['title'],'-metadata','artist=PharmaPuksaan',str(output)],check=True)
 print(f"{spec['title']}: {seconds:.1f}s, {output.stat().st_size:,} bytes")

if __name__=='__main__':
 for spec in TRACKS:render(spec)
