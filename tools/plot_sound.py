"""Draw mobile-width figures from analyze_sound.py measurements."""
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
from matplotlib import font_manager
from matplotlib import pyplot as plt
from matplotlib.colors import LinearSegmentedColormap
import numpy as np
from scipy import signal

OUT = Path(__file__).resolve().parents[1] / "docs" / "media"
FS = 24000
BG, FG, MUTED, GRID = "#101820", "#f5f8fa", "#bac8d6", "#354452"
MINT, RED, GOLD, BLUE = "#63e6cb", "#ff8383", "#ffd178", "#8fbdff"
HEAT = LinearSegmentedColormap.from_list("heat", ["#101820", "#183556", "#436a91", "#80dddf", "#fff9bb"])


def sheet(kicker, title, caption, rows, height):
    fig = plt.figure(figsize=(8, height), facecolor=BG)
    fig.text(.076, 1-.46/height, kicker, size=12, weight="bold", color=MINT)
    fig.text(.073, 1-1.00/height, title, size=21, weight="bold", color=FG)
    fig.text(.076, 1-1.42/height, caption, size=12, color=MUTED)
    axes = []
    for top, depth, name, note in rows:
        fig.text(.076, 1-top/height, name, color=FG, weight="bold", size=14)
        fig.text(.94, 1-top/height, note, ha="right", color=MUTED, size=11)
        ax = fig.add_axes([.145, 1-(top+.22+depth)/height, .795, depth/height], facecolor=BG)
        for spine in ax.spines.values():
            spine.set_visible(False)
        ax.grid(color=GRID, alpha=.65, lw=.6)
        ax.set_axisbelow(True)
        ax.tick_params(labelsize=11, colors=MUTED, length=0, pad=6)
        axes.append(ax)
    return fig, axes


def save(fig, name, caption):
    fig.text(.076, .34/fig.get_figheight(), caption, size=10.5, color=MUTED)
    fig.savefig(OUT / ("sound-" + name + ".png"), dpi=160, facecolor=BG)
    plt.close(fig)


def spectrum(ax, x, start, low, high, width, limits):
    f, t, z = signal.stft(x, fs=FS, nperseg=width, noverlap=width-120, nfft=4096)
    keep = (f >= low) & (f <= high)
    # z is amplitude. Each diagram has a fixed contrast range in dB.
    ax.imshow(20*np.log10(np.maximum(np.abs(z[keep]), 1e-8)), origin="lower",
              extent=[start, start+t[-1], f[keep][0], f[keep][-1]], cmap=HEAT,
              aspect="auto", interpolation="bilinear", vmin=limits[0], vmax=limits[1])
    ax.grid(alpha=.22)


def marks(axes, times, labels, color):
    for t, text in zip(times, labels):
        for ax in axes:
            ax.axvline(t, c=color, lw=1, alpha=.65, ls="--")
        axes[0].text(t, .97, text, transform=axes[0].get_xaxis_transform(),
                     color=color, size=12, va="top", ha="center", weight="bold",
                     bbox={"facecolor": BG, "pad": 1.5, "edgecolor": "none", "alpha": .92})


def overview(clip, inputs, friction):
    fig, axes = sheet("01    /    AUTUMN RING    +    03:08.500", "제동이 끝난 뒤 강해진 1 kHz 부근의 소리",
                      "오텀 링 첫 코너  ·  가로축은 13초 클립 안의 시간(초)",
                      [(2.04, 1.58, "페달과 조향", "화면 표시량  %"),
                       (4.53, 1.62, "주행음의 낮은 주파수", "밝을수록 강함  ·  Hz"),
                       (7.05, 1.65, "마찰음 후보 대역", "좌우 차이  ·  900~1,300 Hz  ·  dBFS")], 9.65)
    ax, mid, lower = axes
    for key, color, label in [("throttle", MINT, "가속"), ("brake", RED, "제동"), ("steer", BLUE, "조향 크기")]:
        f, a = np.asarray(inputs[key]).T
        values = np.interp(np.arange(780), f, a)
        ax.plot(np.arange(780)/60, np.abs(values), lw=2.15, c=color, label=label)
    ax.legend(loc="upper center", ncol=3, fontsize=10.5, frameon=False, labelcolor="linecolor",
              handlelength=1.15, columnspacing=1.1, bbox_to_anchor=(.51, 1.30))
    ax.set(ylim=(-3, 130), yticks=[0, 50, 100])
    spectrum(mid, clip.mean(1), 0, 146, 405, 3120, (-53, -25))
    mid.set(yticks=[160, 240, 320, 400])
    lower.plot(np.arange(0, len(friction), 240)/FS, friction[::240], color=GOLD, lw=1.7)
    lower.set(ylim=(-65, -23), yticks=[-60, -50, -40, -30])
    lower.axvspan(9.7, 10.25, color=GOLD, alpha=.12)
    lower.axvline(8.75, c=RED, ls=":", lw=1.5)
    lower.text(8.55, -27, "제동 해제", ha="right", va="center", color=RED, size=11, weight="bold")
    lower.text(10.38, -26, "가장 강한 구간", ha="left", va="center", color=GOLD, size=11, weight="bold")
    for axis in axes:
        axis.set(xticks=range(14), xlim=(0, 13))
    marks(axes[:2], [1.90, 7+35/60, 12.05], ["1→2", "2→1", "1→2"], GOLD)
    save(fig, "autumn", "좌우 차이에는 주변 차량과 노면음이 섞여 있다. 타이어만의 음량으로 환산할 수 없다.")


def powertrain(pedals, mot, times, levels):
    sec, audio, changes = mot
    fig, axes = sheet("02    /    MONZA    +    TSUKUBA", "기어를 올릴 때와 내릴 때 달라지는 소리",
                      "두 차량의 원본 영상 시각  ·  세로 점선은 기어 숫자가 바뀐 시점",
                      [(2.12, 1.80, "몬자  ·  세 번의 업시프트", "주파수  Hz"),
                       (4.88, 1.36, "쓰쿠바  ·  제동 중 가속 입력", "페달 표시량  %"),
                       (7.10, 1.48, "쓰쿠바  ·  짧은 고역 변화", "3.2~9 kHz  ·  dBFS")], 9.60)
    top, mid, lower = axes
    spectrum(top, audio, 59, 211, 465, 3120, (-45, -23))
    top.set(xticks=np.arange(60, 73, 2), xlim=(60, 72), yticks=[250, 300, 350, 400, 450])
    marks([top], sec[changes], ["3→4", "4→5", "5→6"], GOLD)
    for key, color, label in [("brake", RED, "제동"), ("throttle", MINT, "가속")]:
        f, a = np.asarray(pedals[key]).T
        mid.step(77.8 + f/30, a*100/84, where="post", lw=2.0, color=color, label=label)
    mid.set(ylim=(-5, 134), yticks=[0, 50, 100])
    mid.legend(fontsize=10.5, ncol=2, labelcolor="linecolor", frameon=False, handlelength=1.3,
               bbox_to_anchor=(.57, 1.36), columnspacing=1.2, loc="upper center")
    lower.plot(times, levels, color=BLUE, lw=1.7)
    lower.set(ylim=(-55, -23), yticks=[-50, -40, -30])
    for ax in [mid, lower]:
        ax.set(xticks=np.arange(79.5, 81.01, .25), xlim=(79.4, 81.08))
        ax.ticklabel_format(useOffset=False)
    marks([mid, lower], [77.8+f/30 for f, g in pedals["gear"][2:]], ["4→3", "3→2", "2→1"], GOLD)
    save(fig, "shifts", "고역 변화는 게임과 장비 소리를 포함한 녹화 믹스에서 측정했다. 두 영상의 음량은 직접 비교하지 않는다.")


def signals(countdown):
    t, (low, high), peaks = countdown
    fig, axes = sheet("03    /    AUTUMN RING    +    COUNTDOWN", "출발 신호는 더 높고 길다",
                      "오텀 링  ·  3번의 카운트다운과 출발 신호  ·  가로축은 원본 영상의 초",
                      [(2.15, 1.55, "카운트다운 대역", "1.39~1.45 / 1.49~1.55 kHz"),
                       (4.64, 1.55, "출발 대역", "2.79~2.86 / 3.02~3.10 kHz")], 7.22)
    for ax, curve, color in zip(axes, [low, high], [MINT, GOLD]):
        ax.plot(t, curve, c=color, lw=1.75)
        ax.set(xticks=np.arange(183, 188), xlim=(182.96, 187.38), yticks=[-60, -50, -40, -30],
               ylim=(-88, -17))
        ax.ticklabel_format(useOffset=False)
    for i, at in enumerate(peaks):
        ax = axes[int(i == 3)]
        ax.text(at, -21, ["3", "2", "1", "START"][i], fontsize=13, weight="bold", ha="center",
                va="top", color=MINT if i < 3 else GOLD)
    save(fig, "start", "세로축은 좌우 차이 신호의 상대 레벨(dB)이다. 주파수 범위는 분석에 사용한 필터 대역이다.")


def hud_comparison_plot(runs, display):
    configure_font()
    rows = [(2.08, 1.91, "3 · 2 · 1      세 신호의 중앙값", "1.4 + 1.5 kHz"),
            (5.08, 1.91, "START", "2.8 + 3.05 kHz")]
    fig, axes = sheet("AUTUMN RING     /     60 FPS", "출발 표시가 뜬 뒤 소리가 커지는 시점",
                      "첫 표시를 0 ms로 맞춘 좌우 차이 신호  ·  대역 레벨 (dB)", rows, 8.28)
    for index, ax in enumerate(axes):
        frames = display[-1:] if index else display[:-1]
        ms = np.arange(0, 1201 if index else 901, 5)
        for (t, curves), name, color, style in zip(runs, ["원본 녹음", "구현음"], [GOLD, MINT], ["-", "--"]):
            lines = [np.interp(ms/1000 + f/60, t, curves[index]) for f in frames]
            ax.plot(ms, np.median(lines, axis=0), style, c=color, lw=2.1, label=name)
        ax.set(xlim=(0, ms[-1]), ylim=(-70, -20), xticks=np.arange(0, ms[-1]+1, 200 if index else 150))
        ax.legend(loc="upper right", ncol=2, fontsize=11, frameon=False, labelcolor="linecolor")
    save(fig, "cues", "가로축은 표시 후 경과 시간 (ms)   ·   녹음의 뒷부분에는 주변 차량과 노면음도 섞인다.")


def configure_font():
    installed = {font.name for font in font_manager.fontManager.ttflist}
    fonts = ["Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans CJK KR", "NanumGothic"]
    font = next((name for name in fonts if name in installed), None)
    if font is None:
        raise RuntimeError("Install a Korean font for the labels, e.g. Noto Sans CJK KR.")
    plt.rcParams.update({"font.family": font, "axes.unicode_minus": False})


def grid_plot(controls, levels):
    configure_font()
    fig, axes = sheet("AUTUMN RING    /    GRID START", "가속 페달을 밟은 채로 반복되는 엔진음",
                      "가로축은 출발 대기부터 경과한 시간(초)이다.  START는 4.2초에 뜬다.",
                      [(2.07, 1.27, "가속 페달", "표시량  %"),
                       (4.20, 1.12, "RPM 막대", "점멸을 포함한 표시량  %"),
                       (6.22, 1.95, "490~550 Hz 대역의 강약", "dBFS")], 9.3)
    t = np.arange(len(controls))/60
    axes[0].step(t, controls[:, 0], where="post", lw=2, color=MINT)
    axes[0].set(ylim=(80, 110), yticks=[80, 90, 100])
    axes[1].bar(t[:274], controls[:274, 1], color=MINT, width=1/60, align="edge")
    axes[1].plot(t[274:], controls[274:, 1], color=GOLD, lw=2)
    axes[1].set(ylim=(0, 105), yticks=[0, 50, 100])
    for data, name, color in zip(levels, ["원본 혼합음", "구현음"], [BLUE, GOLD]):
        axes[2].plot(np.arange(len(data))/60, data, label=name, lw=1.6, c=color)
    axes[2].set(ylim=(-55, -10), yticks=[-50, -40, -30, -20])
    axes[2].legend(loc="upper right", fontsize=10.5, frameon=False, ncol=2, labelcolor="linecolor")
    for ax in axes:
        ax.set(xlim=(0, 5.4), xticks=np.arange(0, 5.5, .5))
    marks(axes, np.array([73, 133, 193, 252])/60, ["3", "2", "1", "START"], FG)
    save(fig, "grid", "원본에는 해설과 주변 차량도 들린다.  청록색 막대의 점멸 주기와 소리의 주기는 다르다.")


def launch_plot(mph, original, mix):
    configure_font()
    fig, axes = sheet("AUTUMN RING    /    START    /    1st", "차속이 오르는 동안 잠시 낮아지는 엔진음",
                      "세 그래프의 가로축은 START 기준 경과 시간(초)이다.  첫 변속 전까지 비교했다.",
                      [(2.08, 1.25, "1단 속도", "mph"),
                       (4.28, 1.75, "원본 녹음", "차량과 해설 포함  ·  Hz"),
                       (6.98, 1.75, "구현음", "같은 대역  ·  Hz")], 9.76)
    axes[0].step((np.arange(len(mph))-252)/60, mph, where="post", color=MINT, lw=2.15)
    axes[0].set(ylim=(-2, 46), yticks=[0, 10, 20, 30, 40])
    for ax, samples in zip(axes[1:], [original, mix]):
        spectrum(ax, samples[round(3.2*FS):round(8.4*FS)], -1, 155, 400, 3840, (-60, -23))
        ax.set(yticks=[180, 230, 280, 330, 380])
    for ax in axes:
        ax.set(xlim=(-1, 4.2), xticks=[-1, 0, 1, 2, 3, 4])
    marks(axes, [0, 2.3], ["START", "24 mph"], GOLD)
    save(fig, "launch", "밝은 선은 강한 주파수 성분이다.  약 2.3초 부근에서 내려가던 선이 다시 올라간다.")


def tire_comparison(inputs, relative):
    configure_font()
    fig, axes = sheet("04    /    AUTUMN RING    +    A/B", "첫 코너에서 커졌다가 잦아드는 마찰음",
                      "오텀 링  ·  직선 구간보다 900~1,300 Hz 대역이 얼마나 강해졌는지 비교했다.",
                      [(2.02, 1.42, "조향과 페달", "HUD 표시량  %"),
                       (4.40, 2.03, "직선 대비 음량 변화", "좌우 차이  ·  180 ms RMS  ·  dB")], 7.64)
    controls, sound = axes
    for key, color, label in [("steer", BLUE, "조향"), ("brake", RED, "제동"), ("throttle", MINT, "가속")]:
        f, a = np.asarray(inputs[key]).T
        controls.plot(f / 60, a, color=color, label=label, lw=2)
    controls.set(ylim=(-110, 112), yticks=[-100, 0, 100])
    for values, name, color in zip(relative, ["원본 녹음", "구현음"], [GOLD, MINT]):
        samples = np.arange(0, len(values), FS // 100)
        sound.plot(samples / FS, values[samples], color=color, lw=2, label=name)
    sound.set(ylim=(-6, 28), yticks=[0, 5, 10, 15, 20, 25])
    for ax in axes:
        ax.set(xlim=(5, 12), xticks=np.arange(5, 13))
        ax.axvspan(8.7, 11.7, color=BLUE, alpha=.08)
        ax.legend(loc="lower center", ncol=3, fontsize=10.5, frameon=False, labelcolor="linecolor",
                  handlelength=1.15, columnspacing=1.1, bbox_to_anchor=(.435, .99))
    sound.text(10.2, -4.4, "3초 비교 구간", color=BLUE, ha="center", size=10.5)
    save(fig, "tires", "가로축은 클립 시각(초)이다. 각 녹음의 직선 구간(2.7~4.9초)을 0 dB로 두었다.")


def figures(clip, inputs, pedals, mot, friction, times, levels, countdown):
    configure_font()
    overview(clip, inputs, friction)
    powertrain(pedals, mot, times, levels)
    signals(countdown)
