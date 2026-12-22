"""Measure the UE front body at the same 60 Hz timecodes as the reference.

Run Verify.ps1 -BodySurvey -FullHD first. --motion also uses the 30 Hz
lossless PNG sequence saved by -BodyTour (720p or 1080p). All distances
below are screen pixels at 1920 x 1080. No reference images are exported.
"""
import argparse
from pathlib import Path

import cv2 as cv
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SAVED = ROOT / 'Unreal/DrivingHUD/Saved'
SOURCE = ROOT / 'references/video/validation/autumn-first.mp4'
OFFSETS = [0, 45, 95, 155, 210, 262, 300, 330, 400, 510]


def capture(f):
    im = cv.imread(str(SAVED / f'body-{f:04d}.png'))
    if im is None or im.shape[:2] != (1080, 1920):
        raise ValueError('Run Verify.ps1 -BodySurvey -FullHD')
    return im


def silhouette(im):
    # F230 has a dark road behind a bright car. Omit the HUD near x=515.
    gray = cv.cvtColor(im, cv.COLOR_BGR2GRAY)
    outline = []
    for dx in OFFSETS:
        pair = []
        for x in (960-dx, 960+dx):
            column = gray[865:, x-3:x+4].mean(axis=1)
            rows = np.flatnonzero((column[:-1] > 140) & (column[1:] > 140))
            pair.append(865+rows[0])
        outline.append(np.median(pair))
    return np.array(outline)


def rim(im, x):
    # Fit a circle through the dark bezel. Ignore the support at the bottom.
    gray = cv.cvtColor(im[850:950, x-50:x+50], cv.COLOR_BGR2GRAY).astype('float32')
    a = np.arange(-2.15, 4.1, .02)
    a = a[np.sin(a) < .54]
    r = np.arange(22, 38, .25)[:, None]
    u = (50+np.cos(a)*r).astype('float32')
    v = (49+np.sin(a)*r).astype('float32')
    dark = np.argmin(cv.remap(gray, u, v, cv.INTER_LINEAR), axis=0)
    idx = dark, np.arange(len(a))
    xy = np.column_stack([u[idx], v[idx]])[(dark > 9) & (dark < 56)]
    xc, yc, c = np.linalg.lstsq(np.c_[2*xy, np.ones(len(xy))],
                                (xy*xy).sum(axis=1), rcond=None)[0]
    return np.array([x-50+xc, 850+yc, 2*np.sqrt(c+xc*xc+yc*yc)])


def paint(im):
    rgb = np.mean([im[943:954, x-15:x+15:2].mean(axis=(0, 1))
                   for x in (810, 1110)], axis=0)[::-1]
    return '#%02X%02X%02X' % tuple(np.rint(rgb).astype(int))


def curb(im, x):
    y, z = np.ogrid[-26:27, -26:27]
    disc = im[873:926, x-26:x+27][y*y+z*z < 26**2].astype(int)
    return np.count_nonzero(disc[:, 0]-disc[:, 2] > 14)


def trim(im):
    # Estimate the centre of the dark cowl seal on each side. The median
    # rejects the overlapping instrument icons. Use sunlit windows only.
    gray = cv.cvtColor(im, cv.COLOR_BGR2GRAY)
    x = np.r_[-385:-115:10, 125:395:10]
    baseline = 1024+.000136*x*x
    rows = np.rint(baseline).astype(int)+np.arange(-13, 14)[:, None]
    line = gray[rows, x+960].astype(float)
    w = np.maximum(0, (np.percentile(line, 82, axis=0)-line)/(np.ptp(line, axis=0)+.1)-.32)
    dy = (w*rows).sum(axis=0)/np.maximum(w.sum(axis=0), .1)-baseline
    return np.median(dy.reshape(2, -1), axis=1).mean()


def motion(cap, start):
    cap.set(cv.CAP_PROP_POS_FRAMES, start)
    samples = []
    for f in range(start, start+58, 2):
        ok, ref = cap.read()
        if not ok:
            raise ValueError(f'Missing reference F{f}')
        cap.grab()
        ue = cv.imread(str(SAVED / f'body-tour-{f//2:04d}.png'))
        if ue is None:
            raise ValueError('Run Verify.ps1 -BodyTour')
        ue = cv.resize(ue, (1920, 1080), interpolation=cv.INTER_CUBIC)
        samples.append([trim(ref), trim(ue)])
    spread = np.ptp(np.percentile(samples, [5, 95], axis=0), axis=0)
    print(f'F{start}-{start+56} trim P95-P05', spread.round(3))
    if spread[1] > 2:
        raise ValueError('Check relative camera/body motion')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--motion', action='store_true')
    args = parser.parse_args()
    cap = cv.VideoCapture(str(SOURCE))
    if not cap.isOpened():
        raise FileNotFoundError(SOURCE)
    if (cap.get(3), cap.get(4), cap.get(5)) != (1920, 1080, 60):
        raise ValueError('Expected the 1080p60 reference starting at 182 s')
    print('Reference / UE')
    for f in [230, 484, 486, 500, 780, 1126, 1400, 1530, 1824, 1850, 1880,
              2080, 2116, 2120, 2248, 2510, 2910, 3460, 3598]:
        cap.set(cv.CAP_PROP_POS_FRAMES, f)
        ok, ref = cap.read()
        if not ok:
            raise ValueError(f'Missing reference F{f}')
        ue = capture(f)
        if f == 230:
            a, b = silhouette(ref), silhouette(ue)
            print('Outline offsets', OFFSETS)
            print('Outline y', a, b)
            if np.max(np.abs(a-b)) > 5:
                raise ValueError('Check bonnet projection')
            for x in (550, 1369):
                a, b = rim(ref, x), rim(ue, x)
                print('Rim x y diameter', a.round(2), b.round(2))
                if (np.abs(a-b) > [2, 2, 3]).any():
                    raise ValueError('Check mirror projection')
        print(f'F{f}', paint(ref), paint(ue))
        if f in (1824, 1850, 1880):
            left, right = (curb(ue, x) for x in (550, 1369))
            print('  UE curb pixels L R', left, right)
            if f == 1850 and left-right < 100:
                raise ValueError('Check rear view assignment and exposure')
    if args.motion:
        for start in (1500, 1824, 2030, 2890):
            motion(cap, start)
    cap.release()


if __name__ == '__main__':
    main()
