import { resolve } from 'path';
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';
import stripCssComments from '@iyulab/components/plugins/vite-plugin-strip-css-comments.js';

export default defineConfig({
  server: {
    open: "tests/index.html",
    port: 5176,
  },

  build: {
    target: 'esnext',
    outDir: 'dist',
    emptyOutDir: true,
    copyPublicDir: false,
    minify: false,
    lib: {
      entry: [
        resolve(__dirname, 'src/index.ts'),
        resolve(__dirname, 'src/react.ts'),
        resolve(__dirname, 'src/components/simple-sheet/USimpleSheet.ts'),
        resolve(__dirname, 'src/components/data-view/UDataView.ts'),
        resolve(__dirname, 'src/components/u-rich-table/URichTable.ts'),
        resolve(__dirname, 'src/components/u-record-picker/URecordPicker.ts'),
      ],
      formats: ['es'],
      fileName: (format, entry) => {
        return format === 'es' ? `${entry}.js` : `${entry}.${format}.js`;
      }
    },
    rollupOptions: {
      external: [
        /^@iyulab.*/,
        /^lit.*/,
        /^@lit\/react/,
        /^react(\/|$)/,
        /^react-dom(\/|$)/,
      ],
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
      }
    }
  },
  plugins: [
    // `css` 템플릿 안 주석은 문자열이라 번들러가 지우지 못한다 — 정본 플러그인으로 걷는다(components `plugins/`).
    stripCssComments(),
    dts({
      include: ["src/**/*"]
    })
  ]
});
