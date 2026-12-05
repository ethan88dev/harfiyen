// Harfiyen as an MCP server over stdio. Audio and video stay on this computer, as in the web app.

import { copyFileSync, existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import type { Word } from "../../src/engine";
import type { MtLang } from "../../src/engine/languages";
import { alignText } from "../../src/lib/align";
import { buildCues, importedCues, SUBTITLE_RULES } from "../../src/lib/cues";
import {
  DEFAULT_JUMP_CUT,
  findCuts,
  isFiller,
  keptLength,
  keptParts,
  restoreAllCuts,
  toggleGapCut,
  toggleWordsCut,
  wordGap,
  wordsThrough,
} from "../../src/lib/cuts";
import { censorWords, clearBleeps, toggleWordsBleep, type Censor } from "../../src/lib/bleep";
import { replaceRange } from "../../src/lib/edit";
import { toJson, toSrt, toText, toVtt } from "../../src/lib/exporters";
import { findMatches, replaceMatches } from "../../src/lib/find";
import { clock } from "../../src/lib/format";
import { assign, labelWords, merge, rename } from "../../src/lib/speakers";
import { parseSubtitles } from "../../src/lib/subtitles";
import { retime, shiftAll, shiftSpan } from "../../src/lib/timing";
import { wordsIn } from "../../src/lib/trim";
import { writeNumbers } from "../../src/lib/numbers";
import { sourceKey } from "../../src/lib/translation";
import { renderCaptions, DEFAULT_CAPTIONS, type RenderOptions } from "./captions";
import { findChrome, missingChrome } from "./chrome";
import { renderChrome, type ChromeStyle } from "./chromeCaptions";
import * as jobs from "./jobs";
import { fontIdOf, lookOf, saveLookToApp } from "./appstyle";
import { dubBySentence, dubKey, dubLines, dubWavPath, loadDub, placeLines, removeDub, saveDub, speak, timeToDub, wordsFromText, writeDubWav, type DubMeta } from "./dub";
import { BUNDLED } from "./fonts";
import { download, plan } from "./download";
import { installed, isReady, SPEECH_MODELS, UNIT_IDS, UNITS } from "./models";
import { fitVoice, OWN_VOICE, speaker, VOICE_INFO, type SpeakContext, type Voice, type VoiceLang, type VoiceModel } from "./voices";
import { voiceReferences } from "../../src/lib/voiceRefs";
import { readTerms } from "../../src/lib/vocabulary";
import { METHODS, planCuts, punctuate, tellSpeakers, transcribe, translate, waveformOf } from "./pipeline";
import { isMtLang, LANG_NAMES, MT_LANGS, SPEECH_CODES } from "./lang";
import { PROJECT_EXT, readProject, writeProject } from "./project";
import { probe } from "./audio";
import { describeFaces, findFaces, keepFaces, savedFaces } from "./faces";
import * as store from "./transcript";
import type { Transcript } from "./transcript";

// stdout carries the protocol: anything printed there would corrupt it.
console.log = console.error;

// onnxruntime turns float16 data into a Float16Array where the runtime has one (Node 26), and onnxruntime-node's
// binding cannot read that yet. Without it float16 stays a Uint16Array, as on older Node. Before any tensor is made.
delete (globalThis as { Float16Array?: unknown }).Float16Array;

// The package's own version: package.json sits one level up from both src/server.ts and dist/server.js.
const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string };
const server = new McpServer({ name: "harfiyen", version });

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });
const fail = (e: unknown) => ({ isError: true, content: [{ type: "text" as const, text: e instanceof Error ? e.message : String(e) }] });
const abs = (p: string) => resolve(p.replace(/^~(?=\/)/, process.env.HOME ?? "~"));

type Extra = { _meta?: { progressToken?: string | number }; signal?: AbortSignal; sendNotification: (n: never) => Promise<void> };

/** Runs heavy work as a job: waits for it, sending progress to the client, or hands back the job id. */
async function heavy(tool: string, extra: Extra, background: boolean | undefined, work: (report: jobs.Report) => Promise<string>) {
  let last = 0;
  const token = extra._meta?.progressToken;
  const { job, done } = jobs.start(tool, work, (j) => {
    const now = Date.now();
    if (token === undefined || now - last < 1000) return;
    last = now;
    void extra
      .sendNotification({ method: "notifications/progress", params: { progressToken: token, progress: Math.round(j.progress * 100), total: 100, message: j.message } } as never)
      .catch(() => {});
  });
  if (background) return text(`Đã bắt đầu job: ${job.id}. Xem tiến độ bằng job_status, dừng bằng cancel_job.`);
  const onAbort = () => jobs.cancel(job.id);
  extra.signal?.addEventListener("abort", onAbort, { once: true });
  const finished = await done.finally(() => extra.signal?.removeEventListener("abort", onAbort));
  if (finished.state === "cancelled") return fail(jobs.CANCELLED);
  return finished.state === "error" ? fail(finished.error) : text(finished.result ?? "");
}

const view = (t: Transcript, language: "transcript" | "translation" = "transcript"): Word[] => {
  if (language === "translation") {
    if (!t.translation) throw new Error("Transcript này chưa có bản dịch; hãy chạy translate trước.");
    return labelWords(t.translation.words, t.speakers);
  }
  return labelWords(t.words, t.speakers);
};

/** The translation was made from other words than the transcript has now (the app says the same). */
const stale = (t: Transcript) => !!t.translation && t.translation.source !== sourceKey(t.words);

const summary = (t: Transcript) => {
  const inSpan = t.range ? wordsIn(t.words, t.range).length : t.words.length;
  const words = t.range && inSpan !== t.words.length ? `${inSpan}/${t.words.length} kelime` : `${t.words.length} kelime`;
  const cutCount = t.words.filter((w) => w.cut).length;
  const gapCount = t.words.filter((w) => w.cutGap).length;
  const cuts = cutCount || gapCount ? ` (${[cutCount && `${cutCount} từ bị cắt`, gapCount && `${gapCount} khoảng lặng đã rút ngắn`].filter(Boolean).join(", ")})` : "";
  const bleepCount = t.words.filter((w) => w.bleep).length;
  const bleeps = bleepCount ? ` (${bleepCount} kelime bip'li)` : "";
  const span = t.range ? `  ${clock(t.range.start)}–${clock(t.range.end)}/${clock(t.duration)}` : `  ${clock(t.duration)}`;
  return (
    `${t.id}  ${t.name}  ${words}${cuts}${bleeps}${span}  ${t.lang}${t.model ? `  ${t.model}` : ""}` +
    `${t.translation ? (stale(t) ? "  bản dịch cũ" : "  có bản dịch") : ""}${t.speakers ? `  ${t.speakers.names.length} người nói` : ""}`
  );
};

function render(t: Transcript, format: "lines" | "text" | "srt" | "vtt" | "json", language: "transcript" | "translation", full = false): string {
  const all = view(t, language);
  const range = full ? null : (t.range ?? null);
  const names = t.speakers?.names;
  if (format === "lines") {
    // Word indices stay the whole transcript's so edit_words, cut_words and retime_words can address them.
    const spanStart = range?.start ?? 0;
    const cues = importedCues(all) ?? buildCues(all, SUBTITLE_RULES);
    return cues
      .filter((c) => !range || (c.end > range.start && c.start < range.end))
      .map((c) => {
        const textParts = c.words.map((w, i) => {
          const idx = c.first + i;
          const g = wordGap(all, idx, spanStart);
          const gapNote =
            g >= 0.6 || w.cutGap !== undefined
              ? `${w.cutGap ? `[~⏸ ${g.toFixed(1)}s~] ` : `[⏸ ${g.toFixed(1)}s] `}`
              : "";
          const wordText = w.cut ? `~${w.text}~` : w.bleep ? `♪${w.text}♪` : w.text;
          return `${gapNote}${wordText}`;
        });
        return `[${c.first}..${c.first + c.words.length - 1}] ${clock(c.start)} ${textParts.join(" ")}`;
      })
      .join("\n");
  }
  const span = range ?? { start: 0, end: t.duration || (all.at(-1)?.end ?? 0) };
  const hasCuts = !full && t.words.some((w) => w.cut === true || w.cutGap === true);
  const cuts = hasCuts ? findCuts(t.words, span, { ...DEFAULT_JUMP_CUT, on: false }, new Float32Array(0)) : [];
  const words = cuts.length ? wordsThrough(all, span, cuts) : wordsIn(all, range, true);
  const duration = cuts.length ? keptLength(keptParts(span, cuts)) : range ? range.end - range.start : t.duration;
  // Bleeped words come out as the project's captions show them (stars unless it says otherwise); the translation has no flags.
  const censor = ((t.app?.settings as { censor?: Censor } | undefined)?.censor ?? "stars") as Censor;
  const shown = language === "translation" ? words : censorWords(words, censor, false);
  const cues = () => importedCues(shown) ?? buildCues(shown, SUBTITLE_RULES);
  switch (format) {
    case "srt":
      return toSrt(cues(), names);
    case "vtt":
      return toVtt(cues(), names);
    case "text":
      return toText(shown, names);
    case "json":
      return toJson(shown, { id: t.id, name: t.name, lang: language === "translation" ? t.translation?.lang : t.lang, duration }, names);
  }
}

const trimmed = (s: string, max: number) => (s.length > max ? `${s.slice(0, max)}\n… (${s.length - max} ký tự nữa; có thể tăng max_chars)` : s);

const Format = z.enum(["lines", "text", "srt", "vtt", "json"]);
const SPEECH_LANGS_HELP = SPEECH_CODES.map((c) => `${c}: ${LANG_NAMES[c]}`).join(", ");
const MT_CODES = MT_LANGS as unknown as [string, ...string[]];
const Language = z.enum(["transcript", "translation"]).default("transcript");
const Background = z.boolean().optional().describe("true: job chạy nền, xem bằng job_status");

server.registerTool(
  "status",
  {
    title: "Durum",
    description: "Cho biết model nào đã có trên đĩa, các model còn thiếu có thể tải về (kèm dung lượng), ffmpeg đã được cài chưa và các transcript đã lưu.",
    inputSchema: {},
  },
  async () => {
    const ok = await probe("/dev/null").then(() => true, (e: Error) => !/không chạy được/.test(e.message));
    const m = installed();
    return text(
      JSON.stringify(
        {
          ffmpeg: ok,
          chrome: findChrome(),
          ...m,
          voices: Object.fromEntries((Object.keys(VOICE_INFO) as VoiceModel[]).map((v) => [v, { ...VOICE_INFO[v], installed: isReady(`voice-${v}`) }])),
          fonts: BUNDLED.map((f) => f.family),
          transcripts: store.list().length,
        },
        null,
        2,
      ),
    );
  },
);

server.registerTool(
  "download_models",
  {
    title: "Modelleri indir",
    description:
      "Tải các model còn thiếu từ model server về máy này (status liệt kê model thiếu kèm dung lượng). Dung lượng tải có thể lên tới hàng trăm MB; " +
      "KHÔNG tải khi NGƯỜI DÙNG CHƯA ĐỒNG Ý. Nếu client hỏi được người dùng, tool sẽ tự hỏi xác nhận; nếu không, hãy hỏi người dùng trước, đồng ý thì gọi với onay: true. " +
      "Nếu gọi mà không có onay, tool chỉ cho biết sẽ tải gì và dung lượng bao nhiêu.",
    inputSchema: {
      models: z.array(z.enum(UNIT_IDS)).min(1).describe("Các model cần tải: " + Object.values(UNITS).map((u) => `${u.id} (${u.name}, ~${u.mb} MB)`).join("; ")),
      onay: z.boolean().optional().describe("true nếu người dùng đã đồng ý rõ ràng với lần tải này"),
      background: Background,
    },
  },
  async (a, extra) => {
    try {
      const p = await plan(a.models);
      if (!p.units.length) return text("Tất cả model được yêu cầu đều đã được cài.");
      const mb = Math.ceil(p.bytes / 1e6);
      const list = p.units.map((u) => `- ${u.name} (~${u.mb} MB)`).join("\n");
      const summary = `${list}\nTổng cộng khoảng ${mb} MB, sẽ tải vào: ${p.root}`;
      let agreed = false;
      if (server.server.getClientCapabilities()?.elicitation) {
        // The client asks the user itself, so the answer does not pass through the model.
        try {
          const r = await server.server.elicitInput({
            message: `Tải các model sau?\n${summary}`,
            requestedSchema: { type: "object", properties: { onay: { type: "boolean", title: "Tải về", description: `Sẽ tải ${mb} MB` } }, required: ["onay"] },
          });
          if (r.action !== "accept" || r.content?.onay !== true) return text("Người dùng không đồng ý tải; chưa tải gì cả.");
          agreed = true;
        } catch {
          // The client could not show the question; fall back to asking through the conversation.
        }
      }
      if (!agreed && a.onay !== true) {
        return text(`Cần người dùng đồng ý để tải:\n${summary}\nHãy hỏi người dùng; nếu đồng ý, gọi lại tool này với cùng các model và onay: true. Chưa tải gì cả.`);
      }
      return await heavy("download_models", extra, a.background, async (report) => {
        await download(p, report);
        return `Đã tải:\n${list}`;
      });
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "transcribe",
  {
    title: "Chuyển thành văn bản",
    description:
      "Chuyển một file âm thanh hoặc video thành văn bản có thời gian từng từ. Kết quả của Seda được thêm dấu câu, chữ hoa và viết số. Whisper chạy chậm trên CPU (có thể lâu hơn thời gian thực). Kết quả là một ID transcript; các tool khác làm việc với ID đó.",
    inputSchema: {
      file: z.string().describe("Đường dẫn file âm thanh hoặc video"),
      model: z.enum(["seda", "mihu", "duyu", "whisper-turbo", "whisper-turbo-q4"]).default("seda").describe("seda, mihu (nhanh, nhỏ) và duyu chỉ hỗ trợ tiếng Thổ Nhĩ Kỳ; Whisper hỗ trợ 31 ngôn ngữ"),
      lang: z.enum(SPEECH_CODES).default("tr").describe(`Ngôn ngữ trong video (${SPEECH_LANGS_HELP}); ngoài tiếng Thổ Nhĩ Kỳ chỉ Whisper hỗ trợ`),
      accuracy: z.enum(["fast", "balanced", "best"]).default("best").describe("Chỉ Seda: Nhanh, Cân bằng, Chính xác nhất"),
      start: z.number().min(0).optional().describe("Bắt đầu, giây"),
      end: z.number().min(0).optional().describe("Kết thúc, giây"),
      punctuate: z.boolean().default(true).describe("Dấu câu và chữ hoa (cho Seda)"),
      numbers: z.enum(["rule", "all", "keep"]).default("rule").describe("rule: 1–9 viết bằng chữ, từ 10 trở lên bằng chữ số; all: tất cả bằng chữ số; keep: giữ nguyên"),
      terms: z
        .array(z.object({ text: z.string().describe("Cách viết: \"Losomatirid\", \"iPhone\", \"Özcan Çelik\""), heard: z.array(z.string()).optional().describe("Các dạng model viết sai (\"lo so ma tirit\"); sau khi chuyển xong sẽ được thay bằng text") }))
        .max(300)
        .optional()
        .describe("Từ riêng: tên và thuật ngữ model không biết. Model coi đây là các từ được mong đợi; khi chuyển xong, cách viết sai được sửa, trong tiếng Thổ Nhĩ Kỳ hậu tố sau tên được viết với dấu nháy (\"Harfiyen'in\"). Được lưu vào project và chuyển sang ứng dụng bằng export_project"),
      name: z.string().optional(),
      background: Background,
    },
  },
  (a, extra) =>
    heavy("transcribe", extra as unknown as Extra, a.background, async (report) => {
      const file = abs(a.file);
      const terms = readTerms(a.terms);
      const { words, duration, fixes } = await transcribe({ ...a, file, terms }, report);
      const t = store.create({
        name: a.name ?? basename(file, extname(file)),
        source: file,
        range: a.start !== undefined || a.end !== undefined ? { start: a.start ?? 0, end: Math.min(a.end ?? duration, duration) } : undefined,
        duration,
        model: SPEECH_MODELS[a.model].name,
        modelId: a.model,
        method: METHODS[a.accuracy],
        lang: a.lang,
        words,
        ...(terms && { app: { terms } }),
      });
      const lines = render(t, "lines", "transcript");
      const note = terms ? `\nTừ riêng: ${terms.length} từ, đã sửa ở ${fixes} chỗ.` : "";
      return `${summary(t)}${note}\n\n${trimmed(lines, 4000)}`;
    }),
);

server.registerTool(
  "import_subtitles",
  {
    title: "Mở SRT / VTT",
    description: "Mở một file SRT hoặc VTT có sẵn làm transcript. Các dòng và thời gian được giữ nguyên. Có thể truyền source cho video nếu muốn.",
    inputSchema: {
      path: z.string(),
      source: z.string().optional().describe("File video hoặc âm thanh của phụ đề này"),
      lang: z.enum(SPEECH_CODES).default("tr"),
    },
  },
  async (a) => {
    try {
      const bytes = readFileSync(abs(a.path));
      let content: string;
      try {
        content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      } catch {
        content = new TextDecoder("windows-1254").decode(bytes);
      }
      const words = parseSubtitles(content);
      const source = a.source ? abs(a.source) : undefined;
      const duration = source ? (await probe(source)).duration : (words.at(-1)?.end ?? 0);
      const t = store.create({ name: basename(a.path, extname(a.path)), source, duration, lang: a.lang, words, imported: basename(a.path) });
      return text(summary(t));
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "import_project",
  {
    title: "Mở project Harfiyen",
    description:
      "Mở một file project .harfiyen đã lưu trong ứng dụng web làm transcript: gồm các từ, bản dịch, người nói và đoạn đã chọn. Project không chứa file media; nếu không truyền source, tên media đã lưu của project sẽ được tìm cạnh file, không thấy thì truyền bằng set_source. Kiểu phụ đề và khung hình của ứng dụng được giữ lại, không mất khi ghi project trở lại.",
    inputSchema: {
      path: z.string().describe("Đường dẫn file .harfiyen"),
      source: z.string().optional().describe("File âm thanh hoặc video của project"),
    },
  },
  async (a) => {
    try {
      const file = abs(a.path);
      const t = store.create(readProject(readFileSync(file, "utf8"), file, a.source ? abs(a.source) : undefined));
      const note = t.source ? "" : "\nKhông tìm thấy file media: cần set_source để tách người nói, cắt khoảng lặng và tạo video.";
      return text(`${summary(t)}${note}`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "set_source",
  {
    title: "Gắn file media",
    description: "Đặt file âm thanh hoặc video cho transcript (ví dụ khi không tìm thấy lúc mở project).",
    inputSchema: { id: z.string(), source: z.string() },
  },
  async (a) => {
    try {
      const t = store.load(a.id);
      const file = abs(a.source);
      const info = await probe(file);
      if (!info.hasAudio) throw new Error("File này không có kênh âm thanh.");
      t.source = file;
      t.duration = info.duration;
      store.save(t);
      return text(`Đã gắn: ${file} (${clock(info.duration)})`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "set_range",
  {
    title: "Chọn đoạn",
    description:
      "Chọn đoạn của transcript sẽ được xử lý và xuất; không chuyển lại thành văn bản. Truyền theo giây (start, end) hoặc theo thứ tự từ trong kết quả get_transcript lines / find_text (first và last hoặc count). render_captions, dub, plan_jump_cut, tell_speakers và export_transcript chỉ xử lý đoạn này; clear=true quay về toàn bộ file. Hoàn tác được bằng undo.",
    inputSchema: {
      id: z.string(),
      start: z.number().min(0).optional().describe("Bắt đầu, giây"),
      end: z.number().min(0).optional().describe("Kết thúc, giây"),
      first: z.number().int().min(0).optional().describe("Thứ tự của từ bắt đầu (từ 0)"),
      last: z.number().int().min(0).optional().describe("Thứ tự của từ kết thúc (bao gồm)"),
      count: z.number().int().min(1).optional().describe("Số từ tính từ first (thay cho last)"),
      pad: z.number().min(0).default(0.15).describe("Khoảng đệm trước từ đầu và sau từ cuối khi truyền thứ tự từ (first), giây"),
      clear: z.boolean().default(false).describe("true: bỏ đoạn đã chọn, quay về toàn bộ file"),
    },
  },
  async (a) => {
    try {
      const t = store.load(a.id);
      const max = t.duration || (t.words.at(-1)?.end ?? 0);
      if (a.clear) {
        if (!t.range) return text(`Toàn bộ file đã được chọn sẵn (${clock(max)}).`);
        store.checkpoint(t, "set_range (toàn bộ)");
        t.range = undefined;
        store.save(t);
        return text(`Đã bỏ đoạn đã chọn.\n${summary(t)}`);
      }
      let start = a.start;
      let end = a.end;
      if (a.first !== undefined) {
        if (!t.words.length) throw new Error("Transkriptte kelime yok.");
        const last = a.last ?? (a.count !== undefined ? a.first + a.count - 1 : a.first);
        if (a.first >= t.words.length || last >= t.words.length || last < a.first) {
          throw new Error(`Khoảng từ ${a.first}..${last} không hợp lệ (0..${t.words.length - 1}).`);
        }
        start = start ?? Math.max(0, t.words[a.first].start - a.pad);
        end = end ?? Math.min(max, t.words[last].end + a.pad);
      }
      if (start === undefined && end === undefined) {
        throw new Error("start, end, first ya da clear=true verilmeli.");
      }
      const s = Math.max(0, start ?? t.range?.start ?? 0);
      const e = Math.min(max, end ?? t.range?.end ?? max);
      if (e <= s) throw new Error(`Kết thúc (${e.toFixed(2)} giây) phải lớn hơn bắt đầu (${s.toFixed(2)} giây).`);
      const whole = s <= 0.01 && e >= max - 0.01;
      const next = whole ? undefined : { start: Math.round(s * 1000) / 1000, end: Math.round(e * 1000) / 1000 };
      store.checkpoint(t, next ? `set_range ${clock(next.start)}–${clock(next.end)}` : "set_range (toàn bộ)");
      t.range = next;
      store.save(t);
      const lines = render(t, "lines", "transcript");
      return text(`${summary(t)}${lines ? `\n\n${trimmed(lines, 4000)}` : ""}`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "export_project",
  {
    title: "Lưu thành project Harfiyen",
    description:
      "Ghi transcript vào một file project .harfiyen mà ứng dụng web mở được. File media không nằm trong project; khi mở project trong ứng dụng, file sẽ được gắn lại. Nếu có media, dạng sóng âm thanh và dữ liệu aura cũng được tính và thêm vào (không thêm với transcript đã chọn đoạn).",
    inputSchema: {
      id: z.string(),
      output: z.string().describe(`Đường dẫn file sẽ ghi (${PROJECT_EXT})`),
      waveform: z.boolean().default(true).describe("Tính dạng sóng và mức âm lượng từ media"),
      background: Background,
    },
  },
  (a, extra) =>
    heavy("export_project", extra as unknown as Extra, a.background, async (report) => {
      const t = store.load(a.id);
      const out = abs(a.output.endsWith(PROJECT_EXT) ? a.output : a.output + PROJECT_EXT);
      const wave = a.waveform && t.source && !t.range ? await waveformOf(t.source, t.duration, report) : undefined;
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, writeProject(t, wave));
      return `Đã ghi: ${out}${wave ? "" : "\nChưa thêm dạng sóng; ứng dụng sẽ tự đọc khi media được gắn."}`;
    }),
);

server.registerTool(
  "list_transcripts",
  { title: "Các transcript", description: "Liệt kê các transcript đã lưu.", inputSchema: {} },
  async () => text(store.list().map(summary).join("\n") || "Chưa có transcript nào được lưu."),
);

server.registerTool(
  "rename_transcript",
  {
    title: "Đổi tên transcript",
    description: "Đổi tên transcript (hiện trong project .harfiyen và kết quả của list_transcripts).",
    inputSchema: { id: z.string(), name: z.string().min(1) },
  },
  async (a) => {
    try {
      const t = store.load(a.id);
      t.name = a.name.trim();
      store.save(t);
      return text(summary(t));
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "delete_transcript",
  {
    title: "Transkripti sil",
    description: "Xóa khỏi đĩa một transcript đã lưu, lịch sử chỉnh sửa và file âm thanh lồng tiếng (dub) nếu có. File media gốc không bị đụng đến.",
    inputSchema: { id: z.string() },
  },
  async (a) => {
    try {
      const t = store.remove(a.id);
      removeDub(t.id);
      return text(`Silindi: ${t.id}  ${t.name}`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "get_transcript",
  {
    title: "Transkripti oku",
    description:
      "Đọc transcript. lines: mỗi dòng kèm khoảng từ và thời gian (edit_words và set_range làm việc với các khoảng này); cũng có text, srt, vtt, json. Nếu đã chọn đoạn (set_range) thì chỉ trả về đoạn đó, full=true trả về toàn bộ transcript. language=translation trả về bản dịch.",
    inputSchema: {
      id: z.string(),
      format: Format.default("lines"),
      language: Language,
      full: z.boolean().default(false).describe("true: hiện toàn bộ transcript dù đã chọn đoạn"),
      max_chars: z.number().int().positive().default(20000),
    },
  },
  async (a) => {
    try {
      const t = store.load(a.id);
      const warn = a.language === "translation" && stale(t) ? "Lưu ý: Transcript đã thay đổi sau khi dịch; bản dịch đã cũ. Làm mới bằng translate.\n\n" : "";
      return text(warn + trimmed(render(t, a.format, a.language, a.full), a.max_chars));
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "export_transcript",
  {
    title: "Xuất",
    description: "Ghi transcript ra file SRT, VTT, văn bản thuần hoặc JSON có thời gian từng từ. Nếu đã chọn đoạn (set_range) thì chỉ ghi đoạn đó, bắt đầu từ 0:00; full=true ghi toàn bộ transcript.",
    inputSchema: {
      id: z.string(),
      format: z.enum(["srt", "vtt", "text", "json"]),
      language: Language,
      full: z.boolean().default(false).describe("true: ghi toàn bộ transcript dù đã chọn đoạn"),
      output: z.string().describe("Đường dẫn file sẽ ghi"),
    },
  },
  async (a) => {
    try {
      const t = store.load(a.id);
      const out = abs(a.output);
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, render(t, a.format, a.language, a.full));
      return text(`Đã ghi: ${out}`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "edit_words",
  {
    title: "Sửa từ",
    description:
      "Thay các từ trong khoảng [đầu..cuối] của kết quả get_transcript lines bằng văn bản được truyền vào; thời gian của các từ không đổi được giữ nguyên. Dùng để sửa lỗi chính tả; để cắt từ, câu hoặc đoạn khỏi video hãy dùng cut_words.",
    inputSchema: { id: z.string(), first: z.number().int().min(0), count: z.number().int().min(1), text: z.string() },
  },
  async (a) => {
    try {
      const t = store.load(a.id);
      if (a.first >= t.words.length) throw new Error(`Thứ tự từ ${a.first} nằm ngoài khoảng (0..${t.words.length - 1}).`);
      store.checkpoint(t, `edit_words ${a.first}..${a.first + a.count - 1}`);
      t.words = replaceRange(t.words, a.first, a.count, a.text);
      store.save(t);
      return text(`Đã cập nhật. ${summary(t)}`);
    } catch (e) {
      return fail(e);
    }
  },
);

const CutRangeSchema = z.object({
  first: z.number().int().min(0).optional().describe("Thứ tự của từ bắt đầu (từ 0)"),
  last: z.number().int().min(0).optional().describe("Thứ tự của từ kết thúc (bao gồm)"),
  count: z.number().int().min(1).optional().describe("Số từ tính từ first (thay cho last)"),
  start: z.number().min(0).optional().describe("Thời điểm bắt đầu, giây (thay cho thứ tự từ)"),
  end: z.number().min(0).optional().describe("Thời điểm kết thúc, giây"),
});

server.registerTool(
  "cut_words",
  {
    title: "Dựng từ văn bản (cắt từ, đoạn, khoảng lặng và nhiều clip)",
    description:
      "Cắt video dựa trên transcript; các từ không bị xóa mà được đánh dấu gạch ngang (~từ~), và khi chạy render_captions / export_transcript các phần này được bỏ qua trong một lượt (single-pass), phần còn lại được nối với nhau.\n" +
      "- mode='keep_only': Dùng để chọn nhiều đoạn quan trọng ở các chỗ khác nhau trong video và làm một clip tóm tắt (ví dụ Reels/Shorts 30 giây). Cắt mọi từ nằm ngoài các ranges được truyền và thu hẹp khoảng ngoài (range) từ từ đầu tiên đến từ cuối cùng được giữ; nhờ đó render_captions nối tất cả các phần trong một lượt render.\n" +
      "- mode='cut': Bỏ các từ/câu trong ranges được truyền khỏi video.\n" +
      "- mode='restore': Khôi phục các từ đã cắt trong ranges được truyền.\n" +
      "- mode='reset': Đặt lại mọi chỗ cắt từ và khoảng lặng làm bằng tay.\n" +
      "Ngoài ra, có thể rút gọn trong một lần gọi: mọi âm đệm ('ııı', 'eee', 'hmm') bằng fillers=true, các khoảng lặng dài bằng silences=true, khoảng lặng trước các từ cụ thể bằng gap_before. Hoàn tác bằng undo.",
    inputSchema: {
      id: z.string(),
      mode: z.enum(["cut", "keep_only", "restore", "reset"]).default("cut"),
      ranges: z.array(CutRangeSchema).optional().describe("Các khoảng từ/thời gian cần cắt hoặc giữ"),
      fillers: z.boolean().optional().describe("true: cắt mọi âm đệm ('ııı', 'eee', 'hmm'); false: khôi phục"),
      silences: z.boolean().optional().describe("true: rút ngắn mọi khoảng lặng dài hơn min_gap; false: khôi phục"),
      min_gap: z.number().min(0.2).default(0.6).describe("Khoảng lặng ngắn nhất sẽ được rút ngắn khi silences=true, giây"),
      gap_before: z.array(z.number().int().min(0)).optional().describe("Thứ tự các từ có khoảng lặng phía trước cần rút ngắn (khôi phục nếu mode=restore)"),
      pad: z.number().min(0).default(0.15).describe("Khoảng đệm trước từ đầu và sau từ cuối ở chế độ keep_only, giây"),
    },
  },
  async (a) => {
    try {
      const t = store.load(a.id);
      if (!t.words.length) throw new Error("Transkriptte kelime yok.");
      const maxTime = t.duration || (t.words.at(-1)?.end ?? 0);
      const jc = { ...DEFAULT_JUMP_CUT, on: false, gap: a.min_gap, pad: a.pad };

      if (a.mode === "reset") {
        store.checkpoint(t, "cut_words (đặt lại)");
        t.words = restoreAllCuts(t.words);
        store.save(t);
        return text(`Đã đặt lại mọi chỗ cắt bằng tay.\n${summary(t)}`);
      }

      const picked = new Set<number>();
      for (const r of a.ranges ?? []) {
        if (r.first !== undefined) {
          const last = r.last ?? (r.count !== undefined ? r.first + r.count - 1 : r.first);
          if (r.first >= t.words.length || last >= t.words.length || last < r.first) {
            throw new Error(`Khoảng từ ${r.first}..${last} không hợp lệ (0..${t.words.length - 1}).`);
          }
          for (let i = r.first; i <= last; i++) picked.add(i);
        } else if (r.start !== undefined && r.end !== undefined && r.end > r.start) {
          t.words.forEach((w, i) => {
            if (w.end > r.start! && w.start < r.end!) picked.add(i);
          });
        } else {
          throw new Error("Mỗi khoảng phải có (first, last/count) hoặc (start, end).");
        }
      }

      store.checkpoint(t, `cut_words (${a.mode})`);
      let next = t.words.slice();

      if (a.mode === "keep_only") {
        if (!picked.size) throw new Error("keep_only cần chọn ít nhất một khoảng từ (ranges).");
        const sorted = [...picked].sort((x, y) => x - y);
        const firstIdx = sorted[0];
        const lastIdx = sorted[sorted.length - 1];
        const spanStart = Math.max(0, next[firstIdx].start - a.pad);
        const spanEnd = Math.min(maxTime, next[lastIdx].end + a.pad);
        t.range = spanStart <= 0.01 && spanEnd >= maxTime - 0.01 ? undefined : { start: Math.round(spanStart * 1000) / 1000, end: Math.round(spanEnd * 1000) / 1000 };
        next = next.map((w, i) => {
          const { cut: _, ...rest } = w;
          return picked.has(i) ? rest : { ...rest, cut: true };
        });
      } else if (picked.size) {
        next = toggleWordsCut(next, [...picked], jc, a.mode === "cut");
      }

      if (a.fillers !== undefined) {
        const fillerIndices: number[] = [];
        next.forEach((w, i) => {
          if (isFiller(w.text)) fillerIndices.push(i);
        });
        next = toggleWordsCut(next, fillerIndices, jc, a.fillers);
      }

      if (a.silences !== undefined) {
        const spanStart = t.range?.start ?? 0;
        const gapIndices: number[] = [];
        next.forEach((_, i) => {
          if (wordGap(next, i, spanStart) >= a.min_gap - 1e-6) gapIndices.push(i);
        });
        for (const idx of gapIndices) next = toggleGapCut(next, idx, jc, a.silences);
      }

      if (a.gap_before?.length) {
        const cutGap = a.mode !== "restore";
        for (const idx of a.gap_before) next = toggleGapCut(next, idx, jc, cutGap);
      }

      t.words = next;
      store.save(t);

      const span = t.range ?? { start: 0, end: maxTime };
      const cuts = findCuts(t.words, span, jc, new Float32Array(0));
      const parts = keptParts(span, cuts);
      const outLen = keptLength(parts);
      const partsText = parts.map((p) => `${clock(p.start)}–${clock(p.end)} (${(p.end - p.start).toFixed(1)}s)`).join(", ");
      return text(
        `${summary(t)}\nCác phần được giữ (${parts.length} phần, thời lượng đầu ra ${outLen.toFixed(1)} giây): ${partsText}`,
      );
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "bleep_words",
  {
    title: "Bíp từ (kiểm duyệt)",
    description:
      "Thay âm thanh của các từ đã chọn bằng tiếng bíp (lời nói không lẫn dưới tiếng bíp mà mất hẳn). Các từ vẫn nằm trong transcript, được đánh dấu đã bíp (♪từ♪ trong kết quả get_transcript lines); render_captions bíp âm thanh và cũng che từ trong phụ đề (censor: dấu sao, làm nhòe, dải che, ẩn hoặc hiện). Kết quả export_transcript (srt, vtt, text, json) cũng được che.\n" +
      "- mode='add': bíp các ranges (thứ tự từ hoặc thời gian) và/hoặc words (văn bản từ; mọi chỗ khớp trong toàn bộ transcript).\n" +
      "- mode='remove': bỏ các tiếng bíp trong cùng lựa chọn.\n" +
      "- mode='reset': bỏ mọi tiếng bíp.\n" +
      "Các từ đã cắt (cut_words) vốn không có trong video nên không bị bíp. Bíp chỉ thay đổi âm thanh gốc; phụ đề bản dịch không được che vì các từ không khớp một-một. Hoàn tác bằng undo.",
    inputSchema: {
      id: z.string(),
      mode: z.enum(["add", "remove", "reset"]).default("add"),
      ranges: z.array(CutRangeSchema).optional().describe("Các khoảng từ/thời gian cần bíp"),
      words: z.array(z.string()).optional().describe("Mọi từ khớp với các văn bản này (không phân biệt chữ hoa/thường và khác biệt chữ cái tiếng Thổ Nhĩ Kỳ); có thể là cụm nhiều từ"),
      whole_word: z.boolean().default(true).describe("Với words, chỉ khớp nguyên từ (false: chỉ cần xuất hiện bên trong từ)"),
    },
  },
  async (a) => {
    try {
      const t = store.load(a.id);
      if (!t.words.length) throw new Error("Transkriptte kelime yok.");
      if (a.mode === "reset") {
        store.checkpoint(t, "bleep_words (đặt lại)");
        t.words = clearBleeps(t.words);
        store.save(t);
        return text(`Đã bỏ mọi tiếng bíp.\n${summary(t)}`);
      }
      const picked = new Set<number>();
      for (const r of a.ranges ?? []) {
        if (r.first !== undefined) {
          const last = r.last ?? (r.count !== undefined ? r.first + r.count - 1 : r.first);
          if (r.first >= t.words.length || last >= t.words.length || last < r.first) {
            throw new Error(`Khoảng từ ${r.first}..${last} không hợp lệ (0..${t.words.length - 1}).`);
          }
          for (let i = r.first; i <= last; i++) picked.add(i);
        } else if (r.start !== undefined && r.end !== undefined && r.end > r.start) {
          t.words.forEach((w, i) => {
            if (w.end > r.start! && w.start < r.end!) picked.add(i);
          });
        } else {
          throw new Error("Mỗi khoảng phải có (first, last/count) hoặc (start, end).");
        }
      }
      const missing: string[] = [];
      for (const q of a.words ?? []) {
        const found = findMatches(t.words, q, a.whole_word, t.lang);
        if (!found.length) missing.push(q);
        for (const m of found) for (let i = m.first; i <= m.last; i++) picked.add(i);
      }
      if (!picked.size) throw new Error(`Chưa chọn từ nào để bíp${missing.length ? ` (không tìm thấy "${missing.join('", "')}")` : ""}; cần truyền ranges hoặc words.`);
      store.checkpoint(t, `bleep_words (${a.mode})`);
      t.words = toggleWordsBleep(t.words, [...picked], a.mode === "add");
      store.save(t);
      const list = [...picked].sort((x, y) => x - y).slice(0, 20).map((i) => `[${i}] ${t.words[i].text}`).join(", ");
      const more = picked.size > 20 ? ` … (+${picked.size - 20})` : "";
      const cutNote = [...picked].some((i) => t.words[i].cut) ? "\nLưu ý: Một số từ đã chọn đã bị cắt (cut_words); vì không có trong video nên không nghe thấy tiếng bíp." : "";
      return text(
        `${picked.size} từ ${a.mode === "add" ? "đã bíp" : "đã bỏ bíp"}: ${list}${more}` +
          `${missing.length ? `\nKhông tìm thấy: ${missing.join(", ")}` : ""}${cutNote}\n${summary(t)}`,
      );
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "find_replace",
  {
    title: "Tìm và thay thế",
    description: "Sửa một từ hoặc tên bị nhận dạng sai trong toàn bộ transcript (hoặc bản dịch). Không phân biệt chữ hoa/thường. Có thể xem vị trí trước bằng find_text.",
    inputSchema: {
      id: z.string(),
      query: z.string(),
      replacement: z.string(),
      whole_word: z.boolean().default(false),
      language: Language,
      dry_run: z.boolean().default(false).describe("true: chỉ cho biết có bao nhiêu chỗ khớp"),
    },
  },
  async (a) => {
    try {
      const t = store.load(a.id);
      const tr = a.language === "translation";
      if (tr && !t.translation) throw new Error("Transcript này chưa có bản dịch.");
      const words = tr ? t.translation!.words : t.words;
      const lang = tr ? t.translation!.lang : t.lang;
      const matches = findMatches(words, a.query, a.whole_word, lang);
      if (!a.dry_run && matches.length) {
        store.checkpoint(t, `find_replace "${a.query}" → "${a.replacement}"${tr ? " (bản dịch)" : ""}`);
        const next = replaceMatches(words, matches, a.replacement, lang);
        if (tr) t.translation = { ...t.translation!, words: next };
        else t.words = next;
        store.save(t);
      }
      return text(`${matches.length} chỗ khớp${a.dry_run || !matches.length ? "" : " đã được thay"}.`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "find_text",
  {
    title: "Metinde ara",
    description: "Tìm một từ hoặc cụm từ trong transcript (hoặc bản dịch); liệt kê khoảng từ, thời gian và văn bản xung quanh của mỗi chỗ khớp. edit_words và retime_words làm việc với các khoảng này.",
    inputSchema: { id: z.string(), query: z.string(), whole_word: z.boolean().default(false), language: Language, limit: z.number().int().min(1).max(200).default(50) },
  },
  async (a) => {
    try {
      const t = store.load(a.id);
      const tr = a.language === "translation";
      if (tr && !t.translation) throw new Error("Transcript này chưa có bản dịch.");
      const words = tr ? t.translation!.words : t.words;
      const found = findMatches(words, a.query, a.whole_word, tr ? t.translation!.lang : t.lang);
      const lines = found.slice(0, a.limit).map((m) => {
        const around = words.slice(Math.max(0, m.first - 3), m.last + 4).map((w) => w.text).join(" ");
        return `[${m.first}..${m.last}] ${clock(words[m.first].start)}  …${around}…`;
      });
      return text(`${found.length} chỗ khớp${found.length > a.limit ? ` (hiện ${a.limit} chỗ đầu)` : ""}.${lines.length ? `\n${lines.join("\n")}` : ""}`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "shift_timing",
  {
    title: "Dịch thời gian",
    description: "Dời toàn bộ phụ đề (cùng bản dịch) sớm hơn (−) hoặc muộn hơn (+) theo số giây được truyền.",
    inputSchema: { id: z.string(), seconds: z.number() },
  },
  async (a) => {
    try {
      const t = store.load(a.id);
      store.checkpoint(t, `shift_timing ${a.seconds} sn`);
      t.words = shiftAll(t.words, a.seconds);
      if (t.translation) t.translation = { ...t.translation, words: shiftAll(t.translation.words, a.seconds) };
      store.save(t);
      return text(`Đã dời ${a.seconds} giây.`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "align_text",
  {
    title: "Metni sese hizala",
    description:
      "Căn văn bản đúng bạn có (lời bài hát, kịch bản nói) theo thời gian của transcript. Từ lấy từ văn bản, thời gian lấy từ bản chuyển. Mở một transcript mới; bản cũ không đổi.",
    inputSchema: {
      id: z.string(),
      text: z.string(),
      lines: z.boolean().default(false).describe("Mỗi dòng văn bản thành một dòng phụ đề riêng (lời bài hát, thơ)"),
    },
  },
  async (a) => {
    try {
      const t = store.load(a.id);
      const timed = alignText(t.words, a.text, { lines: a.lines });
      const out = store.create({ ...t, name: `${t.name} (đã căn)`, words: timed.words, speakers: undefined, translation: undefined });
      return text(`${summary(out)}\n${timed.anchored.filter(Boolean).length}/${timed.words.length} từ khớp với bản chuyển.`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "translate",
  {
    title: "Dịch",
    description:
      "Dịch transcript theo từng câu; mỗi câu giữ đúng thời điểm của câu gốc. Ngôn ngữ: tr, en, de, fr, es, ru. Nếu không truyền đích, dịch sang tiếng Anh (transcript tiếng Anh thì sang tiếng Thổ Nhĩ Kỳ). Các cặp không có tiếng Anh (ví dụ tiếng Đức → tiếng Thổ Nhĩ Kỳ) được dịch qua tiếng Anh theo hai bước, nên chậm hơn và kém chính xác hơn một chút.",
    inputSchema: { id: z.string(), target: z.enum(MT_CODES).optional().describe("Ngôn ngữ đích (tr, en, de, fr, es, ru); nếu không truyền là tiếng Anh, với transcript tiếng Anh là tiếng Thổ Nhĩ Kỳ"), background: Background },
  },
  (a, extra) =>
    heavy("translate", extra as unknown as Extra, a.background, async (report) => {
      const t = store.load(a.id);
      store.checkpoint(t, "translate");
      t.translation = await translate(t, report, a.target as MtLang | undefined);
      store.save(t);
      return `Bản dịch đã sẵn sàng (${t.translation.lang}).\n${render(t, "lines", "translation").slice(0, 3000)}`;
    }),
);

server.registerTool(
  "tell_speakers",
  {
    title: "Tách người nói",
    description: "Tìm ai nói lúc nào dựa trên giọng nói. Người nói được đặt tên \"Người nói 1\", \"Người nói 2\"; đổi bằng rename_speaker.",
    inputSchema: { id: z.string(), speakers: z.number().int().min(1).max(12).optional().describe("Số người nói; nếu biết sẽ cho kết quả tốt hơn"), background: Background },
  },
  (a, extra) =>
    heavy("tell_speakers", extra as unknown as Extra, a.background, async (report) => {
      const t = store.load(a.id);
      store.checkpoint(t, "tell_speakers");
      t.speakers = await tellSpeakers(t, a.speakers, report);
      store.save(t);
      return `Tìm thấy ${t.speakers.names.length} người nói.\n${render(t, "lines", "transcript").slice(0, 3000)}`;
    }),
);

server.registerTool(
  "rename_speaker",
  {
    title: "Đặt tên người nói",
    description: "Đặt tên cho người nói (tên này hiện trong SRT, VTT, văn bản và video).",
    inputSchema: { id: z.string(), speaker: z.number().int().min(0).describe("Thứ tự người nói, bắt đầu từ 0"), name: z.string().min(1) },
  },
  async (a) => {
    try {
      const t = store.load(a.id);
      if (!t.speakers) throw new Error("Hãy chạy tell_speakers trước.");
      if (a.speaker >= t.speakers.names.length) throw new Error(`Không có người nói ${a.speaker} (0..${t.speakers.names.length - 1}).`);
      store.checkpoint(t, `rename_speaker ${a.speaker}`);
      t.speakers = rename(t.speakers, a.speaker, a.name);
      store.save(t);
      return text(`Người nói: ${t.speakers.names.join(", ")}`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "find_faces",
  {
    title: "Tìm khuôn mặt",
    description:
      "Tìm các khuôn mặt trong video và theo dõi theo thời gian (cùng model và code với \"Tìm khuôn mặt\" trong ứng dụng: YuNet, 5 lần mỗi giây). Mức độ cử động miệng của mỗi khuôn mặt cũng được đo; nếu đã tách người nói (tell_speakers), từ đó đoán khuôn mặt nào của ai. Kết quả được lưu trong transcript và chuyển vào project bằng export_project. render_captions dùng kết quả này: với follow_speaker khung hình hẹp theo người nói, phụ đề tránh khuôn mặt. render_captions tự tìm khuôn mặt nếu cần; tool này để xem trước hoặc tìm lại.",
    inputSchema: { id: z.string(), background: Background },
  },
  (a, extra) =>
    heavy("find_faces", extra as unknown as Extra, a.background, async (report) => {
      const t = store.load(a.id);
      const faces = await findFaces(t, report);
      keepFaces(t, faces);
      store.save(t);
      return describeFaces(t, faces);
    }),
);

const JumpCutShape = {
  gap: z.number().min(0.1).default(0.6).describe("Khoảng lặng ngắn nhất sẽ cắt, giây"),
  pad: z.number().min(0).default(0.15).describe("Khoảng lặng giữ lại ở hai bên lời nói, giây"),
  fillers: z.boolean().default(true).describe("Cắt cả các âm đệm như \"ııı\", \"eee\", \"hmm\""),
};

server.registerTool(
  "plan_jump_cut",
  {
    title: "Kế hoạch cắt khoảng lặng",
    description: "Tìm các khoảng lặng dài giữa các từ và các âm đệm; liệt kê các khoảng sẽ cắt theo thời gian của file. Không đụng đến file.",
    inputSchema: { id: z.string(), ...JumpCutShape, background: Background },
  },
  (a, extra) =>
    heavy("plan_jump_cut", extra as unknown as Extra, a.background, async (report) => {
      const t = store.load(a.id);
      report(0, "ses okunuyor");
      const cuts = await planCuts(t, a);
      const total = cuts.reduce((s, c) => s + (c.end - c.start), 0);
      return `${cuts.length} kesim, toplam ${total.toFixed(1)} sn.\n${cuts.map((c) => `${c.start.toFixed(2)}–${c.end.toFixed(2)}`).join("\n")}`;
    }),
);

/** The app's preset each ffmpeg style stands for. */
const STYLE_PRESET: Record<string, string> = {
  klasik: "klasik",
  sade: "sade",
  karaoke: "karaoke",
  akis: "akis",
  odak: "odak",
  vurgu: "vurgu",
  pop: "pop",
  netles: "netles",
  "tek-kelime": "tek",
};

/** The jump cut's settings for render_captions: left out, the project's (or the defaults) apply. */
const JumpCutOptional = {
  gap: z.number().min(0.1).optional().describe("Khoảng lặng ngắn nhất sẽ cắt, giây (mặc định 0,6)"),
  pad: z.number().min(0).optional().describe("Khoảng lặng giữ lại ở hai bên lời nói, giây (mặc định 0,15)"),
  fillers: z.boolean().optional().describe("Cắt cả các âm đệm như \"ııı\", \"eee\", \"hmm\" (mặc định bật)"),
};

server.registerTool(
  "render_captions",
  {
    title: "Video có phụ đề",
    description:
      "Ghi phụ đề vào video. Các từ đã cắt bằng cut_words, các khoảng lặng đã rút ngắn hoặc nhiều đoạn quan trọng chọn bằng mode='keep_only' được nối và ghi trong một lượt render (single-pass, có crossfade âm thanh). Nếu transcript đến từ project .harfiyen của ứng dụng web (import_project), kiểu phụ đề, font, màu, kích thước, khung hình (khung cắt hoặc vừa khung, nền mờ) và thiết lập cắt khoảng lặng của project được dùng mặc định; các tham số truyền vào sẽ ghi đè, use_project=false bỏ qua project. Các kiểu: klasik (hộp tối), sade (có bóng), karaoke (từ đang nói được tô màu), akis (từ hiện tại chỗ khi được nói), odak (từ mờ thành rõ), vurgu (từ đang nói có bút đánh dấu màu), pop (3 từ lớn nảy ở giữa), netles (một từ lớn ở giữa, từ mờ thành rõ), tek-kelime (một từ lớn ở giữa). Mặc định video được ghi bằng code vẽ của chính ứng dụng trong Chrome đã cài: kiểu cam, aura, kinetic typography, hình mờ, ảnh nền và logo (preset=cam, text_background=glass, kinetic, picture=aura/blur, aura, aura_style, photo_file, logo_file) chỉ vẽ được theo cách này. Nếu không có Chrome thì dùng ffmpeg và ghi chú trong phản hồi (báo lỗi nếu yêu cầu tính năng chỉ có trong Chrome). Với Chrome, size là kích thước của ứng dụng (tỉ lệ theo cạnh ngắn), không có bold; dùng weight cho độ đậm, italic cho chữ nghiêng, tracking cho khoảng cách chữ.",
    inputSchema: {
      id: z.string(),
      output: z.string().describe("Đường dẫn file .mp4 sẽ ghi"),
      use_project: z.boolean().default(true).describe("Nếu transcript đến từ một project Harfiyen thì dùng kiểu và khung hình của project đó"),
      style: z.enum(["klasik", "sade", "karaoke", "akis", "odak", "vurgu", "pop", "netles", "tek-kelime"]).optional(),
      engine: z.enum(["auto", "ffmpeg", "chrome"]).default("auto").describe("auto: nếu có Chrome thì vẽ bằng cách vẽ của chính ứng dụng (Chrome), không thì ffmpeg; chrome: bắt buộc Chrome (không có thì báo lỗi); ffmpeg: không dùng Chrome"),
      preset: z.enum(["klasik", "karaoke", "dolgu", "akis", "odak", "vurgu", "pop", "tek", "netles", "sade", "cam"]).optional().describe("Kiểu phụ đề của ứng dụng (ghi bằng Chrome); cam chỉ có ở đây"),
      hidden: z.boolean().optional().describe("true: không vẽ phụ đề hay chữ kinetic lên màn hình (chỉ để lồng tiếng, aura, ảnh, logo hoặc cắt khoảng lặng)"),
      kinetic: z.enum(["dugum", "pano", "fizik", "kamera", "poster", "darbe", "maske", "tunel"]).optional().describe("Kinetic typography toàn màn hình thay cho phụ đề (ghi bằng Chrome)"),
      kinetic_palette: z.enum(["gece", "neon", "krem", "mercan", "firuze"]).optional(),
      kinetic_backdrop: z.enum(["stage", "aura"]).optional().describe("Nền của cảnh kinetic (khi không có hình): stage là nền phẳng của bảng màu, aura là aura chuyển động theo âm thanh"),
      picture: z.enum(["video", "blur", "aura"]).optional().describe("video: giữ nguyên hình; blur: vẽ hình mờ và tối (chữ dễ đọc trên mọi hình); aura: aura chuyển động theo âm thanh thay cho hình của video (ghi bằng Chrome; đầu ra 1080p hoặc theo hình dạng khung)"),
      aura: z.enum(["cini", "gunbatimi", "orman", "lavanta", "gece"]).optional().describe("Aura paleti"),
      aura_style: z.enum(["aura", "halo", "spektrum", "kure", "akis"]).optional().describe("Kiểu aura: spektrum là Ufuk, akis là Sırtlar"),
      photo_file: z.string().optional().describe("Ảnh nền hoặc video lặp không tiếng dùng thay cho aura với file âm thanh hoặc video bị ẩn hình (JPEG, PNG, WebP, SVG, MP4, WebM, MOV; ghi bằng Chrome)"),
      photo_blur: z.boolean().optional().describe("Vẽ ảnh hoặc video nền mờ và tối; chữ dễ đọc trên mọi hình"),
      logo_file: z.string().optional().describe("Ảnh logo hiện ở một góc (PNG, SVG, WebP hoặc JPEG; ghi bằng Chrome)"),
      logo_corner: z.enum(["tl", "tr", "bl", "br"]).optional().describe("Góc đặt logo: tl trên trái, tr trên phải (mặc định), bl dưới trái, br dưới phải"),
      logo_size: z.number().min(0.05).max(0.35).optional().describe("Cạnh dài của logo, theo tỉ lệ cạnh ngắn của khung hình (mặc định 0,14)"),
      logo_opacity: z.number().min(0.1).max(1).optional().describe("Độ hiển thị của logo, 0,1–1 (1: đầy đủ, mặc định)"),
      emphasis: z.boolean().optional().describe("Nhấn theo giọng: từ được nói to hơn xung quanh sẽ được viết lớn hơn (và ở hầu hết các kiểu là bằng màu nhấn)"),
      language: Language,
      dub: z.boolean().optional().describe("Trộn lồng tiếng (tool dub); nếu không truyền thì trộn khi có, false thì không trộn"),
      original_volume: z.number().min(0).max(0.5).default(0).describe("Âm thanh gốc của file dưới lồng tiếng, 0–0,5 (0: hoàn toàn không nghe, như trong ứng dụng)"),
      follow_dub: z.boolean().optional().describe("Phụ đề cùng ngôn ngữ với lồng tiếng theo thời gian của giọng đọc (mặc định bật)"),
      font: z
        .string()
        .optional()
        .describe(`Một trong các font đi kèm (${BUNDLED.map((f) => f.family).join(", ")}) hoặc tên một font đã cài trên hệ thống`),
      font_file: z.string().optional().describe("Font của riêng bạn (TTF hoặc OTF; với Chrome dùng được cả WOFF và WOFF2); nếu truyền thì dùng thay cho font"),
      bold: z.boolean().optional().describe("Đậm; nếu không truyền thì theo font (tắt với các font một độ đậm như Anton, Bangers)"),
      weight: z.number().int().min(100).max(900).optional().describe("Độ đậm của chữ, 100–900 (với Chrome; chỉ font biến thiên: Inter, Montserrat, Schibsted Grotesk, Literata, Google Sans Flex; font một độ đậm giữ độ đậm của nó)"),
      italic: z.boolean().optional().describe("Nghiêng: dùng bản italic của font nếu có, không thì chữ được làm nghiêng (với Chrome; với ffmpeg là chữ xiên)"),
      tracking: z.number().min(-0.1).max(0.5).optional().describe("Khoảng cách chữ, tính bằng em (âm: sát hơn; 0,05 hơi giãn). Cả với Chrome và ffmpeg"),
      uppercase: z.boolean().optional().describe("Chữ hoa theo quy tắc tiếng Thổ Nhĩ Kỳ (i → İ); nếu không truyền thì theo font (bật với Luckiest Guy, Bangers, Bebas Neue vì chỉ có chữ hoa)"),
      size: z.number().min(0.02).max(0.15).optional().describe("Cỡ chữ, theo tỉ lệ chiều cao khung hình; các kiểu chữ lớn (pop, tek-kelime, netles) còn phóng to thêm. Với Chrome là cỡ của ứng dụng: tỉ lệ theo cạnh ngắn, mặc định là cỡ riêng của kiểu"),
      position: z.enum(["alt", "orta", "ust"]).optional().describe("Nếu không truyền thì theo kiểu: kiểu một từ ở giữa, các kiểu khác ở dưới"),
      text_background: z.enum(["box", "outline", "shadow", "glass"]).optional().describe("Nền của chữ: hộp tối, viền, bóng hoặc kính mờ (glass chỉ vẽ được bằng Chrome)"),
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
      accent: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().describe("Vurgu rengi (karaoke dolgusu, vurgu kutusu)"),
      speaker_names: z.boolean().optional().describe("Viết tên khi người nói thay đổi (mặc định: theo project, nếu không có thì bật)"),
      censor: z.enum(["stars", "blur", "bar", "hide", "off"]).optional().describe("Từ đã bíp bằng bleep_words hiện thế nào trong phụ đề: stars là dấu sao (s****), blur là làm nhòe (vị trí của từ được làm nhòe cùng cỡ, cùng màu và viền với chữ, không đọc được), bar là dải che, hide là không viết, off là viết nguyên (chỉ âm thanh bị bíp). blur và bar chỉ vẽ được với Chrome (với ffmpeg và kinetic typography sẽ là dấu sao). Mặc định: theo project, nếu không có thì stars"),
      aspect: z.enum(["9:16", "4:5", "1:1", "16:9"]).optional().describe("Khung hình; nếu truyền thì bỏ qua khung cắt của project và cắt theo vị trí crop_position"),
      crop_position: z.enum(["orta", "sol", "sag", "ust", "alt"]).optional().describe("Vị trí khung cắt ở chế độ fill: orta (giữa, mặc định), sol (trái), sag (phải), ust (trên), alt (dưới)"),
      fit: z.enum(["fill", "fit"]).optional().describe("fill: lấp đầy khung, cắt phần thừa; fit: hiện toàn bộ, chỗ trống màu đen hoặc mờ"),
      follow_speaker: z.boolean().optional().describe("Khung hình theo người nói (\"Khung hình theo người nói\" trong ứng dụng): cần khung hẹp bằng aspect (ví dụ 9:16) và fill. Nếu đã tách người nói (tell_speakers) thì theo khuôn mặt người nói, không thì theo khuôn mặt cử động miệng nhiều nhất. Nếu chưa tìm khuôn mặt thì sẽ tìm trước. Chỉ với Chrome. Nếu không truyền thì theo thiết lập của project"),
      avoid_faces: z.boolean().optional().describe("Phụ đề không đè lên khuôn mặt (\"Tránh khuôn mặt\" trong ứng dụng): mặc định bật nếu đã tìm khuôn mặt; nếu truyền true mà chưa có khuôn mặt thì sẽ tìm trước; false để tắt. Chỉ với Chrome"),
      backdrop: z.enum(["black", "blur"]).optional().describe("Xung quanh hình khi fit: màu đen hoặc chính hình đó làm mờ"),
      jump_cut: z.boolean().optional().describe("Bỏ khoảng lặng và âm đệm khỏi video; nếu không truyền thì theo thiết lập của project"),
      ...JumpCutOptional,
      save_to_project: z.boolean().default(true).describe("Lưu kiểu, khung hình và thiết lập cắt khoảng lặng đã chọn vào transcript (cũng chuyển vào file .harfiyen bằng export_project)"),
      codec: z.enum(["h264", "hevc"]).default("h264"),
      crf: z.number().int().min(10).max(35).default(20).describe("Chất lượng; thấp hơn là tốt hơn"),
      width: z.number().int().min(240).max(3840).optional().describe("Chiều rộng đầu ra, pixel"),
      background: Background,
    },
  },
  (a, extra) =>
    heavy("render_captions", extra as unknown as Extra, a.background, async (report) => {
      const t = store.load(a.id);
      const look = a.use_project ? lookOf(t.app) : lookOf(undefined);
      // The project's size, position and background belong to its own style: with another style asked for, they are left out.
      const ownStyle = a.style === undefined || a.style === look.style;
      const fromProject = ownStyle ? look.captions : { ...look.captions, size: undefined, sizeBasis: undefined, position: undefined, background: undefined };
      const size =
        a.size !== undefined
          ? { size: a.size }
          : fromProject.size !== undefined
            ? { size: fromProject.size, sizeBasis: fromProject.sizeBasis }
            : { size: DEFAULT_CAPTIONS.size };
      // A ratio or position asked for here replaces the project's crop; a fit asked for drops the crop box (a box is a fill).
      const ownCrop = a.aspect === undefined && a.crop_position === undefined;
      const fit = a.fit ?? (ownCrop ? look.fit : undefined) ?? "fill";
      const follow = fit === "fill" ? (a.follow_speaker ?? (ownCrop ? look.follow : undefined)) : undefined;
      const jumpCut =
        a.jump_cut === false
          ? undefined
          : a.jump_cut === true || look.jumpCut
            ? { gap: a.gap ?? look.jumpCut?.gap, pad: a.pad ?? look.jumpCut?.pad, fillers: a.fillers ?? look.jumpCut?.fillers }
            : undefined;
      // Asking for a caption or kinetic style turns captions back on when the project had them hidden.
      const hidden = a.hidden ?? (a.style !== undefined || a.preset !== undefined || a.kinetic !== undefined ? false : look.hidden);
      const opts: RenderOptions = {
        output: abs(a.output),
        captions: {
          style: a.style ?? look.style ?? DEFAULT_CAPTIONS.style,
          font: a.font ?? look.captions.font ?? DEFAULT_CAPTIONS.font,
          bold: a.bold,
          italic: a.italic ?? look.captions.italic,
          tracking: a.tracking ?? look.captions.tracking,
          uppercase: a.uppercase ?? look.captions.uppercase,
          ...size,
          position: a.position ?? fromProject.position,
          background: a.text_background === "glass" ? "box" : (a.text_background ?? fromProject.background),
          color: a.color ?? look.captions.color ?? DEFAULT_CAPTIONS.color,
          accent: a.accent ?? look.captions.accent ?? DEFAULT_CAPTIONS.accent,
        },
        hidden,
        emphasis: a.emphasis ?? look.emphasis ?? false,
        speakerNames: a.speaker_names ?? look.speakerNames,
        censor: a.censor ?? look.censor,
        fontFile: a.font_file ? abs(a.font_file) : undefined,
        aspect: a.aspect ?? look.aspect,
        cropPosition: a.crop_position,
        fit,
        backdrop: a.backdrop ?? (ownCrop ? look.backdrop : undefined),
        cropBox: ownCrop && fit === "fill" ? look.cropBox : undefined,
        faces: look.faces ?? savedFaces(t),
        follow,
        jumpCut,
        language: a.language,
        dub: a.dub,
        original: a.original_volume,
        followDub: a.follow_dub,
        codec: a.codec,
        crf: a.crf,
        width: a.width,
      };

      // The app's own renderer (Chrome) draws every look as the app does; ffmpeg is the stand-in when there is no Chrome.
      const asked = [
        a.preset,
        a.text_background === "glass" || undefined,
        a.kinetic,
        a.kinetic_palette,
        a.kinetic_backdrop,
        a.picture === "aura" || a.picture === "blur" || undefined,
        a.aura,
        a.aura_style,
        a.photo_file,
        a.photo_blur,
        a.logo_file,
        a.logo_corner,
        a.logo_size,
        a.logo_opacity,
      ].some((x) => x !== undefined);
      const chrome = a.engine === "ffmpeg" ? null : findChrome();
      if (!chrome && (a.engine === "chrome" || asked)) throw new Error(missingChrome());
      // The faces, found here when a following crop or captions kept off them are asked for and there are none yet.
      const faceNotes: string[] = [];
      if (!chrome && (a.follow_speaker || a.avoid_faces)) {
        faceNotes.push("Khung hình theo người nói và phụ đề tránh khuôn mặt chỉ có với Chrome; với ffmpeg khung hình giữ cố định.");
      } else if (chrome && !opts.faces && (follow || a.avoid_faces) && t.source) {
        if (follow && !opts.aspect) faceNotes.push("follow_speaker cần khung hình hẹp (aspect, ví dụ 9:16).");
        else {
          const faces = await findFaces(t, (p, m) => report(p * 0.3, m));
          keepFaces(t, faces);
          store.save(t);
          opts.faces = faces;
          faceNotes.push(faces.tracks.length ? `Đã tìm thấy ${faces.tracks.length} khuôn mặt.` : "Không tìm thấy khuôn mặt trong hình; khung hình giữ cố định.");
        }
      }
      const standIn = !chrome && a.engine === "auto" ? "Không tìm thấy Chrome; phụ đề được ghi bằng ffmpeg, có thể vẽ khác với trong ứng dụng (ví dụ tên người nói). Nếu cài Chrome thì cách vẽ của chính ứng dụng sẽ được dùng." : "";

      const early: string[] = standIn ? [standIn] : [];
      early.push(...faceNotes);
      if (look.missingFont && !a.font_file && !a.font && !hidden) {
        early.push("Project có một font bạn tự tải lên; vì file không nằm trong project nên đã dùng font mặc định (có thể truyền bằng font_file).");
      }
      if (look.logo?.on && !a.logo_file) {
        early.push("Project đang bật logo; vì file không nằm trong project nên không dùng (có thể truyền bằng logo_file).");
      }
      if (look.photo && !a.photo_file && a.picture === undefined) {
        early.push("Project có ảnh nền; vì file không nằm trong project nên không dùng (có thể truyền bằng photo_file).");
      }
      if (!a.logo_file && (a.logo_corner !== undefined || a.logo_size !== undefined || a.logo_opacity !== undefined)) {
        early.push("logo_corner, logo_size và logo_opacity cần truyền kèm logo_file.");
      }
      if (!a.photo_file && a.photo_blur !== undefined) {
        early.push("photo_blur cần truyền kèm photo_file.");
      }
      if (!chrome && a.weight !== undefined) early.push("weight chỉ có với Chrome; với ffmpeg chỉ có bold bật hoặc tắt.");
      const family = a.font_file ? undefined : (a.font ?? undefined);
      const fontId = family ? fontIdOf(family) : undefined;
      const preset = a.preset ?? (a.style ? STYLE_PRESET[a.style] : look.settings ? undefined : "sade");
      const projectKinetic = !preset && !hidden && (look.settings as { kinetic?: { on?: boolean } } | undefined)?.kinetic?.on === true;
      // A palette or backdrop alone changes the project's kinetic stage; it does not turn one on.
      const kineticPatch = { ...(a.kinetic_palette && { palette: a.kinetic_palette }), ...(a.kinetic_backdrop && { backdrop: a.kinetic_backdrop }) };
      const kinetic = a.kinetic ? { style: a.kinetic, ...kineticPatch } : projectKinetic && Object.keys(kineticPatch).length ? kineticPatch : undefined;
      const stylePatch = {
        ...(fontId && { font: fontId }),
        ...(a.size !== undefined && { size: a.size }),
        ...(a.position && { position: { alt: "bottom", orta: "middle", ust: "top" }[a.position] }),
        ...(a.color && { textColor: a.color }),
        ...(a.accent && { accentColor: a.accent }),
        ...(a.weight !== undefined && { weight: a.weight }),
        ...(a.italic !== undefined && { italic: a.italic }),
        ...(a.tracking !== undefined && { tracking: a.tracking }),
        ...(a.uppercase !== undefined && { uppercase: a.uppercase }),
        ...(a.text_background && { background: a.text_background }),
        ...(a.speaker_names !== undefined && { speakerNames: a.speaker_names }),
        ...(a.censor !== undefined && { censor: a.censor }),
        ...(a.avoid_faces !== undefined && { avoidFaces: a.avoid_faces }),
        ...(a.aura && { aura: a.aura }),
        ...(a.aura_style && { auraStyle: a.aura_style }),
      };

      if (a.save_to_project) {
        const mediaInfo = t.source ? await probe(t.source).catch(() => null) : null;
        t.app = saveLookToApp(a.use_project ? t.app : undefined, {
          preset,
          patch: stylePatch,
          kinetic,
          picture: a.picture,
          hidden,
          emphasis: a.emphasis,
          speakerNames: a.speaker_names,
          logo: a.logo_file
            ? {
                corner: a.logo_corner ?? look.logo?.corner ?? "tr",
                size: a.logo_size ?? look.logo?.size ?? 0.14,
                opacity: a.logo_opacity ?? look.logo?.opacity ?? 1,
              }
            : undefined,
          photo: a.photo_file ? { blur: a.photo_blur ?? look.photoBlur } : undefined,
          aspect: opts.aspect,
          fit: a.fit,
          backdrop: a.backdrop,
          cropPosition: a.crop_position,
          follow: a.follow_speaker,
          mediaSize: mediaInfo && mediaInfo.hasVideo ? { width: mediaInfo.width, height: mediaInfo.height } : undefined,
          jumpCut: a.jump_cut,
          jumpCutOpts: jumpCut,
        });
        store.save(t);
      }

      let r: { output: string; seconds: number; cuts: number; size: string; dubbed: boolean; notes: string[] };
      let drawnBy = "";
      if (chrome) {
        if (!kinetic && Object.keys(kineticPatch).length) {
          early.push("kinetic_palette và kinetic_backdrop chỉ dùng khi kinetic typography đang bật (tham số kinetic hoặc trong project).");
        }
        const c: ChromeStyle = {
          settings: a.use_project ? look.settings : undefined,
          // No style asked for and no project: sade, the look this tool has always started from.
          preset,
          patch: stylePatch,
          kinetic,
          picture: a.picture,
          fontFile: a.font_file ? abs(a.font_file) : undefined,
          logo: a.logo_file
            ? {
                file: abs(a.logo_file),
                corner: a.logo_corner ?? look.logo?.corner ?? "tr",
                size: a.logo_size ?? look.logo?.size ?? 0.14,
                opacity: a.logo_opacity ?? look.logo?.opacity ?? 1,
              }
            : undefined,
          photo: a.photo_file ? { file: abs(a.photo_file), blur: a.photo_blur ?? look.photoBlur } : undefined,
        };
        if (a.bold !== undefined) early.push("Với Chrome không có bold; dùng weight (100–900) cho độ đậm.");
        const done = await renderChrome(t, opts, c, report);
        r = done;
        drawnBy = `\nĐã ghi bằng cách vẽ của chính ứng dụng (Chrome, ${done.gpu}).`;
        if (family && !fontId) r.notes.push(`"${family}" không phải font đi kèm; với Chrome chỉ dùng được font đi kèm, giữ font của project.`);
      } else {
        r = await renderCaptions(t, opts, report);
      }
      const given = [
        a.style === undefined && a.hidden === undefined && !chrome && look.used.style,
        ownCrop && a.fit === undefined && look.used.crop,
        a.jump_cut === undefined && look.used.jumpCut,
      ].filter(Boolean);
      const used = given.length ? `\nProjeden: ${given.join(", ")}` : "";
      // What only the app's renderer draws is told about only when ffmpeg stood in for it.
      const notes = [...early, ...(chrome ? [] : look.chromeOnly.map((x) => x.note)), ...look.notes].map((n) => `\nNot: ${n}`).join("");
      const dubbed = r.dubbed ? `\nĐã trộn lồng tiếng (âm thanh gốc ${Math.round(a.original_volume * 100)}%).` : "";
      const more = r.notes.map((n) => `\nNot: ${n}`).join("");
      return `Đã ghi: ${r.output}\n${r.size}, ${r.seconds.toFixed(1)} giây${r.cuts ? `, ${r.cuts} chỗ cắt` : ""}${drawnBy}${used}${dubbed}${notes}${more}`;
    }),
);

server.registerTool(
  "retime_words",
  {
    title: "Sửa thời gian của từ",
    description:
      "Đổi thời gian của một dòng hoặc một từ (theo khoảng [đầu..cuối] trong get_transcript lines hoặc find_text). Truyền start và end mới theo giây, hoặc dùng shift để dời nguyên sớm hơn (−) hay muộn hơn (+). Thời gian không vượt qua từ trước và sau; từ liền kề dài ra hoặc ngắn lại cùng ranh giới ở giữa.",
    inputSchema: {
      id: z.string(),
      first: z.number().int().min(0),
      count: z.number().int().min(1).default(1),
      start: z.number().min(0).optional().describe("Bắt đầu mới, giây"),
      end: z.number().min(0).optional().describe("Kết thúc mới, giây"),
      shift: z.number().optional().describe("Dời mà không đổi thời lượng, giây"),
    },
  },
  async (a) => {
    try {
      const t = store.load(a.id);
      if (a.first + a.count > t.words.length) throw new Error(`Khoảng ${a.first}..${a.first + a.count - 1} nằm ngoài (0..${t.words.length - 1}).`);
      if (a.shift === undefined && a.start === undefined && a.end === undefined) throw new Error("start, end ya da shift verilmeli.");
      const w0 = t.words[a.first];
      const w1 = t.words[a.first + a.count - 1];
      store.checkpoint(t, `retime_words ${a.first}..${a.first + a.count - 1}`);
      t.words = a.shift !== undefined ? shiftSpan(t.words, a.first, a.count, a.shift) : retime(t.words, a.first, a.count, a.start ?? w0.start, a.end ?? w1.end);
      store.save(t);
      const n0 = t.words[a.first];
      const n1 = t.words[a.first + a.count - 1];
      return text(`${w0.start.toFixed(2)}–${w1.end.toFixed(2)} → ${n0.start.toFixed(2)}–${n1.end.toFixed(2)} sn`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "edit_translation",
  {
    title: "Sửa bản dịch",
    description: "Thay các từ bản dịch trong khoảng [đầu..cuối] của kết quả get_transcript language=translation bằng văn bản được truyền vào. Văn bản rỗng sẽ xóa.",
    inputSchema: { id: z.string(), first: z.number().int().min(0), count: z.number().int().min(1), text: z.string() },
  },
  async (a) => {
    try {
      const t = store.load(a.id);
      if (!t.translation) throw new Error("Transcript này chưa có bản dịch.");
      if (a.first >= t.translation.words.length) throw new Error(`Thứ tự từ ${a.first} nằm ngoài khoảng (0..${t.translation.words.length - 1}).`);
      store.checkpoint(t, `edit_translation ${a.first}..${a.first + a.count - 1}`);
      t.translation = { ...t.translation, words: replaceRange(t.translation.words, a.first, a.count, a.text) };
      store.save(t);
      return text(`Đã cập nhật. ${summary(t)}`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "assign_speaker",
  {
    title: "Gán người nói",
    description:
      "Gán một dòng hoặc một khoảng thời gian cho một người nói (khoảng từ first+count hoặc start+end theo giây). speaker là thứ tự của một người nói hiện có; với người mới, truyền thứ tự bằng số người nói (đặt tên bằng name). Dùng để sửa chỗ tell_speakers tách sai; nếu chưa tách người nói thì cũng có thể bắt đầu bằng tay.",
    inputSchema: {
      id: z.string(),
      speaker: z.number().int().min(0),
      first: z.number().int().min(0).optional(),
      count: z.number().int().min(1).default(1),
      start: z.number().min(0).optional(),
      end: z.number().min(0).optional(),
      name: z.string().optional().describe("Tên của người nói mới"),
    },
  },
  async (a) => {
    try {
      const t = store.load(a.id);
      let start = a.start;
      let end = a.end;
      if (a.first !== undefined) {
        if (a.first + a.count > t.words.length) throw new Error(`Khoảng ${a.first}..${a.first + a.count - 1} nằm ngoài (0..${t.words.length - 1}).`);
        start = t.words[a.first].start;
        end = t.words[a.first + a.count - 1].end;
      }
      if (start === undefined || end === undefined || end <= start) throw new Error("Cần truyền khoảng từ (first, count) hoặc khoảng thời gian (start, end).");
      const sp = t.speakers ?? { names: [], turns: [] };
      if (a.speaker > sp.names.length) throw new Error(`Không có người nói ${a.speaker}; với người mới hãy truyền ${sp.names.length} (hiện có 0..${sp.names.length - 1}).`);
      store.checkpoint(t, `assign_speaker ${a.speaker} ${start.toFixed(1)}–${end.toFixed(1)}`);
      let next = assign(sp, start, end, a.speaker);
      // Unused speakers are dropped and the rest renumbered, so the new one is found by the turn it was given.
      const given = next.turns.find((x) => x.start <= start! + 1e-6 && x.end >= end! - 1e-6)?.speaker;
      if (a.name && given !== undefined) next = rename(next, given, a.name);
      t.speakers = next;
      store.save(t);
      return text(`Người nói: ${next.names.join(", ")}`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "merge_speakers",
  {
    title: "Gộp người nói",
    description: "Nếu cùng một người xuất hiện hai lần thì gộp một vào người kia: mọi lượt nói của from thành của into, from bị xóa và những người sau được đánh số lại.",
    inputSchema: { id: z.string(), from: z.number().int().min(0), into: z.number().int().min(0) },
  },
  async (a) => {
    try {
      const t = store.load(a.id);
      if (!t.speakers) throw new Error("Hãy chạy tell_speakers trước.");
      const n = t.speakers.names.length;
      if (a.from >= n || a.into >= n || a.from === a.into) throw new Error(`Người nói không hợp lệ: cần truyền hai thứ tự khác nhau trong khoảng 0..${n - 1}.`);
      store.checkpoint(t, `merge_speakers ${a.from} → ${a.into}`);
      t.speakers = merge(t.speakers, a.from, a.into);
      store.save(t);
      return text(`Người nói: ${t.speakers.names.join(", ")}`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "apply_numbers",
  {
    title: "Cách viết số",
    description: "Viết các số trong transcript theo cách đã chọn: rule (1–9 bằng chữ, từ 10 trở lên bằng chữ số, theo TDK), all (tất cả bằng chữ số) hoặc keep (giữ nguyên). Dùng để áp dụng lại sau khi sửa văn bản. Chỉ chạy với transcript tiếng Thổ Nhĩ Kỳ.",
    inputSchema: { id: z.string(), mode: z.enum(["rule", "all", "keep"]).default("rule") },
  },
  async (a) => {
    try {
      const t = store.load(a.id);
      if (t.lang !== "tr") throw new Error("Quy tắc số chỉ dành cho transcript tiếng Thổ Nhĩ Kỳ.");
      store.checkpoint(t, `apply_numbers ${a.mode}`);
      const next = writeNumbers(t.words, a.mode);
      t.words = next;
      store.save(t);
      return text(`${a.mode}: ${next.length} kelime.`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "punctuate",
  {
    title: "Dấu câu và chữ hoa",
    description: "Thêm lại dấu câu và chữ hoa cho transcript (bằng model formatter của Seda), sau đó viết số. Dùng sau khi sửa văn bản bằng tay hoặc với transcript chưa có dấu câu. Chỉ chạy với transcript tiếng Thổ Nhĩ Kỳ.",
    inputSchema: { id: z.string(), numbers: z.enum(["rule", "all", "keep"]).default("rule"), background: Background },
  },
  (a, extra) =>
    heavy("punctuate", extra as unknown as Extra, a.background, async (report) => {
      const t = store.load(a.id);
      if (t.lang !== "tr") throw new Error("Model dấu câu chỉ dành cho tiếng Thổ Nhĩ Kỳ.");
      report(0, "đang nạp model dấu câu");
      const written = await punctuate(t.words, report);
      store.checkpoint(t, "punctuate");
      t.words = writeNumbers(written, a.numbers);
      store.save(t);
      return `Đã thêm dấu câu. ${summary(t)}\n${render(t, "lines", "transcript").slice(0, 3000)}`;
    }),
);

server.registerTool(
  "undo",
  {
    title: "Geri al",
    description: "Hoàn tác chỉnh sửa gần nhất (hoặc steps chỉnh sửa gần nhất) của transcript: từ, thời gian, bản dịch và người nói trở về trạng thái trước. Lưu 20 chỉnh sửa gần nhất.",
    inputSchema: { id: z.string(), steps: z.number().int().min(1).max(20).default(1) },
  },
  async (a) => {
    try {
      const labels = store.undo(a.id, a.steps);
      return text(`Đã hoàn tác: ${labels.join(", ")}\n${summary(store.load(a.id))}`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "history",
  {
    title: "Lịch sử chỉnh sửa",
    description: "Liệt kê các chỉnh sửa có thể hoàn tác, mới nhất trước.",
    inputSchema: { id: z.string() },
  },
  async (a) => {
    const h = store.history(a.id);
    return text(h.length ? h.map((x, i) => `${i + 1}. ${x.label}  (${x.at.slice(0, 19).replace("T", " ")})`).join("\n") : "Không có chỉnh sửa nào để hoàn tác.");
  },
);

const VoiceShape = {
  voice: z
    .enum(["ema", "mini", "ahenk", "supertonic", "chatterbox"])
    .default("ema")
    .describe(
      "Model giọng nói: ema (EMA Lightning, mặc định), mini (Antalia Mini), ahenk (Ahenk Cep: đọc chữ số tốt nhất, hơi chậm), supertonic (tr, en, de, fr, es, ru; 10 giọng), chatterbox (tr, en, de, fr, es, ru; khi dịch sang ngôn ngữ khác đọc mỗi người nói bằng giọng của chính họ, ngoài ra có giọng nam và nữ có sẵn; 866 MB, trên CPU mất khoảng gấp 2 thời gian thực). Các ngôn ngữ ngoài tiếng Thổ Nhĩ Kỳ dùng Supertonic hoặc Chatterbox.",
    ),
  style: z
    .enum(["M1", "M2", "M3", "M4", "M5", "F1", "F2", "F3", "F4", "F5", "male", "female", "own"])
    .optional()
    .describe(
      "Với Supertonic là M1–M5 (nam), F1–F5 (nữ), mặc định M3. Với Chatterbox là male, female hoặc own: own đọc mỗi người nói bằng giọng của chính họ trong file và chỉ dùng khi lồng tiếng sang ngôn ngữ khác ngôn ngữ của file (để không đặt vào miệng ai đó lời họ không nói trong cùng ngôn ngữ); mặc định với Chatterbox là own nếu được phép, không thì male",
    ),
  pitch: z.number().min(-4).max(4).default(0).describe("Tông giọng, theo bước nửa cung; âm là trầm hơn. Không có với Supertonic và Chatterbox"),
  seed: z.number().int().min(0).default(0).describe("Đọc cùng giọng với ngữ điệu khác"),
};

const SpeakerVoices = z
  .array(
    z.object({
      speaker: z.string().describe("Tên người nói (tell_speakers, rename_speaker) hoặc số thứ tự (từ 1)"),
      voice: VoiceShape.voice.removeDefault().optional(),
      style: VoiceShape.style,
      pitch: VoiceShape.pitch.removeDefault().optional(),
      seed: VoiceShape.seed.removeDefault().optional(),
    }),
  )
  .optional()
  .describe("Giọng cho từng người nói (cần chạy tell_speakers trước). Nếu trong project (ứng dụng) người nói đã có giọng thì lấy giọng đó làm gốc; trường không truyền lấy từ đây hoặc từ thiết lập giọng phía trên; người nói không có giọng riêng được đọc bằng giọng chính.");

const CHATTERBOX_STYLE: Record<string, string> = { own: "giọng của chính họ", male: "nam", female: "nữ" };
const voiceLabel = (v: Voice) =>
  `${VOICE_INFO[v.model].name}${v.model === "supertonic" ? ` ${v.style}` : v.model === "chatterbox" ? ` (${CHATTERBOX_STYLE[v.style] ?? v.style})` : ""}`;

/** Why a speaker's own voice cannot be used here; the rule is the app's (src/tts/voice.ts, OWN_VOICE). */
const OWN_SAME_LANG =
  "Giọng của chính họ (style: own) chỉ dùng khi lồng tiếng sang ngôn ngữ khác với ngôn ngữ của file: nếu cùng ngôn ngữ thì sẽ thành bắt ai đó nói những lời họ không nói. Hãy chạy translate trước, rồi language=translation; hoặc dùng giọng có sẵn của Chatterbox (male, female).";

/** Each listed speaker's voice, by the speaker's number: the base voice with what was given on top. */
function speakerVoicesOf(
  asked: z.infer<typeof SpeakerVoices>,
  t: Transcript,
  base: Voice,
  lang: VoiceLang,
): Map<number, { name: string; voice: Voice }> {
  const out = new Map<number, { name: string; voice: Voice }>();
  const names = t.speakers?.names;
  // The voices given in the app come first; what the tool was asked for goes over them.
  names?.forEach((name, i) => {
    const own = t.speakers?.voices?.[i];
    if (own) out.set(i, { name, voice: fitVoice({ ...own, lang } as Voice) });
  });
  if (!asked?.length) return out;
  if (!names?.length) throw new Error("Để có giọng cho từng người nói, cần tách người nói bằng tell_speakers trước.");
  for (const x of asked) {
    const wanted = x.speaker.trim();
    const byName = names.findIndex((n) => n.toLowerCase() === wanted.toLowerCase());
    const index = byName >= 0 ? byName : /^\d+$/.test(wanted) ? Number(wanted) - 1 : -1;
    if (index < 0 || index >= names.length) throw new Error(`Không có người nói "${x.speaker}"; hiện có: ${names.map((n, i) => `${i + 1}. ${n}`).join(", ")}.`);
    const given = { ...(x.voice && { model: x.voice }), ...(x.style && { style: x.style }), ...(x.pitch !== undefined && { pitch: x.pitch }), ...(x.seed !== undefined && { seed: x.seed }) };
    out.set(index, { name: names[index], voice: fitVoice({ ...(out.get(index)?.voice ?? base), ...given, lang }) });
  }
  return out;
}

/** The voice a tool asked for, moved to Supertonic where the language needs it. */
const SAMPLE: Record<VoiceLang, string> = {
  tr: "Merhaba, seslendirme bu sesle yapılacak.",
  en: "Hello, the dub will be read in this voice.",
  de: "Hallo, die Synchronisation wird mit dieser Stimme gesprochen.",
  fr: "Bonjour, le doublage sera lu avec cette voix.",
  es: "Hola, el doblaje se leerá con esta voz.",
  ru: "Здравствуйте, дубляж будет озвучен этим голосом.",
};

/** `ownAllowed`: the dub is of a file, into another language than its own (OWN_VOICE). */
function voiceOf(a: { voice: VoiceModel; style?: string; pitch: number; seed: number }, lang: string, ownAllowed = false) {
  if (!isMtLang(lang)) throw new Error(`Không có lồng tiếng cho ${LANG_NAMES[lang] ?? lang}; các ngôn ngữ đọc được: tr, en, de, fr, es, ru.`);
  if (a.style === OWN_VOICE && !ownAllowed) throw new Error(OWN_SAME_LANG);
  const style = a.style ?? (a.voice === "chatterbox" ? (ownAllowed ? OWN_VOICE : "male") : "M3");
  const asked: Voice = { lang, model: a.voice, style, pitch: a.pitch, seed: a.seed };
  const voice = fitVoice(asked);
  const note = voice.model !== asked.model ? `\nLưu ý: ${lang === "tr" ? "Giọng này" : LANG_NAMES[lang]} chỉ Supertonic và Chatterbox đọc được; đã chuyển giọng sang Supertonic.` : "";
  return { voice, note };
}

server.registerTool(
  "dub",
  {
    title: "Seslendir",
    description:
      "Đọc transcript (hoặc bản dịch) bằng giọng nhân tạo và đặt mỗi dòng đúng thời điểm của nó. Dòng nào không vừa được đọc nhanh tới 1,35 lần (Supertonic 1,15, Chatterbox 1,3), các dòng cuối bị tràn sẽ lấn vào khoảng lặng của dòng trước. Kết quả được lưu: render_captions trộn lồng tiếng vào video và khớp phụ đề với thời gian giọng đọc; export_dub xuất ra WAV. Để voice-over video sang ngôn ngữ khác (tr, en, de, fr, es, ru), chạy translate trước, rồi language=translation; các ngôn ngữ ngoài tiếng Thổ Nhĩ Kỳ được đọc bằng Supertonic hoặc Chatterbox. Để mỗi người nói bằng giọng của chính họ: tell_speakers, translate, rồi voice=chatterbox (mặc định style own): giọng của mỗi người được lấy từ chỗ sạch nhất mà họ nói một mình trong file. Giọng của chính họ chỉ dùng khi dịch sang ngôn ngữ khác. Chatterbox trên CPU mất khoảng gấp 2 thời gian thực (1 phút lồng tiếng ~2 phút; job dài hãy dùng background); các giọng khác nhanh.",
    inputSchema: { id: z.string(), language: Language, ...VoiceShape, speaker_voices: SpeakerVoices, background: Background },
  },
  (a, extra) =>
    heavy("dub", extra as unknown as Extra, a.background, async (report) => {
      const t = store.load(a.id);
      const tr = a.language === "translation";
      if (tr && !t.translation) throw new Error("Transcript này chưa có bản dịch; hãy chạy translate trước.");
      const words = tr ? t.translation!.words : t.words;
      const lang = tr ? t.translation!.lang : t.lang;
      if (!words.length) throw new Error("Không có văn bản để đọc.");
      const ownAllowed = tr && lang !== t.lang && !!t.source;
      const { voice, note } = voiceOf(a, lang, ownAllowed);
      const allLines = dubLines(words, dubBySentence(lang, t.lang));
      const lines = t.range ? allLines.filter((l) => l.end > t.range!.start && l.start < t.range!.end) : allLines;
      if (!lines.length) throw new Error("Đoạn đã chọn không có văn bản để đọc.");
      const keyWords = t.range ? words.filter((w) => w.end > t.range!.start && w.start < t.range!.end) : words;
      // A line is read by whoever says its first word.
      const per = speakerVoicesOf(a.speaker_voices, t, voice, voice.lang);
      // Own voices asked for here must be allowed; those set in the app read in a ready-made voice instead, as there.
      if (!ownAllowed) {
        if (a.speaker_voices?.some((x) => x.style === OWN_VOICE)) throw new Error(OWN_SAME_LANG);
        for (const x of per.values()) if (x.voice.style === OWN_VOICE) x.voice = { ...x.voice, style: "male" };
      }
      const who = t.speakers ? labelWords(words, t.speakers) : words;
      const voiceAt = (i: number) => per.get(who[lines[i].first]?.speaker ?? -1)?.voice ?? voice;
      // Where speakers' own voices are taken from: the stretches of the file where each speaks alone.
      const own = ownAllowed && (voice.style === OWN_VOICE || [...per.values()].some((x) => x.voice.style === OWN_VOICE));
      const source = own ? { file: t.source!, refs: voiceReferences(t.words, t.speakers) } : null;
      const ctx = (i: number): SpeakContext => ({ who: who[lines[i].first]?.speaker, source });
      const start = t.range?.start ?? 0;
      const end = t.range?.end ?? t.duration;
      const started = Date.now();
      const { clips, overflow } = await placeLines(lines, t.duration, end, per.size ? voiceAt : voice, report, start, ctx);
      const meta: DubMeta = {
        voice,
        ...(per.size && { speakerVoices: [...per].map(([speaker, x]) => ({ speaker, name: x.name, voice: x.voice })) }),
        language: a.language,
        key: dubKey(keyWords),
        duration: t.duration,
        ...(t.range && { start }),
        end,
        lines,
        clips: clips.map((c) => ({ line: c.line, start: c.start, seconds: c.audio.length / 48000 })),
        overflow,
        elapsed: (Date.now() - started) / 1000,
      };
      saveDub(t.id, meta, clips);
      const spoken = meta.clips.reduce((n, c) => n + c.seconds, 0);
      const warn = overflow ? `\nCảnh báo: câu cuối ở giây ${overflow.start.toFixed(1)} không vừa, tràn ${overflow.seconds.toFixed(1)} giây; có thể rút ngắn câu.` : "";
      return `Đã lồng tiếng: ${meta.clips.length}/${lines.length} dòng, ${spoken.toFixed(1)} giây âm thanh (${voiceLabel(voice)}), mất ${meta.elapsed.toFixed(1)} giây.${per.size ? `\n${[...per].map(([, x]) => `${x.name}: ${voiceLabel(x.voice)}`).join(", ")}` : ""}${warn}${note}`;
    }),
);

server.registerTool(
  "export_dub",
  {
    title: "Seslendirmeyi WAV yaz",
    description: "Ghi phần lồng tiếng làm bằng dub (không trộn âm thanh gốc) ra file WAV 16 bit, 48 kHz, mono.",
    inputSchema: { id: z.string(), output: z.string().describe("Đường dẫn file .wav sẽ ghi") },
  },
  async (a) => {
    try {
      store.load(a.id);
      if (!loadDub(a.id) || !existsSync(dubWavPath(a.id))) throw new Error("Transcript này chưa được lồng tiếng; hãy chạy dub trước.");
      const out = abs(a.output);
      mkdirSync(dirname(out), { recursive: true });
      copyFileSync(dubWavPath(a.id), out);
      return text(`Đã ghi: ${out}`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "preview_voice",
  {
    title: "Sesi dinle",
    description: "Ghi một mẫu ngắn của giọng ra file WAV; để chọn giọng, tông và seed trước khi lồng tiếng. Nếu không truyền văn bản thì đọc một câu mẫu.",
    inputSchema: {
      output: z.string().describe("Đường dẫn file .wav sẽ ghi"),
      text: z.string().optional(),
      lang: z.enum(MT_CODES).default("tr").describe("Ngôn ngữ đọc: tr, en, de, fr, es, ru"),
      ...VoiceShape,
      background: Background,
    },
  },
  (a, extra) =>
    heavy("preview_voice", extra as unknown as Extra, a.background, async (report) => {
      const { voice, note } = voiceOf(a, a.lang as VoiceLang);
      const sample = a.text?.trim() || SAMPLE[a.lang as VoiceLang];
      report(0, "đang nạp giọng");
      const audio = await speak(await speaker(voice.model), sample, voice);
      const out = abs(a.output);
      writeDubWav(out, [{ line: 0, start: 0, audio }], 0);
      return `Đã ghi: ${out} (${(audio.length / 48000).toFixed(1)} giây)${note}`;
    }),
);

server.registerTool(
  "speak_text",
  {
    title: "Đọc văn bản",
    description:
      "Đọc văn bản được viết hoặc dán bằng giọng nhân tạo, không cần file. Mỗi câu hoặc dòng được đọc riêng; các từ được đặt vào một transcript theo thời gian của giọng đọc (file WAV trở thành media của transcript đó). Với transcript này, render_captions tạo video có phụ đề, nền tối và lồng tiếng. Nếu truyền output thì WAV cũng được ghi vào đó.",
    inputSchema: {
      text: z.string().min(1),
      lang: z.enum(MT_CODES).default("tr").describe("Ngôn ngữ đọc: tr, en, de, fr, es, ru"),
      name: z.string().optional(),
      output: z.string().optional().describe("Đường dẫn ghi thêm file WAV"),
      ...VoiceShape,
      background: Background,
    },
  },
  (a, extra) =>
    heavy("speak_text", extra as unknown as Extra, a.background, async (report) => {
      const { voice, note } = voiceOf(a, a.lang as VoiceLang);
      const words = wordsFromText(a.text);
      if (!words.length) throw new Error("Không có văn bản để đọc.");
      const lines = dubLines(words, dubBySentence(a.lang, a.lang));
      // No media clock: lines follow one another.
      const { clips } = await placeLines(lines, 0, 0, voice, report);
      const timed = timeToDub(words, lines, clips.map((c) => ({ line: c.line, start: c.start, seconds: c.audio.length / 48000 })));
      const last = clips.at(-1);
      const duration = last ? last.start + last.audio.length / 48000 : 0;
      const t = store.create({ name: a.name ?? a.text.trim().slice(0, 40), duration, lang: a.lang as VoiceLang, words: timed, model: VOICE_INFO[voice.model].name });
      const wav = join(dirname(dubWavPath(t.id)), `${t.id}.speech.wav`);
      writeDubWav(wav, clips, duration);
      t.source = wav;
      store.save(t);
      if (a.output) {
        const out = abs(a.output);
        mkdirSync(dirname(out), { recursive: true });
        copyFileSync(wav, out);
      }
      return `${summary(t)}\n${duration.toFixed(1)} giây âm thanh: ${wav}${a.output ? `\nĐã ghi thêm: ${abs(a.output)}` : ""}${note}`;
    }),
);

server.registerTool(
  "job_status",
  {
    title: "Trạng thái job",
    description: "Cho biết trạng thái của một job chạy nền và kết quả nếu đã xong. Nếu không truyền job_id thì liệt kê mọi job.",
    inputSchema: { job_id: z.string().optional() },
  },
  async (a) => {
    if (!a.job_id) {
      const all = jobs.list();
      return text(all.length ? all.map(jobs.describe).join("\n") : "Không có job nào.");
    }
    const j = jobs.get(a.job_id);
    return j ? text(jobs.describe(j)) : fail(`Không có job có ID "${a.job_id}" (server có thể đã khởi động lại).`);
  },
);

server.registerTool(
  "cancel_job",
  {
    title: "Dừng job",
    description: "Dừng một job nền đang chạy hoặc đang chờ (transcribe, dub, render_captions...) và tiến trình Chrome / ffmpeg nếu có. Nếu không truyền job_id thì dừng job đang chạy (nếu không có thì job cuối trong hàng đợi).",
    inputSchema: { job_id: z.string().optional().describe("ID của job cần dừng (j1, j2...); nếu không truyền là job đang chạy") },
  },
  async (a) => {
    try {
      const j = jobs.cancel(a.job_id);
      return text(jobs.describe(j));
    } catch (e) {
      return fail(e);
    }
  },
);

await server.connect(new StdioServerTransport());
