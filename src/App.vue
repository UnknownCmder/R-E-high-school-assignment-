<script setup>
import { computed, onMounted, ref } from 'vue'
import { getDrivingDistanceKm } from './data/driving-distance.js'
import simulationData from './data/simulation-data.json'

const { mapData, origins: initialPoints, parkingSurvey: excel, sampleRecommendations } = simulationData
const { map, locations } = mapData

// ===== 엑셀 자료 연결 시작 =====
// 엑셀의 주차장 번호(id)를 기준으로 지도에서 읽은 이름과 좌표를 연결합니다.
// 표와 추천 카드가 같은 값을 표시하도록 단위 변환과 표시 문구를 여기서 한 번만 만듭니다.
const parkingLots = excel.parkingLots.map((row) => ({
  ...locations[row.id],
  ...row,
  fee: row.isPaid ? '유료' : '무료',
  shuttle: row.hasShuttle ? `${row.route}번` : '미운행',
  // 엑셀 B열 값에 단위당 미터 수를 곱한 뒤 km로 바꿉니다.
  castleKm: (row.castleDistanceUnits * excel.metersPerUnit / 1000).toFixed(1),
}))

// 주차장 수와 총 수용 대수는 엑셀 자료가 바뀔 때 함께 갱신됩니다.
const totalCapacity = parkingLots.reduce((sum, lot) => sum + lot.capacity, 0)

// 추천 계산 전까지는 예시 순서를 유지하고, 요금과 셔틀 등은 실제 주차장 자료에서 읽습니다.
const recommendations = sampleRecommendations
  .map((sample) => ({
    ...sample,
    lot: parkingLots.find((lot) => lot.id === sample.id),
  }))
  .filter((sample) => sample.lot)
// ===== 엑셀 자료 연결 끝 =====

// ===== 점 찍기 시작 (JavaScript) =====

// bounds는 원본 이미지에서 제목과 목록을 제외한 지도 영역입니다.
// 왼쪽 위 좌표는 (0, 150)이고, 지도 자체의 크기는 2396 × 1644 픽셀입니다.
const { bounds } = map

// ===== 점 위치 저장과 고정 시작 =====
// 프로젝트를 열 때 JSON 파일에서 점을 읽습니다. 다른 컴퓨터에서도 같은 파일을 사용합니다.
// 저장된 배열과 편집용 배열을 분리해 '편집 취소'로 저장 당시의 상태를 복구할 수 있습니다.
const savedPoints = ref(initialPoints)
const points = ref([...initialPoints])
const editing = ref(initialPoints.length === 0)
const saving = ref(false)
const saveError = ref('')
const selectedOriginId = ref('')
const editOriginId = ref('')
const origins = computed(() => points.value.filter(point => point.id))
const hasExtraPoints = computed(() => points.value.some(point => !point.id))

function distanceLabel(parkingId) {
  const km = getDrivingDistanceKm(selectedOriginId.value, parkingId)
  return km === null ? '—' : `${km.toFixed(1)} km`
}

function startEdit() {
  editOriginId.value = selectedOriginId.value || origins.value[0]?.id || ''
  editing.value = true
}

// 프로젝트 파일에 직접 쓰는 기능은 이 컴퓨터에서 실행한 Vite 개발 서버에서만 제공합니다.
const canSave = import.meta.env.DEV && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)

async function savePoints() {
  // 저장이 끝날 때까지 추가 클릭과 중복 저장을 막습니다.
  if (!canSave || !editing.value || saving.value) return
  saving.value = true
  saveError.value = ''

  try {
    // vite-map-points.js가 이 요청을 받아 프로젝트 폴더에 좌표를 기록합니다.
    const response = await fetch('/__map-points', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(points.value),
    })
    if (response.status !== 204) throw new Error('좌표 저장 실패')

    // 파일 기록에 성공한 뒤에만 고정합니다. 점을 모두 지워 저장하면 처음 상태로 돌아갑니다.
    savedPoints.value = [...points.value]
    editing.value = points.value.length === 0
  } catch {
    // 저장에 실패해도 화면의 점은 남겨 두어 다시 시도할 수 있습니다.
    saveError.value = '저장하지 못했습니다. 개발 서버와 파일 쓰기 권한을 확인하고 다시 시도해 주세요.'
  } finally {
    saving.value = false
  }
}

function cancelEdit() {
  points.value = [...savedPoints.value]
  editing.value = false
  saveError.value = ''
}

// 개발 서버가 없는 미리보기에서도 좌표를 JSON 파일로 내려받아 프로젝트에 옮길 수 있습니다.
function downloadPoints() {
  const data = { ...simulationData, origins: points.value }
  const file = new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = 'simulation-data.json'
  link.click()
  URL.revokeObjectURL(link.href)
}
// ===== 점 위치 저장과 고정 끝 =====

// 작은 화면에서는 처음에 지도의 가운데를 보여 주고, 양쪽 끝까지 스크롤할 수 있게 합니다.
const mapScroll = ref(null)
onMounted(() => {
  const area = mapScroll.value
  area.scrollLeft = (area.scrollWidth - area.clientWidth) / 2
})

function editPoint(event) {
  // 저장한 점을 보는 동안에는 지도를 눌러도 새 점이 생기지 않습니다.
  if (!editing.value || saving.value) return

  // 클릭한 지도 전체의 위치와 크기를 구합니다. 가로로 스크롤한 거리도 이미 반영됩니다.
  const rect = event.currentTarget.getBoundingClientRect()

  // 예를 들어 왼쪽 끝에서 너비의 25% 지점을 클릭하면 ratioX는 0.25가 됩니다.
  const ratioX = (event.clientX - rect.left) / rect.width
  const ratioY = (event.clientY - rect.top) / rect.height

  // 주차장과 같은 원본 이미지 좌표로 저장합니다.
  const coordinates = {
    x: bounds.left + ratioX * bounds.width,
    y: bounds.top + ratioY * bounds.height,
  }
  // 좌표만 교체해 출발지의 ID를 보존하고, 편집 취소용 원본도 유지합니다.
  if (editOriginId.value) {
    points.value = points.value.map(point =>
      point.id === editOriginId.value ? { ...point, ...coordinates } : point)
  } else {
    points.value.push(coordinates)
  }
}

// 원본 좌표를 지도 영역 안의 백분율로 바꿉니다.
// 창 너비가 변해도 점이 같은 지형 위에 남도록 픽셀 대신 %로 배치합니다.
function pointStyle(point) {
  return {
    left: `${((point.x - bounds.left) / bounds.width) * 100}%`,
    top: `${((point.y - bounds.top) / bounds.height) * 100}%`,
  }
}
// ===== 점 찍기 끝 (JavaScript) =====
</script>

<template>
  <header id="map" class="site-header">
    <div class="container header-inner">
      <a class="brand" href="#map">
        <!-- 바로 옆에 서비스 이름이 있어 장식용 아이콘은 alt를 비워 둡니다. -->
        <img src="/parking.svg" width="32" height="36" alt="" />
        진주 주차맵
      </a>
      <nav aria-label="주요 메뉴">
        <!-- href와 같은 id가 있는 영역으로 브라우저가 직접 이동합니다. -->
        <a href="#map">추천 지도</a>
        <a href="#parking-list">전체 주차장</a>
        <button type="button" popovertarget="criteria">
          <svg class="icon" aria-hidden="true" viewBox="0 0 24 24">
            <path d="M4 7h4m4 0h8M4 17h8m4 0h4" />
            <circle cx="10" cy="7" r="2.5" /><circle cx="14" cy="17" r="2.5" />
          </svg>
          추천 기준
        </button>
      </nav>
    </div>
  </header>

  <main>
    <!-- 배경의 진주성 그림은 장식입니다. 아래 실제 지도 이미지와 분리했습니다. -->
    <section class="hero" aria-labelledby="title">
      <div class="container">
        <p class="festival">2026 진주남강유등축제</p>
        <h1 id="title">주차장 추천 지도</h1>
        <p v-if="!editing" class="intro">초록색 출발지를 선택하면 각 주차장까지의 차량 거리가 표시됩니다.</p>
        <p v-else class="intro">지도 아래에서 편집할 지점을 고른 뒤 새 위치를 누르세요.</p>
      </div>
    </section>

    <div class="container content">
      <div class="dashboard">
        <!-- 지도에 표시된 번호는 엑셀에 기록된 주차장 번호와 같습니다. -->
        <section class="map-panel" aria-labelledby="map-title">
          <div class="section-head">
            <h2 id="map-title">
              <svg class="icon" aria-hidden="true" viewBox="0 0 24 24">
                <path d="m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3ZM8 3v15m8-12v15" />
              </svg>
              주차장 위치
            </h2>
            <!-- 범례의 동그라미는 CSS로 그리며, 글자로도 각 색의 의미를 표시합니다. -->
            <ul class="legend" aria-label="지도 범례">
              <li class="origin">출발지 후보</li>
              <li class="lot">주차장</li>
              <li class="castle">진주성</li>
            </ul>
          </div>

          <!-- ===== 점 찍기 시작 (HTML) ===== -->
          <!-- 클릭은 지도 안에서만 처리합니다. 아래 버튼을 눌러도 점이 추가되지 않습니다. -->
          <div ref="mapScroll" class="map-scroll">
            <div class="map-window" :class="{ editable: editing && !saving }" @click="editPoint">
              <img
                class="map-image" src="./assets/Jinju_Parking_v2.png"
                alt="진주성 주변 주차장 위치도. 번호별 이름은 전체 주차장 표에 있습니다."
              />
              <!-- 배열에 저장된 좌표마다 점을 하나씩 그립니다. -->
              <template v-for="(point, index) in points" :key="point.id || index">
                <button v-if="point.id && !editing" type="button" class="map-point"
                  :style="pointStyle(point)" :title="point.name" :aria-label="point.name"
                  :aria-pressed="selectedOriginId === point.id" @click.stop="selectedOriginId = point.id"
                ></button>
                <span v-else
                  class="map-point"
                  :style="pointStyle(point)"
                  :title="point.name"
                  role="img"
                  :aria-label="point.name || `출발지 후보 ${index + 1}번`"
                ></span>
              </template>
            </div>
          </div>

          <!-- 점 위치 저장과 고정 시작. 고정 상태에서는 편집 버튼만 보여 줍니다. -->
          <div class="point-tools">
            <label v-if="!editing">출발지
              <select v-model="selectedOriginId">
                <option value="">출발지 선택</option>
                <option v-for="origin in origins" :key="origin.id" :value="origin.id">{{ origin.name }}</option>
              </select>
            </label>
            <template v-if="editing">
              <label>편집할 지점
                <select v-model="editOriginId" :disabled="saving">
                  <option v-for="origin in origins" :key="origin.id" :value="origin.id">{{ origin.name }}</option>
                  <option value="">추가 점 찍기</option>
                </select>
              </label>
              <button type="button" :disabled="saving || points.at(-1)?.id || !hasExtraPoints" @click="points.pop()">
                <svg class="icon" aria-hidden="true" viewBox="0 0 24 24">
                  <path d="M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12" />
                </svg>
                마지막 추가 점 취소
              </button>
              <button type="button" :disabled="saving || !hasExtraPoints" @click="points = origins">
                추가 점 지우기
              </button>
              <button v-if="savedPoints.length" type="button" :disabled="saving" @click="cancelEdit">
                편집 취소
              </button>
              <button
                v-if="canSave" type="button" class="save-points"
                :disabled="saving || (!points.length && !savedPoints.length)" @click="savePoints"
              >
                {{ saving ? '저장 중…' : !points.length && savedPoints.length ? '삭제 내용 저장' : '저장 후 고정' }}
              </button>
              <button
                v-else type="button" class="save-points" :disabled="!points.length" @click="downloadPoints"
              >
                좌표 파일 받기
              </button>
            </template>
            <button v-else-if="canSave" type="button" @click="startEdit">위치 편집</button>
          </div>
          <p v-if="saveError" class="point-error" role="alert">{{ saveError }}</p>
          <!-- 점 위치 저장과 고정 끝 -->
          <!-- ===== 점 찍기 끝 (HTML) ===== -->
        </section>

        <!-- 점수 계산을 연결하기 전에는 예시 추천 순서로 주차장 정보를 보여 줍니다. -->
        <section class="results" aria-labelledby="results-title">
          <div class="section-head">
            <h2 id="results-title">
              <svg class="icon" aria-hidden="true" viewBox="0 0 24 24">
                <path d="M9 4c1 6 2 8 8 9-6 1-7 3-8 9-1-6-2-8-8-9 6-1 7-3 8-9ZM18 2v6m-3-3h6m-2 12v4m-2-2h4" />
              </svg>
              추천 주차장 <span class="top-three">TOP {{ recommendations.length }}</span>
            </h2>
            <span class="sample">예시 화면</span>
          </div>
          <!-- ol은 순위를, dl 안의 dt와 dd는 항목 이름과 해당 값을 나타냅니다. -->
          <ol class="ranking">
            <li v-for="({ lot, score, risk }, index) in recommendations" :key="lot.id">
              <div class="card-title">
                <span class="rank">{{ index + 1 }}</span>
                <h3>{{ lot.name }} <span class="code">{{ lot.id }}</span></h3>
                <strong class="score" :aria-label="`추천 점수 ${score}점`">{{ score }}<small>점</small></strong>
              </div>
              <div class="features">
                <span :class="{ free: !lot.isPaid }">{{ lot.fee }}</span>
                <span>셔틀 {{ lot.shuttle }}</span>
                <span>총 {{ lot.capacity.toLocaleString('ko-KR') }}대</span>
              </div>
              <dl class="stats">
                <div><dt>출발지에서 차량으로</dt><dd>{{ distanceLabel(lot.id) }}</dd></div>
                <div><dt>진주성까지</dt><dd>{{ lot.castleKm }} km</dd></div>
                <div><dt>만차 위험</dt><dd :class="risk === '낮음' ? 'low' : 'medium'">{{ risk }}</dd></div>
              </dl>
            </li>
          </ol>
        </section>
      </div>

      <!-- 아직 실시간 주차 정보와 연결되지 않았다는 점을 결과 바로 아래에 안내합니다. -->
      <p class="notice">
        <svg class="icon" aria-hidden="true" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-9v.5" />
        </svg>
        <span>
          <template v-if="editing && canSave">‘저장 후 고정’을 누르면 다음 실행에서도 같은 위치에 점이 표시됩니다.</template>
          <template v-else-if="editing">내려받은 자료를 src/data/simulation-data.json에 저장하고 다시 빌드하세요.</template>
          <template v-else-if="canSave">‘위치 편집’을 누르면 저장된 점을 수정할 수 있습니다.</template>
          추천 순위와 점수, 만차 위험은 예시입니다.
        </span>
      </p>

      <section id="parking-list" aria-labelledby="list-title">
        <div class="section-head">
          <h2 id="list-title">
            <svg class="icon" aria-hidden="true" viewBox="0 0 24 24">
              <path d="M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5" />
            </svg>
            전체 주차장 <span class="count">{{ parkingLots.length }}곳</span>
          </h2>
          <span class="total">총 {{ totalCapacity.toLocaleString('ko-KR') }}대 수용</span>
        </div>
        <!-- 작은 화면에서는 표 안에서만 가로로 스크롤됩니다. 첫 번째 열은 고정됩니다. -->
        <div class="table-scroll" tabindex="0" role="region" aria-label="주차장 전체 자료">
          <table>
            <caption>진주성까지의 거리는 엑셀 B열의 값에 {{ excel.metersPerUnit }}m를 곱해 km로 표시했습니다.</caption>
            <thead>
              <tr>
                <th scope="col">번호</th><th scope="col">주차장명</th>
                <th scope="col">요금</th><th scope="col">출발지에서 차량으로</th><th scope="col">진주성까지</th>
                <th scope="col">셔틀버스</th><th scope="col">주차 대수</th>
              </tr>
            </thead>
            <!-- 엑셀 자료 한 행마다 표의 한 줄을 만듭니다. Vue가 각 줄을 구별할 수 있도록 주차장 번호를 키로 씁니다. -->
            <tbody>
              <tr v-for="lot in parkingLots" :key="lot.id">
                <th scope="row">{{ lot.id }}</th>
                <td>{{ lot.name }}</td>
                <td>{{ lot.fee }}</td>
                <td>{{ distanceLabel(lot.id) }}</td>
                <td>{{ lot.castleKm }} km</td>
                <td>{{ lot.shuttle }}</td>
                <td>{{ lot.capacity.toLocaleString('ko-KR') }}대</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </main>

  <!--
    popover와 popovertarget은 브라우저 기본 기능입니다. id를 연결하면 별도 스크립트 없이
    버튼으로 열고 닫을 수 있으며 바깥쪽을 누르거나 Esc 키를 눌러도 닫힙니다.
  -->
  <!-- 가중치가 정해지기 전이므로 각 항목에서 유리한 조건과 만차 위험 산식만 설명합니다. -->
  <section id="criteria" popover aria-labelledby="criteria-title">
    <div class="section-head">
      <h2 id="criteria-title">주차장 추천 기준</h2>
      <button type="button" class="close" popovertarget="criteria" aria-label="추천 기준 닫기">×</button>
    </div>
    <dl class="factors">
      <div><dt>주차 요금</dt><dd>무료</dd></div>
      <div><dt>현재 위치에서 주차장까지</dt><dd>가까울수록 유리</dd></div>
      <div><dt>주차장에서 진주성까지</dt><dd>가까울수록 유리</dd></div>
      <div><dt>예상 혼잡도</dt><dd>낮을수록 유리</dd></div>
      <div><dt>셔틀버스</dt><dd>운행</dd></div>
      <div><dt>탑승 후 경유하는 주차장</dt><dd>적을수록 유리</dd></div>
      <div><dt>전체 주차 가능 대수</dt><dd>많을수록 유리</dd></div>
      <div><dt>도착 시 만차 위험</dt><dd>낮을수록 유리</dd></div>
    </dl>
    <div class="formula">
      <h3>만차 위험도 계산 예시</h3>
      <strong>R = min(1, D × k ÷ S)</strong>
      <p>D는 현재 위치부터 주차장까지의 거리(km), k는 1km 이동 중 줄어드는 예상 자리 수, S는 혼잡도를 반영한 남은 자리 수입니다.</p>
      <p>남은 자리가 0대라면 만차 위험도는 100%입니다.</p>
    </div>
  </section>
</template>

<style>
/* 여러 영역의 왼쪽과 오른쪽 끝을 같은 선에 맞춥니다. 넓은 화면에서는 1280px로 제한합니다. */
.container {
  width: min(92%, 1280px);
  margin-inline: auto;
}

.icon {
  width: 1.15em;
  height: 1.15em;
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* 상단 메뉴는 페이지 안의 두 영역과 추천 기준 안내창을 연결합니다. */
.site-header {
  background: white;
  border-bottom: 1px solid var(--line);
}

.header-inner, nav, .section-head, .card-title, .factors > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.brand, nav button, h2, .festival, .legend, .legend li, .features, .notice {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brand {
  font-size: 22px;
  font-weight: 850;
  letter-spacing: -0.06em;
}

nav {
  height: 72px;
  gap: 34px;
  color: #48596f;
  font-size: 15px;
  font-weight: 600;
}

nav a {
  display: grid;
  place-items: center;
  height: 100%;
  border-block: 3px solid transparent;
}

/* :target은 주소의 # 뒤에 있는 id를 가리킵니다. 선택한 메뉴에 파란 밑줄을 표시합니다. */
#app:not(:has(#parking-list:target)) a[href="#map"]:not(.brand),
#app:has(#parking-list:target) a[href="#parking-list"] {
  color: var(--blue);
  border-bottom-color: currentColor;
  font-weight: 750;
}

nav button {
  padding: 8px 15px;
  border: 1px solid #d6dfeb;
  border-radius: 9px;
  background: white;
  font-size: 14px;
}

nav a:hover, button:hover {
  color: var(--blue);
}

/* 배경 그림은 오른쪽 아래에 고정합니다. 왼쪽은 글자가 들어갈 수 있도록 비워 둡니다. */
.hero {
  background: #edf5ff url('./assets/jinju.svg') no-repeat right bottom;
  background-size: auto 100%;
  padding-block: 27px 30px;
}

.festival {
  font-size: 15px;
  font-weight: 750;
  color: var(--blue);
}

.festival::before {
  content: "";
  width: 22px;
  height: 3px;
  background: currentColor;
  border-radius: 2px;
}

h1 {
  font-size: clamp(32px, 3vw, 42px);
  margin: 3px 0 8px;
  letter-spacing: -0.065em;
  line-height: 1.3;
  font-weight: 850;
}

.intro {
  color: #485e79;
}

/* 지도는 남는 너비를 차지하고, 추천 영역은 긴 이름이 들어갈 최소 너비를 확보합니다. */
.content {
  padding-block: 26px 60px;
}

.dashboard {
  display: grid;
  grid-template-columns: minmax(0, 1fr) max(34%, 365px);
  gap: 24px;
}

.map-panel, .ranking li, .table-scroll, [popover] {
  border: 1px solid var(--line);
  border-radius: 18px;
  background: white;
  box-shadow: 0 3px 10px #203e7108;
}

.section-head {
  min-height: 60px;
  gap: 8px;
}

h2 {
  font-size: 21px;
  font-weight: 760;
  letter-spacing: -0.055em;
}

h2 .icon, .top-three, .score, .code, .count {
  color: var(--blue);
}

/* 지도의 모서리를 둥글게 가립니다. */
.map-panel {
  position: relative;
  overflow: hidden;
  align-self: start;
}

.map-panel .section-head {
  padding: 0 22px;
  border-bottom: 1px solid var(--line);
}

.legend {
  font-size: 13px;
  color: #43536b;
  gap: 17px;
  font-weight: 550;
}

.legend li {
  gap: 6px;
}

.legend li::before, .stats dd[class]::before {
  content: "";
  display: inline-block;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--dot);
}

.origin { --dot: #00a984; }
.lot { --dot: #1557b9; }
.castle { --dot: #dc2540; }

/* ===== 점 찍기 시작 (CSS) ===== */
/* 휴대폰에서도 지도의 글자를 읽을 수 있도록 지도 안에서 가로 스크롤을 허용합니다. */
.map-scroll {
  overflow-x: auto;
}

/* 이 영역의 왼쪽 위가 점의 기준입니다. 가로와 세로 비율을 원본 지도와 일치시킵니다. */
.map-window {
  position: relative;
  overflow: hidden;
  width: 100%;
  aspect-ratio: v-bind('bounds.width') / v-bind('bounds.height');
}

/* 편집할 수 있을 때만 십자 모양 커서와 마지막 점의 강조 표시를 사용합니다. */
.map-window.editable {
  cursor: crosshair;
}

/* 한 열로 배치되는 작은 화면에서만 지도의 가로 폭을 최소 700px로 유지합니다. */
@media (max-width: 1060px) {
  .map-window { min-width: 700px; }
}

/* 원본 이미지에서 주차장 목록과 제목을 제외하고 지도만 보이게 합니다. */
.map-image {
  position: absolute;
  top: calc(-100% * v-bind('bounds.top') / v-bind('bounds.height'));
  left: calc(-100% * v-bind('bounds.left') / v-bind('bounds.width'));
  width: calc(100% * v-bind('map.width') / v-bind('bounds.width'));
  user-select: none;
  pointer-events: none;
}

/* 점의 중심이 클릭 위치에 오도록 왼쪽과 위로 반지름만큼 이동합니다.
   이미 찍은 점 위를 눌러도 지도에서 클릭을 받을 수 있게 합니다. */
.map-point {
  /* 이 값 하나로 흰색 테두리를 포함한 점의 지름을 조절합니다. */
  --point-size: 8px;
  position: absolute;
  transform: translate(-50%, -50%);
  width: var(--point-size);
  height: var(--point-size);
  border: 1px solid white;
  border-radius: 50%;
  background: #00a984;
  box-shadow: 0 1px 2px #003f4344;
}

/* 선택한 출발지에 테두리를 추가하고 작은 점 주변도 누를 수 있게 합니다. */
.map-point[aria-pressed="true"] {
  outline: 3px solid #00624e;
  outline-offset: 2px;
}

button.map-point::after {
  content: '';
  position: absolute;
  inset: -9px;
  border-radius: 50%;
}

/* 점 개수와 편집 버튼을 지도 밖에 두어 지도 가장자리도 클릭할 수 있습니다. */
.point-tools {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 11px clamp(10px, 1.5vw, 22px);
  border-top: 1px solid var(--line);
  font-size: 13px;
}

.point-tools span {
  margin-right: auto;
  color: var(--muted);
}

.point-tools strong {
  color: var(--green);
  margin-left: 3px;
}

.point-tools button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 7px 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  font-weight: 600;
}

.point-tools button:disabled {
  color: #8995a6;
  background: #f7f9fc;
  cursor: default;
}

/* 점 위치를 파일에 저장하는 버튼과 저장 실패 안내입니다. */
.point-tools .save-points:enabled {
  color: white;
  border-color: var(--blue);
  background: var(--blue);
}

.point-tools .save-points:enabled:hover {
  background: #1046b5;
}

.point-error {
  color: #a62235;
  font-size: 14px;
  padding: 0 16px 14px;
}
/* ===== 점 찍기 끝 (CSS) ===== */

/* 오른쪽 추천 카드 세 개는 지도와 같은 높이를 나누어 사용합니다. */
.results {
  display: flex;
  flex-direction: column;
}

.results .section-head {
  min-height: 45px;
  padding-bottom: 13px;
}

.top-three {
  font-size: 17px;
  letter-spacing: -0.02em;
  font-weight: 800;
}

.sample, .features span, .count {
  font-size: 13px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 6px;
  color: #536479;
  background: #eef2f7;
}

.sample {
  border: 1px solid #dfe6ef;
  background: white;
}

.ranking {
  display: grid;
  flex: 1;
  gap: 13px;
  grid-template-rows: repeat(3, 1fr);
}

.ranking li {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 17px 21px;
  gap: 10px;
}

/* 첫 카드만 파란 테두리와 옅은 배경을 사용해 1순위를 강조합니다. */
.ranking li:first-child {
  background: #f1f6ff;
  border-color: #3475f4;
  box-shadow: inset 0 0 0 0.5px #3475f4;
}

.card-title {
  gap: 10px;
  line-height: 1.25;
}

.rank {
  display: grid;
  place-items: center;
  width: 27px;
  height: 27px;
  border-radius: 50%;
  font-weight: 800;
  background: #e9eef6;
  color: #50627c;
}

.ranking li:first-child .rank {
  color: white;
  background: var(--blue);
}

h3 {
  font-size: 18px;
  letter-spacing: -0.05em;
  font-weight: 740;
}

.code {
  margin-left: 3px;
  font-size: 15px;
  letter-spacing: 0;
}

.score {
  margin-left: auto;
  font-size: 26px;
  font-weight: 800;
}

.score small {
  font-size: 15px;
  margin-left: 2px;
}

.features {
  gap: 6px;
}

.features .free {
  background: #dcf6ee;
  color: #00795e;
}

/* 폭이 같은 세 칸에 거리와 위험을 나눠 표시합니다. 색상과 글자를 함께 사용합니다. */
.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border-top: 1px solid var(--line);
  padding-top: 12px;
  text-align: center;
}

.stats div + div {
  border-left: 1px solid var(--line);
}

.stats dt {
  color: var(--muted);
  font-size: 13px;
}

.stats dd {
  font-size: 17px;
  font-weight: 730;
  margin-top: 2px;
}

.stats dd[class]::before {
  margin: 0 6px 2px 0;
  background: currentColor;
  width: 8px;
  height: 8px;
}

.low { color: var(--green); }
.medium { color: #b66900; }

.notice {
  margin: 15px 0 29px;
  font-size: 14px;
  color: var(--muted);
}

/* 전체 주차장 목록은 데이터가 많으므로 한 줄씩 비교할 수 있는 표로 표시합니다. */
#parking-list {
  scroll-margin-top: 18px;
}

.count {
  color: var(--blue);
  background: #e6efff;
}

.total, caption {
  font-size: 14px;
  color: var(--muted);
}

.table-scroll {
  overflow-x: auto;
}

table {
  width: 100%;
  min-width: 720px;
  border-collapse: collapse;
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  text-align: left;
}

th, td {
  padding: 14px 22px;
  border-bottom: 1px solid var(--line);
}

thead {
  color: #495f79;
  background: #edf2fa;
}

tr:hover {
  background: #f3f7ff;
}

/* 가로로 스크롤해도 번호를 볼 수 있도록 첫 열은 왼쪽에 붙입니다. */
th:first-child {
  position: sticky;
  left: 0;
  background: #edf2fa;
  width: 90px;
}

tbody th:first-child {
  color: var(--blue);
  background: white;
}

th:last-child, td:last-child {
  text-align: right;
}

caption {
  caption-side: bottom;
  padding: 16px 22px;
  text-align: left;
}

/* 추천 기준 팝업은 화면 가운데에 놓고 높이가 부족하면 내용만 스크롤합니다. */
[popover] {
  width: min(92%, 465px);
  max-height: 88dvh;
  margin: auto;
  padding: 12px 24px 24px;
  color: var(--ink);
  overflow-y: auto;
}

[popover]::backdrop {
  background: #0d1f4070;
}

.close {
  width: 36px;
  font-size: 25px;
  line-height: 36px;
}

.factors > div {
  padding: 10px 0;
  border-top: 1px solid var(--line);
  font-size: 14px;
  gap: 10px;
}

.factors dd {
  color: var(--blue);
  font-weight: 650;
}

.formula {
  background: #eff5ff;
  margin-top: 12px;
  padding: 18px;
  border-radius: 10px;
  line-height: 1.7;
}

.formula p {
  font-size: 14px;
  color: #4b627e;
  margin-top: 8px;
}

/* 중간 크기 노트북에서는 카드의 여백과 그림의 폭을 줄여 지도를 볼 공간을 확보합니다. */
@media (max-width: 1240px) {
  .hero { background-size: 61% auto; }
  .dashboard { gap: 18px; }
  .ranking li { padding: 13px 16px; gap: 7px; }
  .stats { padding-top: 9px; }
}

/* 태블릿부터 지도 아래로 추천 목록을 내립니다. */
@media (max-width: 1060px) {
  .dashboard { grid-template-columns: minmax(0, 1fr); }
  .hero { background-size: 57% auto; }
  .intro { max-width: 45%; font-size: 15px; }
  .results .section-head { padding: 4px 0 12px; }
  .ranking li { padding: 16px 20px; gap: 10px; }
}

/* 휴대폰에서는 서비스 이름과 메뉴를 두 줄로 분리하고 배경 그림을 제목 아래에 배치합니다. */
@media (max-width: 680px) {
  .header-inner { flex-direction: column; align-items: start; padding-top: 14px; }
  .brand { font-size: 19px; gap: 6px; }
  .brand img { width: 26px; height: 29px; }
  nav { width: 100%; gap: 10px; height: 52px; font-size: 14px; }
  nav button { padding: 5px 10px; font-size: 13px; gap: 5px; }
  .hero { padding: 20px 0 88px; background-size: auto 90px; }
  .festival { font-size: 13px; }
  .intro { max-width: none; font-size: 14px; }
  h1 { font-size: 29px; margin-bottom: 4px; }
  h2 { font-size: 18px; gap: 6px; }
  .content { padding-block: 16px 32px; }
  .map-panel .section-head { flex-wrap: wrap; padding: 12px; min-height: 52px; }
  .legend { font-size: 12px; gap: 8px; }
  .legend li { gap: 4px; }
  .ranking li { padding: 14px; }
  .card-title { gap: 6px; }
  .score { font-size: 22px; }
  h3 { font-size: 16px; }
  .stats dt { font-size: 12px; }
  .stats dd { font-size: 15px; }
  .notice { font-size: 13px; margin-bottom: 20px; }
  th, td { padding: 12px 15px; }
  [popover] { padding: 8px 16px 16px; }
}
</style>
