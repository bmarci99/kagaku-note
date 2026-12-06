// Exercise registry. mountExercise(ex, {submit, changed}) → ctl {el, auto, canSubmit(), response(), reveal(res), focus()}
// The session runner calls checkExercise(ex, response) → checker result, then ctl.reveal(result).
import { check, fmtNumber } from '../checker.js';
import { stripMd } from '../ui.js';
import choice from './choice.js';
import multi from './multi.js';
import { numeric, text } from './input.js';
import order from './order.js';
import match from './match.js';
import flash from './flash.js';

const RENDERERS = { choice, multi, numeric, text, order, match, flash };
export const TYPE_LABEL = { choice: 'Choice', multi: 'Select all', numeric: 'Calculate', text: 'Recall', order: 'Sequence', match: 'Match', flash: 'Key term' };

export function mountExercise(ex, hooks = {}) {
  const r = RENDERERS[ex.type];
  if (!r) throw new Error(`Unknown exercise type: ${ex.type}`);
  const ctl = r(ex, { submit: hooks.submit || (() => {}), changed: hooks.changed || (() => {}) });
  ctl.type = ex.type;
  ctl.focus = ctl.focus || (() => {});
  ctl.auto = !!ctl.auto;
  return ctl;
}
export const checkExercise = (ex, response) => check(ex, response);

/** Plain-text prompt for the mistakes notebook. */
export const promptText = (ex) => stripMd(ex.type === 'flash' ? ex.front : ex.q || '').slice(0, 400);
/** Expected answer as short text. */
export function expectedText(ex) {
  switch (ex.type) {
    case 'choice': return ex.options[ex.answer];
    case 'multi': return ex.answers.map((i) => ex.options[i]).join(' · ');
    case 'numeric': return `${fmtNumber(ex.answer)}${ex.unit ? ` ${ex.unit}` : ''}`;
    case 'text': return ex.answers[0];
    case 'order': return ex.items.join(' → ');
    case 'match': return ex.pairs.map(([l, r]) => `${l} = ${r}`).join('; ');
    case 'flash': return ex.back;
    default: return '';
  }
}
/** The user's response as short text. */
export function givenText(ex, response) {
  if (response == null) return '';
  switch (ex.type) {
    case 'choice': return ex.options[response] ?? '';
    case 'multi': return response.map((i) => ex.options[i]).join(' · ');
    case 'order': return response.join(' → ');
    case 'match': return ex.pairs.map(([l], i) => `${l} = ${response[i] ?? '?'}`).join('; ');
    default: return String(response);
  }
}
