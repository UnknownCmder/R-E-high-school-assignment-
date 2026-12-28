# 진주 주차맵 개발 사전

## 프로그램은 어떻게 동작하나요?

1. **지도 열기**　`index.html`이 `src/main.js`를 불러옵니다. Vue가 `App.vue`를 띄우면 지도와 주차장 25곳의 표가 보입니다.
2. **출발지 선택**　편집 중이 아닐 때 초록색 출발지나 목록에서 장소를 고르면 `selectedOriginId`에 배열 인덱스가 들어갑니다. 추가 점에는 거리 자료가 없어 출발지로 선택할 수 없습니다.
3. **거리 표시**　`App.vue`가 주차장마다 `getDrivingDistanceKm()`로 거리를 조회합니다. `distanceLabel()`이 결과를 km 단위로 전체 주차장 표에 표시합니다.

### 내동캠퍼스에서 P18까지 거리 조회하기

| 구간 | JSON에서 읽는 값 | 환산 결과 | 화면에 표시하는 값 |
|---|---|---|---|
| 내동캠퍼스 → P18 | `distToPark[2]["P18"]`은 `53` | `53 × 100 ÷ 1000 = 5.3` km | `distanceLabel("P18")`이 `"5.3 km"` 반환 |
| P18 → 진주성 | `parkingLots` 중 `id`가 `"P18"`인 행의 `castleDistanceUnits`는 `8` | `8 × 100 ÷ 1000 = 0.8` km | `lot.castleKm`은 `"0.8"`이고 화면에서 `km`를 붙임 |

출발지를 진주 교육대학교(인덱스 `4`)로 바꾸면 첫 구간은 `0.4 km`로 바뀌고 두 번째 구간은 `0.8 km`로 유지됩니다.

> **P18은 거리 조회 예시입니다.** [원본 지도](src/assets/Jinju_Parking_v2.png)의 주차장 목록에는 P18에 ‘관광버스’ 표기가 있습니다. 현재 JSON에는 일반 승용차 이용 가능 여부가 없어 거리 조회 결과만으로 이용 가능 여부를 판단할 수 없습니다.

### 현재 제공하는 정보

출발지를 고르면 `getMinWeightParking(start)`가 해당 출발지 인덱스로 주차장별 가중합을 계산합니다. `bestParklots`에는 `[주차장 번호, 가중합]`이 들어가며, 현재 계산식에서는 가중합이 작을수록 순위가 높습니다.

`displayedParkingLots`는 이 순서대로 정렬한 화면용 주차장 목록입니다. 지도와 범례는 표의 앞 세 곳을 1위 금색, 2위 은색, 3위 동색으로 표시합니다. 출발지 선택을 해제하면 순위 표시가 사라지고 표는 조사 자료 순서로 돌아갑니다. 위치 편집 중에도 순위 표시는 숨깁니다.

상단의 **가중치 조정** 버튼에서 6개 항목의 가중치와 걸어갈 수 있는 거리를 수정할 수 있습니다. 가중치는 각각 0~1이고 합계가 1이어야 저장됩니다. 걸어갈 수 있는 거리는 m로 입력하며, `saveWeights()`가 100으로 나눈 hm 값으로 `dist_able_walk`에 저장합니다. **초기화**는 기본 가중치와 800m를 편집창에 다시 채우며, 저장을 눌러야 적용됩니다. 출발지가 선택되어 있으면 저장 후 추천 순위를 다시 계산합니다.

## 어떤 파일을 보면 되나요?

| 찾는 내용 | 파일 |
|---|---|
| 출발지 좌표, 거리표, 주차장 조사 자료 | [simulation-data.json](src/data/simulation-data.json) |
| 거리 단위와 km 환산, 출발지별 조회 | [driving-distance.js](src/data/driving-distance.js) |
| 주차장별 가중합 계산과 정렬 | [FindPark.js](src/components/FindPark.js) |
| 지도 클릭, 순위 표시, 위치 편집 | [App.vue](src/App.vue) |
| 편집한 좌표를 파일에 저장하는 과정 | [vite-map-points.js](vite-map-points.js) |

## 변수와 함수 빠르게 찾기

### 거리 조회

`origins[i]`와 `distToPark[i]`는 같은 출발지를 가리킵니다. 인덱스는 0부터 시작합니다. **두 배열의 순서를 함께 유지하세요.** 고정 출발지를 추가할 때는 `origins`의 추가 점들 앞에 넣고, 같은 순번에 P1~P25 거리 행도 추가합니다.

| 인덱스 | 출발지 | P18 원값 | 차량 거리 |
|---:|---|---:|---:|
| 0 | 진주 가좌주공 2차 아파트 | 56 | 5.6 km |
| 1 | 경상국립대학교 가좌캠퍼스 | 73 | 7.3 km |
| 2 | 경상국립대학교 내동캠퍼스 | 53 | 5.3 km |
| 3 | 진주 고속버스 터미널 | 27 | 2.7 km |
| 4 | 진주 교육대학교 | 4 | 0.4 km |
| 5 | 진주 상봉 서동 아파트 | 14 | 1.4 km |
| 6 | 명신고등학교 | 61 | 6.1 km |
| 7 | 진주 혁신도시 중흥 S-클래스 센트럴 시티 2단지 아파트 | 140 | 14.0 km |
| 8 | 한보타운아파트 | 35 | 3.5 km |
| 9 | KT 동진주지사 | 56 | 5.6 km |

**새 출발지 위치 지정**　`x`와 `y`가 모두 `null`이면 지도에 점을 그리지 않습니다. **위치 편집 → 편집할 지점**에서 ‘위치 미지정’으로 표시된 이름을 고르고 지도를 누른 뒤 **저장 후 고정**을 누릅니다. 한 곳씩 저장할 수 있습니다. `distToPark`의 거리값은 별도로 입력하며, `null`은 표에 `—`로 표시됩니다.

| 이름 | 역할 |
|---|---|
| `selectedOriginId` | 선택한 출발지의 배열 인덱스를 저장하는 `ref`. 초기값은 빈 문자열 `''`입니다. 첫 번째 출발지는 숫자 `0`이므로 미선택 여부를 `=== ''`로 검사합니다. |
| `originId` | `getDrivingDistanceKm`의 첫 번째 인수. `origins`와 `distToPark`에 공통으로 쓰는 0 이상의 정수입니다. |
| `parkingId` | 두 번째 인수. 주차장 번호 문자열입니다. `"P18"`과 숫자 `18`은 서로 다른 키입니다. |
| `distanceTable` / `units` | `simulationData.distToPark`를 가리키는 배열 / `distanceTable[originId]?.[parkingId]`로 읽은 원값(hm)입니다. |
| `getDrivingDistanceKm(originId, parkingId)` | `distToPark[originId]?.[parkingId]`를 km 단위 숫자로 환산합니다. 미선택, 잘못된 인덱스 또는 누락된 값은 `null`입니다. |
| `distanceLabel(parkingId)` | 조회 결과가 `null`이면 `"—"`, 숫자이면 소수 한 자리와 단위를 붙인 문자열을 반환. 0은 `"0.0 km"` |
| `castleKm` | **주차장 → 진주성** 거리. 소수점 한 자리로 표시할 문자열 |

<details>
<summary>거리 계산의 지역 변수와 고정값</summary>

- **차량 거리**는 `getDrivingDistanceKm(2, "P18")`처럼 조회합니다. 원값 `units`가 유한한 숫자이면 `units / 10`으로 km를 구합니다. `distanceLabel`의 지역 변수 `km`에 반환값이 들어갑니다.
- **진주성 거리**는 `row.castleDistanceUnits / 10`로 환산합니다. `castleKm`에는 소수 한 자리 문자열을 저장하며 값이 없을 때는 `"—"`를 사용합니다.
- `toFixed(1)`은 소수 한 자리로 표시할 **문자열**을 반환합니다. 거리 비교나 위험도 계산에는 단위를 붙이기 전의 **숫자**를 사용합니다.

</details>

### 좌표 편집과 저장

| 사용자 행동 | 호출되는 함수와 결과 |
|---|---|
| **위치 편집** 누르기 | `startEdit()`이 `selectedOriginId`를 `editOriginId`에 복사하고 `editing`을 켭니다. 미선택 상태에서는 첫 출발지(`0`)를 선택하며, 출발지가 없으면 추가 점 모드(`''`)로 시작합니다. |
| 지도에서 새 위치 누르기 | `editPoint(event)`는 편집 중이고 저장 중이 아닐 때만 동작합니다. 고정 출발지를 고르면 그 점의 좌표를 교체하고, **추가 점 찍기**를 고르면 새 점을 배열 끝에 넣습니다. |
| **편집 취소** 누르기 | `cancelEdit()`가 `savedPoints`의 배열을 복사해 `points`를 되돌리고 편집을 끝냅니다. `saveError`도 비웁니다. |
| **저장 후 고정** 누르기 | `savePoints()`가 `points.value` 전체를 개발 서버로 보냅니다. 응답이 `204`일 때만 `savedPoints`를 갱신합니다. 실패하면 편집한 점을 유지하고 오류를 표시합니다. |
| **좌표 파일 받기** 누르기 | `downloadPoints()`가 현재 점 배열을 `origins`에 넣은 전체 `simulation-data.json`을 내려줍니다. 프로젝트 파일과 `savedPoints`는 바뀌지 않습니다. |

**버튼 표시 조건**

- `canSave`는 Vite 개발 환경이고 접속 호스트가 `localhost`, `127.0.0.1`, `[::1]` 중 하나일 때만 참입니다. 이때 일반 화면에는 **위치 편집**이 보입니다. 편집 화면의 저장 버튼은 보통 **저장 후 고정**이며, 저장 요청 중에는 **저장 중…**, 저장된 점을 모두 지운 경우에는 **삭제 내용 저장**으로 표시됩니다. 고정 출발지는 삭제할 수 없습니다.
- **좌표 파일 받기**는 `editing`이 참이고 `canSave`가 거짓일 때만 보입니다. 점이 없으면 버튼이 비활성화됩니다. 현재처럼 시작할 때 이미 점이 있는 배포 화면은 `editing`이 거짓이고 **위치 편집** 버튼도 없어 다운로드 화면으로 들어갈 수 없습니다.
- 고정 출발지를 옮기면 같은 순번의 `x`, `y`만 바뀝니다. 차량 거리는 같은 `distToPark` 행에서 계속 읽습니다.

<details>
<summary>App.vue · 화면 상태와 편집 함수의 지역 변수</summary>

| 이름 | 뜻 |
|---|---|
| `points` / `savedPoints` | 현재 지도에 표시하는 점 / 마지막으로 저장한 점 |
| `origins` / `hasExtraPoints` | `points`의 앞쪽 `distToPark.length`개 고정 출발지 / 그 뒤에 추가한 점이 있는지 여부 |
| `editing` / `saving` | 편집 중인지 / 저장 요청 중인지 나타내는 불리언 `ref`입니다. 초기값은 각각 `initialPoints.length === 0`과 `false`입니다. |
| `canSave` / `saveError` | 로컬 개발 서버에 직접 저장할 수 있는지 / 저장 오류 문구 |
| `mapScroll` / `area` | 스크롤 영역을 가리키는 Vue 참조 / 그 참조로 얻은 HTML 요소 |
| `rect` | 화면에서 클릭한 지도 영역의 위치와 크기 |
| `ratioX` / `ratioY` | 지도 너비와 높이에 대한 클릭 위치의 비율 |
| `coordinates` | `editPoint()`가 원본 이미지 좌표로 환산한 점 하나 |
| `response` | `savePoints()`가 받은 HTTP 응답 |
| `data` / `file` / `link` | 다운로드할 전체 자료 / 파일 내용(Blob) / 다운로드 링크 |

`editOriginId`는 편집 대상이며 거리 조회에 쓰는 `selectedOriginId`와 별개입니다. 편집 목록에서 **추가 점 찍기**를 고르면 `editOriginId`가 빈 문자열이 되고, 지도를 누를 때마다 `{ x, y }`가 추가됩니다. **마지막 추가 점 취소**는 배열 끝이 추가 점일 때 그 점 하나를 지웁니다. **추가 점 지우기**는 고정 출발지만 남깁니다.

원본 이미지 크기는 3120 × 1920 px이고, 지도 영역 `bounds`는 왼쪽 위 `(0, 150)`부터 너비 2396 px, 높이 1644 px입니다. `x`와 `y`는 원본 이미지 왼쪽 위를 기준으로 하며 소수도 허용합니다.

1. `editPoint(event)`가 `ratioX = (event.clientX - rect.left) / rect.width`와 `ratioY = (event.clientY - rect.top) / rect.height`로 클릭 비율을 구합니다.
2. `x = bounds.left + ratioX * bounds.width`, `y = bounds.top + ratioY * bounds.height`로 원본 좌표를 구합니다. 지도 영역의 정중앙을 누르면 `(1198, 972)`입니다.
3. `pointStyle(point)`는 이 과정을 거꾸로 계산해 CSS 위치를 반환합니다. 정중앙의 반환값은 `{ left: "50%", top: "50%" }`입니다.

</details>

<details>
<summary>vite-map-points.js · 저장 요청을 처리하는 순서</summary>

1. `mapPointsPlugin()`이 Vite 플러그인을 반환합니다. `configureServer(server)`가 개발 서버에 좌표 저장 기능을 등록합니다.
2. 화면이 `POST /__map-points`로 점 목록을 보냅니다. 서버는 로컬 요청인지 확인하고 최신 JSON을 읽습니다.
3. `prepareCoordinates(points, data)`는 `isMapPoint(point, bounds)`로 좌표가 유한한 숫자이고 `data.map.bounds` 안에 있는지 확인합니다. 원래 좌표가 모두 `null`인 고정 출발지만 빈칸으로 유지할 수 있습니다. 고정 출발지가 빠졌거나 같은 순번의 이름이 기존 자료와 다르면 저장을 거절합니다. 추가 점은 고정 출발지 뒤에 이름 없이 저장합니다.
4. 검사 결과가 `null`이면 저장을 중단합니다. 통과하면 새 점 배열로 `origins`를 갱신하고 임시 파일을 원본과 교체합니다. 성공 응답 `204`를 받은 화면은 `savedPoints`를 갱신합니다. 실패하면 편집 상태와 오류 문구가 남습니다.

| 이름 | 뜻 |
|---|---|
| `req` / `res` / `next` | 요청 / 응답 / 다음 처리기를 호출하는 함수 |
| `local` / `host` | 로컬 접속 여부 / 요청의 호스트 |
| `body` / `chunk` | 누적한 요청 본문 / 이번에 읽은 조각. 본문 길이 한도는 `1024 * 1024` |
| `points` / `data` | 요청으로 받은 점 배열 / 디스크에서 읽은 최신 JSON |
| `data.distToPark.length` | 고정 출발지 수입니다. `coordinates.length`가 이 수보다 작으면 고정 출발지 순서를 확인합니다. |
| `point` / `origin` | 요청으로 받은 점 / 같은 순번의 원본 출발지 |
| `coordinates` | 검사를 마친 점 **전체 배열** |
| `file` / `temporary` | 원본 JSON 경로 / 임시 파일 경로 |

</details>

### 연구 지침과 실제 코드의 변수명

[연구 지침](agents.md)의 이름과 현재 JSON의 필드가 다른 곳이 있습니다. 표의 ‘현재 코드’ 열을 기준으로 값을 조회합니다.

| 지침의 이름 | 현재 코드 | 자료형과 의미 |
|---|---|---|
| `distanceToCastle` | `row.castleDistanceUnits` | 숫자. 진주성까지의 거리 원값이며 현재 단위는 hm입니다. 화면용 `lot.castleKm`은 문자열입니다. |
| `shuttleNumber` | `row.route` | 숫자 또는 `null`. 예를 들어 P8은 `5`, 미운행인 P18은 `null`입니다. |
| `shuttleStops` | 필드 없음 | 계획상 탑승 후 경유하는 정류장 수입니다. `shuttleRoutes`의 배열 길이만으로 계산할 수 없습니다. |
| `congestion` | 필드 없음 | 계획상 0~100의 혼잡도입니다. |
| `isAvailable` | 필드 없음 | 계획상 일반 승용차 이용 가능 여부를 나타내는 불리언입니다. `capacity`는 최대 수용 대수만 나타냅니다. |

**만차 위험도는 연구 설계 단계입니다.** 현재 `utils/risk.js`는 없으며 아래 기호는 수식에서만 사용합니다.

- `C`는 최대 수용 대수(`capacity`), `H`는 혼잡도(0~100), `D`는 출발지에서 주차장까지의 차량 거리(km)입니다. `k`의 초기 설정은 1 km당 3자리입니다.
- 남은 자리 `S = floor(C × (1 - H / 100))`를 먼저 구합니다. `S = 0`이거나 일반 승용차를 이용할 수 없는 주차장은 추천에서 제외합니다.
- 남은 자리가 있을 때 `R = min(1, D × k / S)`를 구합니다. `R`은 0~1의 모의 위험도 지표입니다. `(1 - R) × 100`은 만차 위험 항목 하나의 점수입니다. 종합 점수는 각 항목의 0~100점에 가중치를 곱해 더하며 가중치의 합은 1입니다. 세부 가중치는 아직 정해지지 않았습니다.

### 저장 자료와 화면 변수

<details>
<summary>simulation-data.json · 지도, 출발지, 거리표, 조사 자료</summary>

| 구역 | 주요 항목 |
|---|---|
| `map` | 원본 지도 크기 `width`, `height`와 표시 범위 `bounds`. `left`, `top`은 표시 범위의 시작 좌표입니다. 단위는 픽셀입니다. |
| `map.castle` / `parkLoc` | 진주성과 주차장의 이름 `name`, 좌표 `x`, `y`. 주차장은 `parkLoc[row.id]`로 찾습니다. 진주성과 파란 주차장 점은 PNG에 포함되어 있습니다. `App.vue`는 `pointStyle(point)`로 출발지 점을 배치하고 `pointStyle(lot)`으로 추천 주차장 점을 덧그립니다. |
| `origins` | 고정 출발지는 이름 `name`과 좌표 `x`, `y`를 가집니다. 추가 점은 `x`와 `y`만 가집니다. |
| `distToPark` | 출발지 순서대로 저장한 차량 거리표 배열. 각 행의 키는 주차장 번호이고 값은 거리(hm) 또는 `null`(미입력)입니다. |
| `parkingLots` | 주차장 번호 `id`, 진주성까지의 거리 원값 `castleDistanceUnits`, 셔틀 운행 여부 `hasShuttle`, 노선 번호 `route`, 유료 여부 `isPaid`, 최대 주차 대수 `capacity`. 미운행 노선 번호는 `null`입니다. |
| `shuttleRoutes` | 노선 번호별 주차장 목록. 조사 자료에 적힌 순서만 기록되어 있어 운행 방향이나 탑승 후 경유 정류장 수를 확정할 수 없습니다. |

출발지 0~4의 차량 거리는 `캠퍼스.xlsx`에서 가져왔습니다. 출발지 5~9는 추가 거리표 `Sheet1`의 B~F열 순서로 연결했고, A열의 주차장 번호(P1~P25)로 각 값을 확인했습니다. 추가 거리표에는 단위 표기가 없어 기존 자료와 동일하게 원값 1을 100m로 해석했습니다.

주차장 조사 자료와 셔틀 노선은 `R&2.xlsx`의 A2~F26과 A30~B36에서 가져왔습니다. 앱은 JSON 파일을 읽습니다.

</details>

<details>
<summary>App.vue · JSON을 표로 바꿀 때 쓰는 이름</summary>

| 이름 | 뜻 |
|---|---|
| `simulationData` | 통합 JSON 전체 |
| `map` / `bounds` | 지도 설정 / `map.bounds`로 지정한 표시 범위 |
| `parkLoc` / `distToPark` | 주차장 번호별 위치표 / 출발지 순서대로 저장한 차량 거리표 |
| `initialPoints` | 처음 읽은 `simulationData.origins` 배열 |
| `parkingLots` / `totalCapacity` | 주차장 번호로 지도·조사 자료를 합친 배열 / 25곳의 최대 수용 대수 합계 9,998대. 남은 자리 수는 별도 계산이 필요합니다. |
| `fee` / `shuttle` | 요금 표시 문구 / 셔틀 표시 문구 |
| `row` / `sum` | 조사 자료 한 행 / 수용 대수를 더하는 중간 합계 |
| `lot` | 지도와 조사 자료를 합친 주차장 한 곳 |
| `point` / `origin` / `index` | 지도 점 / 고정 출발지 / 0부터 시작하는 배열 인덱스 |
| `weightDraft` / `weightSaveError` / `weightPopover` | 팝업에서 편집 중인 가중치 복사본 / 유효성 오류 문구 / 팝업 요소 참조 |
| `weightTotal` | 편집 중인 가중치의 합. 입력이 바뀌면 팝업에 소수점 둘째 자리까지 표시됩니다. |
| `DEFAULT_WEIGHT` / `DEFAULT_WALK_DISTANCE_METERS` | 초기화에 쓰는 기본 가중치 / 기본 허용 도보 거리 800m |
| `walkDistanceMeters` | 팝업에서 입력하는 허용 도보 거리(m). 저장 시 100으로 나눈 값이 `dist_able_walk`에 hm 단위로 들어갑니다. |
| `openWeightSettings()` | 현재 `weight`를 편집용 초안으로 복사하고 저장 오류를 지웁니다. |
| `resetWeightSettings()` | 편집창의 가중치와 도보 거리를 기본값으로 되돌리고 오류를 지웁니다. |
| `saveWeights()` | 가중치 합이 1이고 도보 거리가 0 이상이면 가중치를 갱신하고 m 거리값을 hm로 변환해 저장합니다. 출발지가 선택된 경우 추천 순위도 다시 계산합니다. |

</details>

<details>
<summary>처음 실행할 때 · Vite, Vue, 라우터의 연결</summary>

- **개발 서버**　`npm run dev`는 `package.json`의 `dev` 명령을 실행합니다. `vite.config.js`가 Vue, 좌표 저장 플러그인, 개발 도구를 등록합니다.
- **화면**　`src/main.js`는 `src/assets/main.css`를 읽고 `createApp(App)`으로 `app`을 만듭니다. `app.use(router)`로 라우터를 연결한 뒤 `app.mount('#app')`으로 화면을 띄웁니다. 배경 지도는 `src/assets/Jinju_Parking_v2.png`입니다.
- **Vue 상태**　`ref`는 바뀔 수 있는 값, `computed`는 다른 값에서 계산한 결과입니다. `onMounted`는 화면을 띄운 직후 가로 스크롤을 가운데로 맞춥니다.
- **라우터와 템플릿**　`src/router/index.js`는 `createRouter`로 `router`를 만들고 `/`에 `HomeView`, `/about`에 `AboutView`를 등록합니다. 지도는 `App.vue`가 직접 표시합니다. `HomeView.vue`가 사용하는 `TheWelcome.vue`의 `openReadmeInEditor()`는 README 열기를 요청합니다. `HelloWorld.vue`의 `msg`는 인사말입니다.
- **환경 설정**　`import.meta.env.BASE_URL`은 라우터의 주소 기준값입니다. `import.meta.env.DEV`는 `canSave`가 개발 환경인지 확인할 때 쓰입니다.

</details>

## 이름을 추가할 때

- 변수와 함수는 `camelCase`, 고정 상수는 `UPPER_SNAKE_CASE`로 작성합니다.
- 기존 이름을 임의로 바꾸지 않습니다. 새 공용 이름은 해당 파일의 표에 **이름·역할·단위**를 적고, 함수라면 **입력과 반환값**도 기록합니다.
- `const`는 재대입을 막는 JavaScript 선언입니다. 예를 들어 `const points = ref(...)`로 선언해도 `points.value`는 편집할 수 있습니다.
