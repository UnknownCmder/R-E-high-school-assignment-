import { readFile, writeFile, rename, unlink } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

// ===== 점 위치 저장 시작 (Vite 개발 서버) =====
// 브라우저가 보낸 좌표를 이 프로젝트의 지정된 파일 한 곳에만 기록합니다.
const file = fileURLToPath(new URL('./src/data/simulation-data.json', import.meta.url))

// 지도 밖 좌표와 숫자가 아닌 값을 걸러 냅니다. 원본 이미지의 왼쪽 위가 (0, 0)입니다.
function isMapPoint(point, bounds) {
  return Number.isFinite(point?.x) && Number.isFinite(point?.y)
    && point.x >= bounds.left && point.x <= bounds.left + bounds.width
    && point.y >= bounds.top && point.y <= bounds.top + bounds.height
}

// 고정 출발지는 좌표만 옮깁니다. ID가 없던 버전에서 보낸 점은 엑셀 열 이름으로 연결합니다.
function prepareCoordinates(points, data) {
  const { bounds } = data.mapData.map
  const origins = data.origins.filter(point => point.id)
  if (!Array.isArray(points) || !points.every(point => isMapPoint(point, bounds))) return null
  const foundIds = new Set()
  const coordinates = []
  for (const point of points) {
    const { id, x, y, name, excelColumnName } = point
    const origin = id === undefined
      ? origins.find((entry) => entry.excelColumnName === excelColumnName)
      : origins.find((entry) => entry.id === id)

    if (origin) {
      if (foundIds.has(origin.id)) return null
      foundIds.add(origin.id)
      coordinates.push({ ...origin, x, y })
    } else {
      if (id !== undefined) return null
      // 지도 편집 중에 추가한 일반 점도 기존 방식으로 저장합니다.
      coordinates.push({
        x, y,
        name: typeof name === 'string' ? name : undefined,
        excelColumnName: typeof excelColumnName === 'string' ? excelColumnName : undefined,
      })
    }
  }
  return foundIds.size === origins.length ? coordinates : null
}

export default function mapPointsPlugin() {
  return {
    name: 'save-map-points',
    configureServer(server) {
      // 개발 서버를 실행한 컴퓨터에서 같은 주소로 보낸 저장 요청만 처리합니다.
      // 빌드한 배포 화면에는 이 서버 코드가 포함되지 않습니다.
      server.middlewares.use(async (req, res, next) => {
        if (req.url !== '/__map-points') return next()

        const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
        const host = req.headers.host
        if (!local || !/^(localhost|127\.0\.0\.1|\[::1\]):\d+$/.test(host)
          || req.headers.origin !== 'http://' + host) {
          return res.writeHead(403).end()
        }
        if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json') {
          return res.writeHead(400).end()
        }

        // 좌표 목록을 모두 받은 뒤 검증합니다. 잘못된 요청은 기존 파일을 변경하지 않습니다.
        let points
        try {
          let body = ''
          for await (const chunk of req) {
            body += chunk
            if (body.length > 1024 * 1024) return res.writeHead(413).end()
          }
          points = JSON.parse(body)
        } catch {
          return res.writeHead(400).end()
        }
        // 임시 파일에 쓰기를 마친 다음 교체해 저장 도중에 불완전한 JSON이 읽히지 않게 합니다.
        const temporary = file + '.' + crypto.randomUUID() + '.tmp'
        try {
          // 최신 자료를 읽어 출발지 구역만 갱신합니다.
          const data = JSON.parse(await readFile(file, 'utf8'))
          const coordinates = prepareCoordinates(points, data)
          if (!coordinates) return res.writeHead(400).end()
          data.origins = coordinates
          await writeFile(temporary, JSON.stringify(data, null, 2) + '\n', 'utf8')
          await rename(temporary, file)
          res.writeHead(204).end()
        } catch {
          // 실패한 임시 파일만 정리하고 이전에 저장한 좌표는 그대로 둡니다.
          await unlink(temporary).catch(() => {})
          res.writeHead(500).end()
        }
      })
    },
  }
}
// ===== 점 위치 저장 끝 (Vite 개발 서버) =====
