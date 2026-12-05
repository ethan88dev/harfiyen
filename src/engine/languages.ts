// The languages Whisper is offered in. `token` is the language's place in Whisper's own order: its token id is
// the start-of-transcript id + token (English 1, Turkish 10). Only languages written with spaces between words
// and left to right are listed: the word-based editing and captions rely on both.

export const SPEECH_LANGS = [
  { code: "tr", name: "Tiếng Thổ Nhĩ Kỳ", token: 10 },
  { code: "en", name: "Tiếng Anh", token: 1 },
  { code: "de", name: "Tiếng Đức", token: 3 },
  { code: "fr", name: "Tiếng Pháp", token: 7 },
  { code: "es", name: "Tiếng Tây Ban Nha", token: 4 },
  { code: "it", name: "Tiếng Ý", token: 16 },
  { code: "pt", name: "Tiếng Bồ Đào Nha", token: 9 },
  { code: "nl", name: "Tiếng Hà Lan", token: 13 },
  { code: "ru", name: "Tiếng Nga", token: 5 },
  { code: "uk", name: "Tiếng Ukraina", token: 22 },
  { code: "pl", name: "Tiếng Ba Lan", token: 11 },
  { code: "cs", name: "Tiếng Séc", token: 25 },
  { code: "ro", name: "Tiếng Romania", token: 26 },
  { code: "hu", name: "Tiếng Hungary", token: 28 },
  { code: "el", name: "Tiếng Hy Lạp", token: 23 },
  { code: "bg", name: "Tiếng Bulgaria", token: 34 },
  { code: "sv", name: "Tiếng Thụy Điển", token: 15 },
  { code: "da", name: "Tiếng Đan Mạch", token: 27 },
  { code: "no", name: "Tiếng Na Uy", token: 30 },
  { code: "fi", name: "Tiếng Phần Lan", token: 19 },
  { code: "hr", name: "Tiếng Croatia", token: 33 },
  { code: "sr", name: "Tiếng Serbia", token: 45 },
  { code: "sq", name: "Tiếng Albania", token: 59 },
  { code: "az", name: "Tiếng Azerbaijan", token: 46 },
  { code: "kk", name: "Tiếng Kazakh", token: 58 },
  { code: "uz", name: "Tiếng Uzbek", token: 79 },
  { code: "ka", name: "Tiếng Gruzia", token: 71 },
  { code: "hi", name: "Tiếng Hindi", token: 18 },
  { code: "id", name: "Tiếng Indonesia", token: 17 },
  { code: "vi", name: "Tiếng Việt", token: 20 },
  { code: "ko", name: "Tiếng Hàn", token: 6 },
] as const;

/** The language spoken in the media. Seda, Mihu and Duyu know Turkish only; Whisper knows all of them. */
export type SpeechLang = (typeof SPEECH_LANGS)[number]["code"];

export const LANG_TOKEN = Object.fromEntries(SPEECH_LANGS.map((l) => [l.code, l.token])) as Record<SpeechLang, number>;

/** The language a new project starts with. */
export const DEFAULT_LANG: SpeechLang = "tr";

/** Languages with a ready quality bar; the rest are experimental, shown with a note. */
export const MAIN_LANGS: readonly SpeechLang[] = ["tr", "en", "de", "fr", "es", "it", "pt", "nl", "ru", "pl"];

/** Languages translation covers: Turkish and English, and the ones with a model to and from English. */
export const MT_LANGS = ["tr", "en", "de", "fr", "es", "ru"] as const satisfies readonly SpeechLang[];
export type MtLang = (typeof MT_LANGS)[number];

export const isMtLang = (l: string): l is MtLang => (MT_LANGS as readonly string[]).includes(l);
