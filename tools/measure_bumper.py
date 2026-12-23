"""Read instrument values, never graphics or sound samples, from three local clips.

Run from the project root with Python, NumPy, OpenCV and SciPy.
The 10-second study windows for the two races start after the retained
pre-roll. Coordinates below are relative to a common 900 x 370 window.
"""
import argparse
import json
from pathlib import Path
import cv2 as cv
import numpy as np
from scipy.ndimage import median_filter

SETS={"laguna":("laguna-gr3",480,600,0,0),"gardens":("gardens-gr4",420,600,0,0),"dial":("monza-rpm",0,720,5,10)}
def frames(name):
    file,start,count,dx,dy=SETS[name]
    c=cv.VideoCapture(f"references/video/validation/{file}.mp4")
    c.set(1,start)
    for _ in range(count):
        ok,frame=c.read()
        assert ok
        yield frame[670+dy:1040+dy,500+dx:1400+dx]
    c.release()

def arc(data, cx, cy, radius, angle):
    rad = np.deg2rad(angle)
    x = np.rint(cx+np.cos(rad)*np.asarray(radius)[:,None]).astype(int)-500
    y = np.rint(cy+np.sin(rad)*np.asarray(radius)[:,None]).astype(int)-670
    return data[:,y,x,:].astype(float).mean(axis=1)


def read_tach(data, name):
    angle = np.arange(135,405,.25)
    px = arc(data, 1274.3 if name=="dial" else 1272.7, 904.1 if name=="dial" else 903.7,
             [116,117,118], angle)
    red = px[:,:,2]
    # Locate the lit to unlit transition before the static limit segment.
    mark = np.clip((red-185)/36, -1, 1)
    end = np.argmax(mark.cumsum(axis=1),axis=1)
    rpm = np.rint(end * 8000/1080 /10)*10
    hue = np.median(px[:,30:170,1],axis=1)
    return rpm.astype(int), hue.astype(int)

def edges(patch):
    out = []
    for axis in (1, 2):
        e = np.diff(patch.astype('float32'), axis=axis).reshape(len(patch), -1)
        out.append(e/np.maximum(1, np.linalg.norm(e, axis=1, keepdims=True)))
    return np.column_stack(out)


def classify(data):
    digits = np.stack([edges(data[:,73:108,x-19:x+19,1]) for x in (347,386,425)],axis=1)
    glyph = edges(data[:,72:124,475:540,1])
    return digits, glyph


def read_numbers(cache):
    # Label individual digits on clear frames. Use both cars to cover
    # varying road brightness. Monza was cropped 5 px right and 10 px down.
    training = {
        'laguna':[(0,190,4),(20,192,4),(100,199,4),(120,201,4),(140,203,4),(160,204,4),
                  (180,206,4),(210,181,3),(220,172,3),(240,157,3),(260,142,2),(280,123,2),
                  (420,93,3),(520,123,3),(540,129,3),(560,136,3)],
        'gardens':[(0,181,4),(20,183,4),(40,184,4),(80,188,4),(160,195,4),
                   (240,137,3),(260,128,3),(320,114,3),(420,114,2),(460,104,2),(560,105,2)],
        'dial':[(0,104,3),(80,113,4),(120,119,4),(160,123,4),(200,128,4),
                (280,134,5),(320,136,5),(360,140,5),(400,143,5),(480,149,5),
                (520,152,5),(600,156,5),(640,156,6),(680,157,6)]}
    templates, tags, gears, ids = [], [], [], []
    for name, frames in training.items():
        d, g = cache[name]
        for i, value, gear in frames:
            for j, digit in enumerate(str(value).rjust(3)):
                if digit.isdigit():
                    templates.append(d[i,j])
                    tags.append(int(digit))
            gears.append(g[i])
            ids.append(gear)
    for name, (digits, glyph) in cache.items():
        score = digits @ np.array(templates).T
        read = np.array(tags)[score.argmax(axis=2)]
        read[score[:,0].max(axis=1)<.91,0] = 0
        speed = read @ [100,10,1]
        gear = np.array(ids)[(glyph @ np.array(gears).T).argmax(axis=1)]
        yield name, speed, gear

def pedal(data, x, start):
    rgb = data[:,start:start+84,x-3:x+3,:].astype(float).mean(axis=2)
    b,g,r = rgb.transpose(2,0,1)
    red = (r>128)&(r-g>72)&(r-b>55)
    white = (g>178)&(r>164)
    height = (white|red).sum(axis=1)
    height[height<3]=0
    height[height>=82]=84
    return height, np.minimum(height,red.sum(axis=1))


def steering(data):
    x = np.arange(264,655)
    y = np.rint(32+(x-460)**2/2750).astype(int)
    patch = data[:,y+np.arange(-4,5)[:,None],x].astype(float)
    color = patch[:,:,:,2]-patch[:,:,:,1]
    scores = color[:,2:7].mean(axis=1)-color[:,[0,8]].mean(axis=1)*.7
    scores = sum(np.roll(scores,i,axis=1) for i in range(-2,3))/5
    ok = scores.max(axis=1)>28
    pos = np.interp(np.arange(len(data)),np.flatnonzero(ok),x[scores[ok].argmax(axis=1)]-460)
    return np.rint(median_filter(pos,3)/1.96).astype(int)

def read_strip(a):
    x = np.arange(264,656)
    y = np.rint(51+(x-460)**2/2770).astype(int)
    pixels = a[:,y+np.arange(-4,5)[:,None],x,:].mean(axis=1)
    b,g,r = pixels.transpose(2,0,1)
    # The red, rose and cyan LEDs have a wider channel spread than unlit columns.
    lit = ((r-g>40)&(r>136))|((g-r>56)&(g>165))
    ends = np.argmax(np.cumsum(lit.astype('int')*2-1, axis=1),axis=1)
    length = np.rint(ends/3.91).astype(int)
    length[np.mean((g-r)>55,axis=1)>.7] = 100
    return length


def pressure(a, name):
    if name=="gardens":
        return None
    cx,cy = (1272,930) if name=="dial" else (1270,928)
    p = arc(a,cx,cy,[36,37,38],np.arange(90,360))
    bright = p[:,:,1] > 156
    pos = np.argmax((bright[:,90:].astype(int)*2-1).cumsum(axis=1), axis=1)
    neg = np.argmax((bright[:,89::-1].astype(int)*2-1).cumsum(axis=1), axis=1)
    return np.rint((pos-neg)*100/90).astype(int)


def extract(data, name):
    rpm, _ = read_tach(data, name)
    ribbon = read_strip(data)
    off = (ribbon < 4) & (rpm > 6900)
    ribbon[off] = 100
    y = 192 if name == 'dial' else 190
    brake, release = pedal(data, 290, y)
    gas, cut = pedal(data, 630, y)
    if name == 'dial':
        brake[:] = release[:] = 0  # straight, occasional glare on pedal frame
    pressure_kpa = pressure(data, name)
    pressure_kpa = np.zeros(len(data),int) if pressure_kpa is None else median_filter(pressure_kpa,5)
    # The red box goes dark while the recommendation still holds. Only
    # bridge a blank bounded by two readings of the same recommendation.
    rect = data[:,80:88,551:555].mean(axis=(1,2))
    red = (rect[:,2]-rect[:,1] > 89) & (rect[:,2] > 123)
    advice = np.zeros(len(data),int)
    for first,last,gear in {'laguna':[(0,367,1),(578,600,3)],
                            'gardens':[(0,434,2)],'dial':[(380,720,2)]}[name]:
        advice[first:last] = np.where(red[first:last],gear,-gear)
    return np.column_stack([median_filter(rpm,3), np.where(off,-1,ribbon),
                            steering(data),brake,release,gas,cut,advice,pressure_kpa])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--write',action='store_true')
    write = parser.parse_args().write
    cache, readings = {}, {}
    for name in SETS:
        data = np.stack(list(frames(name)))
        cache[name] = classify(data)
        readings[name] = extract(data,name)
        del data
    output = ['// Generated by tools/measure_bumper.py. One row per displayed frame.',
              '// Speed, gear, RPM, ribbon (-1 = flash off), steering, brake/red, gas/red, advice (- = hidden), kPa.',
              'const bumperRuns = {']
    for name, speed, gear in read_numbers(cache):
        assert np.max(abs(np.diff(speed))) <= 5
        rows = np.column_stack([speed,gear,readings[name]]).tolist()
        print(name,len(rows),'gear changes',np.where(np.diff(gear))[0]+1)
        output.append('  '+name+': [')
        for i in range(0,len(rows),6):
            output.append('    '+json.dumps(rows[i:i+6],separators=(',',':'))[1:-1]+',')
        output.append('  ],')
    output.append('};')
    target = Path('preview-bumper.js')
    source = '\n'.join(output)+'\n'
    if write:
        target.write_text(source,encoding='utf8')
    elif source != target.read_text(encoding='utf8'):
        raise ValueError('Recheck the instrument measurements')


if __name__ == '__main__':
    main()
