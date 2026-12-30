import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';

// 테스트 전용 설정. `vite.config.ts` 의 빌드 플러그인(`vite-plugin-dts`)을 로드하지
// 않도록 분리한다 — 테스트 실행이 `dist/` 를 건드리는 부작용을 막기 위함이다.
// (components·modern-app 가 같은 이유로 같은 구조를 쓴다.)
//
// - unit:    기존 tests/**/*.test.ts. 파일 상단의 `// @vitest-environment happy-dom`
//            docblock 이 그대로 유효하다.
// - browser: **소스 대조로는 절대 알 수 없는 것**을 측정한다.
//
// ⚠browser 프로젝트가 왜 필요했는가: 기존 유닛 테스트는 스타일 시트를 **문자열로**
// 훑어 셀렉터가 몇 번 나오는지 센다. 그것은 규칙이 *적혀 있음* 을 증명할 뿐,
// 그 규칙이 *무언가를 바꾼다* 는 것은 증명하지 못한다. 실제로 이 패키지의 다크 규칙
// 상당수는 base 규칙과 **같은 토큰**을 가리키고 있어서, 토큰 시트가 로드된 환경에서는
// 계산값이 완전히 동일하다 — 문자열 테스트는 그것을 전부 통과시킨다.
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['tests/**/*.test.ts'],
          exclude: ['tests/browser/**'],
          environment: 'node',
          // 파일의 첫 시험이 컴포넌트의 첫 렌더(템플릿 준비 · 섀도 스타일 처리)를 떠안는다 — 혼자면 0.5초 안팎인데, 같은
          // `vitest run` 에서 브라우저 프로젝트가 뜨는 동안에는 2.4~2.9초까지 오르고 한 번은 5초 기본 제한을 넘었다
          // (단정 실패 0 — 시간 초과만). 첫 렌더 비용을 담는 제한을 명시한다. 진짜 멈춤은 여전히 실패한다.
          testTimeout: 15_000,
        },
      },
      {
        test: {
          name: 'browser',
          // 직렬 — 파일마다 브라우저 페이지가 함께 뜨면 여유 메모리가 바닥나 시험이 «timed out waiting for click»·
          // «Failed to fetch dynamically imported module» 로 비결정적으로 죽는다(메모리가 적은 기계에서 병렬은 여유를 바닥까지 끌어내렸다).
          fileParallelism: false,
          include: ['tests/browser/**/*.test.ts'],
          browser: {
            enabled: true,
            // 실제 스크롤바로 — headless 기본(`--hide-scrollbars`)은 스크롤바 폭이 0 이라 «스크롤바가 폭을 먹는» 결함을 못 본다.
            provider: playwright({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } }),
            // headless 고정 — 헤드 있는 창은 OS 표시 배율에 물려 얇은 테두리가 장치 픽셀로 스냅된다(components 설정 주석 참조).
            instances: [{ browser: 'chromium', headless: true }],
          },
          // 고정 포트 이유는 packages/components/vitest.config.ts 참조 —
          // 이 머신의 Windows 동적 포트 제외 범위와 vitest 기본 포트가
          // 충돌해 EACCES 로 실패하던 것을 실측으로 확인했다.
          api: { host: '127.0.0.1', port: 41502 },
          isolate: true,
        },
      },
      {
        // WebKit 표본 — 엔진 차이가 알려진 축(키보드 · 포커스 · 선택)만. 편집 루프(`npm test`)가 아니라 게시 전 전체 검증에서
        // `npm run test:webkit` 으로 돈다. 대상 밖: 접근성 트리 · 조합(IME) 시험은 CDP(Chromium 전용)를 쓴다.
        test: {
          name: 'webkit',
          include: [
            'data-view-toolbar-keyboard', 'rich-table-keyboard', 'rich-table-selection', 'rich-table-row-selectable',
            'rich-table-edit-follows-row', 'rich-table-filter-row', 'rich-table-cards', 'simple-sheet-keyboard',
            'simple-sheet-column-resize', 'u-record-picker-dialog', 'u-record-picker-form-enter', 'u-record-picker-clear-target',
            'u-record-picker-dialog-search-name', 'u-simple-sheet-rtl', 'rich-table-rtl', 'rich-table-row-menu',
            'matrix', 'floor-plan', 'period-chart', 'schedule-board', 'card-board', 'focus-before-render',
          ].map((name) => `tests/browser/${name}.browser.test.ts`),
          browser: {
            enabled: true,
            provider: playwright(),
            instances: [{ browser: 'webkit', headless: true }],
          },
          api: { host: '127.0.0.1', port: 41514 },
          isolate: true,
          fileParallelism: false,
        },
      },
    ],
  },
});
