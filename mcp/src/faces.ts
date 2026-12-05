// Where the faces are, as the app finds them (src/worker/faces.worker.ts): the picture is read STEP seconds apart,
// each scaled so its long side is the detector's input and laid in the top left corner, the faces found followed
// from one look to the next, and how much each mouth moves noted to tell who speaks. Only the decoding differs:
// ffmpeg here, WebCodecs there. No thumbnails: the app shows a face without one by its number.

import { readFaces, STEP, Tracker, type Faces, type FaceTrack } from "../../src/faces";
import { INPUT, inputSize } from "../../src/faces/detect";
import { mouthMotion, mouthPatch } from "../../src/faces/mouth";
import { matchSpeakers } from "../../src/faces/reframe";
import { probe, rgbaFrames } from "./audio";
import { faceDetector } from "./engines";
import type { Progress } from "./pipeline";
import type { Transcript } from "./transcript";

/** The span the faces are found over: the transcript's range, or all of the file. */
async function span(t: Transcript) {
  if (!t.source) throw new Error("Transcript này chưa gắn file video; hãy truyền bằng set_source.");
  const info = await probe(t.source);
  if (!info.hasVideo || !info.width || !info.height) throw new Error("File không có hình; cần video để tìm khuôn mặt.");
  const start = t.range?.start ?? 0;
  const end = Math.min(t.range?.end ?? info.duration, info.duration || Infinity);
  return { file: t.source, start, end, info };
}

/** The faces of the transcript's media, found anew. */
export async function findFaces(t: Transcript, progress: Progress): Promise<Faces> {
  const { file, start, end, info } = await span(t);
  progress(0, "đang nạp model tìm khuôn mặt");
  const detect = await faceDetector("faces");
  const { width: pw, height: ph } = inputSize(info.width, info.height);
  const pixels = new Uint8Array(INPUT * INPUT * 4);
  const tracker = new Tracker();
  const mouths = new Map<number, { t: number; patch: Float32Array }>();
  const total = Math.max(1, Math.ceil((end - start) / STEP));
  let i = 0;
  for await (const frame of rgbaFrames(file, start, end, 1 / STEP, pw, ph)) {
    const t0 = Math.round((start + i * STEP) * 1000) / 1000;
    i++;
    // The picture in the top left corner, the rest stays black.
    for (let y = 0; y < ph; y++) pixels.set(frame.subarray(y * pw * 4, (y + 1) * pw * 4), y * INPUT * 4);
    const found = await detect.detect(pixels, pw, ph);
    const ids = tracker.push(t0, found);
    found.forEach((d, k) => {
      const patch = mouthPatch(pixels, INPUT, INPUT, pw, ph, d.mouth);
      const was = mouths.get(ids[k]);
      if (patch && was && t0 - was.t < STEP * 1.5) tracker.mark(ids[k], mouthMotion(patch, was.patch));
      if (patch) mouths.set(ids[k], { t: t0, patch });
      else mouths.delete(ids[k]);
    });
    if (i % 10 === 0) progress(Math.min(0.99, i / total), `đang tìm khuôn mặt (${Math.round(t0 - start)} / ${Math.round(end - start)} giây)`);
  }
  const tracks: FaceTrack[] = tracker.finish().map(({ boxes }) => ({ boxes }));
  progress(1);
  return { step: STEP, start, end, tracks };
}

/** The faces kept with the transcript (found here, or by the app in its project); undefined when there are none yet. */
export const savedFaces = (t: Transcript): Faces | undefined => readFaces(t.app?.faces);

/** Keeps the faces with the transcript; the app reads them from the project file (export_project). */
export function keepFaces(t: Transcript, faces: Faces) {
  t.app = { ...t.app, faces };
}

/** What was found, in words: each face's time in view and, when speakers are told apart, whose face it is. */
export function describeFaces(t: Transcript, faces: Faces): string {
  if (!faces.tracks.length) return "Không tìm thấy khuôn mặt trong hình.";
  const sp = t.speakers && t.speakers.names.length > 1 ? t.speakers : null;
  const match = sp ? matchSpeakers(faces, sp) : null;
  const lines = faces.tracks.map((tr, f) => {
    const b = tr.boxes;
    const seen = b[b.length - 1].t - b[0].t + faces.step;
    const size = Math.round(Math.max(...b.map((x) => x.w)) * 100);
    const who = match ? match.face.indexOf(f) : -1;
    const whose = who >= 0 ? ` — ${sp!.names[who]}${match!.guessed[who] ? " (đoán từ cử động miệng)" : ""}` : "";
    return `Khuôn mặt ${f + 1}: từ ${b[0].t.toFixed(1)}–${b[b.length - 1].t.toFixed(1)} giây, hiện ${seen.toFixed(1)} giây, chiều rộng ${size}%${whose}`;
  });
  const note = sp ? "" : "\nVì chưa tách người nói, khung hình theo khuôn mặt cử động miệng nhiều nhất lúc đó (nếu tách bằng tell_speakers thì theo người nói).";
  return `Tìm thấy ${faces.tracks.length} khuôn mặt (${faces.start.toFixed(1)}–${faces.end.toFixed(1)} giây).\n${lines.join("\n")}${note}`;
}
