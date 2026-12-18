# 주행 HUD 컴포넌트

오텀 링 주행 영상에서 읽은 13초 분량의 표시값으로 **Original** 계기판을 재생한다. 어두운 배경과 흰 차체에서 같은 시점의 HUD를 비교할 수 있다. 랩 타이머와 랩 기록, 순위표, 중앙 계기판, 두 트랙 맵과 풍향·풍속은 각각 확대할 수 있다.

[RPM과 페달의 색 변화](#rpm과-페달의-색-변화) · [베스트와 느린 랩 비교](#베스트와-느린-랩-비교) · [영상 9개와 공개 코드로 대조한 결과](references/validation.md)

[![Original 전체 화면을 어두운 배경과 흰 차체에서 차례로 재생하는 16:9 미리보기](docs/media/original-tones.gif)](docs/media/original-tones.mp4?raw=1)

**[전체 화면 영상 · 1920×1080 · 60fps](docs/media/original-tones.mp4?raw=1)** · 같은 13초를 어두운 배경과 흰 차체에서 차례로 재생한다.

| 어두운 배경 · [13초 영상](docs/media/original-dark.mp4?raw=1) | 흰 차체 · [13초 영상](docs/media/original-light.mp4?raw=1) |
| --- | --- |
| [![어두운 배경의 전체 HUD](docs/media/original.jpg)](docs/media/original.jpg) | [![흰 차체 배경의 전체 HUD](docs/media/original-light.jpg)](docs/media/original-light.jpg) |

[랩 타이머와 랩 기록](#랩-타이머와-랩-기록) · [순위표와 랩 정보](#왼쪽-위-순위표와-랩-정보) · [중앙 계기판](#중앙-계기판) · [전체 트랙 맵과 바람](#오른쪽-위-전체-트랙-맵과-바람) · [좌측 계기](#좌측-계기) · [상태등](#상태등) · [주변 트랙 맵](#오른쪽-아래-트랙-맵)

전체 화면은 미리보기, 사진, 영상 모두 **16:9**다. 창 크기가 바뀌면 HUD 전체가 같은 비율로 줄어들고 상단 타이머와 하단 계기판은 가로 중앙에 남는다. 두 사진은 690프레임의 브라우저 캡처다. GIF는 15fps로 재생되므로 한 프레임만 켜지는 ABS는 60fps 영상에서 확인할 수 있다.

| 시점 | 프레임 | 확인할 부분 |
| --- | ---: | --- |
| 0.20초 | 12 | 오른쪽 1랩 번호 옆에 `--:--.---`가 처음 나타난다. |
| 2.50초 | 150 | Original의 빨간 조향점이 중앙 기준점과 거의 같은 높이에 있다. |
| 5.07초 | 304 | 현재 순위가 4위에서 3위로 바뀌면서 순위표의 밝은 행이 한 칸 올라간다. |
| 5.30초 | 318 | 왼쪽 측면의 안쪽 반원이 붉게 켜져 있다. |
| 5.67초 | 340 | ABS가 처음으로 한 프레임 동안 붉게 켜진다. |
| 5.98초 | 359 | 뒤차와의 시간차가 처음으로 표시된다. |
| 7.50초 | 450 | ABS가 켜지고 왼쪽 브레이크 막대 끝에 빨간 구간이 보인다. |
| 7.67~7.68초 | 460~461 | 중앙 타이머는 `0:10.000`을 유지하고 오른쪽 대기 표시만 사라진다. |
| 9.50초 | 570 | 트랙 맵에서 지나온 직선과 파란 차량들이 오른쪽으로 길게 이어진다. |
| 11.50초 | 690 | 코너를 빠져나오면서 본선과 가는 분기선이 함께 보인다. |
| 12.98초 | 779 | 오른쪽 측면 표시와 권장 2단이 보인다. |

## 로컬 미리보기

[index.html](index.html)을 브라우저에서 열면 된다. 필요한 서체와 표시값은 저장소에 포함돼 있다.

로컬 서버로 실행하려면 저장소 루트에서 다음 명령을 실행한다.

```sh
python -m http.server 4197 --bind 127.0.0.1
```

[전체 화면](http://127.0.0.1:4197/#original) · [중앙 계기판](http://127.0.0.1:4197/?view=center#original) · [전체 트랙 맵](http://127.0.0.1:4197/?view=overview#original) · [풍향·풍속](http://127.0.0.1:4197/?view=wind#original)

**맞춤**은 16:9 화면 전체를 창 안에 맞춘다. **1×**는 1920×1080 원래 크기로 표시한다. 작은 창에서는 스크롤해 각 영역을 확인할 수 있다. **흰 차체** 버튼으로 재생 위치를 유지한 채 배경색을 바꿀 수 있다.

단독 보기의 **영상 표본**에서 코스와 상황을 선택한다. 재생을 멈추고 프레임 슬라이더에서 방향키로 한 장씩 이동할 수 있다. 같은 표본에 속하는 랩 타이머와 랩 기록을 오갈 때는 프레임이 유지된다. 전체 화면으로 돌아오면 오텀 링의 이전 시점으로 복귀한다.

## 랩 타이머와 랩 기록

[![왼쪽에 중앙 랩 타이머, 오른쪽에 1랩 번호와 깜빡이는 대기 표시. 위아래는 같은 시점의 두 배경](docs/media/lap-timing.gif)](docs/media/lap-timing.mp4?raw=1)

**[타이머와 기록 영상 · 60fps](docs/media/lap-timing.mp4?raw=1)**　[랩 타이머 확대](docs/media/lap-timer.jpg)　[랩 기록 확대](docs/media/lap-record.jpg)

주행 영상은 1랩 도중에 시작한다. 아래 재생 막대가 0초일 때 상단 중앙에는 `0:02.316`이 보인다. **10초 진입**과 **10초 유지**를 번갈아 누르면 두 프레임의 타이머는 같고, 오른쪽의 대시와 구분점만 달라진다.

| 단독 보기 | 조절할 수 있는 항목 |
| --- | --- |
| [랩 타이머 열기](http://127.0.0.1:4197/?view=timer#original) | 검은 반투명 배경판, 분·초, 밀리초를 각각 켜고 끈다. |
| [랩 기록 열기](http://127.0.0.1:4197/?view=records#original) | 랩 번호, 오른쪽으로 흐려지는 배경판, 기록 표시를 분리해 본다. 현재 랩을 바꾸면 왼쪽 위 랩 정보도 바뀐다. |

이 구간에 완주한 랩은 없다. 기록 칸은 `--:--.---`가 깜빡이는 대기 상태다. **랩 기록 (초)**에 값을 입력하면 숫자가 들어간 모습을 시험할 수 있다. **영상 기준값**을 누르거나 프레임을 옮기면 1랩 대기 상태로 돌아간다.

[`hud-lap-timer`와 `hud-lap-record`](components/lap-timing.js) · [숫자와 배경 스타일](components/lap-timing.css) · [프레임별 시간과 점멸 구간](preview-race.js)

### 베스트와 느린 랩 비교

[![위쪽은 쓰쿠바 3랩 베스트, 아래쪽은 4랩 지연. 상단 타이머와 오른쪽 기록의 갱신 시점 비교](docs/media/lap-comparison.gif)](docs/media/lap-comparison.mp4?raw=1)

**[쓰쿠바 연속 두 랩 비교 영상 · 30fps](docs/media/lap-comparison.mp4?raw=1)**　[베스트 −0.550초](http://127.0.0.1:4197/?view=timer&clip=best#original)　[느린 랩 +0.904초](http://127.0.0.1:4197/?view=timer&clip=slower#original)

위쪽은 3랩 **0:51.644**로 보라색 BEST가 뜬 순간이다. 아래쪽은 다음 랩 **0:52.548**로, 상단 시간차만 빨갛고 오른쪽 4랩은 일반 배경이다. 결승선을 통과하면 오른쪽 이력이 먼저 바뀐다. 한 프레임 뒤부터 상단은 약 3초간 이전 랩 기록을 유지한다.

[오텀 링 구간 베스트](http://127.0.0.1:4197/?view=timer&clip=split#original)에서는 녹색 BEST와 파란 시간차를, [몬자 기록](http://127.0.0.1:4197/?view=records&clip=monza#original)에서는 빨간 기록보다 느린 유효 랩이 보라색으로 강조되는 장면을 볼 수 있다.

## 왼쪽 위 순위표와 랩 정보

[![왼쪽은 어두운 배경, 오른쪽은 흰 차체에서 4위가 3위로 바뀌는 순위표와 랩 정보](docs/media/standings.gif)](docs/media/standings.mp4?raw=1)

**[순위표 영상 · 60fps](docs/media/standings.mp4?raw=1)**　[4위 · 303프레임](docs/media/standings-fourth.jpg)　[3위 · 359프레임](docs/media/standings-third.jpg)　[순위·랩 확대](docs/media/position-lap.jpg)

[순위표 열기](http://127.0.0.1:4197/?view=standings#original)에서 **4위**를 선택하고 프레임 슬라이더에서 오른쪽 방향키를 한 번 누르면 3위로 올라가는 순간을 볼 수 있다. **3위 진입**은 순위 칸이 가장 밝아진 시점이다. 현재 순위, 랩 정보, 순번, 이름, 국기, 선두 격차, 앞뒤 간격을 각각 숨길 수 있다.

[순위·랩 열기](http://127.0.0.1:4197/?view=laps#original)에서 상단 정보만 확대하고 현재 랩과 총 랩 수를 바꿀 수 있다. **영상 기준값**을 누르거나 프레임을 옮기면 1/6로 돌아간다.

| 컴포넌트 | 동작 |
| --- | --- |
| [`hud-race-position` · `hud-lap-counter`](components/race-summary.js) | 왼쪽 칸에 현재 순위, 그 옆에 전체 참가 대수와 랩 진행 상황을 표시한다. |
| [`hud-standings` · `hud-driver-row`](components/standings.js) | 12대 중 화면에 보이는 8대를 순서대로 배치하고 내 행을 밝게 표시한다. |
| [`hud-country-flag`](components/standings.js) | 이름 오른쪽에 영국, 폴란드, 스위스 국기를 표시한다. |
| [`hud-race-gap`](components/standings.js) | 앞차와 뒤차의 시간차는 내 행 위아래에, 선두와의 시간차는 빨간 칸에 표시한다. |

[순위와 시간차 기록](preview-race.js)은 각 표시가 처음 바뀐 프레임을 기준으로 한다. 아직 시간차가 나오지 않은 칸은 원본처럼 대시로 남긴다.

[![노던 아일 29/100랩. 왼쪽은 2위와 최속 랩 행, 오른쪽은 피트 전후 기록과 P 표시](docs/media/standings-pit.jpg)](docs/media/standings-pit.jpg)

[노던 아일 100랩 순위표](http://127.0.0.1:4197/?view=standings&clip=pit#original)와 [같은 시점의 랩 기록](http://127.0.0.1:4197/?view=records&clip=pit#original)을 각각 확대했다. 29랩에 들어서면 20~29랩이 보인다. 피트 전후 두 행은 주홍색이고 P는 27랩에만 표시된다. [오텀 링 첫 랩](http://127.0.0.1:4197/?view=standings&clip=race#original)에서는 FL 행이 처음 나타나는 시점을 확인할 수 있다.

## 중앙 계기판

[![Original 중앙 계기판과 좌우 페달을 같은 프레임에서 두 배경으로 비교](docs/media/center-tones.gif)](docs/media/center-tones.mp4?raw=1)

**[중앙 계기판 영상 · 60fps](docs/media/center-tones.mp4?raw=1)**　[변속 직전 확대 사진](docs/media/center.jpg)　[제동 확대 사진](docs/media/center-braking.jpg)

[중앙 계기판 열기](http://127.0.0.1:4197/?view=center#original)에서 조향점, RPM, 속도, 기어, 권장 기어와 측면 표시를 양쪽 페달과 함께 볼 수 있다. **가속**을 누르면 오른쪽 스로틀이, **제동**을 누르면 왼쪽 브레이크가 차오른다. 전체 화면과 단독 보기 모두 속도와 기어 사이의 구분선을 화면 가로 중앙에 맞춘다.

### RPM과 페달의 색 변화

[![몬자 RPM 게이지가 20%, 60%, 92%, 청록색 점멸로 변하는 과정을 두 배경에서 비교](docs/media/rev-stages.jpg)](docs/media/rev-stages.jpg)

[몬자 RPM 열기](http://127.0.0.1:4197/?view=revs&clip=dial#original)에서 **빨강 → 색 전환 → 분홍 → 변속등 → 변속 후**를 차례로 누른다. 원형 회전계를 판독할 수 있는 프레임에는 추정 RPM도 표시된다. [측정 방법과 차량별 기준값](references/validation.md#rpm-막대의-길이)

[![쓰쿠바에서 변속할 때 가속이 잘리는 순간과 모션 패드 주행의 제동 안내를 두 배경에서 차례로 재생](docs/media/center-inputs.gif)](docs/media/center-inputs.mp4?raw=1)

**[페달과 제동 안내 영상 · 30fps](docs/media/center-inputs.mp4?raw=1)**　[세 장면 확대](docs/media/center-pedals.jpg)　[페달 색상 분석](references/validation.md#페달-끝의-빨간-구간)

| 표본 | 프레임 | 확인할 부분 |
| --- | ---: | --- |
| [쓰쿠바 페달 카메라](http://127.0.0.1:4197/?view=center&clip=tsukuba#original) | 21~23 | 4단 진입 시 오른쪽 가속 막대의 빨간 구간이 약 67%p에서 100%p로 늘었다 사라진다. |
| 같은 표본 | 47, 60 | 양쪽 입력이 겹친 뒤 제동 중 다운시프트와 함께 가속 막대가 잠깐 솟는다. |
| [모션 패드](http://127.0.0.1:4197/?view=center&clip=pad#original) | 79 | 브레이크 0%, 가속 100%에서 중앙 패널이 붉어진다. 제동 시점을 알리는 표시다. |

페달 수치와 슬라이더에 마우스를 올리면 전체 높이 중 흰색과 빨간색이 각각 몇 %p인지 볼 수 있다.

## 오른쪽 위 전체 트랙 맵과 바람

[![고정된 전체 코스 위를 따라 움직이는 내 차와 주변 차량, 지도 아래 풍향과 풍속](docs/media/course-map.gif)](docs/media/course-map.mp4?raw=1)

**[전체 트랙 맵 영상 · 60fps](docs/media/course-map.mp4?raw=1)**　[코너 확대 사진](docs/media/course-map.jpg)　[풍향과 풍속 확대 사진](docs/media/wind.jpg)

[전체 트랙 맵 열기](http://127.0.0.1:4197/?view=overview#original)에서 **코스 · 분기선 · 구간선 · 내 차 · 주변 차량 · 풍향 · 풍속**을 하나씩 켜고 끌 수 있다. 이 지도에서는 코스가 고정되고 차량이 움직인다.

| 컴포넌트 | 동작 |
| --- | --- |
| [`hud-course-map`](components/course-map.js) | 아래쪽 트랙 맵과 같은 코스, 같은 시점의 차량 위치를 전체 코스 위에 표시한다. |
| [`hud-wind-arrow`](components/wind.js) | 화면 위쪽에서 시계 방향으로 잰 각도에 맞춰 화살표를 회전한다. |
| [`hud-wind-speed`](components/wind.js) | 풍속을 소수점 한 자리와 m/s 단위로 표시한다. |

[풍향·풍속 열기](http://127.0.0.1:4197/?view=wind#original)에서 값을 바꿔 볼 수 있다. **영상 기준값**을 누르거나 프레임을 이동하면 원본에서 관찰한 약 34°와 6.2 m/s로 돌아간다.

## 좌측 계기

[좌측 계기](http://127.0.0.1:4197/?view=left)에서 타이어, 연료, 주행거리와 제동 관련 상태등을 함께 볼 수 있다. [타이어](http://127.0.0.1:4197/?view=tires)에서 네 바퀴 잔량과 앞뒤 코드를, [연료](http://127.0.0.1:4197/?view=fuel)에서 연료량과 주행거리를 변경할 수 있다. **전체 화면**으로 돌아가면 입력값이 유지된다. 표본 선택, 프레임 이동, 재생 시에는 영상 기준값으로 돌아간다.

| 요소 | 독립적으로 지정할 수 있는 속성 |
| --- | --- |
| [`hud-tires`](components/tires.js) | `front-left`, `front-right`, `rear-left`, `rear-right`는 0~100이다. `front-compound`, `rear-compound`는 기본값이 CM이다. |
| [`hud-fuel`](components/fuel.js) | `level`은 E부터 F까지 0~100이다. |
| [`hud-odometer`](components/odometer.js) | `value`는 0~999999.9다. 정수 여섯 자리와 소수 한 자리를 표시한다. |

## 상태등

![340프레임에 동시에 켜진 ABS와 왼쪽 측면 표시](docs/media/status-lights.jpg)

[상태등 열기](http://127.0.0.1:4197/?view=lights)에서 **표시할 상태등**을 선택하면 각각의 기호를 확대할 수 있다. **가속** 표본에서는 왼쪽 측면 표시가, **제동** 표본에서는 ABS가 붉게 켜진다. 재생을 멈추고 프레임 슬라이더에 초점을 두면 방향키로 한 프레임씩 이동할 수 있다.

| 구역 | 컴포넌트 | 표시 |
| --- | --- | --- |
| 연료 게이지 오른쪽 | [`hud-status-light`](components/status-light.js) | ABS · 브레이크 경고 · 브레이크 보조 · 스티어링 휠 |
| 중앙 패널 양옆 | [`hud-side-signal`](components/side-signal.js) | 좌우 화살표와 각 측면의 반원 |
| 가속 페달 오른쪽 | [`hud-status-light`](components/status-light.js) | 전조등 · 조향 보조 · 미끄럼 표시 · 삼각 경고 |

이 구간에서 확인된 ABS 작동과 좌우 측면 표시만 재생 중에 색이 바뀐다. 나머지 상태등은 영상에서 보인 기본 상태를 유지한다.

## 오른쪽 아래 트랙 맵

[![같은 시점의 Original 트랙 맵을 왼쪽은 어두운 배경, 오른쪽은 흰 차체 위에서 재생](docs/media/track-map.gif)](docs/media/track-map.mp4?raw=1)

**[트랙 맵 확대 영상 · 60fps](docs/media/track-map.mp4?raw=1)**　[코너 확대 사진 · 690프레임](docs/media/track-map.jpg)

[트랙 맵 열기](http://127.0.0.1:4197/?view=map#original)에서 **코스 · 십자선 · 내 차 · 주변 차량 · 제목 · 화살표 · 페이지 점**을 각각 켜고 끌 수 있다. **전체 표시**를 누르면 숨긴 요소가 모두 돌아온다.

**가속 → 제동 → 코너** 표본을 차례로 누르면 빨간 내 차는 십자선 위에 머물고 코스와 파란 차량들이 회전한다. **전체 화면**에서는 같은 프레임의 속도, 기어, 조향과 지도 방향을 비교할 수 있다.

| 컴포넌트 | 역할 |
| --- | --- |
| [`hud-track-map`](components/track-map.js) | 십자선을 기준으로 코스와 차량을 겹쳐 표시한다. |
| `hud-track-route` | 본선과 분기선을 시점에 맞춰 회전하고 거리에 따라 선 폭을 바꾼다. |
| `hud-track-marker` | 내 차와 주변 차량의 위치, 방향, 크기를 표시한다. |
| `hud-map-footer` | Track Map 제목과 양쪽 화살표, 다섯 개의 페이지 점을 표시한다. |

[코스와 차량의 움직임](preview-map.js)은 영상에서 읽은 위치와 방향을 바탕으로 추정했다. 원본 구간에서는 첫 번째 페이지가 계속 열려 있어 화살표와 점은 현재 상태만 표시한다.

## 기준 자료

[Super GT의 오텀 링 주행 영상](https://www.youtube.com/watch?v=sEE1g3626BQ&t=188s)에서 읽은 값을 60fps에 맞춰 재생한다. RPM은 화면에 켜진 막대의 비율이며 조향과 페달도 영상에서 추정한 값이다. 원본 영상과 프레임은 로컬 분석용으로만 보관한다.

[오텀 링 분석](references/ui-analysis.md) · [기본 영상 출처](references/source.json) · [다른 주행과 교차 검증](references/validation.md) · [추가 13구간의 출처와 프레임](references/validation.json) · [숫자 서체 생성 코드](tools/build_hud_font.py) · [Michroma 라이선스](components/fonts/OFL.txt)
