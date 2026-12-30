import { Locale } from '@iyulab/components/utilities/locale';

/**
 * `@iyulab/data-components` 의 화면 문자열 — **영어 기본 + 로케일 레지스트리**.
 *
 * ## 왜 생겼나
 *
 * 표 컴포넌트의 기본 문구가 **한국어 리터럴**이었다(실측 7건). 소비자가 `emptyMessage` 등을
 * 넘겨 덮을 수는 있었지만, **덮지 않으면 한국어가 나온다** — 로케일 표준(영어 기본 +
 * 레지스트리)을 채택한 리포에서 그것은 미이주다.
 *
 * ## 기본값을 «비워» 두고 렌더에서 해석한다
 *
 * 프로퍼티 초기값으로 문자열을 박으면 **생성 시점의 로케일에 고정**된다 — `Locale.set()` 을
 * 나중에 부르면 이미 만들어진 표는 따라오지 않는다. 그래서 기본값은 빈 문자열이고,
 * 렌더가 `this.x || messages.text(...)` 로 해석한다.
 *
 * ⚠**소비자가 덮는 경로는 그대로다** — 값을 주면 그 값이 이긴다.
 *
 * ## 검증 메시지는 여기 두지 않는다
 *
 * `필수 항목입니다` 는 `@iyulab/components` 의 **검증 메시지 키셋에 이미 있고 14로케일이
 * 딸려 온다**(`Locale.getValue('valueMissing')`). 같은 문장을 이 표에 복제하면 두 곳이
 * 갈라진다.
 */
export type DataMessageKey =
  | 'empty' | 'loading' | 'filterPlaceholder' | 'filterAll' | 'addRow' | 'pageInfo'
  | 'noMatch' | 'selected' | 'selectedAcrossPages'
  | 'pickerDialogTitle' | 'pickerFind' | 'pickerCancel' | 'pickerConfirm' | 'pickerSearchError' | 'pickerSearch'
  | 'viewGrid' | 'viewList' | 'viewTable' | 'itemCount' | 'viewLayout'
  | 'deleteRow' | 'moreActions' | 'expandRow' | 'collapseRow' | 'selectAllOnPage' | 'selectRow'
  | 'columnMenu' | 'autoFitWidth' | 'wider' | 'narrower'
  | 'pagination' | 'paginationOf' | 'actions' | 'totalCount'
  | 'filterColumn' | 'newRowColumn' | 'rowNumber' | 'sheet' | 'needsReview' | 'groupCount'
  | 'scheduleOverlaps' | 'scheduleRefused' | 'scheduleGrabbed' | 'scheduleCancelled' | 'scheduleDropped' | 'scheduleNoRow'
  | 'scheduleFull' | 'scheduleNothing' | 'scheduleClosed' | 'scheduleProblem' | 'scheduleGroup'
  | 'cardFree' | 'cardHere' | 'cardFull' | 'cardHome' | 'cardLimit' | 'cardColumns' | 'cardKeep'
  | 'cardGrabbed' | 'cardOver' | 'cardDropped' | 'cardCancelled';

export const messages = Locale.namespace<DataMessageKey>('@iyulab/data-components');

messages.register('en', {
  empty: 'No data',
  loading: 'Loading…',
  filterPlaceholder: 'Filter…',
  filterAll: 'All',
  addRow: '+ New row',
  pageInfo: 'Showing {start}-{end} of {total}',
  noMatch: 'No matching item',
  selected: '{count} selected',
  selectedAcrossPages: '{count} selected ({onPage} on this page)',
  pickerDialogTitle: 'Select a record',
  pickerFind: 'Find',
  pickerCancel: 'Cancel',
  pickerConfirm: 'Confirm',
  pickerSearchError: 'Search failed. Try again.',
  pickerSearch: 'Search',
  viewGrid: 'Grid',
  viewList: 'List',
  viewTable: 'Table',
  itemCount: '{count} items',
  viewLayout: 'Layout',
  deleteRow: 'Delete row',
  moreActions: 'More actions',
  expandRow: 'Expand row',
  collapseRow: 'Collapse row',
  selectAllOnPage: 'Select all rows on this page',
  selectRow: 'Select row',
  columnMenu: 'Column {col}',
  sheet: 'Spreadsheet',
  needsReview: 'Needs review',
  autoFitWidth: 'Auto-fit width',
  wider: 'Wider',
  narrower: 'Narrower',
  pagination: 'Pagination',
  paginationOf: '{name} pagination',
  actions: 'Actions',
  totalCount: '{total} in total',
  groupCount: '({count})',
  filterColumn: 'Filter {col}',
  newRowColumn: 'New row: {col}',
  rowNumber: 'Row number',
  scheduleOverlaps: 'overlaps {name}',
  scheduleRefused: 'cannot go on {row}',
  scheduleGrabbed: '{name} grabbed. Move it with the arrow keys, drop it with Space, give up with Escape.',
  scheduleCancelled: 'Move cancelled',
  scheduleDropped: 'Dropped: {place}',
  scheduleNoRow: 'No other row takes it',
  scheduleFull: '{percent}% full',
  scheduleNothing: 'Nothing is planned here.',
  scheduleClosed: 'closed',
  scheduleProblem: 'has a problem',
  scheduleGroup: 'Group',
  cardFree: 'Free',
  cardHere: 'Put it here',
  cardFull: 'No room',
  cardHome: 'where it was',
  cardLimit: 'Limit {count}',
  cardColumns: 'Columns',
  cardKeep: 'Leave it as it was',
  cardGrabbed: '{name} grabbed. Pick a column with the left and right arrows, drop it with Space, give up with Escape.',
  cardOver: '{column}. {place}',
  cardDropped: 'Dropped on {column}',
  cardCancelled: 'Move cancelled',
});

messages.register('ko', {
  empty: '데이터가 없습니다',
  loading: '불러오는 중...',
  filterPlaceholder: '필터...',
  filterAll: '전체',
  addRow: '+ 새 행',
  pageInfo: '전체 {total}건 중 {start}-{end} 표시',
  noMatch: '일치하는 항목 없음',
  selected: '{count}건 선택됨',
  selectedAcrossPages: '{count}건 선택됨 (이 페이지 {onPage}건)',
  pickerDialogTitle: '레코드 선택',
  pickerFind: '찾기',
  pickerCancel: '취소',
  pickerConfirm: '확인',
  pickerSearchError: '검색에 실패했습니다. 다시 시도해 주세요.',
  pickerSearch: '검색',
  viewGrid: '그리드',
  viewList: '목록',
  viewTable: '표',
  itemCount: '{count}개 항목',
  viewLayout: '보기 방식',
  deleteRow: '행 삭제',
  moreActions: '작업 더 보기',
  expandRow: '행 펼치기',
  collapseRow: '행 접기',
  selectAllOnPage: '이 페이지 전체 선택',
  selectRow: '행 선택',
  columnMenu: '{col} 열',
  sheet: '스프레드시트',
  needsReview: '확인 필요',
  autoFitWidth: '너비 자동 맞춤',
  wider: '넓게',
  narrower: '좁게',
  pagination: '페이지 이동',
  paginationOf: '{name} 페이지 이동',
  actions: '작업',
  totalCount: '전체 {total}건',
  groupCount: '({count}건)',
  filterColumn: '{col} 필터',
  newRowColumn: '새 행: {col}',
  rowNumber: '행 번호',
  scheduleOverlaps: '{name} 작업과 겹칩니다',
  scheduleRefused: '{row}에는 놓을 수 없습니다',
  scheduleGrabbed: '{name} 잡음. 화살표로 옮기고 Space 로 놓습니다. Esc 는 취소입니다.',
  scheduleCancelled: '옮기기를 취소했습니다',
  scheduleDropped: '놓음: {place}',
  scheduleNoRow: '옮길 수 있는 다른 행이 없습니다',
  scheduleFull: '{percent}% 참',
  scheduleNothing: '여기에는 놓인 작업이 없습니다.',
  scheduleClosed: '쉼',
  scheduleProblem: '문제 있음',
  scheduleGroup: '묶음',
  cardFree: '빈 자리',
  cardHere: '여기에 놓기',
  cardFull: '자리가 없습니다',
  cardHome: '제자리',
  cardLimit: '한도 {count}',
  cardColumns: '칸',
  cardKeep: '그만두기',
  cardGrabbed: '{name} 집음. 좌우 화살표로 칸을 고르고 Space 로 놓습니다. Esc 는 취소입니다.',
  cardOver: '{column} 위. {place}',
  cardDropped: '{column}에 놓음',
  cardCancelled: '옮기기를 취소했습니다',
});
