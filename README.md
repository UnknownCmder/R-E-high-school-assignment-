# R&E

## 진주 주차맵에서 점 저장하기

1. 프로젝트 폴더에서 `npm run dev`를 실행하고 터미널에 표시된 로컬 주소를 엽니다.
2. 지도에서 초록색 출발지를 누르거나 지도 아래 목록에서 출발지를 선택합니다. 전체 주차장 표에 선택한 출발지에서 P1~P25까지의 차량 거리가 표시됩니다.
3. 출발지를 옮기려면 **위치 편집**에서 장소를 고르고 지도의 새 위치를 누른 뒤 **저장 후 고정**을 누릅니다. **편집 취소**를 누르면 마지막으로 저장한 상태로 돌아갑니다.

시뮬레이션 자료는 `src/data/simulation-data.json`에 있습니다. 출발지 좌표(`origins`)와 차량 거리표(`drivingDistances`)는 출발지 ID로 연결됩니다. 거리표에는 캠퍼스.xlsx의 숫자를 그대로 저장하며 1단위는 100m입니다.

다른 컴퓨터로 옮길 때는 좌표 파일을 포함해 프로젝트를 복사하세요. Git을 사용한다면 저장한 좌표 파일도 커밋에 포함하세요.
배포할 때는 점을 저장한 다음 `npm run build`를 실행합니다. 이미 빌드한 화면에는 새 좌표가 자동으로 반영되지 않습니다.

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Compile and Minify for Production

```sh
npm run build
```
