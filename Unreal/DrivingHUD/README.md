# Driving HUD · UE 5.8

[키 입력 주행 영상과 스테레오 사운드](https://overjoy1008.github.io/grand-turismo-ui/docs/media/ue-drive.mp4?v=body) · [차체와 좌우 미러 확대](https://overjoy1008.github.io/grand-turismo-ui/docs/circuit.html?body=1) · [트랙 1랩 비교](https://overjoy1008.github.io/grand-turismo-ui/docs/circuit.html) · [설치 없이 웹에서 운전](https://overjoy1008.github.io/grand-turismo-ui/?drive=1)

[범퍼 시점 주행 영상](https://overjoy1008.github.io/grand-turismo-ui/docs/media/ue-bumper.mp4) · [계기판 세 가지 비교](https://overjoy1008.github.io/grand-turismo-ui/docs/media/bumper-clips.mp4) · [측정 방법](../../references/bumper.md)

## 실행과 첫 코너

1. 전체 저장소를 받은 Windows PC에서 **Unreal → DrivingHUD → Drive.cmd**를 더블클릭한다. UE 5.8.4와 Visual Studio 2022 C++ 게임 개발 도구로 빌드를 확인했다. 엔진 설치 위치가 다르면 `UE58_ROOT`에 엔진의 `UE_5.8` 폴더를 지정한다.
2. 창을 클릭한다. 입력하지 않으면 기존 웹의 출발 전 엔진과 페달 변화가 재생된다. 직접 W나 S를 누르면 운전자 입력으로 전환된다. **START**부터 차가 움직인다. 초기 상태는 자동변속, 속도 단위는 기존 랩 영상과 같은 mph다.
3. W를 누른 채 직선을 달린다. 첫 코너 왼쪽 50 표지판 부근에서 W를 놓고 S로 약 35mph까지 감속해 본다. S를 놓으며 D를 짧게 반복해서 누르고 우측 연석이 끝나면 가속한다. T로 복귀하거나 Enter로 다시 시작할 수 있다.
4. Alt+Enter로 전체 화면을 전환하고 Alt+F4로 종료한다. 게임 창의 기본 크기는 1600×900이고 HUD는 화면 안에 16:9로 맞춘다.

| 키보드 | 패드 위치 | 입력을 받는 기능 |
| --- | --- | --- |
| W / S | R2·L2 또는 RT·LT | 오른쪽 가속, 왼쪽 제동, RPM, 엔진 부하, 제동 시 ABS, 보닛의 움직임 |
| A / D | 왼쪽 스틱 | 차의 방향과 조향점, 두 지도, 노면과 미러, 타이어 마찰음 |
| E / Q | ×·□ 또는 A·X | MT로 전환하며 증단·감단. 기어 숫자, 가속 차단, 감단 시 회전 보정, 변속음 |
| M | 보닛은 방향키 위, 범퍼는 L1·LB | AT와 MT 전환 |
| Space | ○ 또는 B | 핸드브레이크, 미끄러짐과 해당 상태등 |
| R 유지 | △ 또는 Y | 정지 부근에서 후진. 기어에 R 표시 |
| V | — | 보닛과 범퍼 시점 전환. 페이지와 브레이크 밸런스, 구간 기록은 유지된다. |
| J / L 또는 Shift+Tab / Tab | 범퍼에서 방향키 왼쪽 / 오른쪽 | 이전 / 다음 페이지. Track Map → Radar → Session Best → Brake Balance 순서로 반복한다. |
| I / K | 범퍼에서 방향키 위 / 아래 | Brake Balance에서 뒤쪽 +1 / 앞쪽 −1. 범위는 −5~5다. |
| Tab | 보닛에서 방향키 오른쪽 | Track Map과 Radar 전환 |
| 1 / 2 / 3 / 4 | — | 엔진음, 변속음, 타이어음, 출발 신호음을 각각 켜거나 끈다. 초기에는 모두 켜져 있다. |
| P | Options 또는 Menu | 주행과 랩 시계, 소리를 멈추고 재개한다. |
| T | 보닛은 방향키 아래, 범퍼는 R1·RB | 현재 위치의 코스 중앙에서 정지한다. 진행 중인 랩은 무효로 기록한다. |
| Enter | — | 카운트다운, 위치, 랩 기록, 기어, 페이지와 밸런스를 초기화한다. |

[범퍼형 다기능 표시 주행 영상 · 26초](https://overjoy1008.github.io/grand-turismo-ui/docs/media/mfd-drive.mp4)에서 2랩 후반의 밸런스 조절과 기록 갱신을 볼 수 있다. **V → J**를 차례로 누르면 보닛형에서 바로 브레이크 밸런스를 연다. [원본과 주행 모델의 차이](../../references/mfd.md)에 입력 방향과 기록 계산 기준을 적었다.

패드 위치는 [공식 조작 안내](https://www.gran-turismo.com/us/gt7/apex/how_to_get_started/advice_for_beginners/01)와 [공개 버튼 배치](https://keymap.io/controls/gran-turismo-7/)를 참고했다. 키보드와 연습용 단축키는 이 프로젝트의 설정이다. 실제 패드나 휠을 연결한 시험은 진행하지 않았다.

## UE에서 만드는 트랙

게임을 시작할 때 [Circuit.cpp](Source/DrivingHUD/Circuit.cpp)가 1m 간격으로 받은 1,240개의 코스 접선을 적분해 폐곡선을 만든다. 후반부 위치를 부드럽게 보정해 그리드와 마지막 직선을 연결한다. 웹에서 정한 종방향 거리와 가로 위치는 미터 단위로 유지하고, UE에 메시와 카메라를 배치할 때 센티미터로 변환한다. [재질과 잎사귀 텍스처](Content/Circuit)는 저장소에 포함되어 있다. 첫 실행에서는 셰이더 준비에 시간이 걸릴 수 있다.

| 구성 요소 | 데이터와 동작 |
| --- | --- |
| [아스팔트와 연석](Source/DrivingHUD/Pavement.cpp) | [웹 노면](../../components/road-surface.js)의 고무 자국 중심선, 마모 강도, 좌우 연석 구간과 피트 여부를 읽는다. 도로 양쪽 6.05~6.22m에 흰 선을 두고, 청백색 연석은 약 83cm 간격에 최대 24mm 높이로 만든다. |
| [피트와 도로 시설](Source/DrivingHUD/Roadside.cpp) | 피트 셔터와 유리창, 관중석 지붕, 안전망, 조명탑, 신호등, 거리 표지와 두 육교를 별도 형상으로 만든다. 출발등은 웹 카운트다운의 프레임 번호를 사용한다. |
| [지형과 조명](Source/DrivingHUD/Landscape.cpp) | 도로의 높이를 따라 비탈과 암벽을 만들고, 나무줄기와 나뭇잎을 배치한다. 태양 방향에 따라 차도에 그림자가 생긴다. 재질을 다시 만들 때 쓰는 [생성 코드](Tools/Materials.py)도 포함했다. |
| [시점](Source/DrivingHUD/Circuit.cpp) | 카메라 높이 1.52m와 수평 화각 75.49°를 사용한다. 조향·좌우 위치·경사와 가감속에 맞춰 카메라가 움직인다. |

### 영상 대조

기준 영상의 3분 2초를 F0으로 두고 60Hz로 읽었다. [비교 페이지](https://overjoy1008.github.io/grand-turismo-ui/docs/circuit.html)에서 구간별 1920×1080 사진과 원본 영상, 웹 프레임을 열 수 있다.

| 시점 | 영상에서 확인한 항목 | UE 화면 |
| --- | --- | --- |
| [F286](https://www.youtube.com/watch?v=sEE1g3626BQ&t=186s) | 출발선 앞 왼쪽 피트, 오른쪽 관중석, 녹색 신호 | [그리드](../../docs/media/ue-track-00.jpg) |
| [F760](https://www.youtube.com/watch?v=sEE1g3626BQ&t=194s) | 피트 출구 점선, 오른쪽 연석과 바깥 방호벽 | [첫 우회전](../../docs/media/ue-track-02.jpg) |
| [F1126](https://www.youtube.com/watch?v=sEE1g3626BQ&t=200s) | 왼쪽 절개지와 오른쪽 건물 | [내리막](../../docs/media/ue-track-04.jpg) |
| [F2000](https://www.youtube.com/watch?v=sEE1g3626BQ&t=215s) | 오르막 연석 뒤에 연속으로 보이는 두 육교 | [육교](../../docs/media/ue-track-07.jpg) |
| [F2900](https://www.youtube.com/watch?v=sEE1g3626BQ&t=230s) | 노면의 역광과 가드레일 | [역광](../../docs/media/ue-track-09.jpg) |
| [F3460](https://www.youtube.com/watch?v=sEE1g3626BQ&t=239s) | 그리드와 피트 직선 재진입 | [직선](../../docs/media/ue-track-11.jpg) |

경사·뱅킹·건물 크기와 나무 위치는 영상에서 추정했다. 표지판에는 자체 문구와 화살표를 쓴다. 도로를 달리는 물리는 기존 주행 모델이 담당한다. 차가 코스 중심에서 8.75m를 벗어나면 속도와 방향을 보정하며, 실제 휠과 연석 사이의 접촉이나 서스펜션은 계산하지 않는다.

## 보닛 시점의 UE 차체

카메라에서 보이는 앞쪽 차체를 UE에서 생성한다. [60초 영상](https://overjoy1008.github.io/grand-turismo-ui/docs/circuit.html?body=1) 아래의 확대 화면은 같은 영상 프레임에서 잘라낸 왼쪽 미러, 보닛 중앙, 오른쪽 미러다. 구간을 선택하면 1080p 사진과 해당 시점의 원본 영상으로 이동할 수 있다.

| 부품 | 구현 |
| --- | --- |
| [보닛과 펜더](Source/DrivingHUD/BodyShape.cpp) | 중앙 능선과 좌우 펜더를 서로 다른 곡면으로 만들고 각 면의 기울기에서 법선을 구한다. 이음매, 말린 가장자리, 하단 고무 몰딩, 미러 받침과 테두리는 별도 형상이다. |
| [도장](Tools/BodyMaterials.py) | 흰색 도장에 클리어 코트를 적용한다. 차체에서 주변 여섯 방향을 각 256×256 HDR로 캡처하고 곡면의 반사 방향과 시선 각도를 이용해 하늘과 수목, 시설물을 비춘다. 빛을 가리는 나무와 육교는 실제 트랙에 있다. |
| [좌우 미러](Source/DrivingHUD/Bodywork.cpp) | 양쪽 렌즈 위치에 수평 화각 42°인 후방 카메라를 각각 둔다. 뒤에서 바깥쪽으로 22°, 아래로 25.4°를 보고 192×192 HDR 화면을 볼록한 렌즈에 한 번 좌우 반전해 표시한다. 자기 차체와 HUD는 캡처에서 제외한다. |
| [진동](Source/DrivingHUD/Bodywork.cpp) | [주행 카메라](Source/DrivingHUD/Circuit.cpp)와 차체가 경사와 가감속을 함께 따른다. 주행 거리와 속도에 따른 진동, 제동과 커브에서의 작은 상대 변위를 그 위에 적용한다. 정지 시에는 차체 자세나 출발 신호가 바뀔 때만 반사를 갱신한다. |

### 원본 영상과 측정 결과

[원본 영상](https://www.youtube.com/watch?v=sEE1g3626BQ&t=182s)의 3분 2초를 기준으로 [측정 코드](../../tools/verify_body.py)에서 19개 시점을 대조했다. F230에서 가로 중심으로부터 0~510px 떨어진 10개 위치의 윤곽을 좌우 평균으로 측정했다. 보닛 중앙은 양쪽 모두 y=889였고 평균선의 최대 높이 차이는 2.5px였다. 미러는 검은 테두리의 중심선을 원으로 근사했다. 단위는 1920×1080 화면의 픽셀이다.

| F230 | 원본 중심 (x, y) | UE 중심 (x, y) | 원본 지름 | UE 지름 |
| --- | --- | --- | --- | --- |
| 왼쪽 | 550.13, 899.92 | 550.28, 899.08 | 59.71 | 59.88 |
| 오른쪽 | 1368.77, 899.32 | 1369.18, 899.35 | 58.72 | 59.97 |

도장색은 화면의 (810, 948)과 (1110, 948) 주변 두 영역의 평균 RGB다. 조명과 반사, 영상 압축이 반영된 값이다.

| 장면 | 원본 | UE |
| --- | --- | --- |
| [정차 F230](../../docs/media/ue-body-230.jpg) | `#C1C0C6` | `#C9C8CB` |
| [출발선 그림자 F486](../../docs/media/ue-body-486.jpg) | `#556980` | `#6A7489` |
| [첫 코너 F780](../../docs/media/ue-body-780.jpg) | `#585F6E` | `#575E72` |
| [나무 그늘 F1400](../../docs/media/ue-body-1400.jpg) | `#707487` | `#636375` |
| [연석 F1850](../../docs/media/ue-body-1850.jpg) | `#CCCACF` | `#CBC9CC` |
| [첫 육교 F2116](../../docs/media/ue-body-2116.jpg) | `#596373` | `#5D677A` |

[왼쪽 연석 구간](https://overjoy1008.github.io/grand-turismo-ui/docs/circuit.html?body=1&frame=1850)에서 원본의 흰 경계선과 UE 연석이 모두 왼쪽 미러로 들어온다. F1824, F1850, F1880 순으로 UE 렌즈 중심 반경 26px 안에서 파란 픽셀(B−R > 14)은 왼쪽 96→277→45개, 오른쪽 0→0→0개였다. 주행선과 카메라 각도를 추정했기 때문에 반사된 경계선의 기울기와 위치에는 차이가 있다. 나무 아래의 도장도 원본보다 어둡다.

### 차체와 카메라 사이의 움직임

보닛 하단 몰딩의 어두운 선을 좌우 27곳씩 추적했다. 30fps 간격으로 각 구간에서 29장을 읽고, 두 쪽 중심 높이의 평균이 어느 범위에서 움직였는지 95백분위와 5백분위의 차이로 계산했다. 아래 표는 1080p 환산 픽셀이다. UE는 720p 영상 인코딩 전의 PNG를 확대했고, 원본에는 HUD와 압축 노이즈가 있어 1px 미만의 값은 대략적인 비교에 쓴다.

| 구간 | 원본 | UE |
| --- | --- | --- |
| F1500~1556 그늘 탈출 | 0.29 | 0.27 |
| F1824~1880 왼쪽 연석 | 0.15 | 0.32 |
| F2030~2086 육교 앞 직선 | 0.05 | 0.28 |
| F2890~2946 역광 구간 | 0.73 | 0.52 |

제동과 노면 경사에 따른 화면 전체의 움직임은 이 수치에 들어가지 않는다. 진동은 현재 주행 모델의 속도, 거리, 커브와 페달 값으로 추정한다. 차체 외부를 돌아볼 수 있는 전면·측면·후면 외장이나 바퀴별 서스펜션은 구현 범위에 포함하지 않았다.

## 웹과 공유하는 부분

[UE 게임 모드](Source/DrivingHUD/DrivingMode.cpp)가 내장 Chromium에서 저장소의 [index.html](../../index.html)을 연다. 별도 서버가 필요하지 않다. 직접 주행할 때는 웹의 트랙과 차체 그리기를 끄고 UE 카메라 위에 투명한 브라우저를 겹친다. HUD의 HTML, CSS, 글꼴, SVG와 커스텀 엘리먼트는 그대로 사용한다. 웹 시뮬레이터에서는 기존 웹 트랙과 차체가 계속 작동한다.

[UE 차량 계산](Source/DrivingHUD/Dynamics.cpp)은 키보드와 패드의 입력을 받아 60Hz로 속도, 기어, RPM, 페달, 조향, 진행 거리 및 좌우 위치를 계산한다. [연동 코드](Live/drive.js)는 기존 웹 컴포넌트에 이 값을 전달한다. 웹의 주행 궤적에서 코스 접선과 지도상의 위치를 가져온다. 방향과 이동량은 조작에 따라 달라진다.

- **레이스 정보**는 1인 연습 기준이다. 웹 샘플의 플레이어 한 명을 표시한다. 다른 차량, 접근 경고와 상대 이름표를 임의로 만들어 표시하지 않는다. 순위 변동, 다른 차량의 간격과 이름표는 기록된 입력으로 별도 검증했다.
- **계측값** 중 바람, 타이어 종류와 잔량은 웹 기본값이다. 연료 소비, RPM과 기어비, 슬립·ABS 판단은 연습용 계산이다. 권장 기어는 같은 코스 지점의 웹 기록을 참조한다. 실제 주행의 랩 시간과 구간 차이는 이번 세션의 기록으로 계산한다. 브레이크 어시스트 등 차량 모델이 제공하지 않는 상태는 꺼져 있다.
- **사운드**는 기존 [엔진·변속](../../components/powertrain.js), [타이어](../../components/tire-friction.js), [출발 신호](../../components/hud-sound.js)와 [랩 프로필](../../preview-sound.js)을 공유한다. 필터, 난수 상태와 변속 잔향을 유지하며 32kHz 스테레오로 합성해 UE 오디오 장치에 보낸다. 화면을 한 번 그리는 사이 여러 입력이 들어오면 최신 화면을 표시하고 모든 입력의 사운드를 계산한다.

## 컴포넌트별 대조

[1280×720 결과](verification-720.json) · [1920×1080 결과](verification-1080.json) · [실시간 입력 기록](live-check.txt) · [검사 코드](Live/verify.js)

각 해상도에서 웹의 일반 프레임 선택 함수와 UE 데이터 입력 경로에 동일한 관측값을 전달했다. F100, 265, 1278, 2490, 3499, 3764, 4630, 5895, 6598, 1800에서 레이아웃, 글꼴, 색상, 표시 상태, SVG 경로와 텍스트 등을 비교했다. 카운트다운은 캔버스 이미지도 대조했다. 상대 이름표는 기존 단독 보기의 F0 샘플로 비교했다. JSON의 checked는 비교 수, matched는 같은 결과 수, visible은 화면 공간을 차지한 횟수다.

| 검사 범위 | 비교한 부분 |
| --- | --- |
| 중앙 | 반투명 패널, 속도계, 기어 전체·현재 단·변속 모드·권장 단, 조향, RPM, 양쪽 페달 전체·브레이크·가속 |
| 좌하단 | 타이어 전체와 네 바퀴, 앞·뒤 컴파운드, 연료계, 누적 거리 |
| 상태 표시 | ABS, 주차 브레이크, 제동 보조, 핸들, 전조등, 조향 보조, 슬립, 경고, 좌·우 접근 표시 |
| 지도·바람 | 근접 지도, 경로, 마커, 하단 메뉴, 중심선, 페이지 점, 전체 지도, 풍향, 풍속 |
| 순위·시간 | 순위, 랩 수, 순위표, 운전자 행, 순번, 이름, 국기, 간격, 타이머, 베스트, 시간차, 랩 기록 및 기록 숫자, 출발 신호 |
| 이름표 단독 | 이름표 전체, 상대 순위, 국기, 닉네임 |

두 해상도에서 각각 **57개 항목, 534건 일치**를 확인했다. F1800은 두 경로로 촬영한 전체 화면 PNG도 바이트 단위로 같았다. 같은 UE 내장 브라우저에서 비교했고, 일반 Chrome과 UE 사이의 모든 픽셀이나 모든 주행 상황에 대한 보장은 아니다. 우측 하단 레이더는 직전에 렌더한 경로를 숨기므로 두 경로 모두 같은 마지막 지도 프레임을 거쳐 비교했다.

[음원 회귀 검사](../../tools/stream.test.cjs)는 변경 전 웹 커밋 `a90937d`의 출발과 첫 코너 19.5초를 기준으로 한다. 원래 엔진과 변속 모노 2개, 타이어와 출발음 스테레오 4개 채널의 Float32 해시를 검사한 뒤, 각 시점의 프레임별 합성값 624,000개를 채널별로 비교했다. 스피커를 통한 실측 음압이나 지연은 검사 대상에 포함하지 않았다.

두 주행 영상을 업데이트할 때 커밋 `f704e52`의 영상과 비교했다. 60초 트랙 전용 영상과 새 차체 영상, 14초 키 입력 영상의 변경 전후를 각각 FFmpeg로 32kHz 스테레오 16비트 PCM으로 디코딩했다. 두 쌍 모두 오디오 바이트가 일치했다.

같은 키 입력을 사용한 [보닛](https://overjoy1008.github.io/grand-turismo-ui/docs/media/ue-drive.mp4?v=body)과 [범퍼](https://overjoy1008.github.io/grand-turismo-ui/docs/media/ue-bumper.mp4) 영상도 32kHz 스테레오 16비트 PCM으로 디코딩했다. 두 14초 구간의 오디오가 바이트 단위로 일치했다.

**일시정지 뒤의 오디오** 검사에서 재개 직후 대기열이 한 차례 비었다. UE의 `ResetAudio()`는 다음 믹서 호출에서 잔량 카운터를 초기화하므로 일시정지 중에는 이전 값이 남을 수 있다. 이제 일시정지나 재시작 때 이전 재생을 종료하고 새 대기열이 채워진 뒤 재생한다. 보닛형·범퍼형·보닛형 순으로 각각 15초씩 실시간 주행을 검사했다. 매번 시점을 두 번 바꾸고 일시정지·재개·재시작을 거쳤다. 세 번 모두 빈 대기열은 0회였다. 이 수치는 믹서에 전달되기 전의 대기열을 나타낸다. 스피커 출력 지연은 측정하지 않았다.

## 재검사

저장소 루트에서 아래 명령을 실행한다. 영상 생성은 FFmpeg를 사용하며 결과는 프로젝트의 `Saved` 폴더에 저장한다. 실시간 시험은 기본 오디오 장치로 소리를 출력한다.

```powershell
node --test tools/hud.test.cjs tools/drive.test.cjs tools/sound.test.cjs tools/stream.test.cjs tools/simulator.test.cjs tools/mfd.test.cjs
.\Unreal\DrivingHUD\Verify.ps1
.\Unreal\DrivingHUD\Verify.ps1 -FullHD
.\Unreal\DrivingHUD\Verify.ps1 -LiveAudio
.\Unreal\DrivingHUD\Verify.ps1 -Capture
.\Unreal\DrivingHUD\Verify.ps1 -Bumper -FullHD
.\Unreal\DrivingHUD\Verify.ps1 -Bumper -Capture
.\Unreal\DrivingHUD\Verify.ps1 -MfdTour
.\Unreal\DrivingHUD\Verify.ps1 -GaugeSurvey -FullHD
.\Unreal\DrivingHUD\Verify.ps1 -GaugeTour
.\Unreal\DrivingHUD\Verify.ps1 -TrackSurvey -FullHD
.\Unreal\DrivingHUD\Verify.ps1 -TrackTour
.\Unreal\DrivingHUD\Verify.ps1 -BodySurvey -FullHD
.\Unreal\DrivingHUD\Verify.ps1 -BodyTour
```

**14초 주행 영상**은 UE에서 W·S·A·D 키 이벤트를 보내 촬영했다. 60Hz 입력과 30fps 화면을 저장하고, 오디오 장치에 보내기 직전의 PCM을 결합했다. 실시간 동작은 별도로 15초 동안 확인했다. 로그의 empty는 새 오디오 데이터가 도착했을 때 재생 중인 버퍼가 비어 있던 횟수다.

**범퍼 시점**은 보닛 시점보다 38cm 낮다. 3D 차체를 감추고 UE 후방 카메라의 960×160 출력을 좌우 반전해 화면 위에 표시한다. `-Bumper`는 주행 검사나 녹화를 이 시점에서 시작한다. `-LiveAudio`는 V를 두 번 눌러 시점 전환 순서도 검사한다.

**다기능 표시 검사**는 `-MfdTour`로 실행한다. [입력 생성기](../../tools/mfd-drive.cjs)가 두 바퀴의 조향·가감속과 페이지·밸런스 조작을 준비한다. UE와 웹에서 각각 8,600프레임을 계산하고 차량 상태 22개 항목과 마지막 기록표를 비교한다. 마지막 26초는 `Saved/mfd-drive.mp4`에 저장한다.

**계기판 비교**에서 `-GaugeSurvey`는 계기의 표시 조건과 숫자를 확인하고 6장을 저장한다. `-GaugeTour`는 세 표본의 1,920프레임과 기존 합성기의 출력을 `Saved/gauges.mp4`에 담는다. 원본 영상 파일 없이 Node.js와 FFmpeg로 재현할 수 있다.

**트랙 및 차체 촬영**은 브라우저를 숨긴다. [카메라 입력 생성기](../../tools/track-tour.cjs)가 웹의 첫 랩 기록에서 주행 위치와 방향을 구하고 기존 음원 합성기로 사운드를 만든다. Node.js가 필요하다. `-TrackSurvey`는 트랙만 12장, `-BodySurvey`는 차체를 포함해 19장을 저장한다. `-TrackTour`와 `-BodyTour`는 각각 60초 동안 1,800장을 촬영해 `Saved/track-tour.mp4`와 `Saved/body-tour.mp4`로 저장한다. 직접 운전 모드에는 이 촬영용 경로를 불러오지 않는다.

**차체 측정**은 로컬에 보관한 `references/video/validation/autumn-first.mp4`와 위 두 차체 촬영 결과를 사용한다. OpenCV와 NumPy를 설치하고 저장소 루트에서 `python tools/verify_body.py --motion`을 실행한다. 렌더링에 필요한 [재질 에셋](Content/Body)은 저장소에 포함했다. 재질을 수정할 때는 UE의 PythonScriptPlugin으로 `Tools/BodyMaterials.py`를 실행해 다시 만들 수 있다.
