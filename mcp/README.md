# Harfiyen MCP

Chạy các engine của Harfiyen dưới dạng server [MCP](https://modelcontextprotocol.io): chuyển giọng nói thành văn bản, thêm dấu câu,
dịch, tách người nói, lập kế hoạch cắt khoảng lặng và video có phụ đề. Dùng cùng mã nguồn và cùng các model với ứng dụng web
(`../src`); âm thanh và video không rời khỏi máy tính.

Ở đây không có trình phát và micro trực tiếp. Video có phụ đề được ghi bằng trình ghi video của chính ứng dụng trong
Chrome trên máy (gồm cả kiểu cam, aura và kinetic typography, vẽ giống hệt ứng dụng); nếu không có Chrome thì chín kiểu
được ghi bằng ffmpeg và libass.

## Cài đặt

Ở thư mục gốc của repo chạy `npm install` và `npm run models` (model được tải vào `public/models`), sau đó:

```sh
cd mcp && npm install
```

ffmpeg và ffprobe phải có trong PATH. Để tạo video có phụ đề cần cài Google Chrome (có thể truyền đường dẫn bằng `CHROME`;
puppeteer-core không tải trình duyệt); nếu không có Chrome, video được ghi bằng ffmpeg và không vẽ được kiểu cam, aura và kinetic. Cũng có thể đọc model từ thư mục khác bằng `HARFIYEN_MODELS`.
Nếu thiếu model, các tool trả về lỗi yêu cầu hỏi người dùng; nếu người dùng đồng ý, tool `download_models` tải model từ model server của ứng dụng web vào `~/.harfiyen-mcp/models` (không tải gì khi chưa được đồng ý; đổi địa chỉ bằng `HARFIYEN_MODELS_URL`, đổi đích bằng `HARFIYEN_MODELS`). `status` liệt kê các model còn thiếu kèm dung lượng.
Transcript được lưu trong `~/.harfiyen-mcp/transcripts` (đổi bằng `HARFIYEN_MCP_HOME`).

Thêm vào Claude Code:

```sh
claude mcp add harfiyen -- npx -y harfiyen-mcp
```

Thêm vào Codex:

```sh
codex mcp add harfiyen -- npx -y harfiyen-mcp
```

Với Claude Desktop, Cursor và các MCP client khác, thêm vào cấu hình:

```json
{
  "mcpServers": {
    "harfiyen": { "command": "npx", "args": ["-y", "harfiyen-mcp"] }
  }
}
```

Chạy từ repo (phát triển):

```sh
claude mcp add harfiyen -- node --import tsx /duong-dan/harfiyen/mcp/src/server.ts
```

## Tool

| Tool | Chức năng |
| --- | --- |
| `status` | Model có trên đĩa, ffmpeg, số transcript đã lưu |
| `transcribe` | Chuyển âm thanh hoặc video thành văn bản có thời gian từng từ (Seda, Mihu, Duyu, Whisper), kèm dấu câu và cách viết số; Whisper hỗ trợ 31 ngôn ngữ (`lang`), Seda, Mihu và Duyu chỉ hỗ trợ tiếng Thổ Nhĩ Kỳ. `terms` (từ riêng): tên và thuật ngữ model không biết được truyền làm từ mong đợi, khi chuyển xong các cách viết sai trong `heard` được sửa; được lưu vào project |
| `import_subtitles` | Mở SRT / VTT làm transcript |
| `import_project`, `export_project`, `set_source` | Mở và ghi project `.harfiyen` của ứng dụng web; gắn lại file media |
| `set_range` | Chọn hoặc bỏ chọn một đoạn trong transcript (theo giây hoặc thứ tự từ); không cần chuyển lại thành văn bản, chỉ xuất, lồng tiếng và ghi video cho đoạn đó |
| `cut_words` | Dựng từ văn bản (cắt video theo từ): cắt các khoảng từ/giây đã chọn, âm đệm (`fillers`) và khoảng ngừng dài (`silences`) (`mode: "cut"`), khôi phục (`mode: "restore"` / `"reset"`) hoặc chọn nhiều đoạn quan trọng ở các chỗ khác nhau của video và cắt phần còn lại (`mode: "keep_only"`). Các chỗ cắt được ghép trong một lần bằng `render_captions` |
| `bleep_words` | Bíp từ (kiểm duyệt): bíp các từ đã chọn theo thứ tự, giây hoặc văn bản (`words`) (`mode: "add"` / `"remove"` / `"reset"`). `render_captions` bíp âm thanh (cả với ffmpeg và Chrome), trong phụ đề `censor` hiển thị dấu sao, pixel hóa, dải che, ẩn hoặc hiện bình thường; kết quả `export_transcript` được che |
| `list_transcripts`, `get_transcript`, `export_transcript` | Đọc; dòng, văn bản thuần, SRT, VTT, JSON có thời gian từng từ |
| `rename_transcript`, `delete_transcript` | Đổi tên transcript; xóa transcript, lịch sử chỉnh sửa và lồng tiếng (nếu có) khỏi đĩa |
| `edit_words`, `find_replace`, `find_text` | Sửa và tìm; thời gian của các từ không đổi được giữ nguyên. `find_text` liệt kê vị trí và thời gian các kết quả khớp |
| `retime_words`, `shift_timing` | Thời gian của một dòng hoặc một từ; dời toàn bộ phụ đề |
| `edit_translation` | Sửa bản dịch (`find_replace` với `language: translation` cũng chạy trên bản dịch) |
| `assign_speaker`, `merge_speakers`, `rename_speaker` | Sửa người nói bằng tay: gán một dòng cho người khác, gộp hai người, đặt tên |
| `punctuate`, `apply_numbers` | Áp dụng lại dấu câu và cách viết số sau khi sửa văn bản |
| `dub`, `export_dub`, `speak_text`, `preview_voice` | Lồng tiếng: đọc transcript bằng giọng nhân tạo và đặt mỗi dòng vào đúng thời điểm, ghi ra WAV, đọc văn bản không cần file, nghe thử giọng |
| `undo`, `history` | Hoàn tác 20 chỉnh sửa gần nhất; từ, thời gian, bản dịch và người nói cùng trở lại |
| `align_text` | Căn văn bản đúng (lời bài hát, kịch bản) theo thời gian của bản chuyển |
| `translate` | Dịch từng câu giữa tr, en, de, fr, es, ru (`target`); các cặp không có tiếng Anh được dịch hai bước qua tiếng Anh |
| `tell_speakers`, `rename_speaker` | Ai nói lúc nào; tên hiển thị trong SRT, VTT và video |
| `find_faces` | Tìm và theo dõi khuôn mặt trong video ("Tìm khuôn mặt" trong ứng dụng: YuNet, 5 lần nhìn mỗi giây, xác định khuôn mặt của ai bằng cử động miệng); kết quả được lưu vào project |
| `plan_jump_cut` | Liệt kê các khoảng lặng và âm đệm sẽ bị cắt |
| `render_captions` | Ghi phụ đề vào video: kiểu, font, nhấn theo giọng, jump cut, khung 9:16 / 4:5 / 1:1 / 16:9 (`crop_position: orta/sol/sag/ust/alt` = giữa/trái/phải/trên/dưới), khung hình theo người nói (`follow_speaker`), phụ đề tránh khuôn mặt (`avoid_faces`), trộn lồng tiếng và lưu giao diện đã chọn vào project `.harfiyen` (`save_to_project`) |
| `job_status`, `cancel_job` | Trạng thái các job chạy bằng `background: true` và dừng job đang chạy (cùng tiến trình Chrome / ffmpeg) |

Các job dài chạy lần lượt từng cái (các model dùng chung bộ nhớ) và gửi thông báo tiến độ.

## Giới hạn

- Mọi thứ chạy trên CPU. Seda, Mihu và Duyu nhanh; Whisper Turbo có thể lâu hơn thời gian thực.
- Các kiểu phụ đề là bản mô phỏng gần đúng của ứng dụng web, không giống hệt.
- Không có micro trực tiếp.

## Ghi bằng Chrome

Mặc định `render_captions` ghi video bằng render worker của chính ứng dụng (`../src/worker/render.worker.ts`)
trong một Chrome chạy ẩn; kết quả được vẽ giống hệt ứng dụng (kiểu cam, aura, kinetic typography, nhãn người nói,
font). Chrome chỉ cần để ghi video; chuyển thành văn bản, dịch, lồng tiếng và tách người nói chạy không cần Chrome.

- `engine: auto` (mặc định): có Chrome thì dùng Chrome, không thì ffmpeg và libass; phản hồi ghi chú rằng ffmpeg có thể vẽ khác ứng dụng.
- `engine: chrome`: bắt buộc có Chrome, không có thì báo lỗi. `engine: ffmpeg`: không dùng Chrome.
- `preset: cam`, `text_background: glass`, `kinetic`, `kinetic_backdrop`, `picture: aura` / `blur`, `aura`, `aura_style`, `photo_file`, `logo_file` chỉ vẽ được bằng Chrome; không có Chrome thì báo lỗi.
- Nếu không truyền kiểu, project hoặc `preset`, bắt đầu với `sade` (giống mặc định của đường ffmpeg). Thiết lập của project được dùng nguyên.

Khung hình, lồng tiếng (`original_volume`), cắt khoảng lặng, `hidden` (video không chữ), `crf`, `width` và `font_file` chạy được ở cả hai đường. Video nguồn được truyền vào trang
qua ổ đĩa riêng của trình duyệt (OPFS) chứ không phải bộ nhớ, nên video dài không chiếm bộ nhớ; còn âm thanh lồng tiếng thì được
nạp toàn bộ vào bộ nhớ (khoảng 1 GB với video một giờ). Lần dùng đầu, `../src` và `render-host/` được build bằng Vite và
đặt vào `~/.harfiyen-mcp/render-host` (vài giây); khi mã nguồn thay đổi sẽ tự build lại. Có thể truyền đường dẫn Chrome
bằng `CHROME`. Ở đường Chrome, `size` là cỡ chữ của ứng dụng (tỉ lệ theo cạnh ngắn),
không có `bold`: dùng `weight` cho độ đậm (100–900, chỉ với font biến thiên), `italic` cho chữ nghiêng, `tracking` (em) cho khoảng cách chữ. Ở đường ffmpeg, `italic` và `tracking` hoạt động, `weight` chỉ là đậm/thường. Google Chrome có bộ mã hóa H.264; một số bản Chromium thì không.

## Kiểu phụ đề và font

`style`: `klasik`, `sade`, `karaoke`, `akis`, `odak`, `vurgu`, `pop`, `netles`, `tek-kelime`. `emphasis: true`
viết to các từ được nói to hơn xung quanh (cùng cách chọn với "Nhấn theo giọng" trong ứng dụng web).

Mười font của ứng dụng web đi kèm dạng TTF trong `fonts/`, không cần cài (ví dụ `font: "Anton"`).
Với font của riêng bạn, truyền `font_file` (TTF hoặc OTF). `uppercase` viết hoa theo quy tắc tiếng Thổ Nhĩ Kỳ
(i → İ); chỉ tự bật với các font chỉ có chữ hoa là Luckiest Guy, Bangers và Bebas Neue, nếu không thì "i" sẽ mất dấu chấm. Anton, Bebas Neue, Bangers và Luckiest Guy chỉ có một độ đậm nên đậm (`bold`) mặc định tắt.

## Trao đổi project với ứng dụng

`import_project` mở file `.harfiyen` bạn đã lưu trong ứng dụng (từ, bản dịch, người nói, đoạn đã chọn).
Project không chứa media: tìm file có tên media đã lưu của project cạnh file project, nếu không thấy thì truyền bằng `set_source`.
`export_project` ghi transcript thành `.harfiyen` mà ứng dụng mở được; nếu có media thì dạng sóng âm và dữ liệu aura
cũng được tính và thêm vào. Kiểu phụ đề, khung hình và thiết lập jump cut của ứng dụng là các trường MCP không dùng;
chúng được giữ nguyên, không mất khi ghi lại project. Các kênh âm thanh được căn giữa như trong ứng dụng, nên dạng sóng
tính ra gần như giống của ứng dụng.

### Kiểu và khung hình của project

Nếu transcript đến từ một project (`import_project`), `render_captions` lấy giao diện của project làm mặc định; các tham số
bạn truyền sẽ ghi đè, `use_project: false` bỏ qua project.

Nếu đã tìm khuôn mặt ("Tìm khuôn mặt" trong ứng dụng hoặc `find_faces` ở đây), ở đường Chrome phụ đề được giữ tránh xa khuôn mặt ("Tránh khuôn mặt", tắt bằng `avoid_faces: false`) và khung hình có bật "Khung hình theo người nói" sẽ di chuyển theo người đang nói. `follow_speaker: true` bật theo dõi với khung hẹp (`aspect: "9:16"`); nếu chưa có khuôn mặt, `render_captions` sẽ tìm trước (video 1 phút mất vài giây). Nếu đã tách người nói (`tell_speakers`), khung hình theo khuôn mặt của người nói, nếu không thì theo khuôn mặt cử động miệng nhiều nhất. Dùng mã của ứng dụng (`../src/faces`); chỉ các khung hình được đọc bằng ffmpeg.

| Trong project | Ở đây |
| --- | --- |
| Kiểu | klasik, karaoke, akış, odak, vurgu, pop, netleş, sade, tek kelime giữ nguyên; dolgu → karaoke; cam → klasik (có ghi chú) |
| Font, cỡ chữ, vị trí, màu, chữ hoa | giữ nguyên (cỡ chữ theo cạnh ngắn của khung hình, như ứng dụng) |
| Nền (hộp / viền / bóng) | giữ nguyên; cam → hộp |
| Nhấn theo giọng, tên người nói, phụ đề ẩn | giữ nguyên |
| Khung hình | khung cắt (theo góc và kích thước), hoặc vừa khung với nền đen / mờ |
| Cắt khoảng lặng | nếu bật thì dùng cùng thiết lập |

Nếu có Chrome, kiểu cam, kinetic typography và hình bị ẩn hoặc làm mờ được vẽ như trong project. Những thứ không được lưu
dạng file trong project (font tự tải lên, ảnh nền, logo) sẽ được báo "Lưu ý:" trong phản hồi nếu không truyền `font_file`, `photo_file`
hoặc `logo_file`; nếu có truyền thì thiết lập góc/kích thước/độ trong suốt và độ mờ ảnh của project được lấy làm
mặc định. Nếu không có Chrome, kiểu cam, kinetic typography và hình bị ẩn hoặc làm mờ cũng được ghi chú.
Nếu đổi style, cỡ chữ, vị trí và nền của kiểu đó trong project không được dùng (cỡ chữ của pop vô nghĩa với sade).

## Lồng tiếng

Năm giọng của ứng dụng web chạy trên CPU: EMA Lightning (mặc định), Antalia Mini, Ahenk Cep, Supertonic 3
(tiếng Thổ Nhĩ Kỳ, Anh, Đức, Pháp, Tây Ban Nha và Nga; 10 giọng) và Chatterbox (cùng các ngôn ngữ). EMA, Antalia, Ahenk và
Supertonic nhanh hơn thời gian thực lần lượt khoảng 29, 25, 16 và 5 lần. Còn Chatterbox chậm hơn thời gian thực khoảng 2 lần:
1 phút lồng tiếng mất khoảng 2 phút, lần nạp đầu mất vài giây. Các ngôn ngữ ngoài tiếng Thổ Nhĩ Kỳ dùng
Supertonic hoặc Chatterbox.

- Chatterbox (`voice: "chatterbox"`) khi dịch sang ngôn ngữ khác đọc mỗi người nói bằng giọng của chính họ (`style: "own"`, mặc định
  khi dịch). Giọng của mỗi người được lấy từ chỗ sạch nhất mà họ nói một mình trong file (`voiceRefs.ts` của
  ứng dụng), vì vậy cần chạy `tell_speakers` trước. Giọng của chính họ chỉ dùng khi lồng tiếng sang ngôn ngữ khác ngôn ngữ của file;
  nếu yêu cầu trong cùng ngôn ngữ sẽ báo lỗi, để không bắt ai đó nói điều họ không nói. Ngoài ra có
  giọng nam và nữ có sẵn (`male`, `female`). Mỗi dòng được đọc một lần ở tốc độ tự nhiên, nếu không vừa thì được nén
  tối đa 1,3 lần mà không đổi cao độ.

- `dub`: đọc transcript hoặc bản dịch (`language: translation`). Mỗi dòng bắt đầu đúng thời điểm của nó; dòng không vừa
  được đọc nhanh tối đa 1,35 lần (Supertonic 1,15, Chatterbox 1,3), các dòng cuối bị tràn lấn vào khoảng lặng của dòng trước, dòng vẫn
  không vừa sẽ có cảnh báo. Voice-over sang ngôn ngữ khác (tr, en, de, fr, es, ru): `translate` (`target`), rồi `dub` với `language: translation`.
- `speaker_voices` (`dub`): sau khi tách người nói bằng `tell_speakers`, có thể gán giọng riêng cho từng người, ví dụ
  `[{ speaker: "Người nói 1", style: "M3" }, { speaker: "2", style: "F1" }]`. Chọn theo tên hoặc số thứ tự (từ 1)
  của người nói; trường không truyền lấy từ thiết lập giọng chung, người nói không có trong danh sách được đọc bằng giọng chung. Mỗi dòng do
  người nói từ đầu tiên của dòng đó đọc. Với Supertonic có các giọng M1–M5 và F1–F5, với Chatterbox có `own`, `male`, `female`; các model khác chỉ có một giọng, khi đó phân biệt bằng `pitch` và
  `seed`. Nếu dùng nhiều model, tất cả được giữ trong bộ nhớ.
- `render_captions` trộn lồng tiếng nếu có (`original_volume` 0–0,5, mặc định 0 như ứng dụng: không nghe
  âm thanh gốc của file). Phụ đề cùng ngôn ngữ với lồng tiếng theo thời gian của giọng đọc (`follow_dub`); jump cut không cắt
  dưới các câu đang được đọc. Nếu văn bản hoặc bản dịch thay đổi sau `dub`, lồng tiếng được coi là "cũ", phụ đề không
  theo giọng đọc và phản hồi có ghi chú.
- `speak_text`: đọc văn bản không cần file; các từ được đặt vào một transcript theo thời gian của giọng đọc và âm thanh trở thành
  media của transcript đó. Từ đó `render_captions` tạo video có phụ đề, nền tối và lồng tiếng.
- Quy tắc sắp đặt được chuyển từ `tts.worker.ts` và `useDubber.ts` của ứng dụng (`src/dub.ts`); hai nơi phải giữ
  cùng các con số. Lồng tiếng của ứng dụng được lưu trong trình duyệt, không có trong file `.harfiyen`; không chuyển được sang MCP.
