import { Locale } from '@iyulab/components/dist/utilities/Locale.js';
import { compareText } from '@iyulab/components/dist/utilities/collation.js';
import type { ColumnDef, RichTableFilterModel, RichTableFilters, SortCriteria } from '../types.js';

type Row = Record<string, unknown>;

/** 이 표의 필터 행이 만드는 모델인가 — `flex-table` 의 `FilterModel` 중 `text`(contains) · `equals`. */
export function isRichTableFilterModel(model: unknown): model is RichTableFilterModel {
  if (!model || typeof model !== 'object') return false;
  const m = model as Record<string, unknown>;
  if (m.type === 'text') return m.mode === 'contains' && typeof m.value === 'string';
  if (m.type === 'equals') return m.value === null || ['string', 'number', 'boolean'].includes(typeof m.value);
  return false;
}

/** 거르지 않는 모델 — 빈 글자(flex-table 과 같은 규칙: 빈 텍스트 필터는 필터가 아니다). */
export function isEmptyFilter(model: RichTableFilterModel): boolean {
  return model.value === '';
}

/**
 * `dataMode="client"` 의 필터 — 필터 행이 내는 조건을 표가 직접 적용한다.
 * `equals` 는 값 일치(글자로 비교 — `<select>` 의 값은 글자다), `text` 는 components 의 검색 일치(`Locale.matchesSearch` —
 * 대소문자 · 발음 구별 기호를 접고, 한글은 자모 · 초성으로 «포함»).
 * 조건은 원시 값(`row[key]`)에 적용한다 — `render` 가 그리는 모양이 아니다.
 */
export function applyFilters(rows: Row[], filters: RichTableFilters): Row[] {
  const active = Object.entries(filters).filter(([, model]) => !isEmptyFilter(model));
  if (active.length === 0) return rows;
  return rows.filter(row => active.every(([key, model]) => {
    const cell = row[key];
    const text = cell === undefined || cell === null ? '' : String(cell);
    if (model.type === 'equals') return model.value === null ? text === '' : text === String(model.value);
    return Locale.matchesSearch(text, model.value);
  }));
}

/** 묶음을 가르는 값 — 글자로 맞춘다(날짜는 시각). 빈 값(`null` · `undefined` · `''`)은 한 묶음이다. */
export function groupKeyOf(value: unknown): string {
  if (value === undefined || value === null) return '';
  return value instanceof Date ? String(value.getTime()) : String(value);
}

/**
 * `dataMode="client"` 의 행 묶기 — 같은 값의 행을 붙여 묶음 목록으로. 묶음 안의 순서는 들어온 순서(정렬 · 필터 뒤)다.
 * 묶음의 순서: `first` = 그 값이 처음 나온 자리(표가 묶음 열로 정렬돼 있으면 곧 그 정렬), `value` = 값의 오름차순(열의 `type`
 * 대로 — `sortRows` 와 같은 비교 · 빈 값은 끝).
 */
export function groupRows(rows: Row[], key: string, order: 'first' | 'value', columns: ColumnDef[]): Row[][] {
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    const k = groupKeyOf(row[key]);
    const group = groups.get(k);
    if (group) group.push(row);
    else groups.set(k, [row]);
  }
  const lists = [...groups.values()];
  if (order !== 'value') return lists;
  const byLead = new Map(lists.map(g => [g[0], g]));
  return sortRows(lists.map(g => g[0]), { key, direction: 'asc' }, columns).map(lead => byLead.get(lead)!);
}

/**
 * `dataMode="client"` 의 정렬 — 안정 정렬, 빈 값은 방향과 무관하게 뒤로.
 * `type: 'number'` 는 수로, `type: 'date'` 는 시각으로, 그 밖은 앱 로캘(`Locale.get()`)의 글자 비교(숫자 구간은 수로 — components 의 `compareText`).
 */
export function sortRows(rows: Row[], sort: SortCriteria, columns: ColumnDef[]): Row[] {
  const type = columns.find(c => c.key === sort.key)?.type;
  const sign = sort.direction === 'asc' ? 1 : -1;
  const key = (v: unknown): number | string => {
    if (type === 'number') return Number(v);
    if (type === 'date') return v instanceof Date ? v.getTime() : Date.parse(String(v));
    return String(v);
  };
  const empty = (v: unknown) => v === undefined || v === null || v === '';
  return [...rows].sort((a, b) => {
    const va = a[sort.key], vb = b[sort.key];
    if (empty(va) || empty(vb)) return empty(va) === empty(vb) ? 0 : empty(va) ? 1 : -1;
    const ka = key(va), kb = key(vb);
    const cmp = typeof ka === 'number' && typeof kb === 'number'
      ? ka - kb
      : compareText(String(ka), String(kb));
    return cmp * sign;
  });
}
