export * from './components/data-view/UDataView';
export * from './components/simple-sheet/USimpleSheet';
export * from './components/u-rich-table/URichTable';
export * from './components/u-record-picker/URecordPicker';
export * from './components/u-source-facts/USourceFacts';
export * from './components/u-histogram/UHistogram';
export * from './components/u-floor-plan/UFloorPlan';
export type { FloorCell, FloorCellDragEndDetail, FloorCellPickDetail, FloorCellRef, FloorCellSelectDetail, FloorDensity, FloorDensityChangeDetail, FloorPicking, FloorUnit, FloorUnitSelectDetail } from './components/u-floor-plan/types';
export * from './components/u-period-chart/UPeriodChart';
export type { PeriodAt, PeriodBar, PeriodBars, PeriodLane, PeriodLine, PeriodMark, PeriodPoint, PeriodRange, PeriodRangeDetail, PeriodSeries, PeriodSlot, PeriodTick, PeriodTone } from './components/u-period-chart/types';
export * from './components/u-schedule-board/UScheduleBoard';
export type { ScheduleDay, ScheduleItem, ScheduleItemMoveDetail, ScheduleItemPlaceDetail, ScheduleItemRefDetail, ScheduleItemSelectDetail, ScheduleLine, ScheduleLink, ScheduleMarker, ScheduleRow, ScheduleRowSelectDetail, ScheduleSpot, ScheduleView, ScheduleViewChangeDetail } from './components/u-schedule-board/types';
export * from './components/u-card-board/UCardBoard';
export type { BoardCard, BoardCardMoveDetail, BoardCardRefDetail, BoardColumn, BoardColumnChangeDetail, BoardContent, BoardQuestion, BoardQuestionAnswerDetail, BoardTip, BoardView, BoardViewChangeDetail } from './components/u-card-board/types';
/** 일하는 시간의 셈 — 쉬는 시간을 건너뛴 끝 · 빈 자리. 화면 없이도 쓴다. */
export { closedSpans, countOpen, nextOpen, previousOpen, workingEnd, type OpenTest } from './utilities/working-time';
export * from './components/u-matrix/UMatrix';
export { matrixGlyph } from './components/u-matrix/glyph';

/** 행을 무엇으로 식별하는가 — `u-rich-table` · `u-data-view` 의 `rowKey` 가 받는 모양(flex-table 의 `rowKey` 와 같다). */
export type { RowKey } from './utilities/row-key';

/**
 * `URichTable` 의 공개 API 가 요구하는 타입.
 *
 * ⚠**이 줄이 없으면 «타입이 있는데 쓸 수 없는 컴포넌트»가 된다** — `columns` 는
 * `ColumnDef[]` 를 요구하는데 소비자는 그 이름을 루트에서 import 할 수 없어, 내부 경로를
 * 딥임포트하거나(내부 배치가 곧 공개 계약이 된다) 같은 모양을 손으로 복제해야 했다
 * (업스트림이 필드를 바꿔도 모른 채 조용히 갈라진다).
 *
 * ★다른 두 컴포넌트는 타입이 **같은 파일**에 있어 위 `export *` 로 이미 나간다 —
 * `URichTable` 만 타입을 `types.ts` 로 분리해 배럴이 지나치고 있었다.
 */
export type {
  ColumnDef,
  CellPosition,
  SortCriteria,
  RichTableFilterModel,
  RichTableFilters,
  RichTableGroup,
  RichTableEventMap,
  RowAction,
  RowActionEventDetail,
} from './components/u-rich-table/types';
export type { ColumnAggregate } from './components/u-rich-table/utils/aggregate';
export type { PickerItem } from './components/u-record-picker/types';
export type { SourceFact, SourcePassage } from './components/u-source-facts/types';
export type { HistogramBin, HistogramRange, HistogramRangeDetail, HistogramSeries, HistogramTone } from './components/u-histogram/types';
export type { MatrixCell, MatrixCellChangeDetail, MatrixCellOpenDetail, MatrixChoice, MatrixColumn, MatrixColumnSelectDetail, MatrixEndColumn, MatrixGlyph, MatrixGroupToggleDetail, MatrixMark, MatrixNotice, MatrixRow } from './components/u-matrix/types';
