# 주행 HUD 컴포넌트

**[웹에서 직접 운전하기](https://overjoy1008.github.io/grand-turismo-ui/?drive=1)**

설치 없이 **주행 시작**을 누른 뒤 START에 맞춰 출발한다. 키보드는 W로 가속, S로 제동, A·D로 조향한다. 휴대폰은 가로 화면에서 양쪽 버튼을 함께 누를 수 있다. 일시정지 메뉴에서 엔진·변속·타이어·출발음을 따로 켜고 끈다.

## 보닛형과 범퍼형

**[범퍼형으로 운전](https://overjoy1008.github.io/grand-turismo-ui/?drive=1#bumper)** · [범퍼형 2랩 재생](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&scene=track&frame=1850#bumper) · [UE 범퍼 시점 영상](https://overjoy1008.github.io/grand-turismo-ui/docs/media/ue-bumper.mp4)

웹과 UE에서 **V**를 누르면 **Original · 보닛**과 **Original · 범퍼**가 전환된다. 차의 위치, 랩 시계, 기어와 사운드는 이어진다. 범퍼형은 상단 미러와 좌우 원형 계기를 사용한다. UE의 미러에는 현재 3D 코스 뒤쪽이 비친다.

[![범퍼 시점으로 첫 코너에 진입하는 UE 화면](docs/media/ue-bumper.jpg)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/ue-bumper.mp4)

### 범퍼형 다기능 표시

**[웹에서 조작하기](https://overjoy1008.github.io/grand-turismo-ui/?drive=1#bumper)** · [UE 2랩 후반 주행 영상 · 26초](https://overjoy1008.github.io/grand-turismo-ui/docs/media/mfd-drive.mp4) · [원본 영상 대조와 계산 방법](references/mfd.md)

주행 시작 후 **J**를 한 번 누르면 **Brake Balance**가 열린다. **I**로 뒤쪽, **K**로 앞쪽에 제동을 더 배분한다. **J**를 한 번 더 누르면 **Session Best**에서 구간 기록을 볼 수 있다. 다른 페이지를 보거나 보닛형으로 운전해도 조절값과 계측이 유지된다.

| [제동 중 뒤쪽 3](docs/media/mfd-0056.jpg) | [2구간은 1.749초 느리고 누적은 4.518초 빠른 순간](docs/media/mfd-0260.jpg) | [결승선 통과 후 랩과 최적 기록](docs/media/mfd-0730.jpg) |
| --- | --- | --- |
| [![브레이크 밸런스와 ABS 개입](docs/media/mfd-panel-0056.png)](docs/media/mfd-0056.jpg) | [![2구간에서 빨간 양수와 1구간의 파란 음수](docs/media/mfd-panel-0260.png)](docs/media/mfd-0260.jpg) | [![베스트 1분 4초 864와 최적 기록 1분 3초 115](docs/media/mfd-panel-0730.png)](docs/media/mfd-0730.jpg) |

**J / L** 또는 패드 **좌 / 우**로 지도, 레이더, 구간 기록, 브레이크 밸런스를 순환한다. 패드 **위 / 아래**로 뒤쪽 / 앞쪽 비중을 한 칸씩 조절한다. 실제 차의 제동력 배분 비율은 영상에서 읽을 수 없어 연습 차량용 계수를 사용했다.

### 세 차량의 계기와 소리

**[세 구간을 소리와 함께 보기 · 32초](https://overjoy1008.github.io/grand-turismo-ui/docs/media/bumper-clips.mp4)** · [원본 링크와 프레임별 분석](references/bumper.md)

| [라구나 세카 · 4→3→2단](https://overjoy1008.github.io/grand-turismo-ui/?view=center&clip=laguna&frame=185#bumper) | [드래곤 트레일 · 페달 겹침](https://overjoy1008.github.io/grand-turismo-ui/?view=center&clip=gardens&frame=410#bumper) | [몬자 · 5→6단](https://overjoy1008.github.io/grand-turismo-ui/?view=center&clip=dial&frame=406#bumper) |
| --- | --- | --- |
| ![연속 감단 중 계기판과 과급압계](docs/media/bumper-laguna.png) | ![과급압계가 없는 회전계와 브레이크 밸런스 0](docs/media/bumper-gardens.png) | ![마일 속도계와 세션 베스트 및 첫 구간 시간 차이](docs/media/bumper-monza.png) |

**중앙 계기판**에서 표본을 고르고 **처음부터 재생**을 누른다. [속도계](https://overjoy1008.github.io/grand-turismo-ui/?view=speed&clip=laguna#bumper), [회전계와 과급압](https://overjoy1008.github.io/grand-turismo-ui/?view=revs&clip=dial#bumper), [다기능 표시](https://overjoy1008.github.io/grand-turismo-ui/?view=mfd&clip=gardens#bumper), [페달](https://overjoy1008.github.io/grand-turismo-ui/?view=pedals&clip=gardens&frame=574#bumper)을 개별로 볼 수 있다. 세 표본은 영상에서 읽은 계기판 구간만 재생한다. 직접 운전과 전체 화면은 기존 오텀 링 코스를 쓴다.

## Unreal Engine 5.8 주행

**[차체 1랩과 좌우 미러 확대](https://overjoy1008.github.io/grand-turismo-ui/docs/circuit.html?body=1)** · [HUD와 사운드를 켠 14초 주행](https://overjoy1008.github.io/grand-turismo-ui/docs/media/ue-drive.mp4?v=body) · [3D 트랙만 보기](https://overjoy1008.github.io/grand-turismo-ui/docs/circuit.html) · [설치와 키 설명](Unreal/DrivingHUD/README.md)

Windows에서 `Unreal/DrivingHUD/Drive.cmd`를 실행하면 UE가 1.24km 코스와 보닛 시점에 보이는 차체를 3D로 생성한다. 양쪽 미러는 장착 위치에서 실제 코스 뒤쪽을 비춘다. HUD와 사운드는 웹과 같은 코드를 쓴다. 웹 직접 운전 모드에서는 웹 트랙과 차체가 표시된다.

[![UE에서 W·S·D 입력으로 첫 코너에 진입하는 1인 주행 화면](docs/media/ue-drive.png)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/ue-drive.mp4?v=body)

| [정차한 보닛](https://overjoy1008.github.io/grand-turismo-ui/docs/circuit.html?body=1&frame=230) | [그늘에서의 도장 반사](https://overjoy1008.github.io/grand-turismo-ui/docs/circuit.html?body=1&frame=1400) | [왼쪽 미러의 연석](https://overjoy1008.github.io/grand-turismo-ui/docs/circuit.html?body=1&frame=1850) |
| --- | --- | --- |
| ![중앙이 솟은 보닛과 양쪽 펜더](docs/media/ue-body-230.jpg) | ![보닛에 비친 나무](docs/media/ue-body-1400.jpg) | ![연석을 지나는 양쪽 미러](docs/media/ue-body-1850.jpg) |

| [첫 우회전](docs/media/ue-track-02.jpg) | [절개지 내리막](docs/media/ue-track-04.jpg) | [연속 육교](docs/media/ue-track-07.jpg) |
| --- | --- | --- |
| ![오른쪽 연석과 타이어 자국](docs/media/ue-track-02.jpg) | ![암벽과 관중석](docs/media/ue-track-04.jpg) | ![오르막을 가로지르는 육교](docs/media/ue-track-07.jpg) |

## 웹 리플레이

**[트랙과 보닛을 켜고 주행하기](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&scene=track,bonnet#original)** · [왼쪽 미러 확대 사진](https://overjoy1008.github.io/grand-turismo-ui/docs/media/drive-mirror.jpg) · [HUD 2랩 영상](https://overjoy1008.github.io/grand-turismo-ui/docs/media/lap2-light.mp4)

휴대폰에서는 가로로 돌려 **재생**을 누르면 HUD와 주행음을 함께 확인할 수 있다.

## 주행 환경 미리보기

[트랙만](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&scene=track#original) · [보닛만](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&scene=bonnet#original) · [HUD만](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2#original)

| [출발 그리드 · F230](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&scene=track,bonnet&frame=230#original) | [1랩 좌회전 · F1530](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&scene=track,bonnet&frame=1530#original) |
| --- | --- |
| ![출발등과 흰 보닛](docs/media/drive-grid.jpg) | ![단풍과 연석이 보이는 좌회전](docs/media/drive-bend.jpg) |

트랙을 켜면 재생 막대 아래에서 **아스팔트 질감 · 타이어 자국 · 연석**을 각각 전환할 수 있다. [정차부터 가속까지](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&scene=track,bonnet&frame=230#original) 노면 입자가 어떻게 달라지는지 보고, [왼쪽 연석 진입](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&scene=track,bonnet&frame=1800#original)에서 파란색과 흰색이 지나가는 간격을 비교할 수 있다.

| [우측 연석 · F1940](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&scene=track,bonnet&frame=1940#original) | [역광 속 타이어 자국 · F3120](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&scene=track,bonnet&frame=3120#original) |
| --- | --- |
| ![코너 안쪽의 청백색 연석](docs/media/drive-curb.jpg) | ![비스듬한 햇빛을 받는 노면과 타이어 자국](docs/media/drive-rubber.jpg) |

[노면과 속도감 측정 결과](references/validation.md#노면과-속도감) · [출발선 통과](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&scene=track,bonnet&frame=410#original) · [2랩 첫 코너](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&scene=track,bonnet&frame=3860#original)

보닛을 켜면 **도장 반사 · 미러 · 차체 진동 · HUD 표시**도 각각 전환할 수 있다. HUD 표시를 끄면 계기판에 가렸던 보닛 중앙과 이음선이 드러난다.

| [왼쪽 미러와 연석 · F1850](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&scene=track,bonnet&frame=1850#original) | [그늘을 벗어나는 보닛 · F2120](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&scene=track,bonnet&frame=2120#original) |
| --- | --- |
| ![왼쪽 미러에 비친 흰색 경계선과 연석](docs/media/drive-mirror.jpg) | ![흰 도장 위를 지나가는 그림자](docs/media/drive-shade.jpg) |

[그늘 진입부터 재생](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&scene=track,bonnet&frame=2070#original) · [원본 비교와 측정값](references/validation.md#보닛과-펜더-미러)

도로와 건물, 도장 반사는 영상 구도를 참고해 그렸다. 미러에는 지나온 노면과 그늘이 비친다. 외부 카메라 전환과 상대 차량은 생략했다.

[원본의 흰색 240ZG 경기](https://www.youtube.com/watch?v=sEE1g3626BQ&t=182s)는 총 6랩이다. [4랩에서 6랩으로 넘어가는 편집](https://www.youtube.com/watch?v=sEE1g3626BQ&t=338s) 뒤 [오른쪽 기록표](https://www.youtube.com/watch?v=sEE1g3626BQ&t=343s)에 5랩 기록 0:47.213이 나온다. [경기 결과](https://www.youtube.com/watch?v=sEE1g3626BQ&t=369s)에서 4위를 확인할 수 있다.

## HUD와 사운드

**[출발부터 2랩 완주까지 재생](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2#original)** · [엔진음만 듣기](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&solo=engine#original) · [2랩 진입](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&frame=3598#original) · [원본 대조](references/validation.md#오텀-링-2랩)

오텀 링 두 바퀴를 **112.85초, 1920×1080, 60fps**로 이어서 재생한다. 2랩 기록은 **0:49.863**으로 1랩보다 **5.907초** 빠르다. 두 번째 구간만 놓고 보면 0.279초 느렸지만 누적 기록은 여전히 앞섰다.

| 어두운 배경 · 첫 구간 | 흰 차체 · 두 번째 구간 |
| --- | --- |
| [![첫 구간 전체 베스트와 보라색 시간 차이](docs/media/lap2-dark.jpg)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/lap2-dark.mp4) | [![두 번째 구간 전체 베스트와 보라색 시간 차이](docs/media/lap2-light.jpg)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/lap2-light.mp4) |
| [2랩까지 소리와 함께 보기](https://overjoy1008.github.io/grand-turismo-ui/docs/media/lap2-dark.mp4) | [2랩까지 소리와 함께 보기](https://overjoy1008.github.io/grand-turismo-ui/docs/media/lap2-light.mp4) |

| 이동 | 1랩 누적 | 2랩 누적 | 1랩 대비 누적 | 해당 구간만 | 원본의 시간 차이 |
| --- | ---: | ---: | ---: | ---: | --- |
| [구간 1](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&frame=4630#original) | 0:23.203 | 0:17.073 | −6.130초 | −6.130초 | 보라색 −5.731초 |
| [구간 2](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&frame=5895#original) | 0:44.021 | 0:38.170 | −5.851초 | +0.279초 | 보라색 −4.686초 |
| [완주](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap2&frame=6598#original) | 0:55.770 | 0:49.863 | −5.907초 | −0.056초 | 편집으로 확인 불가 |

[원본 영상](https://www.youtube.com/watch?v=sEE1g3626BQ&t=290s)은 2랩 48.296초에서 3랩으로 건너뛴다. 확대 중 가려진 HUD와 편집 이후 주행은 추정했다. 다음 기록표에서 2랩의 파란 행을 확인했고, 완주 시 중앙의 초록색 BEST와 파란 시간 차이는 같은 경기의 다음 개인 베스트 연출을 적용했다.

로컬에서 **출발음 비교**를 누르면 카운트다운 전부터 6.5초씩 원본 녹음과 구현음을 차례로 듣는다. [출발 대기 중 엔진음](references/sound-analysis.md#출발-대기-중-엔진음)은 초당 약 3.7번 강해지다가 START와 함께 하나로 이어진다. 청록색 RPM 막대는 그보다 빠르게 점멸한다. [출발 후](references/sound-analysis.md#출발-직후의-엔진음)에는 1단에서 속도가 오르는 동안 음이 잠시 낮아진다.

**편집 전까지 비교**는 두 소리를 같은 108.27초 구간에서 재생한다. 공개 영상에는 합성음만 담았다.

## 1랩 완주

**[카운트다운부터 1랩 완주까지 재생](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap1#original)** · [첫 코너 이후부터](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap1&frame=1170#original) · [원본 영상](https://www.youtube.com/watch?v=sEE1g3626BQ&t=182s)

오텀 링 1랩을 **60.4초, 1920×1080, 60fps**로 재생한다. 12대 중 4위에서 출발해 2위로 결승선을 넘는다. 마지막 화면에 1랩 기록 **0:55.770**과 새 랩 번호가 남는다.

| 어두운 배경 · 1랩 | 흰 차체 · 1랩 |
| --- | --- |
| [![어두운 배경에서 1랩 통과](docs/media/lap1-dark.jpg)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/lap1-dark.mp4) | [![흰 차체에서 1랩 통과](docs/media/lap1-light.jpg)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/lap1-light.mp4) |
| [소리와 함께 보기](https://overjoy1008.github.io/grand-turismo-ui/docs/media/lap1-dark.mp4) | [소리와 함께 보기](https://overjoy1008.github.io/grand-turismo-ui/docs/media/lap1-light.mp4) |

**재생**은 선택한 프레임부터 이어진다. **전체 비교**는 원본 녹음과 구현음을 60.4초씩 들려준 뒤 선택한 위치로 돌아온다. 재생 중에도 원본과 구현음을 전환할 수 있다. 원본 비교는 분석용 녹음이 있는 로컬 서버에서 지원한다.

| 시각 | 원본에서 확인한 변화 |
| --- | --- |
| [19.50초](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap1&frame=1170#original) | 첫 코너 직후 50mph, 2단에서 가속한다. |
| [27.52초](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap1&frame=1651#original) | 4위로 내려간 뒤 첫 구간 기록 `0:23.203`이 표시된다. |
| [35.68초](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap1&frame=2141#original) | 3위에서 2위로 올라간다. |
| [41.28초](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap1&frame=2477#original) | 주변 지도가 레이더로 바뀐다. 곧 오른쪽 차가 앞선다. |
| [48.32초](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap1&frame=2899#original) | 두 번째 구간 기록 `0:44.021`이 표시된다. |
| [56.38초](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap1&frame=3383#original) | 2단에서 3단으로 변속한다. |
| [58.97초](https://overjoy1008.github.io/grand-turismo-ui/?clip=lap1&frame=3538#original) | 2위를 되찾고 왼쪽 측면 경고가 켜진 채로 결승선을 통과한다. |

[지도와 레이더](https://overjoy1008.github.io/grand-turismo-ui/?view=map&clip=lap1&frame=2477#original) · [순위표](https://overjoy1008.github.io/grand-turismo-ui/?view=standings&clip=lap1&frame=3538#original) · [중앙 계기판](https://overjoy1008.github.io/grand-turismo-ui/?view=center&clip=lap1&frame=3383#original) · [원본 대조](references/validation.md#오텀-링-1랩) · [소리 분석](references/sound-analysis.md#오텀-링-1랩)

## 출발부터 첫 코너까지

오텀 링의 출발 카운트다운부터 첫 코너 탈출까지 **19.5초를 한 번에 재생**한다. Original 계기판의 두 트랙 맵, 순위표, 랩 타이머, 페달과 엔진음·변속음·타이어 마찰음·HUD 효과음이 같은 60fps 타임라인을 따른다.

**[연속 재생 열기](https://overjoy1008.github.io/grand-turismo-ui/?clip=opening#original)** · [어두운 배경 영상](https://overjoy1008.github.io/grand-turismo-ui/docs/media/opening-dark.mp4) · [흰 차체 영상](https://overjoy1008.github.io/grand-turismo-ui/docs/media/opening-light.mp4) · [원본 3분 2초](https://www.youtube.com/watch?v=sEE1g3626BQ&t=182s)

[출발 신호와 HUD 효과음](#출발-신호와-hud-효과음) · [마지막 랩과 추월](#마지막-랩과-추월) · [타이어 손상과 연료 경고](#좌측-계기) · [주행 보조등](#상태등) · [RPM과 페달](#rpm과-페달의-색-변화) · [검증 결과와 출처](references/validation.md)

| 어두운 배경 · 19.5초 | 흰 차체 · 19.5초 |
| --- | --- |
| [![출발 신호와 두 트랙 맵, 어두운 배경](docs/media/opening-dark.jpg)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/opening-dark.mp4) | [![출발 신호와 두 트랙 맵, 흰 차체](docs/media/opening-light.jpg)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/opening-light.mp4) |

두 사진을 누르면 1920×1080, 60fps 영상이 열린다. 미리보기에서 **전체 비교**를 누르면 원본 녹음 19.5초와 선택한 구현음 19.5초를 차례로 듣는다. 원본 녹음이 있는 로컬 서버에서 사용할 수 있다.

| 연속 재생 시각 | 프레임 | 확인할 부분 |
| --- | ---: | --- |
| [출발 전](https://overjoy1008.github.io/grand-turismo-ui/?clip=opening&frame=73#original) | 73 | 카운트다운 3이 뜬다. 12대 중 4위에서 대기한다. |
| [4.20초](https://overjoy1008.github.io/grand-turismo-ui/?clip=opening&frame=252#original) | 252 | START와 랩 타이머가 켜진다. 가속하면서 전체 지도에서는 차가 이동하고 주변 지도에서는 도로가 움직인다. |
| [6.50초](https://overjoy1008.github.io/grand-turismo-ui/?clip=opening&frame=390#original) | 390 | 24mph, 1단을 유지하며 랩 타이머가 `0:02.300`에서 `0:02.316`으로 넘어간다. |
| [6.55초](https://overjoy1008.github.io/grand-turismo-ui/?clip=opening&frame=393#original) | 393 | 1위와 2위의 이름과 국기가 바뀐다. |
| [11.57초](https://overjoy1008.github.io/grand-turismo-ui/?clip=opening&frame=694#original) | 694 | 내 차가 3위에 진입한다. 제동 후 1단으로 내려가 첫 코너를 빠져나간다. |

[주변 트랙 맵](https://overjoy1008.github.io/grand-turismo-ui/?view=map&clip=opening#original) · [전체 트랙 맵](https://overjoy1008.github.io/grand-turismo-ui/?view=overview&clip=opening#original) · [순위표](https://overjoy1008.github.io/grand-turismo-ui/?view=standings&clip=opening#original) · [중앙 계기판](https://overjoy1008.github.io/grand-turismo-ui/?view=center&clip=opening#original)

### 첫 코너만 재생

[![Original 전체 화면을 어두운 배경과 흰 차체에서 차례로 재생하는 16:9 미리보기](docs/media/original-tones.gif)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/original-tones.mp4)

**[전체 화면 주행음 영상 · 1920×1080 · 60fps](https://overjoy1008.github.io/grand-turismo-ui/docs/media/original-tones.mp4)** · 같은 13초를 어두운 배경과 흰 차체에서 차례로 재생한다. GIF를 누르면 엔진음과 변속음, 타이어 마찰음이 담긴 MP4가 열린다.

| 어두운 배경 · [13초 영상](https://overjoy1008.github.io/grand-turismo-ui/docs/media/original-dark.mp4) | 흰 차체 · [13초 영상](https://overjoy1008.github.io/grand-turismo-ui/docs/media/original-light.mp4) |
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

## 미리보기 사용법

휴대폰과 PC의 브라우저에서 아래 링크를 열고 **재생**을 누른다. 공개 미리보기에는 합성한 주행음과 HUD 효과음이 들어 있다. 원본 녹음과 번갈아 듣는 비교 기능은 [분석용 녹음이 있는 개발 환경](references/sound-analysis.md#로컬에서-재현하기)에서만 제공한다.

[전체 화면](https://overjoy1008.github.io/grand-turismo-ui/#original) · [중앙 계기판](https://overjoy1008.github.io/grand-turismo-ui/?view=center#original) · [전체 트랙 맵](https://overjoy1008.github.io/grand-turismo-ui/?view=overview#original) · [풍향·풍속](https://overjoy1008.github.io/grand-turismo-ui/?view=wind#original)

**맞춤**은 16:9 화면 전체를 창 안에 맞춘다. **1×**는 1920×1080 원래 크기로 표시한다. 작은 창에서는 스크롤해 각 영역을 확인할 수 있다. **흰 차체** 버튼으로 재생 위치를 유지한 채 배경색을 바꿀 수 있다.

**영상 표본**에서 코스와 상황을 선택한다. 재생을 멈추고 프레임 슬라이더에서 방향키로 한 장씩 이동할 수 있다. **출발부터 첫 코너까지**를 선택한 상태로 전체 화면, 두 지도, 순위표와 중앙 계기판을 오가면 재생 위치가 유지된다. [첫 코너만 재생](https://overjoy1008.github.io/grand-turismo-ui/?clip=corner#original)하면 기존 13초 표본의 프레임 번호와 3초 비교를 사용할 수 있다.

### 출발 신호와 HUD 효과음

[![Original 출발 카운트다운과 랩 타이머를 두 배경에서 동시 재생](docs/media/start-signal.gif)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/start-signal.mp4)

**[HUD 효과음만 듣기 · MP4](https://overjoy1008.github.io/grand-turismo-ui/docs/media/start-signal.mp4)** · **[엔진음과 함께 듣기 · MP4](https://overjoy1008.github.io/grand-turismo-ui/docs/media/start-mix.mp4)** · [원본 영상 3분 2초](https://www.youtube.com/watch?v=sEE1g3626BQ&t=182s) · [주파수와 잔향 비교](references/sound-analysis.md#출발과-hud)

[출발 신호 단독 보기](https://overjoy1008.github.io/grand-turismo-ui/?view=start&solo=hud#original)에서 **출발 비교**를 누르면 같은 390프레임을 원본 녹음과 구현음 순서로 듣고 선택한 시점으로 돌아온다. 원본에는 주변 차량과 해설도 섞여 있다. 비교 버튼은 로컬에 [분석용 녹음](references/sound-analysis.md#로컬에서-재현하기)이 있을 때 표시된다.

[출발 장면 전체 화면](https://overjoy1008.github.io/grand-turismo-ui/?clip=opening#original)에서는 **HUD 효과음**을 재생 중에도 따로 켜고 끌 수 있다. 단독 보기에서 **3 · 2 · 1 · START**를 눌러 해당 프레임으로 이동한다. 카운트다운 구간은 1단으로 유지된다. 타이머는 START와 함께 `0:00.016`부터 진행한다. 연속 재생에서는 8.40초에 처음 2단으로 올라간다.

세 경기에서 출발음이 반복됐다. 랩·베스트 기록, 순위 변동, 연료 경고와 상태등에서는 [독립적인 알림음을 확인하지 못해](references/sound-analysis.md#별도-효과음이-확인되지-않은-상황) 추가하지 않았다.

### 엔진음과 변속음, 타이어 마찰음

[타이어 마찰음만 듣기](https://overjoy1008.github.io/grand-turismo-ui/?frame=582&solo=tires#original) · [전체 주행음으로 같은 지점 열기](https://overjoy1008.github.io/grand-turismo-ui/?frame=582#original) · [마찰음 단독 영상 · 13초](https://overjoy1008.github.io/grand-turismo-ui/docs/media/tire-friction.mp4)

**마찰음 9.7초**를 선택하고 **3초 비교**를 누르면 브레이크를 놓고 다시 가속하다가 반대로 조향하는 8.7~11.7초를 두 번 듣는다. 원본 녹음에 이어 선택한 구현음이 재생된다. **엔진음**, **변속음**, **타이어 마찰음**은 재생 중에도 각각 켜고 끌 수 있다. 정지 상태에서 차속·조향·제동·가속·RPM·기어를 조절하면 해당 상태의 소리를 짧게 들을 수 있다.

| 들어볼 구간 | 동작 |
| --- | --- |
| [오텀 링 · 변속 직전](https://overjoy1008.github.io/grand-turismo-ui/?frame=105#original) | 1단에서 2단으로 올라가며 엔진음이 낮아진다. |
| [쓰쿠바 · 중앙 계기판](https://overjoy1008.github.io/grand-turismo-ui/?view=center&clip=tsukuba#original) | **가속 반응**에서 제동 중 4→3→2→1단으로 내려가는 소리와 순간적인 가속 표시를 비교한다. |
| [몬자 · RPM](https://overjoy1008.github.io/grand-turismo-ui/?view=revs&clip=dial#bumper) | **처음부터 재생**으로 세 번의 상향 변속을 듣는다. 기어가 바뀌고 잠시 뒤 음높이가 떨어진다. |
| [모션 패드 · 페달](https://overjoy1008.github.io/grand-turismo-ui/?view=pedals&clip=pad#original) | 4단을 유지한 채 가속에서 제동으로 넘어간다. 권장 기어만 바뀔 때는 변속음이 나지 않는다. |

로컬 서버에 [분석용 녹음](references/sound-analysis.md#구현음과-원본-녹음-비교)이 있으면 **3초 비교**를 누른다. 선택 지점 약 1초 전부터 같은 3초를 **원본 녹음 → 구현음** 순으로 듣고 선택한 프레임으로 돌아온다. 일반 재생 중에는 두 소리를 바로 전환할 수도 있다. 원본에는 해설과 주변 차량 소리도 섞여 있다. 저장소의 MP4는 구현음만 담고 있다.

## 랩 타이머와 랩 기록

[![왼쪽에 중앙 랩 타이머, 오른쪽에 1랩 번호와 깜빡이는 대기 표시. 위아래는 같은 시점의 두 배경](docs/media/lap-timing.gif)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/lap-timing.mp4)

**[타이머와 기록 영상 · 60fps](https://overjoy1008.github.io/grand-turismo-ui/docs/media/lap-timing.mp4)**　[랩 타이머 확대](docs/media/lap-timer.jpg)　[랩 기록 확대](docs/media/lap-record.jpg)

[첫 코너 표본](https://overjoy1008.github.io/grand-turismo-ui/?view=timer#original)은 1랩 도중에 시작한다. 재생 막대가 0초일 때 상단 중앙에는 `0:02.316`이 보인다. **10초 진입**과 **10초 유지**를 번갈아 누르면 두 프레임의 타이머는 같고, 오른쪽의 대시와 구분점만 달라진다.

| 단독 보기 | 조절할 수 있는 항목 |
| --- | --- |
| [랩 타이머 열기](https://overjoy1008.github.io/grand-turismo-ui/?view=timer#original) | 검은 반투명 배경판, 분·초, 밀리초를 각각 켜고 끈다. |
| [랩 기록 열기](https://overjoy1008.github.io/grand-turismo-ui/?view=records#original) | 랩 번호, 오른쪽으로 흐려지는 배경판, 기록 표시를 분리해 본다. 현재 랩을 바꾸면 왼쪽 위 랩 정보도 바뀐다. |

이 구간에 완주한 랩은 없다. 기록 칸은 `--:--.---`가 깜빡이는 대기 상태다. **랩 기록 (초)**에 값을 입력하면 숫자가 들어간 모습을 시험할 수 있다. **영상 기준값**을 누르거나 프레임을 옮기면 1랩 대기 상태로 돌아간다.

[`hud-lap-timer`와 `hud-lap-record`](components/lap-timing.js) · [숫자와 배경 스타일](components/lap-timing.css) · [프레임별 시간과 점멸 구간](preview-race.js)

### 베스트와 느린 랩 비교

[![위쪽은 쓰쿠바 3랩 베스트, 아래쪽은 4랩 지연. 상단 타이머와 오른쪽 기록의 갱신 시점 비교](docs/media/lap-comparison.gif)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/lap-comparison.mp4)

**[쓰쿠바 연속 두 랩 비교 영상 · 30fps](https://overjoy1008.github.io/grand-turismo-ui/docs/media/lap-comparison.mp4)**　[베스트 −0.550초](https://overjoy1008.github.io/grand-turismo-ui/?view=timer&clip=best#original)　[느린 랩 +0.904초](https://overjoy1008.github.io/grand-turismo-ui/?view=timer&clip=slower#original)

위쪽은 3랩 **0:51.644**로 보라색 BEST가 뜬 순간이다. 아래쪽은 다음 랩 **0:52.548**로, 상단 시간차만 빨갛고 오른쪽 4랩은 일반 배경이다. 결승선을 통과하면 오른쪽 이력이 먼저 바뀐다. 한 프레임 뒤부터 상단은 약 3초간 이전 랩 기록을 유지한다.

[오텀 링 구간 베스트](https://overjoy1008.github.io/grand-turismo-ui/?view=timer&clip=split#original)에서는 녹색 BEST와 파란 시간차를, [몬자 기록](https://overjoy1008.github.io/grand-turismo-ui/?view=records&clip=monza#original)에서는 빨간 기록보다 느린 유효 랩이 보라색으로 강조되는 장면을 볼 수 있다.

### 마지막 랩에 들어설 때

[![카트 레이스에서 시간차가 사라진 뒤에도 중앙의 FINAL LAP 안내가 잠시 더 남는 장면](docs/media/final-notice.gif)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/final-notice.mp4)

[마지막 랩 진입 영상](https://overjoy1008.github.io/grand-turismo-ui/docs/media/final-notice.mp4) · [타이머](https://overjoy1008.github.io/grand-turismo-ui/?view=timer&clip=kart#original) · [랩 기록](https://overjoy1008.github.io/grand-turismo-ui/?view=records&clip=kart#original) · [순위·랩](https://overjoy1008.github.io/grand-turismo-ui/?view=laps&clip=kart#original)

**기록 유지**에서 9랩 기록 0:20.899와 빨간 +1.571초가 함께 보인다. **계측 재개**에서는 10랩 시간이 0:03.047로 바뀌고 중앙의 FINAL LAP은 남아 있다. **안내 종료** 뒤에도 왼쪽 위는 계속 FINAL LAP 10/10이다.

## 왼쪽 위 순위표와 랩 정보

[![왼쪽은 어두운 배경, 오른쪽은 흰 차체에서 4위가 3위로 바뀌는 순위표와 랩 정보](docs/media/standings.gif)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/standings.mp4)

**[순위표 영상 · 60fps](https://overjoy1008.github.io/grand-turismo-ui/docs/media/standings.mp4)**　[4위 · 303프레임](docs/media/standings-fourth.jpg)　[3위 · 359프레임](docs/media/standings-third.jpg)　[순위·랩 확대](docs/media/position-lap.jpg)

[순위표 열기](https://overjoy1008.github.io/grand-turismo-ui/?view=standings#original)에서 **4위**를 선택하고 프레임 슬라이더에서 오른쪽 방향키를 한 번 누르면 3위로 올라가는 순간을 볼 수 있다. **3위 진입**은 순위 칸이 가장 밝아진 시점이다. 현재 순위, 랩 정보, 순번, 이름, 국기, 선두 격차, 앞뒤 간격을 각각 숨길 수 있다.

[순위·랩 열기](https://overjoy1008.github.io/grand-turismo-ui/?view=laps#original)에서 상단 정보만 확대하고 현재 랩과 총 랩 수를 바꿀 수 있다. **영상 기준값**을 누르거나 프레임을 옮기면 1/6로 돌아간다.

| 컴포넌트 | 동작 |
| --- | --- |
| [`hud-race-position` · `hud-lap-counter`](components/race-summary.js) | 왼쪽 칸에 현재 순위, 그 옆에 전체 참가 대수와 랩 진행 상황을 표시한다. |
| [`hud-standings` · `hud-driver-row`](components/standings.js) | 상위 3명과 내 주변 5명을 실제 순번으로 표시한다. 8대 이하에서는 전원을 보여 준다. |
| [`hud-country-flag`](components/standings.js) | 주행에서 확인한 11개국 국기를 이름 오른쪽에 붙인다. |
| [`hud-race-gap`](components/standings.js) | 앞차와 뒤차의 시간차는 내 행 위아래에, 선두와의 시간차는 빨간 칸에 표시한다. |

[순위와 시간차 기록](preview-race.js)은 각 표시가 처음 바뀐 프레임을 기준으로 한다. 아직 시간차가 나오지 않은 칸은 원본처럼 대시로 남긴다.

[![노던 아일 29/100랩. 왼쪽은 2위와 최속 랩 행, 오른쪽은 피트 전후 기록과 P 표시](docs/media/standings-pit.jpg)](docs/media/standings-pit.jpg)

[노던 아일 100랩 순위표](https://overjoy1008.github.io/grand-turismo-ui/?view=standings&clip=pit#original)와 [같은 시점의 랩 기록](https://overjoy1008.github.io/grand-turismo-ui/?view=records&clip=pit#original)을 각각 확대했다. 29랩에 들어서면 20~29랩이 보인다. 피트 전후 두 행은 주홍색이고 P는 27랩에만 표시된다. [오텀 링 첫 랩](https://overjoy1008.github.io/grand-turismo-ui/?view=standings&clip=race#original)에서는 FL 행이 처음 나타나는 시점을 확인할 수 있다.

### 마지막 랩과 추월

[![5/5랩에서 6위에서 5위로 올라간 뒤 다시 6위가 되는 순위표를 두 배경에서 재생](docs/media/last-lap-pass.gif)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/last-lap-pass.mp4)

**[추월과 재역전 영상](https://overjoy1008.github.io/grand-turismo-ui/docs/media/last-lap-pass.mp4)** · [20대 출발 GIF](docs/media/starting-grid.gif) · [20대 출발 영상](https://overjoy1008.github.io/grand-turismo-ui/docs/media/starting-grid.mp4) · [선두의 순위표](docs/media/leader.jpg)

[오텀 링 마지막 랩](https://overjoy1008.github.io/grand-turismo-ui/?view=standings&clip=final#original)에서 **추월 → 뒤차 집계 → 0.007초 차 → 재역전**을 눌러 본다. 추월 직후 뒤차 간격은 잠시 비고 17프레임 뒤에 −0.036초로 바뀐다. 순위가 오를 때만 왼쪽 숫자 주위로 테두리가 퍼진다. 오른쪽 랩 기록은 추월의 영향을 받지 않는다.

[20대 출발](https://overjoy1008.github.io/grand-turismo-ui/?view=standings&clip=grid#original)에서는 1~3위와 16~20위가 보인다. 20위로 내려가면 뒤차 간격 줄이 사라진다. [선두 주행](https://overjoy1008.github.io/grand-turismo-ui/?view=standings&clip=contact#original)에서는 앞차 간격을 생략하고 빨간 칸에는 대시를 남긴다.

## 중앙 계기판

[![Original 중앙 계기판과 좌우 페달을 같은 프레임에서 두 배경으로 비교](docs/media/center-tones.gif)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/center-tones.mp4)

**[중앙 계기판 영상 · 전체 주행음 · 60fps](https://overjoy1008.github.io/grand-turismo-ui/docs/media/center-tones.mp4)**　[마찰음만 재생](https://overjoy1008.github.io/grand-turismo-ui/docs/media/tire-friction.mp4)　[변속 직전 확대](docs/media/center.jpg)　[제동 확대](docs/media/center-braking.jpg)

[중앙 계기판 열기](https://overjoy1008.github.io/grand-turismo-ui/?view=center#original)에서 조향점, RPM, 속도, 기어, 권장 기어와 측면 표시를 양쪽 페달과 함께 볼 수 있다. **가속**을 누르면 오른쪽 스로틀이, **제동**을 누르면 왼쪽 브레이크가 차오른다. 전체 화면과 단독 보기 모두 속도와 기어 사이의 구분선을 화면 가로 중앙에 맞춘다.

### RPM과 페달의 색 변화

[![몬자 RPM 게이지가 20%, 60%, 92%, 청록색 점멸로 변하는 과정을 두 배경에서 비교](docs/media/rev-stages.jpg)](docs/media/rev-stages.jpg)

[몬자 RPM 열기](https://overjoy1008.github.io/grand-turismo-ui/?view=revs&clip=dial#original)에서 **빨강 → 색 전환 → 분홍 → 변속등 → 변속 후**를 차례로 누른다. 원형 회전계를 판독할 수 있는 프레임에는 추정 RPM도 표시된다. [측정 방법과 차량별 기준값](references/validation.md#rpm-막대의-길이)

[![쓰쿠바에서 변속할 때 가속이 잘리는 순간과 모션 패드 주행의 제동 안내를 두 배경에서 차례로 재생](docs/media/center-inputs.gif)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/center-inputs.mp4)

**[페달과 제동 안내 영상 · 30fps](https://overjoy1008.github.io/grand-turismo-ui/docs/media/center-inputs.mp4)**　[세 장면 확대](docs/media/center-pedals.jpg)　[페달 색상 분석](references/validation.md#페달-끝의-빨간-구간)

| 표본 | 프레임 | 확인할 부분 |
| --- | ---: | --- |
| [쓰쿠바 페달 카메라](https://overjoy1008.github.io/grand-turismo-ui/?view=center&clip=tsukuba#original) | 21~23 | 4단 진입 시 오른쪽 가속 막대의 빨간 구간이 약 67%p에서 100%p로 늘었다 사라진다. |
| 같은 표본 | 47, 60 | 양쪽 입력이 겹친 뒤 제동 중 다운시프트와 함께 가속 막대가 잠깐 솟는다. |
| [모션 패드](https://overjoy1008.github.io/grand-turismo-ui/?view=center&clip=pad#original) | 79 | 브레이크 0%, 가속 100%에서 중앙 패널이 붉어진다. 제동 시점을 알리는 표시다. |

페달 수치와 슬라이더에 마우스를 올리면 전체 높이 중 흰색과 빨간색이 각각 몇 %p인지 볼 수 있다.

[권장 기어](https://overjoy1008.github.io/grand-turismo-ui/?view=gear&clip=pad#original)가 깜빡이는 동안에도 선택란에는 권장 단수가 남는다. 81프레임에서 상자가 잠시 어두워져도 권장값은 3단이고, 96프레임에서 2단으로 바뀐다.

## 오른쪽 위 전체 트랙 맵과 바람

[![고정된 전체 코스 위를 따라 움직이는 내 차와 주변 차량, 지도 아래 풍향과 풍속](docs/media/course-map.gif)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/course-map.mp4)

**[전체 트랙 맵 영상 · 60fps](https://overjoy1008.github.io/grand-turismo-ui/docs/media/course-map.mp4)**　[코너 확대 사진](docs/media/course-map.jpg)　[풍향과 풍속 확대 사진](docs/media/wind.jpg)

[전체 트랙 맵 열기](https://overjoy1008.github.io/grand-turismo-ui/?view=overview#original)에서 **코스 · 분기선 · 구간선 · 내 차 · 주변 차량 · 풍향 · 풍속**을 하나씩 켜고 끌 수 있다. 이 지도에서는 코스가 고정되고 차량이 움직인다.

| 컴포넌트 | 동작 |
| --- | --- |
| [`hud-course-map`](components/course-map.js) | 아래쪽 트랙 맵과 같은 코스, 같은 시점의 차량 위치를 전체 코스 위에 표시한다. |
| [`hud-wind-arrow`](components/wind.js) | 화면 위쪽에서 시계 방향으로 잰 각도에 맞춰 화살표를 회전한다. |
| [`hud-wind-speed`](components/wind.js) | 풍속을 소수점 한 자리와 m/s 단위로 표시한다. |

[풍향·풍속 열기](https://overjoy1008.github.io/grand-turismo-ui/?view=wind#original)에서 값을 바꿔 볼 수 있다. **영상 기준값**을 누르거나 프레임을 이동하면 원본에서 관찰한 약 34°와 6.2 m/s로 돌아간다.

## 좌측 계기

[![노던 아일에서 마모된 네 바퀴, 앞쪽 손상 표시와 왼쪽 뒤 타이어 열 표시를 두 배경에서 비교](docs/media/tire-damage.gif)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/tire-damage.mp4)

[접촉 장면 영상](https://overjoy1008.github.io/grand-turismo-ui/docs/media/tire-damage.mp4) · [좌측 계기에서 재생](https://overjoy1008.github.io/grand-turismo-ui/?view=left&clip=contact#original) · [타이어만 확대](https://overjoy1008.github.io/grand-turismo-ui/?view=tires&clip=contact#original)

타이어 **안쪽의 빨간 부분은 마모**, **붉은 테두리는 온도 상승**, **차량 도식의 빨간 표시는 손상**이다. 노던 아일에서는 왼쪽 뒤 타이어 테두리가 붉어졌다가 식는 동안 앞쪽 손상 표시가 남는다. 주행거리 끝자리는 95프레임에서 84.9에서 85.0으로 바뀐다.

[![연료 게이지에 남은 빨간 호와 주유기 경고의 밝기 변화, ABS의 독립적인 작동](docs/media/low-fuel.gif)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/low-fuel.mp4)

[연료 경고 영상](https://overjoy1008.github.io/grand-turismo-ui/docs/media/low-fuel.mp4) · [사르데냐 연료 5%](https://overjoy1008.github.io/grand-turismo-ui/?view=left&clip=fuel#original)에서 붉은 잔량은 그대로 있고 주유기 표시만 약 0.5초마다 흐려진다. 경고 개시 잔량은 확인되지 않아 **연료 경고**를 따로 선택할 수 있다. 0%에서는 경고가 유지된다.

| 요소 | 독립적으로 지정할 수 있는 속성 |
| --- | --- |
| [`hud-tires`](components/tires.js) | 네 바퀴의 잔량은 0~100이다. `setHeat("rear-left", 1)`은 열 표시를 최대로, `setDamage(["engine"])`은 엔진 손상을 켠다. |
| [`hud-fuel`](components/fuel.js) | `level`은 E부터 F까지 0~100이다. `setTank(2.5, 50, true, 250)`은 잔량 2.5L, 용량 50L, 경고 켜짐, 주기 내 250ms를 뜻한다. |
| [`hud-odometer`](components/odometer.js) | `value`는 0~999999.9다. 정수 여섯 자리와 소수 한 자리를 표시한다. |

## 상태등

![340프레임에 동시에 켜진 ABS와 왼쪽 측면 표시](docs/media/status-lights.jpg)

[상태등 열기](https://overjoy1008.github.io/grand-turismo-ui/?view=lights)에서 **표시할 상태등**을 선택하면 각각의 기호를 확대할 수 있다. **가속** 표본에서는 왼쪽 측면 표시가, **제동** 표본에서는 ABS가 붉게 켜진다. 재생을 멈추고 프레임 슬라이더에 초점을 두면 방향키로 한 프레임씩 이동할 수 있다.

| 구역 | 컴포넌트 | 표시 |
| --- | --- | --- |
| 연료 게이지 오른쪽 | [`hud-status-light`](components/status-light.js) | ABS · 사이드 브레이크 · 오토 드라이브 제동 및 조향 |
| 중앙 패널 양옆 | [`hud-side-signal`](components/side-signal.js) | 좌우 화살표와 각 측면의 반원 |
| 가속 페달 오른쪽 | [`hud-status-light`](components/status-light.js) | 전조등 · 카운터 스티어 어시스트 · 트랙션 컨트롤(TCS) · 스태빌리티 매니지먼트(ASM) |

[![주행 보조 기능별로 흰 대기와 빨간 개입 상태가 달라지는 과정](docs/media/driving-assists.gif)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/driving-assists.mp4)

[보조등 영상](https://overjoy1008.github.io/grand-turismo-ui/docs/media/driving-assists.mp4) · [사르데냐에서 동시에 작동한 보조등](https://overjoy1008.github.io/grand-turismo-ui/?view=lights&clip=fuel#original) · [쓰쿠바 ABS](https://overjoy1008.github.io/grand-turismo-ui/?view=lights&clip=tsukuba#original)

주행 보조등은 꺼져 있으면 회색, 켜져 있으면 흰색, 주행에 개입하면 빨간색이다. 사르데냐에서 **동시 개입**을 선택한 뒤 한 프레임 전진하면 TCS만 흰색으로 돌아간다. 쓰쿠바에서는 페달과 상태등을 오가며 같은 시점을 확인할 수 있다.

## 오른쪽 아래 트랙 맵

[![같은 시점의 Original 트랙 맵을 왼쪽은 어두운 배경, 오른쪽은 흰 차체 위에서 재생](docs/media/track-map.gif)](https://overjoy1008.github.io/grand-turismo-ui/docs/media/track-map.mp4)

**[트랙 맵 확대 영상 · 60fps](https://overjoy1008.github.io/grand-turismo-ui/docs/media/track-map.mp4)**　[코너 확대 사진 · 690프레임](docs/media/track-map.jpg)

[트랙 맵 열기](https://overjoy1008.github.io/grand-turismo-ui/?view=map#original)에서 **코스 · 십자선 · 내 차 · 주변 차량 · 제목 · 화살표 · 페이지 점**을 각각 켜고 끌 수 있다. **전체 표시**를 누르면 숨긴 요소가 모두 돌아온다.

**가속 → 제동 → 코너** 표본을 차례로 누르면 빨간 내 차는 십자선 위에 머물고 코스와 파란 차량들이 회전한다. **전체 화면**에서는 같은 프레임의 속도, 기어, 조향과 지도 방향을 비교할 수 있다.

| 컴포넌트 | 역할 |
| --- | --- |
| [`hud-track-map`](components/track-map.js) | 코스와 주변 차량을 표시하고, 레이더 페이지에서 동심원과 차량의 상대 위치를 보여 준다. |
| `hud-track-route` | 본선과 분기선을 시점에 맞춰 회전하고 거리에 따라 선 폭을 바꾼다. |
| `hud-track-marker` | 내 차와 주변 차량의 위치, 방향, 크기를 표시한다. |
| `hud-map-footer` | Track Map 제목과 양쪽 화살표를 표시한다. **MFD 페이지 수**에서 해당 주행에 보인 점 5개, 6개, 7개를 비교할 수 있다. |

[코스와 차량의 움직임](preview-map.js)은 영상에서 읽은 위치와 방향을 바탕으로 추정했다. 원본 구간에서는 첫 번째 페이지가 계속 열려 있어 화살표와 점은 현재 상태만 표시한다.

## 기준 자료

[주행 사운드 분석](references/sound-analysis.md)에서 오텀 링의 [원본과 구현음의 마찰음 변화](references/sound-analysis.md#타이어-마찰음), 몬자와 쓰쿠바의 변속, 출발 카운트다운을 그래프로 비교할 수 있다.

[Super GT의 오텀 링 주행 영상](https://www.youtube.com/watch?v=sEE1g3626BQ&t=188s)에서 읽은 값을 60fps에 맞춰 재생한다. RPM은 화면에 켜진 막대의 비율이며 조향과 페달도 영상에서 추정한 값이다. 원본 영상과 프레임은 로컬 분석용으로만 보관한다.

[오텀 링 분석](references/ui-analysis.md) · [기본 영상 출처](references/source.json) · [다른 주행과 교차 검증](references/validation.md) · [추가 21구간의 출처와 프레임](references/validation.json) · [숫자 서체 생성 코드](tools/build_hud_font.py) · [Michroma 라이선스](components/fonts/OFL.txt)
