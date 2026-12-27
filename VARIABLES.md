# 진주 주차맵 개발 사전

## 프로그램은 어떻게 동작하나요?

1. **지도 열기**　`index.html`이 `src/main.js`를 불러옵니다. Vue가 `App.vue`를 띄우면 지도와 주차장 25곳의 표가 보입니다.
2. **출발지 선택**　초록색 점이나 목록에서 장소를 고르면 `selectedOriginId`에 그 장소의 ID가 들어갑니다.
3. **거리 표시**　`App.vue`가 주차장마다 `getDrivingDistanceKm()`로 거리를 조회합니다. `distanceLabel()`이 결과를 km 단위로 표와 카드에 표시합니다.

> **내동캠퍼스 → P18 예시**  
> 거리표에서 `distances["gnu-naedong"]["P18"]`을 읽으면 `53`입니다.  
> 차량 거리는 **53 × 100m = 5.3km**입니다. 주차 후 진주성까지의 거리는 별도 항목인 `castleDistanceUnits`에서 읽습니다.

현재 추천 순위·점수·만차 위험은 예시값입니다. 출발지를 바꾸면 차량 거리가 갱신됩니다.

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
| `selectedOriginId` | 사용자가 고른 출발지 ID |
| `parkingId` | 거리를 조회할 주차장 번호. 예를 들면 `P18` |
| `getDrivingDistanceKm(originId, parkingId)` | 두 ID로 차량 거리를 조회해 숫자(km)를 반환. 거리값이 없으면 `null` |
| `distanceLabel(parkingId)` | 현재 출발지에서의 거리를 `5.3 km`처럼 표시. 선택 전에는 `—` |
| `castleKm` | **주차장 → 진주성** 거리. 소수점 한 자리로 표시할 문자열 |

<details>
<summary>거리 계산의 지역 변수와 고정값</summary>

- `distanceTable`은 `simulationData.drivingDistances`, `units`는 거리표에서 꺼낸 원값입니다.
- 차량 거리는 `units × metersPerUnit ÷ 1000`으로 계산합니다. `metersPerUnit`의 현재 값은 `100`입니다.
- `distanceLabel()`의 `km`은 조회 결과입니다. `toFixed(1)`의 `1`은 표시할 소수 자릿수입니다.
- 진주성까지의 거리는 `parkingSurvey.metersPerUnit`으로 별도 환산합니다.

</details>

### 좌표 편집과 저장

| 사용자 행동 | 호출되는 함수와 결과 |
|---|---|
| **위치 편집** 누르기 | `startEdit()`이 편집할 출발지 ID를 `editOriginId`에 넣습니다. |
| 지도에서 새 위치 누르기 | `editPoint(event)`가 `points`의 좌표를 바꿉니다. `pointStyle(point)`가 새 좌표를 화면 위치로 환산합니다. |
| **편집 취소** 누르기 | `cancelEdit()`가 마지막 저장본인 `savedPoints`를 복원합니다. |
| **저장 후 고정** 누르기 | `savePoints()`가 점 목록을 로컬 개발 서버에 보냅니다. 검사를 통과하면 JSON의 `origins`가 갱신됩니다. |
| **좌표 파일 받기** 누르기 | `downloadPoints()`가 편집한 좌표를 담은 전체 JSON을 내려줍니다. |

고정 출발지를 옮겨도 ID는 유지됩니다. 같은 출발지의 차량 거리 25개를 계속 조회할 수 있습니다.

<details>
<summary>App.vue · 화면 상태와 편집 함수의 지역 변수</summary>

| 이름 | 뜻 |
|---|---|
| `points` / `savedPoints` | 현재 지도에 표시하는 점 / 마지막으로 저장한 점 |
| `origins` / `hasExtraPoints` | ID가 있는 출발지 목록 / ID 없는 추가 점이 있는지 여부 |
| `editing` / `saving` | 편집 중인지 / 저장 요청 중인지 |
| `canSave` / `saveError` | 로컬 개발 서버에 직접 저장할 수 있는지 / 저장 오류 문구 |
| `mapScroll` / `area` | 스크롤 영역을 가리키는 Vue 참조 / 그 참조로 얻은 HTML 요소 |
| `rect` | 화면에서 클릭한 지도 영역의 위치와 크기 |
| `ratioX` / `ratioY` | 지도 너비와 높이에 대한 클릭 위치의 비율 |
| `coordinates` | `editPoint()`가 원본 이미지 좌표로 환산한 점 하나 |
| `response` | `savePoints()`가 받은 HTTP 응답 |
| `data` / `file` / `link` | 다운로드할 전체 자료 / 파일 내용(Blob) / 다운로드 링크 |

`startEdit()`는 현재 출발지가 없으면 첫 출발지를 고릅니다. 편집 대상 ID를 비우고 지도를 누르면 일반 점이 추가됩니다. `pointStyle()`의 반환값은 CSS의 `left`와 `top` 백분율입니다.

</details>

<details>
<summary>vite-map-points.js · 저장 요청을 처리하는 순서</summary>

1. `mapPointsPlugin()`이 Vite 플러그인을 반환합니다. `configureServer(server)`가 개발 서버에 좌표 저장 기능을 등록합니다.
2. 화면이 `POST /__map-points`로 점 목록을 보냅니다. 서버는 로컬 요청인지 확인하고 최신 JSON을 읽습니다.
3. `prepareCoordinates(points, data)`가 고정 ID의 중복·누락을 검사합니다. `isMapPoint(point, bounds)`는 각 좌표가 유한한 숫자이고 지도 안에 있는지 확인합니다. 이전 형식의 고정점은 `excelColumnName`으로 찾습니다.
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

### 저장 자료와 화면 변수

<details>
<summary>simulation-data.json · 지도, 출발지, 거리표, 조사 자료</summary>

| 구역 | 주요 항목 |
|---|---|
| `mapData.map` | 원본 지도 크기 `width`, `height`와 표시 범위 `bounds`. `left`, `top`은 표시 범위의 시작 좌표입니다. 단위는 픽셀입니다. |
| `mapData.map.castle` / `mapData.locations` | 진주성과 주차장의 이름 `name`, 좌표 `x`, `y`. 주차장 위치는 P1~P25 번호로 찾습니다. |
| `origins` | 고정 출발지의 `id`, `name`, 엑셀 열 이름 `excelColumnName`, 좌표 `x`, `y`. 일반 점은 ID 없이 저장할 수 있습니다. |
| `drivingDistances.distances` | 출발지 ID와 주차장 번호로 찾는 차량 거리표. 단위 설정은 `drivingDistances.metersPerUnit`입니다. |
| `parkingSurvey.parkingLots` | 주차장 번호 `id`, 진주성까지의 거리 원값 `castleDistanceUnits`, 셔틀 운행 여부 `hasShuttle`, 노선 번호 `route`, 유료 여부 `isPaid`, 최대 주차 대수 `capacity`. 미운행 노선 번호는 `null`입니다. |
| `parkingSurvey.shuttleRoutes` | 노선 번호별 주차장 목록. 순서는 조사 자료에 적힌 순서입니다. |
| `sampleRecommendations` | 예시 카드의 주차장 `id`, 점수 `score`, 거리 `distanceKm`, 위험도 문구 `risk`. 카드의 차량 거리 칸에는 실제로 조회한 거리를 표시합니다. |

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
| `parkingLots` / `totalCapacity` | 주차장 번호로 지도·조사 자료를 합친 배열 / 수용 대수 합계 |
| `fee` / `shuttle` | 요금 표시 문구 / 셔틀 표시 문구 |
| `recommendations` | `sampleRecommendations`의 각 예시에 주차장 객체 `lot`을 연결한 카드 목록 |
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
