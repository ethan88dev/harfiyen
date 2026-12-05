// Hand-edited word times (src/lib/timing.ts), without a model. Adapted from emguts/harfiyen.
//
//   npx tsx tests/timing.node.ts
//
// Exits non-zero on failure.

import type { Word } from "../src/engine";
import { formatTime, parseTime, retime, shiftAll, shiftSpan } from "../src/lib/timing";

let failed = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `\n        ${detail}`}`);
  if (!ok) failed++;
}

// Three lines of two words: 0-1, 2-3, 5-6 seconds.
const words: Word[] = [
  { text: "bir", start: 0, end: 0.5, cue: true },
  { text: "iki", start: 0.5, end: 1 },
  { text: "üç", start: 2, end: 2.5, cue: true },
  { text: "dört", start: 2.5, end: 3 },
  { text: "beş", start: 5, end: 5.5, cue: true },
  { text: "altı", start: 5.5, end: 6 },
];
const times = (ws: Word[]) => ws.map((w) => `${w.start}-${w.end}`).join(" ");

{
  const out = retime(words, 2, 2, 2.2, 4.2);
  check("the line fits the new span", times(out.slice(2, 4)) === "2.2-3.2 3.2-4.2", times(out));
  check("other lines are unchanged", out[0] === words[0] && out[4] === words[4]);
  check("text and line start are kept", out[2].text === "üç" && out[2].cue === true);
}
{
  const out = retime(words, 2, 2, 0.2, 7);
  check("does not pass its neighbours", out[2].start === 1 && out[3].end === 5, times(out));
}
{
  const out = retime(words, 3, 1, 2.8, 3.5);
  check("one word", out[3].start === 2.8 && out[3].end === 3.5, times(out));
  check("the touching previous word follows the boundary", out[2].start === 2 && out[2].end === 2.8, times(out));
}
{
  // Most transcribed words touch: a start must still move earlier, taking the boundary along.
  const out = retime(words, 3, 1, 2.3, 3);
  check("on a touching word the start is undone", out[3].start === 2.3 && out[2].end === 2.3, times(out));
  const tight = retime(words, 3, 1, 1, 3);
  check("the previous word stops at its shortest length", tight[2].start === 2 && tight[2].end === 2.05 && tight[3].start === 2.05, times(tight));
  const later = retime(words, 2, 1, 2, 2.7);
  check("the touching next word follows the boundary", later[2].end === 2.7 && later[3].start === 2.7 && later[3].end === 3, times(later));
  const gap = retime(words, 2, 1, 1.5, 2.5);
  check("the gap is kept, the line before is unchanged", gap[2].start === 1.5 && gap[1] === words[1], times(gap));
}
{
  const out = shiftSpan(words, 2, 2, 0.4);
  check("the line shifts, length the same", times(out.slice(2, 4)) === "2.4-2.9 2.9-3.4", times(out));
  const far = shiftSpan(words, 2, 2, 10);
  check("a shift stops at the next line", far[3].end === 5 && far[2].start === 4, times(far));
  const back = shiftSpan(words, 0, 2, -3);
  check("a shift does not go below zero", back[0].start === 0);
}
{
  const out = shiftAll(words, 0.25);
  check("everything shifts", out[0].start === 0.25 && out[5].end === 6.25);
  const back = shiftAll(words, -1);
  check("shifting everything stops at zero", back[0].start === 0 && back[5].end === 6);
}
check("writing times", formatTime(62.354) === "1:02.35" && formatTime(2.35) === "2.35", formatTime(62.354));
check(
  "reading times",
  parseTime("1:02.35") === 62.35 && parseTime("62,5") === 62.5 && parseTime("1:02") === 62 && isNaN(parseTime("abc")),
);

if (failed) {
  console.log(`\n${failed} failed`);
  process.exit(1);
}
console.log("\nall passed");
