import { ref } from 'vue';
import data from '../data/simulation-data.json';

//  종류] = 최적 거리 // 가중치
const bestParklots = ref([]); // 최적 주차장 저장
const palaceLoc = ref({x: data.map.castle.x, y: data.map.castle.y});
const dist_park = ref([]);
const dist_palace = ref({});
const parkLoc = ref({})
const cnt_available_parking = ref({});
const isCost = ref({});
const congestion = ref([]);
const isShuttle = ref({});
const dist_able_walk = ref(0); //입력 받기
const cnt_shuttle_pass = ref({});


const weight = ref({ //가중치 (반드시 합이 1이 되도록 설정)
    dist_park: 0.3, 
    dist_palace: 0.2,
    cnt_available_parking: 0.1, 
    cost: 0.1,
    congestion: 0.2, 
    shuttle_pass: 0.1
});

const max_dist_park = ref(0);
const max_dist_palace = ref(0);
const max_available_parking = ref(0);
const max_congestion = ref(0);
const max_cnt_shuttle_pass = ref(0);

for (const park in data.parkingLots) { // 궁궐별 주차장 거리를 저장
    dist_palace.value[data.parkingLots[park].id] = data.parkingLots[park].castleDistanceUnits;
    max_dist_palace.value = Math.max(max_dist_palace.value, dist_palace.value[data.parkingLots[park].id]);

}
for (const region in data.distToPark) { // 지역별 주차장 거리를 저장
    dist_park.value[region] = {};
    for (const park in data.distToPark[region]) {
        dist_park.value[region][park] = data.distToPark[region][park];
        max_dist_park.value = Math.max(max_dist_park.value, dist_park.value[region][park]);
    }
}
for (const park in data.parkLoc) { //주차장 정보 저장
    parkLoc.value[park] = {x: data.parkLoc[park].x, y: data.parkLoc[park].y};
}
for (const park in data.parkingLots) { // 주차장별 주차 가능 대수 저장
    cnt_available_parking.value[data.parkingLots[park].id] = data.parkingLots[park].capacity;
    max_available_parking.value = Math.max(max_available_parking.value, cnt_available_parking.value[data.parkingLots[park].id]);
}
for (const park in data.parkingLots) { // 주차장별 비용 여부 저장
    isCost.value[data.parkingLots[park].id] = data.parkingLots[park].isPaid;
}
for (const park in data.parkingLots) { // 주차장별 혼잡도 저장
    let id = data.parkingLots[park].id
    congestion.value[id] = (parkLoc.value[id].x - palaceLoc.value.x)**2 + (parkLoc.value[id].y - palaceLoc.value.y)**2;
    max_congestion.value = Math.max(max_congestion.value, congestion.value[id]);
}
for (const id in congestion.value) {
    congestion.value[id] = 1 - (congestion.value[id] / max_congestion.value);
}
for (const shuttle in data.shuttleRoutes) { // 셔틀버스 노선별 통과 주차장 수 저장
    for (let pass = 0; pass < data.shuttleRoutes[shuttle].length; pass++) {
        cnt_shuttle_pass.value[data.shuttleRoutes[shuttle][pass]] = pass;
        isShuttle.value[data.shuttleRoutes[shuttle][pass]] = true;
    }
    max_cnt_shuttle_pass.value = Math.max(max_cnt_shuttle_pass.value, data.shuttleRoutes[shuttle].length - 1);
}

// 변수 초기화 확인용 출력
// console.group('FindPark 변수 확인');

// console.log('진주성 좌표 palaceLoc:', palaceLoc.value);
// console.log('현재 위치 후보 start_point:', start_point.value);
// console.log('지역별 주차장 거리 dist_park:', dist_park.value);
// console.log('주차장별 진주성 거리 dist_palace:', dist_palace.value);
// console.log('주차장 좌표 parkLoc:', parkLoc.value);
// console.log('주차장 수용 대수 cnt_available_parking:', cnt_available_parking.value);
// console.log('주차장 유료 여부 isCost:', isCost.value);
// console.log('주차장 혼잡도 congestion:', congestion.value);
// console.log('가중치 weight:', weight.value);

// console.log('최대 지역-주차장 거리 max_dist_park:', max_dist_park.value);
// console.log('최대 진주성 거리 max_dist_palace:', max_dist_palace.value);
// console.log('최대 주차 가능 대수 max_available_parking:', max_available_parking.value);
// console.log('최대 혼잡도 max_congestion:', max_congestion.value);
// console.log('최대 셔틀버스 통과 주차장 수 max_cnt_shuttle_pass:', max_cnt_shuttle_pass.value);

// console.groupEnd();

function getMinWeightParking(start) { //start는 인덱스 값으로 저장
    bestParklots.value.length = 0; // 초기화
    for (const idx in data.parkingLots) {
        let id = data.parkingLots[idx].id;

        //값이 클수록 안 좋음
        bestParklots.value[idx] = [id, 
        (dist_park.value[start][id] / max_dist_park.value) * weight.value.dist_park
        + (dist_palace.value[id] / max_dist_palace.value) * weight.value.dist_palace
        + isCost.value[id] * weight.value.cost
        + congestion.value[id] * weight.value.congestion
        + (1 - (cnt_available_parking.value[id] / max_available_parking.value)) * weight.value.cnt_available_parking
        + (dist_park.value[start][id] > dist_able_walk.value ? (isShuttle.value[id] ? (cnt_shuttle_pass.value[id] / max_cnt_shuttle_pass.value) : 1) : 0) * weight.value.shuttle_pass];
    }

    bestParklots.value.sort((a, b) => a[1] - b[1]);
    console.log('최적 주차장 bestParklots:', bestParklots.value);
}

export function useFindPark() {
    return {
        weight,
        dist_able_walk,
        bestParklots,
        getMinWeightParking,
    };
}
