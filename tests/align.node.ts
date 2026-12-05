// A pasted text timed from a transcription (src/lib/align.ts), without a model.
// Adapted from emguts/harfiyen.
//
//   npx tsx tests/align.node.ts
//
// Exits non-zero on failure.

import type { Word } from "../src/engine";
import { buildCues } from "../src/lib/cues";
import { alignText, applySpans, looksLined, matchWords, planSpans, tapAlign, textLines, textUnits } from "../src/lib/align";

let failed = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `\n        ${detail}`}`);
  if (!ok) failed++;
}

/** Words one after another, `step` seconds each, from `at`. */
const heard = (text: string, at = 0, step = 0.5): Word[] =>
  text.split(" ").map((t, i) => ({ text: t, start: at + i * step, end: at + (i + 1) * step - 0.05 }));
const lined = (h: Word[], text: string) => alignText(h, text, { lines: true }).words;

check(
  "lines",
  JSON.stringify(textLines("[Nakarat]\nbir iki üç\n\n(x2)\n♪ dört beş\r\n")) ===
    JSON.stringify([["bir", "iki", "üç"], ["dört", "beş"]]),
);
check("short lines count as lines", looksLined("bir iki üç\ndört beş altı\nyedi sekiz"));
check(
  "paragraphs are not lines",
  !looksLined(
    "Bugün size uzun bir konuşma yapacağım ve bu konuşmada birçok konuya değineceğim, hepsini tek tek anlatacağım.\nİkinci paragraf da en az bunun kadar uzun olacak, çünkü anlatacak çok şey var ve vaktimiz de yeterli.",
  ),
);

// Misheard words still match by spelling; extra words Whisper repeats are skipped.
{
  const m = matchWords(["deniz", "kenarında", "bir", "ev"], ["denis", "kenarinda", "bir", "ev", "ev", "ev"]);
  check("a misheard word matches", JSON.stringify(m) === "[0,1,2,3]", JSON.stringify(m));
}
{
  const m = matchWords(["gel", "gel"], ["şey", "gel", "gel", "bitti"]);
  check("extra words at the start and end are skipped", JSON.stringify(m) === "[1,2]", JSON.stringify(m));
}

// Lines become caption lines; matched words keep their times.
{
  const h = heard("yollar uzun gece sessiz sabah uzak", 10);
  const out = lined(h, "Yollar uzun, gece sessiz\nSabah uzak");
  check("word count", out.length === 6);
  check("line starts", out.map((w) => !!w.cue).join() === "true,false,false,false,true,false");
  check("punctuation and capitals come from the text", out[1].text === "uzun," && out[4].text === "Sabah");
  check("a matched time is kept", out[3].start === h[3].start && out[5].end === h[5].end);
}

// Without lines, no caption lines are forced.
{
  const h = heard("yollar uzun gece sessiz sabah uzak", 10);
  const out = alignText(h, "Yollar uzun, gece sessiz\nSabah uzak", { lines: false }).words;
  check("unlined: no line starts", out.every((w) => !w.cue));
}

// A word Whisper missed is placed between its neighbours, in order.
{
  const h = heard("rüzgar eser durmadan", 0, 1);
  const out = lined(h, "rüzgar hep eser durmadan");
  const ok = out[1].start >= out[0].end && out[1].end <= out[2].start + 1e-9;
  check("a missed word fits in between", ok, JSON.stringify(out));
}

// A line Whisper did not hear at all goes between its neighbours.
{
  const h = [...heard("ilk satır burada", 0), ...heard("son satır şurada", 30)];
  const out = lined(h, "ilk satır burada\nduyulmayan bir satır\nson satır şurada");
  const mid = out.slice(3, 6);
  const ok = mid[0].start >= out[2].end && mid[2].end < out[6].start;
  check("an unheard line fits in between", ok, JSON.stringify(mid));
}

// Times never go back.
{
  const h = heard("a b c d e f g h", 0, 0.3);
  const out = lined(h, "x a y b z\nc q r d\ne f g h s t");
  const ok = out.every((w, i) => w.end >= w.start && (i === 0 || w.start >= out[i - 1].start));
  check("times move forward", ok);
}

// A repeated intro line Whisper barely heard: the few short words it did hear
// must not pull every repeat into the first second.
{
  const intro = Array.from({ length: 8 }, () => "biz bu yolu hep birlikte yürüdük").join("\n");
  const h = [
    ...heard("biz bu", 0, 0.4),
    ...heard("kalbimiz hafif şimdi", 30, 0.6),
    ...heard("gece boyunca dans", 40, 0.6),
  ];
  const out = lined(h, `${intro}\nkalbimiz hafif şimdi\ngece boyunca dans`);
  const lastIntro = out[8 * 6 - 1];
  const verse = out[8 * 6];
  const lineStarts = out.filter((w) => w.cue).slice(0, 8).map((w) => w.start);
  const paced = lineStarts.every((t, n) => n === 0 || t - lineStarts[n - 1] > 2);
  check("a repeated intro is not squeezed", paced && lastIntro.end <= verse.start, JSON.stringify(lineStarts));
  check("keeps the next line's time", verse.start === 30);
}

// A part not in the text (another language) sits between two lines: the
// unheard line follows the previous one at speaking pace, not spread over it.
{
  const h = [...heard("ilk satır burada", 0), ...heard("lorem ipsum dolor sit amet", 10), ...heard("son satır şurada", 30)];
  const out = lined(h, "ilk satır burada\nduyulmayan bir satır\nson satır şurada");
  check("does not spread over a part in another language", out[5].end < 10, JSON.stringify(out.slice(3, 6)));
}

// A long talk: matched block by block, every word in order, misheard words still placed.
{
  const vocab = ["deniz", "kenarında", "güneş", "batarken", "yürüdük", "konuştuk", "sustuk", "güldük", "baktık", "düşündük"];
  const said = Array.from({ length: 3000 }, (_, i) => `${vocab[i % vocab.length]}${Math.floor(i / vocab.length)}`);
  // Whisper misheard every seventh word and dropped every thirteenth.
  const h: Word[] = [];
  said.forEach((w, i) => {
    if (i % 13 === 5) return;
    h.push({ text: i % 7 === 3 ? w.replace("e", "a") : w, start: i * 0.4, end: i * 0.4 + 0.35 });
  });
  const t0 = performance.now();
  const t = alignText(h, said.join(" "), { lines: false });
  const ms = performance.now() - t0;
  const anchored = t.anchored.filter(Boolean).length;
  check("long text: most words match", anchored > said.length * 0.9, `${anchored}/${said.length}`);
  check("long text: times right", t.words[2000].start === 800, String(t.words[2000].start));
  check("long text: fast", ms < 5000, `${Math.round(ms)} ms`);
}

// Caption styles break at aligned lines.
{
  const words: Word[] = [
    { text: "bir", start: 0, end: 0.3, cue: true },
    { text: "iki", start: 0.3, end: 0.6 },
    { text: "üç", start: 0.6, end: 0.9, cue: true },
    { text: "dört", start: 0.9, end: 1.2 },
  ];
  const cues = buildCues(words);
  check("captions break at the line", cues.length === 2 && cues[1].words[0].text === "üç");
}

// Taps: each line starts where it was tapped; heard words inside it keep their times.
{
  const h = heard("mavi deniz uzakta", 12, 0.5);
  const t = tapAlign(h, "bir zamanlar burada\nmavi deniz uzakta\nson söz", [2, 12, 20], { lines: true });
  const w = t.words;
  check("a tap starts a line", w[0].start === 2 && w[3].start === 12 && w[6].start === 20);
  check("a line takes the time heard inside it", w[4].start === h[1].start && t.anchored[4]);
  check("an untapped word does not pass the next line", w[2].end <= 12, JSON.stringify(w.slice(0, 3)));
  check("a tap marks the line start", w[0].cue === true && w[3].cue === true);
}
{
  const t = tapAlign([], "ilk satır\nikinci satır\nüçüncü satır", [1, 5], { lines: true });
  check("an untapped line lines up before the next", t.words[4].start >= t.words[3].end && t.words[4].start < 9);
}
// Without lines, sentences are tapped.
{
  const units = textUnits("Bir iki üç. Dört beş!\nAltı yedi", false);
  check("unlined: units are sentences", JSON.stringify(units) === JSON.stringify([["Bir", "iki", "üç."], ["Dört", "beş!"], ["Altı", "yedi"]]), JSON.stringify(units));
  const t = tapAlign([], "Bir iki üç. Dört beş!", [3, 8], { lines: false });
  check("unlined: a sentence starts on a tap", t.words[0].start === 3 && t.words[3].start === 8 && t.words.every((w) => !w.cue));
}

// Audio spans: a few lines each, at most 30 s; an unmatched line looks between its neighbours.
{
  const words: Word[] = [
    { text: "a", start: 1, end: 1.5, cue: true },
    { text: "b", start: 1.5, end: 2 },
    { text: "c", start: 3, end: 3.5, cue: true },
    { text: "d", start: 50, end: 50.5, cue: true },
  ];
  const timing = { words, anchored: [true, true, false, true] };
  const spans = planSpans(timing, 60);
  const plan = spans.map((x) => [x.start, x.end, x.first, x.last].join(" ")).join(" | ");
  check("audio spans", plan === "0 3 0 1 | 2 31 2 2 | 49 51.5 3 3", plan);
  check("a span is at most 30 seconds", spans.every((x) => x.end - x.start <= 30));

  const ok = applySpans(timing, spans, [
    [
      { start: 1.1, end: 1.4 },
      { start: 1.6, end: 1.9 },
    ],
    [{ start: 8, end: 8.5 }],
    null,
  ]);
  check("the time from the audio is applied", ok[0].start === 1.1 && ok[2].start === 8 && ok[3].start === 50);
  const far = applySpans(timing, spans, [
    [
      { start: 20, end: 20.4 },
      { start: 21, end: 21.4 },
    ],
    null,
    null,
  ]);
  check("a span that strays from the evidence is rejected", far[0].start === 1 && far[1].start === 1.5);
}

// Without caption lines, sentences stand in for lines.
{
  const words: Word[] = [
    { text: "Bir", start: 1, end: 1.5 },
    { text: "iki.", start: 1.5, end: 2 },
    { text: "Üç", start: 50, end: 50.5 },
    { text: "dört.", start: 50.5, end: 51 },
  ];
  const spans = planSpans({ words, anchored: [true, true, true, true] }, 60);
  check("unlined: sentences are separate spans", spans.length === 2 && spans[1].first === 2, JSON.stringify(spans));
}

let threw = false;
try {
  lined(heard("bir iki"), "\n\n");
} catch {
  threw = true;
}
check("empty text is an error", threw);

if (failed) {
  console.log(`\n${failed} failed`);
  process.exit(1);
}
console.log("\nall passed");
