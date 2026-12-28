import simulationData from './simulation-data.json' with { type: 'json' }

const distanceTable = simulationData.distToPark

// 출발지 배열과 거리표의 같은 순번을 사용합니다. 첫 출발지는 0, 미선택은 빈 문자열입니다.
export function getDrivingDistanceKm(originId, parkingId) {
  if (!Number.isInteger(originId) || originId < 0) return null
  const units = distanceTable[originId]?.[parkingId]
  // 거리표의 1단위는 100m(1hm)입니다. 0은 유효한 거리이고 누락된 값은 null입니다.
  return Number.isFinite(units) ? units / 10 : null
}
