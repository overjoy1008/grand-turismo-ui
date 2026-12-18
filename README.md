# 주행 HUD 컴포넌트

속도, 기어, RPM, 조향, 페달, 타이어, 연료와 주행거리를 조절할 수 있는 브라우저 미리보기다. [index.html](index.html)을 브라우저에서 열면 된다. 필요한 서체와 13초 분량의 표시값을 저장소에 포함했다.

로컬 서버로 실행하려면 저장소 루트에서 다음 명령을 실행한다.

```sh
python -m http.server 4197 --bind 127.0.0.1
```

- [Original](http://127.0.0.1:4197/#original)은 RPM 위의 곡선을 따라 빨간 점이 움직인다. 브레이크와 스로틀은 좌우 세로 막대에 표시한다.
- [Alternate](http://127.0.0.1:4197/#alternate)는 양끝에 눈금이 있는 가로선 위에 조향을 표시한다. 중앙 패널 아래에는 페달 입력량을 백분율과 함께 표시한다.

상단 버튼으로 두 배치를 전환해도 재생 위치는 유지된다. **1×**는 1920×1080 영상 속 계기판의 크기를 기준으로 한다. **흰 차체**를 전환하면 밝은 배경과 어두운 배경에서 패널의 투명도를 비교할 수 있다.

## 좌측 계기

두 스타일은 [좌측 계기](http://127.0.0.1:4197/?view=left) 컴포넌트를 공유한다. [타이어](http://127.0.0.1:4197/?view=tires)에서 네 바퀴 잔량과 앞뒤 코드를, [연료](http://127.0.0.1:4197/?view=fuel)에서 연료량과 주행거리를 변경할 수 있다. **함께 보기**로 돌아가면 입력값이 유지된다. 표본 선택, 프레임 이동, 재생 시에는 영상 기준값으로 돌아간다.

| 요소 | 독립적으로 지정할 수 있는 속성 |
| --- | --- |
| [`hud-tires`](components/tires.js) | `front-left`, `front-right`, `rear-left`, `rear-right`는 0~100이다. `front-compound`, `rear-compound`는 기본값이 CM이다. |
| [`hud-fuel`](components/fuel.js) | `level`은 E부터 F까지 0~100이다. |
| [`hud-odometer`](components/odometer.js) | `value`는 0~999999.9다. 정수 여섯 자리와 소수 한 자리를 표시한다. |

## 기준 자료

[Super GT의 오텀 링 주행 영상](https://www.youtube.com/watch?v=sEE1g3626BQ&t=188s)에서 읽은 값을 60fps에 맞춰 재생한다. RPM은 화면에 켜진 막대의 비율이며 조향과 페달도 영상에서 추정한 값이다. 원본 영상과 프레임은 로컬 분석용으로만 보관한다.

[프레임별 측정과 구현 차이](references/ui-analysis.md) · [출처와 프레임 목록](references/source.json) · [숫자 서체 생성 코드](tools/build_hud_font.py) · [Michroma 라이선스](components/fonts/OFL.txt)
