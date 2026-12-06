// Mortis — the bored death god who keeps the Ledger of the Rules of Nature. Original character.
// Lines are short, dry, never cruel. quip(kind) → a random line.
const LINES = {
  correct: ['Hm. Correct. How unexpectedly un-mortal of you.', 'The Rule holds. So do you, for now.', 'I would write that down, if I were the type.', 'Correct. I am mildly less bored.', 'Entropy weeps. You were right.', 'Even the reaper nods at that one.', 'You remembered. Most humans don\'t.'],
  almost: ['Close. Humans and their rounding errors.', 'The idea is alive. The detail is not.', 'Nearly. Nature does not grade on intent.', 'Half a soul of credit.'],
  wrong: ['Wrong. Do not worry, the Rules are patient. I am less so.', 'Ah. That is not how the universe works.', 'A tragic misunderstanding of nature. Read the Rule again.', 'Wrong — but you will see this one again. I will make sure of it.', 'Interesting. Incorrect, but interesting.', 'The atoms are laughing. Quietly.'],
  streak: ['Ten in a row. Are you sure you are human?', 'A streak. I have started counting. I never count.', 'Keep going. I want to see how this ends.'],
  perfect: ['Not a single error. I may have to update the Ledger.', 'Flawless. Suspiciously flawless.'],
  start: ['Open the notebook. Let us see what you know.', 'Another page. Another Rule. Begin.', 'The night is long and the Rules are many.', 'Show me what the humans have figured out.'],
  end: ['Page closed. The Rules will be waiting.', 'Enough for now. Even I rest. Occasionally.', 'Done. Come back before you forget — you will forget.'],
  lesson: ['Read slowly. The Rules do not repeat themselves. I do.', 'Every Rule here was paid for by someone\'s ruined experiment.', 'Mark the Rules. They are the only things in this notebook that never lie.'],
  home: ['You came back. Good. I was getting bored.', 'The Ledger is open. Your reviews are… accumulating.', 'Humans forget on a schedule. I know the schedule.', 'Another night, another Rule.'],
};
export function quip(kind) {
  const l = LINES[kind] || LINES.start;
  return l[Math.floor(Math.random() * l.length)];
}
/** Small original SVG emblem: a raven-feather quill crossed with a pipette over an open ledger. */
export const MORTIS_SVG = `<svg class="mortis-emblem" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="var(--ink-2)" stroke="var(--accent)" stroke-width="2"/><path d="M14 44 32 40l18 4V22l-18-4-18 4z" fill="var(--paper)" stroke="var(--line)" stroke-width="1"/><path d="M32 18v22" stroke="var(--line)"/><path d="M47 9c-9 3-16 12-20 25l-2 6 5-4c9-7 16-16 17-27z" fill="var(--ink)" stroke="var(--accent)" stroke-width="1.2"/><path d="M27 34 44 13" stroke="var(--accent)" stroke-width="1"/><circle cx="23" cy="29" r="1.6" fill="var(--accent)"/><circle cx="41" cy="29" r="1.6" fill="var(--accent)"/></svg>`;
