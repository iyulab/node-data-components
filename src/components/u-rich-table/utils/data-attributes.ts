import { nothing } from 'lit';
import { Directive, directive, PartType, type ElementPart, type PartInfo } from 'lit/directive.js';

/**
 * Sets a varying set of attributes on the element it is bound to, and removes the ones a later render no longer
 * gives. Lit binds one attribute per expression; a row's app attributes are a map whose names change with the row.
 */
class DataAttributesDirective extends Directive {
  private _applied = new Set<string>();

  constructor(partInfo: PartInfo) {
    super(partInfo);
    if (partInfo.type !== PartType.ELEMENT) throw new Error('dataAttributes() binds to an element');
  }

  render(_attributes: Record<string, string> | undefined) {
    return nothing;
  }

  update(part: ElementPart, [attributes]: [Record<string, string> | undefined]) {
    const el = part.element;
    const next = new Set(Object.keys(attributes ?? {}));
    for (const name of this._applied) if (!next.has(name)) el.removeAttribute(name);
    for (const name of next) {
      const value = attributes![name];
      if (el.getAttribute(name) !== value) el.setAttribute(name, value);
    }
    this._applied = next;
    return nothing;
  }
}

export const dataAttributes = directive(DataAttributesDirective);
