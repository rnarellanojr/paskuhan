"""Render our bell arrangement of the public-domain Jingle Bells melody."""
from pathlib import Path
import math
import subprocess
import tempfile
import wave
import numpy as np

RATE = 22050
BEAT = 60 / 114
BARS = [
    [(76,1),(76,1),(76,2)], [(76,1),(76,1),(76,2)],
    [(76,1),(79,1),(72,1.5),(74,.5)], [(76,4)],
    [(77,1),(77,1),(77,1),(77,1)], [(77,1),(76,1),(76,1),(76,1)],
    [(76,1),(74,1),(74,1),(76,1)], [(74,2),(79,2)],
    [(76,1),(76,1),(76,2)], [(76,1),(76,1),(76,2)],
    [(76,1),(79,1),(72,1.5),(74,.5)], [(76,4)],
    [(77,1),(77,1),(77,1),(77,1)], [(77,1),(76,1),(76,1),(76,1)],
    [(79,1),(79,1),(77,1),(74,1)], [(72,4)],
]
CHORDS = [(48,52,55)]*4+[(53,57,60),(48,52,55),(55,59,62),(55,59,62)]+[(48,52,55)]*4+[(53,57,60),(48,52,55),(55,59,62),(48,52,55)]
DURATION = 32 * 4 * BEAT + 1.3
track = np.zeros((math.ceil(DURATION*RATE),2),dtype=np.float64)
rng = np.random.default_rng(20261214)

def add(signal,start,pan=0):
    index=round(start*RATE)
    length=min(len(signal),len(track)-index)
    if length<=0:return
    track[index:index+length,0]+=signal[:length]*math.sqrt((1-pan)/2)
    track[index:index+length,1]+=signal[:length]*math.sqrt((1+pan)/2)

def bell(note,start,length,amplitude,pan=0):
    t=np.arange(round((length+.7)*RATE))/RATE
    f=440*2**((note-69)/12)
    envelope=(1-np.exp(-t*350))*np.exp(-t/(length*.4+.25))
    harmonics=np.sin(2*np.pi*f*t)+.24*np.sin(2*np.pi*f*2.006*t)*np.exp(-3*t)+.08*np.sin(2*np.pi*f*4.01*t)*np.exp(-5*t)
    add(harmonics*envelope*amplitude,start,pan)

for repeat in range(2):
    for bar,notes in enumerate(BARS):
        offset=(repeat*16+bar)*4*BEAT
        cursor=offset
        for note,beats in notes:
            bell(note,cursor,beats*BEAT,.18 if repeat==0 else .16,-.06 if repeat==0 else .06)
            cursor+=beats*BEAT
        chord=CHORDS[bar]
        t=np.arange(round(4*BEAT*RATE))/RATE
        env=np.minimum(t/.1,1)*np.minimum((4*BEAT-t)/.22,1)
        for i,note in enumerate(chord):
            frequency=440*2**((note-69)/12)
            add(.026*np.sin(2*np.pi*frequency*t)*env,offset,(i-1)*.4)
        for beat in range(4):
            bell(chord[[0,1,2,1][beat]]+12,offset+beat*BEAT,.22,.034,(-1)**beat*.45)
        for tick in range(8):
            t=np.arange(round(.105*RATE))/RATE
            noise=rng.normal(0,1,len(t))
            noise=np.diff(noise,prepend=0)
            shimmer=noise*np.exp(-t*47)*.008
            add(shimmer,offset+tick*BEAT/2,.5 if tick%2 else -.5)
track[:round(.03*RATE)]*=np.linspace(0,1,round(.03*RATE))[:,None]
track[-round(.5*RATE):]*=np.linspace(1,0,round(.5*RATE))[:,None]
track*=.72/max(np.max(np.abs(track)),1e-9)
output=Path(__file__).resolve().parents[1]/'dist/assets/christmas-bells.mp3'
output.parent.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory(prefix='pharma-bells-') as temporary:
    wav=Path(temporary)/'bells.wav'
    with wave.open(str(wav),'wb') as handle:
        handle.setnchannels(2);handle.setsampwidth(2);handle.setframerate(RATE)
        handle.writeframes((track*32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-codec:a','libmp3lame','-q:a','4','-metadata','title=Christmas Bells - PharmaPuksaan','-metadata','artist=PharmaPuksaan',str(output)],check=True)
print(f'Rendered {DURATION:.1f} seconds; {output.stat().st_size:,} bytes')
