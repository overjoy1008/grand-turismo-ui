"""Compare the second-lap HUD with the 60 Hz private study window at 240 s."""
import cv2
import numpy as np

from verify_first_lap import ROOT, FIRST, edges, readings


OFFSET = 3480
BEGIN, END = 144, 3016  # After lap1's last sample, before the cut to lap three.
SOURCE = ROOT / "references/video/validation/autumn-second.mp4"


def main():
    cap = cv2.VideoCapture(str(SOURCE))
    if not cap.isOpened():
        raise FileNotFoundError(SOURCE)
    if (cap.get(3), cap.get(4), cap.get(5)) != (1920, 1080, 60):
        raise ValueError("Expected 1080p60 video")
    rows = readings("lap2")[OFFSET + BEGIN - FIRST:OFFSET + END - FIRST]
    frames = np.arange(BEGIN, END)
    # The camera zoom leaves the HUD outside the video frame.
    visible = (frames < 1824) | (frames >= 2082)
    crops = {name: [] for name in ("speed", "gear", "place", "field", "clock", "badge", "gap", "history")}
    for f in range(END + 1):
        ok, image = cap.read()
        if not ok:
            raise ValueError(f"Video ended at F{f}")
        if f < BEGIN:
            continue
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        crops["speed"].append(gray[982:1014, 867:945].copy())
        crops["gear"].append(gray[981:1029, 976:1036].copy())
        crops["place"].append(gray[57:99, 61:94].copy())
        crops["field"].append(gray[80:109, 167:195].copy())
        crops["clock"].append(gray[248:276, 867:1052].copy())
        crops["badge"].append(image[246:250, 784:833].mean((0, 1)))
        crops["gap"].append(image[246:250, 1084:1133].mean((0, 1)))
        crops["history"].append(image[372:381, 1771:1825].mean((0, 1)))
    cap.release()
    data = {k: np.asarray(v) for k, v in crops.items()}

    def verify(name, actual, expected, mask=visible):
        errors = np.flatnonzero(mask & (np.asarray(actual) != np.asarray(expected)))
        if errors.size:
            i = errors[0]
            raise AssertionError(f"{name} F{OFFSET + frames[i]} got {actual[i]}, expected {expected[i]} "
                                 f"({errors.size} differences)")
        print(name, np.count_nonzero(mask), "frames verified")

    def labels(name):
        return np.array([r.get(name) for r in rows])

    def classify(images, samples):
        features = np.hstack([edges(images, 1), edges(images, 2)])
        return (features[:-1] @ features[np.array(samples) - BEGIN].T).argmax(1)

    tens = classify(data["speed"][:, :, :38], [500, 400, 700, 300, 165, 225]) + 3
    units = classify(data["speed"][:, :, 41:], [225, 400, 1700, 500, 700, 270, 165, 175, 190, 250])
    verify("mph", tens*10 + units, labels("mph"))
    verify("gear", classify(data["gear"], [310, 165]) + 2, labels("gear"))
    verify("position", classify(data["place"], [1200, 170]) + 1, labels("position"))
    verify("entrants", classify(data["field"], [2400, 170]) + 11, labels("total"))

    # Colour is measured above the letters to avoid the white text.
    for region in ("badge", "gap"):
        blue, green, red = data[region][:-1].T
        purple = (blue - green > 55) & (red - green > 25)
        verify(region, purple, labels("best") == "session")

    clock = data["clock"][:-1]
    zero = edges(clock[:, :, :25])
    # Compression leaves faint digit outlines in some blank frames.
    strength = np.diff(clock[:, :, :25].astype(np.float32), axis=2).reshape(len(clock), -1)
    hidden = strength @ zero[300 - BEGIN] < 400
    verify("timer blank", hidden, labels("blank"))
    digits = edges(clock[:, :, 38:])
    live = visible & ~hidden
    for lo, hi, ref, ms in [(144, 299, 170, 55770), (1143, 1322, 1200, 17073), (2408, 2588, 2505, 38170)]:
        hold = (frames >= lo) & (frames < hi) & ~hidden
        verify("hold", labels("milliseconds"), np.full(len(rows), ms), hold)
        assert np.all((digits @ digits[ref - BEGIN])[hold] > .87)
        live &= ~hold

    # A clean sequence of 60 fraction glyphs starting at 0:08.030.
    # The earlier sequence at 0:03.030 skips one tick on the last frame.
    fraction = edges(clock[:, :, 105:])
    reference = fraction[599-BEGIN:659-BEGIN]
    idx = (frames - 299) % 60
    scores = fraction @ reference.T
    early = scores[np.arange(len(rows)), (idx + 1) % 60] > scores[np.arange(len(rows)), idx]
    verify("clock", 3030 + (frames - 299 + early)*1000//60, labels("milliseconds"), live)

    # The first frame of lap-three footage still carries lap two's blue row.
    blue, green, red = data["history"].T
    assert blue[-1] > red[-1] + 50
    print("Local F3016 is already lap three. No claim of a recorded finish.")


if __name__ == "__main__":
    main()
