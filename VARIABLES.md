# 진주 주차맵 개발 사전

## 프로그램은 어떻게 동작하나요?

1. **지도 열기**　`index.html`이 `src/main.js`를 불러옵니다. Vue가 `App.vue`를 띄우면 지도와 주차장 25곳의 표가 보입니다.
2. **출발지 선택**　편집 중이 아닐 때, ID가 있는 초록색 점이나 출발지 목록에서 장소를 고르면 `selectedOriginId`에 해당 ID가 들어갑니다. ID 없이 추가한 점은 선택할 수 없습니다.
3. **거리 표시**　`App.vue`가 주차장마다 `getDrivingDistanceKm()`로 거리를 조회합니다. `distanceLabel()`이 결과를 km 단위로 표와 카드에 표시합니다.

### 내동캠퍼스에서 P18까지 거리 조회하기

| 구간 | JSON에서 읽는 값 | 환산 결과 | 화면에 표시하는 값 |
|---|---|---|---|
| 내동캠퍼스 → P18 | `drivingDistances.distances["gnu-naedong"]["P18"]`은 `53` | `53 × 100 ÷ 1000 = 5.3` km | `distanceLabel("P18")`이 `"5.3 km"` 반환 |
| P18 → 진주성 | `parkingSurvey.parkingLots` 중 `id`가 `"P18"`인 행의 `castleDistanceUnits`는 `8` | `8 × 100 ÷ 1000 = 0.8` km | `lot.castleKm`은 `"0.8"`이고 화면에서 `km`를 붙임 |

출발지를 진주 교육대학교(`jinju-education-university`)로 바꾸면 첫 구간은 `0.4 km`로 바뀌고 두 번째 구간은 `0.8 km`로 유지됩니다.

> **P18은 거리 조회 예시입니다.** [원본 지도](src/assets/Jinju_Parking_v2.png)의 주차장 목록에는 P18에 ‘관광버스’ 표기가 있습니다. 현재 JSON에는 일반 승용차 이용 가능 여부가 없어 거리 조회 결과만으로 이용 가능 여부를 판단할 수 없습니다.

### 추천 결과를 읽을 때

**현재 추천 순위·점수·만차 위험 문구는 예시입니다.** 출발지를 바꾸면 표와 카드의 차량 거리만 다시 조회합니다. `App.vue`는 점수를 계산하거나 순위를 다시 정렬하지 않습니다.

> **만차 처리 기준**　`App.vue`의 **추천 기준**은 남은 자리가 0대일 때 위험도를 100%로 설명합니다. [프로젝트 지침](agents.md)은 남은 자리 `S`가 0이면 위험도 계산 전에 추천 대상에서 제외하도록 정합니다. 현재 카드에는 이 계산과 제외 처리가 구현되어 있지 않습니다.

## 어떤 파일을 보면 되나요?

| 찾는 내용 | 파일 |
|---|---|
| 출발지 좌표, 거리표, 주차장 조사 자료 | [simulation-data.json](src/data/simulation-data.json) |
| 차량 거리 조회와 km 환산 | [driving-distance.js](src/data/driving-distance.js) |
| 지도 클릭, 표·카드 표시, 위치 편집 | [App.vue](src/App.vue) |
| 편집한 좌표를 파일에 저장하는 과정 | [vite-map-points.js](vite-map-points.js) |

## 변수와 함수 빠르게 찾기

### 거리 조회

| 이름 | 역할 |
|---|---|
| `selectedOriginId` | `App.vue`에서 선택한 출발지 ID를 저장하는 `ref`. 초기값은 빈 문자열 `''`이며 스크립트에서는 `selectedOriginId.value`로 읽습니다. |
| `originId` | 거리 함수의 첫 번째 인수. 출발지의 `id` 문자열입니다. 화면에 나오는 `name`이나 엑셀 열 이름 `excelColumnName`으로 조회하지 않습니다. |
| `parkingId` | 두 번째 인수. 주차장 번호 문자열입니다. `"P18"`과 숫자 `18`은 서로 다른 키입니다. |
| `getDrivingDistanceKm(originId, parkingId)` | 원값 `units`가 유한한 숫자이면 km 단위 숫자를 반환. 출발지 미선택, 키 누락, 문자열 `"53"` 등은 `null` |
| `distanceLabel(parkingId)` | 조회 결과가 `null`이면 `"—"`, 숫자이면 소수 한 자리와 단위를 붙인 문자열을 반환. 0은 `"0.0 km"` |
| `castleKm` | **주차장 → 진주성** 거리. 소수점 한 자리로 표시할 문자열 |

<details>
<summary>거리 계산의 지역 변수와 고정값</summary>

- `distanceTable`은 `simulationData.drivingDistances`, `units`는 거리표에서 꺼낸 원값입니다.
- **차량 거리**는 `units * distanceTable.metersPerUnit / 1000`으로 계산합니다. `distanceLabel`의 지역 변수 `km`은 이 계산 결과 또는 `null`입니다.
- **진주성 거리**는 `(row.castleDistanceUnits * excel.metersPerUnit / 1000).toFixed(1)`로 표시합니다. `excel`은 `parkingSurvey`의 별칭입니다.
- 두 `metersPerUnit`은 각각 원값 1단위가 몇 m인지 정합니다. 현재 둘 다 `100`이므로 1단위는 1 hm입니다. 한쪽 설정을 바꿔도 다른 쪽에는 적용되지 않습니다.
- `toFixed(1)`은 소수 한 자리로 표시할 **문자열**을 반환합니다. 거리 비교나 위험도 계산에는 단위를 붙이기 전의 **숫자**를 사용합니다.

</details>

### 좌표 편집과 저장

| 사용자 행동 | 호출되는 함수와 결과 |
|---|---|
| **위치 편집** 누르기 | `startEdit()`이 선택한 출발지 ID, 첫 고정 출발지 ID, 빈 문자열 순으로 `editOriginId`를 정하고 `editing`을 `true`로 바꿉니다. |
| 지도에서 새 위치 누르기 | `editPoint(event)`는 편집 중이고 저장 중이 아닐 때만 동작합니다. 고정 출발지를 고르면 그 점의 좌표를 교체하고, **추가 점 찍기**를 고르면 새 점을 배열 끝에 넣습니다. |
| **편집 취소** 누르기 | `cancelEdit()`가 `savedPoints`의 배열을 복사해 `points`를 되돌리고 편집을 끝냅니다. `saveError`도 비웁니다. |
| **저장 후 고정** 누르기 | `savePoints()`가 `points.value` 전체를 개발 서버로 보냅니다. 응답이 `204`일 때만 `savedPoints`를 갱신합니다. 실패하면 편집한 점을 유지하고 오류를 표시합니다. |
| **좌표 파일 받기** 누르기 | `downloadPoints()`가 현재 점 배열을 `origins`에 넣은 전체 `simulation-data.json`을 내려줍니다. 프로젝트 파일과 `savedPoints`는 바뀌지 않습니다. |

**버튼 표시 조건**

- `canSave`는 Vite 개발 환경이고 접속 호스트가 `localhost`, `127.0.0.1`, `[::1]` 중 하나일 때만 참입니다. 이때 일반 화면에는 **위치 편집**이 보입니다. 편집 화면의 저장 버튼은 보통 **저장 후 고정**이며, 저장 요청 중에는 **저장 중…**, 저장된 점을 모두 지운 경우에는 **삭제 내용 저장**으로 표시됩니다. 고정 출발지는 삭제할 수 없습니다.
- **좌표 파일 받기**는 `editing`이 참이고 `canSave`가 거짓일 때만 보입니다. 점이 없으면 버튼이 비활성화됩니다. 현재처럼 시작할 때 이미 점이 있는 배포 화면은 `editing`이 거짓이고 **위치 편집** 버튼도 없어 다운로드 화면으로 들어갈 수 없습니다.
- 고정 출발지를 옮기면 `x`, `y`만 바뀝니다. ID가 그대로이므로 같은 거리표를 조회합니다. 지도 좌표를 이용해 차량 거리를 다시 계산하지 않습니다.

<details>
<summary>App.vue · 화면 상태와 편집 함수의 지역 변수</summary>

| 이름 | 뜻 |
|---|---|
| `points` / `savedPoints` | 현재 지도에 표시하는 점 / 마지막으로 저장한 점 |
| `origins` / `hasExtraPoints` | ID가 있는 출발지 목록 / ID 없는 추가 점이 있는지 여부 |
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
3. `prepareCoordinates(points, data)`가 고정 ID의 중복·누락을 검사합니다. `isMapPoint(point, bounds)`는 각 좌표가 유한한 숫자이고 지도 안에 있는지 확인합니다. 요청에 `id`가 없을 때만 `excelColumnName`으로 기존 고정점을 찾습니다. 일치하면 기존 ID와 이름을 보존하고, 일치하지 않으면 추가 점으로 저장합니다. 등록되지 않은 ID를 명시하면 요청 전체를 거절합니다.
4. 검사 결과가 `null`이면 저장을 중단합니다. 통과하면 새 점 배열로 `origins`를 갱신하고 임시 파일을 원본과 교체합니다. 성공 응답 `204`를 받은 화면은 `savedPoints`를 갱신합니다. 실패하면 편집 상태와 오류 문구가 남습니다.

| 이름 | 뜻 |
|---|---|
| `req` / `res` / `next` | 요청 / 응답 / 다음 처리기를 호출하는 함수 |
| `local` / `host` | 로컬 접속 여부 / 요청의 호스트 |
| `body` / `chunk` | 누적한 요청 본문 / 이번에 읽은 조각. 본문 길이 한도는 `1024 * 1024` |
| `points` / `data` | 요청으로 받은 점 배열 / 디스크에서 읽은 최신 JSON |
| `origins` / `foundIds` | 기존 고정점 목록 / 검사한 ID 집합 |
| `point` / `entry` / `origin` | 요청의 점 / 비교 중인 기존 점 / 일치한 고정점 |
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
| `congestion` | 필드 없음 | 계획상 0~100의 혼잡도입니다. 카드의 `risk`는 예시 문구이므로 혼잡도 값으로 사용할 수 없습니다. |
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
| `mapData.map` | 원본 지도 크기 `width`, `height`와 표시 범위 `bounds`. `left`, `top`은 표시 범위의 시작 좌표입니다. 단위는 픽셀입니다. |
| `mapData.map.castle` / `mapData.locations` | 진주성과 주차장의 이름 `name`, 좌표 `x`, `y`. 주차장은 `locations[row.id]`로 찾습니다. 현재 지도에서는 진주성과 주차장 표시가 PNG에 포함되어 있고, `App.vue`가 별도로 그리는 점은 `points` 배열의 점입니다. |
| `origins` | 고정 출발지의 `id`, `name`, 엑셀 열 이름 `excelColumnName`, 좌표 `x`, `y`. 일반 점은 ID 없이 저장할 수 있습니다. |
| `drivingDistances.distances` | 출발지 ID와 주차장 번호로 찾는 차량 거리표. 단위 설정은 `drivingDistances.metersPerUnit`입니다. |
| `parkingSurvey.parkingLots` | 주차장 번호 `id`, 진주성까지의 거리 원값 `castleDistanceUnits`, 셔틀 운행 여부 `hasShuttle`, 노선 번호 `route`, 유료 여부 `isPaid`, 최대 주차 대수 `capacity`. 미운행 노선 번호는 `null`입니다. |
| `parkingSurvey.shuttleRoutes` | 노선 번호별 주차장 목록. 조사 자료에 적힌 순서만 기록되어 있어 운행 방향이나 탑승 후 경유 정류장 수를 확정할 수 없습니다. |
| `sampleRecommendations` | 예시 카드의 주차장 `id`, 점수 `score`, 거리 `distanceKm`, 위험도 문구 `risk`. 카드는 `distanceKm`을 표시하지 않고 `distanceLabel(lot.id)`를 호출합니다. 예를 들어 P8의 예시값은 `3.2`이지만 내동캠퍼스를 선택하면 `5.4 km`로 표시됩니다. |

`source`와 `fields`에는 출처와 필드 설명이 있습니다. `image`는 지도 이미지, `workbook`은 조사 엑셀, `note`와 `sheetNoteB27`은 메모입니다. `_map`, `_origins`, `_driving`, `_survey`, `_samples`는 구역 제목입니다.

</details>

<details>
<summary>App.vue · JSON을 표와 카드로 바꿀 때 쓰는 이름</summary>

| 이름 | 뜻 |
|---|---|
| `simulationData` | 통합 JSON 전체 |
| `mapData` / `map` | 지도 자료 구역 / 지도 크기와 범위 설정 |
| `locations` / `bounds` | 주차장 위치표 / 지도를 잘라 표시할 범위 |
| `initialPoints` / `excel` | JSON의 `origins` / `parkingSurvey`를 화면에서 부르는 이름 |
| `parkingLots` / `totalCapacity` | 주차장 번호로 지도·조사 자료를 합친 배열 / 25곳의 최대 수용 대수 합계 9,998대. 남은 자리 수는 별도 계산이 필요합니다. |
| `fee` / `shuttle` | 요금 표시 문구 / 셔틀 표시 문구 |
| `recommendations` | `sampleRecommendations`의 각 예시에 같은 ID의 `lot`을 연결하고 일치하는 주차장이 없는 항목은 제외한 배열. 예시 순서를 유지하며 `recommendations.length`가 카드 수입니다. |
| `row` / `sum` | 조사 자료 한 행 / 수용 대수를 더하는 중간 합계 |
| `lot` / `sample` | 주차장 한 곳 / 예시 한 건 |
| `point` / `origin` / `index` | 지도 점 / 고정 출발지 / 반복 순서. 화면 순위는 `index + 1` |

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

- 변수와 함수는 `camelCase`, 새 고정 상수는 `UPPER_SNAKE_CASE`로 작성합니다. 현재 앱에 이 형식으로 선언한 공용 상수는 없습니다.
- 기존 이름을 임의로 바꾸지 않습니다. 새 공용 이름은 해당 파일의 표에 **이름·역할·단위**를 적고, 함수라면 **입력과 반환값**도 기록합니다.
- `const`는 재대입을 막는 JavaScript 선언입니다. 예를 들어 `const points = ref(...)`로 선언해도 `points.value`는 편집할 수 있습니다.
