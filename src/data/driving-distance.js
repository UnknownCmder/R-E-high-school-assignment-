import simulationData from './simulation-data.json' with { type: 'json' }

const distanceTable = simulationData.drivingDistances

// 출발지의 고정 ID와 주차장 번호로 엑셀 원값을 찾아 km로 환산합니다.
export function getDrivingDistanceKm(originId, parkingId) {
  const units = distanceTable.distances[originId]?.[parkingId]
  return Number.isFinite(units) ? units * distanceTable.metersPerUnit / 1000 : null
}
