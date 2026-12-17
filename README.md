# R&E

## 진주 주차맵에서 점 저장하기

1. 프로젝트 폴더에서 `npm run dev`를 실행하고 터미널에 표시된 로컬 주소를 엽니다.
2. 지도에서 원하는 곳을 클릭한 뒤 **저장 후 고정**을 누릅니다. 좌표는 `src/data/map-points.json`에 저장됩니다.
3. 다음 실행부터는 저장된 위치가 고정됩니다. 바꾸려면 **위치 편집**을 누르세요. **편집 취소**를 누르면 마지막으로 저장한 상태로 돌아갑니다.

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
