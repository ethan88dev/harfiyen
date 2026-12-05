// Jump cut (src/lib/cuts.ts): finding the quiet, and file ↔ output times, without a model.
//
//   npx tsx tests/cuts.node.ts
//
// Exits non-zero on failure.

import type { Word } from "../src/engine";
import { BAND_RATE } from "../src/render/aura";
import {
  DEFAULT_JUMP_CUT,
  findCuts,
  isFiller,
  keptLength,
  keptParts,
  restoreAllCuts,
  snapToQuiet,
  toggleAllFillers,
  toggleAllGaps,
  toggleGapCut,
  toggleWordsCut,
  toFile,
  toOutput,
  wordsOutside,
  wordsThrough,
} from "../src/lib/cuts";

let failed = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `\n        ${detail}`}`);
  if (!ok) failed++;
}
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const show = (rs: { start: number; end: number }[]) => rs.map((r) => `${r.start.toFixed(2)}-${r.end.toFixed(2)}`).join(" ");

// Speech 1-2, 2.3-3 (a short pause), 5-6, and "ııı" at 6.2-6.6; the file is 8 s.
const words: Word[] = [
  { text: "bir", start: 1, end: 2 },
  { text: "iki", start: 2.3, end: 3 },
  { text: "üç", start: 5, end: 6 },
  { text: "ııı", start: 6.2, end: 6.6 },
];
const span = { start: 0, end: 8 };
const jc = { ...DEFAULT_JUMP_CUT, on: true, gap: 0.6, pad: 0.15 };

check("filler sounds", isFiller("Iıı,") && isFiller("eee") && isFiller("hmm") && !isFiller("e") && !isFiller("bir"));

{
  const cuts = findCuts(words, span, jc, new Float32Array(0));
  check(
    "without levels: start, long gaps, fillers and end are cut, short gaps stay",
    show(cuts) === "0.00-0.85 3.15-4.85 6.15-8.00",
    show(cuts),
  );
}
{
  const cuts = findCuts(words, span, { ...jc, fillers: false }, new Float32Array(0));
  check("fillers off: ııı counts as speech", show(cuts) === "0.00-0.85 3.15-4.85 6.75-8.00", show(cuts));
}
{
  // Loud where the three words are, and a cough at 4.0-4.3 the transcript does not have.
  const loud = new Float32Array(8 * BAND_RATE).fill(-14);
  const sound = (a: number, b: number) => loud.fill(-3, Math.floor(a * BAND_RATE), Math.ceil(b * BAND_RATE));
  for (const w of words.slice(0, 3)) sound(w.start, w.end);
  sound(4, 4.3);
  // The last word trails off past its end.
  sound(6, 6.4);
  const cuts = findCuts(words.slice(0, 3), span, jc, loud);
  check("sound not in the text stays, a drawn-out last word is not clipped", show(cuts) === "0.00-0.85 3.15-3.85 4.45-4.85 6.55-8.00", show(cuts));
}
check("no words, no cuts", findCuts([], span, jc, new Float32Array(0)).length === 0);
{
  const dub = [{ start: 3.2, end: 4.6 }];
  const cuts = findCuts(words, span, jc, new Float32Array(0), dub);
  check("a dubbed sentence is not cut", !cuts.some((c) => c.end > 3.2 && c.start < 4.6), show(cuts));
}

{
  const cuts = [
    { start: 0, end: 1 },
    { start: 3, end: 5 },
  ];
  const parts = keptParts(span, cuts);
  check("remaining parts", show(parts) === "1.00-3.00 5.00-8.00" && parts[1].at === 2, show(parts));
  check("output length", keptLength(parts) === 5);
  check("file → output", near(toOutput(2, parts), 1) && near(toOutput(5.5, parts), 2.5) && near(toOutput(0.5, parts), 0));
  check("inside a cut maps to the cut's place", near(toOutput(4, parts), 2));
  check("output → file", near(toFile(1, parts), 2) && near(toFile(2.5, parts), 5.5) && near(toFile(0, parts), 1));
  const out = wordsThrough(
    [
      { text: "a", start: 1.5, end: 2.5 },
      { text: "b", start: 3.5, end: 4.5 },
      { text: "c", start: 2.8, end: 5.4 },
    ],
    span,
    cuts,
  );
  check("words in output time, those in a cut dropped", show(out) === "0.50-1.50 1.80-2.40", show(out));
}
{
  const parts = keptParts({ start: 2, end: 6 }, []);
  check("no cuts: the whole section", show(parts) === "2.00-6.00" && near(toOutput(3, parts), 1));
}
{
  // Editing from the text with the global jumpCut off: deleting words and sentences, undoing, trimming silences and deleting fillers.
  const offJc = { ...DEFAULT_JUMP_CUT, on: false, gap: 0.6, pad: 0.15 };
  const w1 = toggleWordsCut(words, [1], offJc);
  check("deleting a word: the array is kept, the word struck through", w1.length === 4 && w1[1].cut === true);
  const cuts1 = findCuts(w1, span, offJc, new Float32Array(0));
  check("deleting a word: only that word is cut", show(cuts1) === "2.30-3.00", show(cuts1));
  const w1Back = toggleWordsCut(w1, [1], offJc);
  check("clicking a deleted word again brings it back", w1Back[1].cut === undefined && findCuts(w1Back, span, offJc, new Float32Array(0)).length === 0);

  // Consecutive deleted words merge into one cut.
  const wMulti = toggleWordsCut(words, [0, 1], offJc);
  const cutsMulti = findCuts(wMulti, span, offJc, new Float32Array(0));
  check("consecutive deleted words merge", show(cutsMulti) === "1.00-3.00", show(cutsMulti));

  // One-click silence trimming (a 2.0 s silence from 3.0 to 5.0 before words[2]).
  const wGap = toggleGapCut(words, 2, offJc);
  const cutsGap = findCuts(wGap, span, offJc, new Float32Array(0));
  check("one-click silence trimming", show(cutsGap) === "3.15-4.85", show(cutsGap));

  // Deleting every filler in one click, and undoing it.
  const wFillers = toggleAllFillers(words, offJc);
  const cutsFillers = findCuts(wFillers, span, offJc, new Float32Array(0));
  check("deleting every filler in one click", wFillers[3].cut === true && show(cutsFillers) === "6.20-6.60", show(cutsFillers));
  const wRestored = restoreAllCuts( toggleAllGaps(wFillers, offJc, 0) );
  check("resetting every manual cut", !wRestored.some((w) => w.cut !== undefined || w.cutGap !== undefined));

  // Moving a word boundary to the nearest silence (snapToQuiet).
  const loud = new Float32Array(8 * BAND_RATE).fill(-4);
  // A quiet dip (-18 dB) around 1.93 s (frame 96).
  loud[96] = -18;
  const snapped = snapToQuiet(loud, 2.0, 1.88, 2.04);
  check("a word boundary moves to the nearest silence", near(snapped, (96 + 0.5) / BAND_RATE), String(snapped));

  // Deleted words drop out of the caption output; the rest stay in sync.
  const keptWordList = wordsOutside(w1, cuts1);
  const syncedWords = wordsThrough(w1, span, cuts1);
  check("a deleted word is not in the captions and times shift in sync", keptWordList.length === 3 && near(syncedWords[1].start, 4.3), show(syncedWords));
}

if (failed) {
  console.log(`\n${failed} failed`);
  process.exit(1);
}
console.log("\nall passed");
