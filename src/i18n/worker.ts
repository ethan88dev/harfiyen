// The messages the workers send to the user (and the code they share with the page, like the model store), kept
// apart from the interface's strings so a worker carries only these. A worker cannot read the choice in Settings
// (localStorage): the page sends it as the worker's first message (tellWorkerLocale), which is taken here before
// the worker's own handler sees it. Until then, and outside a browser, the browser's language decides.

export const LOCALE_MESSAGE = "harfiyen:locale";

const vi = {
  noWebGpu: "Trình duyệt này không hỗ trợ WebGPU.",
  noGpuAdapter: "WebGPU đang bật nhưng không tìm thấy GPU phù hợp.",
  noGpuForWebGpu: "Không tìm thấy GPU phù hợp cho WebGPU.",
  noModelJson: "Không tìm thấy model.json. Hãy chạy `npm run models` trước.",
  gpuSession: "Không mở được phiên WebGPU.",
  needsGpu: (model: string, reason: string | null) =>
    reason ? `${model} cần GPU. ${reason}` : `${model} không chạy trên CPU (WASM), cần GPU.`,
  noF16: (model: string) => `GPU này không hỗ trợ phép tính 16 bit (shader-f16) mà ${model} cần.`,
  noPunctModel: "Không tìm thấy model dấu câu. Hãy chạy `npm run models`.",
  noMtModel: "Không tìm thấy model dịch. Hãy chạy `npm run models` trước.",
  noSpeakerModel: "Không tìm thấy model người nói. Hãy chạy `npm run models` trước.",
  noFaceModel: "Không tìm thấy model khuôn mặt. Hãy chạy `npm run models` trước.",
  noTtsModel: "Không tìm thấy model lồng tiếng. Hãy chạy `npm run models` trước.",
  gpuFailedTranscribing: "GPU (WebGPU) gặp lỗi khi đang chuyển thành văn bản.",
  unknownFormat: "Không nhận ra định dạng file.",
  noAudioTrack: "File này không có kênh âm thanh.",
  noVideoTrack: "File này không có hình.",
  unknownCodec: "không rõ",
  audioCodec: (codec: string) => `Trình duyệt này không giải mã được codec âm thanh (${codec}).`,
  videoCodec: (codec: string) => `Trình duyệt này không giải mã được codec video (${codec}).`,
  alignNeedsWhisper: "Tinh chỉnh theo âm thanh chỉ chạy với Whisper; hãy chọn Whisper làm model.",
  cannotConvert: (why: string) => `Không chuyển đổi được video này (${why}).`,
  noAudioEncoder: "Trình duyệt này không mã hóa được âm thanh cho MP4 (cần AAC hoặc Opus).",
  // The model store.
  wrongSize: (got: number, expected: number) => `nhận được ${got} byte, cần ${expected}`,
  gotWebPage: "nhận được một trang web thay vì model",
  notOnnx: "file không phải model ONNX",
  offline:
    "Không có kết nối internet (hoặc không kết nối được server) và model này chưa được tải về. Sau khi tải về một lần, các model chạy được offline.",
  noSpace: "Trình duyệt đã hết dung lượng lưu trữ.",
  cutShort: (file: string) => `${file} bị tải dở; thử lại sẽ tiếp tục từ chỗ dừng.`,
  downloadFailed: (file: string, why: string) => `Không tải được ${file}: ${why}.`,
  noStorage: "Trình duyệt này không cho phép lưu file.",
};

export type WorkerMessages = typeof vi;

const en: WorkerMessages = {
  noWebGpu: "This browser does not support WebGPU.",
  noGpuAdapter: "WebGPU is on, but no suitable GPU was found.",
  noGpuForWebGpu: "No suitable GPU was found for WebGPU.",
  noModelJson: "model.json was not found. Run `npm run models` first.",
  gpuSession: "Could not open a WebGPU session.",
  needsGpu: (model, reason) =>
    reason ? `${model} needs a graphics card. ${reason}` : `${model} does not run on the processor (WASM); it needs a graphics card.`,
  noF16: (model) => `This graphics card does not support the 16-bit math (shader-f16) ${model} needs.`,
  noPunctModel: "The punctuation model was not found. Run `npm run models`.",
  noMtModel: "The translation model was not found. Run `npm run models` first.",
  noSpeakerModel: "The speaker model was not found. Run `npm run models` first.",
  noFaceModel: "The face model was not found. Run `npm run models` first.",
  noTtsModel: "The voice model was not found. Run `npm run models` first.",
  gpuFailedTranscribing: "The graphics card (WebGPU) failed while transcribing.",
  unknownFormat: "The file format was not recognised.",
  noAudioTrack: "This file has no audio track.",
  noVideoTrack: "This file has no picture.",
  unknownCodec: "unknown",
  audioCodec: (codec) => `This browser cannot decode the audio codec (${codec}).`,
  videoCodec: (codec) => `This browser cannot decode the video codec (${codec}).`,
  alignNeedsWhisper: "Fine-tuning to the audio only works with Whisper; choose Whisper as the model.",
  cannotConvert: (why) => `This video cannot be converted (${why}).`,
  noAudioEncoder: "This browser cannot encode audio for MP4 (AAC or Opus is needed).",
  wrongSize: (got, expected) => `got ${got} bytes, expected ${expected}`,
  gotWebPage: "a web page came instead of the model",
  notOnnx: "the file is not an ONNX model",
  offline:
    "There is no internet connection (or the server cannot be reached), and this model has not been downloaded yet. Once downloaded, models work offline.",
  noSpace: "The browser is out of storage space.",
  cutShort: (file) => `${file} was cut short; trying again resumes where it stopped.`,
  downloadFailed: (file, why) => `${file} could not be downloaded: ${why}.`,
  noStorage: "This browser does not allow storing files.",
};

const DICTS = { vi, en };

function fromNavigator(): "vi" | "en" {
  if (typeof navigator === "undefined") return "vi";
  for (const l of navigator.languages?.length ? navigator.languages : [navigator.language]) {
    const base = l?.toLowerCase().split("-")[0];
    if (base === "vi" || base === "en") return base;
  }
  return "en";
}

/** The workers' messages, in the interface language. */
export let W: WorkerMessages = DICTS[fromNavigator()];

export function setWorkerLocale(locale: "vi" | "en") {
  W = DICTS[locale];
}

// In a worker: the page's choice arrives as the first message. This listener is added when the module is
// imported, before the worker sets its own onmessage, so it runs first and keeps the message from it.
if (typeof WorkerGlobalScope !== "undefined") {
  self.addEventListener("message", (ev: MessageEvent) => {
    if (ev.data?.type !== LOCALE_MESSAGE) return;
    ev.stopImmediatePropagation();
    if (ev.data.locale === "vi" || ev.data.locale === "en") setWorkerLocale(ev.data.locale);
  });
}
