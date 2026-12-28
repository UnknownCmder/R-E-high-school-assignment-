# 구상
1. 진주 지도 위에 몇개의 입력 가능한 지점 설정
2. 포인트 클릭하면 최적 주차장 찾기

# html
- 

# javascript
- dist_parking[출발 위치][주차장 종류] = 최적 거리 // 가중치
- dist_palace[주차장 종류] = 최적 거리 // 가중치
- cnt_available_parking[주차장 종류] = 주차 가능 차 개수 // 가중치
- cost[주차장 종류] = 주차장 요금 // 가중치
- 

- getCarLoc() : 마우스 클릭으로 현재 위치 입력 함수 (1 * 2 리스트 반환)
- getMaxWeightParking(): 가중치 계산해서 가중치가 가장 큰 주차장 위치 반환 함수
- getCongestion() : 혼잡도를 int로 반환 (진주성으로부터 직선 거리에 반비례)