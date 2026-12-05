<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/harfiyen-logo-light.png" />
    <img src="public/brand/harfiyen-logo.png" alt="Harfiyen" width="360" />
  </picture>
</p>

<p align="center">
  <strong>Chuyển lời nói thành văn bản ngay trong trình duyệt (ưu tiên tiếng Thổ Nhĩ Kỳ, 31 ngôn ngữ), dịch, lồng tiếng bằng giọng nhân tạo và ghi phụ đề vào video.</strong><br />
  Âm thanh và video không rời khỏi máy tính của bạn.
</p>

<p align="center">
  Turkish-first speech-to-text in 31 languages, translation, synthetic-voice dubbing and styled video captions, right in your browser.<br />
  Transcribe files or live audio, translate, dub, and export captioned videos — all processed locally.
</p>

<p align="center">
  <code>WebGPU</code> · <code>Tiếng Thổ Nhĩ Kỳ</code> · <code>Xử lý cục bộ</code> · <code>Kiểu phụ đề</code> · <code>Micro trực tiếp</code>
</p>

<p align="center">
  <a href="https://harfiyen.dev"><strong>harfiyen.dev</strong></a> ·
  <a href="https://harfiyen.dev/iphone/">iPhone</a> ·
  <a href="#bắt-đầu-nhanh">Bắt đầu nhanh</a> ·
  <a href="#tính-năng">Tính năng</a> ·
  <a href="#sử-dụng">Sử dụng</a> ·
  <a href="#việc-cần-làm">Việc cần làm</a>
</p>

<p align="center">
  <img src="docs/screenshot.jpg" alt="Ảnh chụp màn hình Harfiyen. Bên trái là transcript, ở giữa là phụ đề karaoke trên aura chuyển động theo âm thanh, bên phải là các kiểu phụ đề" width="900" />
</p>

https://github.com/user-attachments/assets/72944ea4-75aa-4462-b5eb-b98a2f604bfc

---

Harfiyen chạy model nhận dạng giọng nói tiếng Thổ Nhĩ Kỳ [seda-v0.2](https://huggingface.co/atasoglu/seda-v0.2) ngay trong
trình duyệt, trên card đồ họa (**WebGPU**). Để chính xác hơn có thể chọn
[Whisper large-v3 turbo](https://huggingface.co/openai/whisper-large-v3-turbo) (chuyển 31 ngôn ngữ thành văn bản), nhanh nhất
là [Mihu](https://huggingface.co/mihuai/turkish-stt-66m-v2), trên thiết bị không có card đồ họa là
[Duyu-small](https://huggingface.co/KaanAydinli/Duyu-small). Bạn tải lên một file video hoặc âm thanh,
nếu muốn thì chọn khung hình (ví dụ dọc 9:16) và đoạn sẽ dùng rồi bấm **Chuyển thành văn bản**; các từ hiện ra kèm mốc
thời gian, bạn chọn kiểu phụ đề mong muốn và tải video có phụ đề về. Ứng dụng cũng chạy trực tiếp khi bạn nói vào
micro. Trên iPhone, [ứng dụng Harfiyen](https://harfiyen.dev/iphone/) làm điều tương tự ngay trên điện thoại (một ứng dụng
riêng, không thuộc repo này; các tính năng cơ bản miễn phí).

## Tính năng

### Chuyển thành văn bản

- File video và âm thanh: MP4, MOV, MKV, WebM, MP3, M4A, WAV, FLAC, OGG. File dài được xử lý từng phần,
  không làm đầy bộ nhớ.
- Việc chuyển bắt đầu bằng nút: khi mở file, dạng sóng âm thanh được vẽ, việc chuyển ở trạng thái chờ. Nếu muốn,
  trước tiên chọn khung hình và đoạn, sau đó bấm **Chuyển thành văn bản**. Nếu đã chọn đoạn thì chỉ đoạn đó được chuyển;
  chọn 30 giây từ video 20 phút thì chỉ 30 giây được xử lý. Khi việc chuyển tiến triển, phần đã chuyển trên dạng sóng
  được tô màu.
- Micro trực tiếp: các từ hiện ra khoảng một giây sau khi nói, bản ghi được lưu đồng thời.
- Dừng, tiếp tục, hủy: khi dừng, phần đã viết tới lúc đó được giữ thành project và có thể tiếp tục sau từ chỗ đã dừng;
  kể cả khi tải lại trang, chỗ đã dừng vẫn được nhớ. File sai được bỏ bằng **Hủy**, với việc dài thì ứng dụng hỏi
  xác nhận trước.
- Trong khi chuyển, bản xem trước đi theo phần đang được viết: hình và phụ đề hiển thị chỗ đang viết. Khi phát hoặc
  tua thì việc đi theo dừng lại.
- **Ngôn ngữ trong video:** được chọn trong menu trước khi chuyển và lưu cùng project; file mới và project mới bắt đầu
  với tiếng Thổ Nhĩ Kỳ. Whisper biết 31 ngôn ngữ: ngôn ngữ chính là tiếng Thổ Nhĩ Kỳ, Anh, Đức, Pháp, Tây Ban Nha, Ý, Bồ Đào Nha,
  Hà Lan, Nga và Ba Lan; tiếng Ukraina, Séc, Romania, Hungary, Hy Lạp, Bulgaria, Thụy Điển, Đan Mạch, Na Uy, Phần Lan,
  Croatia, Serbia, Albania, Azerbaijan, Kazakh, Uzbek, Gruzia, Hindi, Indonesia, Việt và Hàn là thử nghiệm.
  Seda, Mihu và Duyu chỉ biết tiếng Thổ Nhĩ Kỳ; khi chọn ngôn ngữ khác, model chuyển sang Whisper Turbo Hafif (cần card
  đồ họa). Transcript không phải tiếng Thổ Nhĩ Kỳ không áp dụng quy tắc số của tiếng Thổ Nhĩ Kỳ. Video tiếng nước ngoài có thể
  được dịch sang tiếng Thổ Nhĩ Kỳ, làm phụ đề và lồng tiếng (voice-over) tiếng Thổ Nhĩ Kỳ (xem Dịch).
- Bốn model, chọn ở thanh trên cùng (trên điện thoại là menu **⋯**):
  - **Seda** (mặc định, ~190 MB): nhỏ và nhanh, chạy với micro trực tiếp và trên mọi thiết bị. Có ba mức độ
    chính xác: **Nhanh**, **Cân bằng** và **Chính xác nhất** với language model. Với file, xử lý theo đoạn 5,12 giây
    chính xác hơn; với micro, xử lý theo đoạn 0,64 giây để viết ngay (cùng một model, hai bản export khác nhau).
    Câu được chốt tại các khoảng ngắt ngắn do bộ phát hiện hoạt động giọng nói (Silero VAD) tìm ra.
  - **Mihu** (~70 MB): nhỏ nhất và nhanh nhất; độ trễ thấp, chạy với micro trực tiếp và trên mọi thiết bị.
    Giống Seda, viết chữ thường, không dấu câu; dấu câu được thêm sau.
  - **Duyu** (~85 MB): không cần card đồ họa, chạy trên CPU; tự viết dấu câu và chữ hoa.
    Chỉ chạy với file, không dùng cho ghi trực tiếp; xử lý âm thanh theo đoạn 12–15 giây.
  - **Whisper Turbo** (~1,5 GB) và **Whisper Turbo Hafif** (~600 MB, encoder 4 bit): ít lỗi hơn,
    tự viết dấu câu, chữ hoa và chữ số. Bản nhẹ có thể sai nhiều hơn một chút với âm thanh khó. Chỉ chạy với file
    và trên card đồ họa (WebGPU, `shader-f16`); xử lý âm thanh theo đoạn 30 giây. Để không bịa ra văn bản ở các
    đoạn im lặng, dùng bộ phát hiện hoạt động giọng nói (Silero VAD).
- Tự động thêm dấu câu và chữ hoa: khi chuyển xong, model formatter của seda-v0.2 thêm dấu chấm, dấu phẩy và dấu hỏi;
  viết hoa đầu câu, tên riêng và chữ viết tắt, tách hậu tố của tên riêng bằng dấu nháy
  ("İstanbul'da", "TBMM'de", "Ahmet Bey'in"). Thời gian của từ được giữ nguyên; có thể hoàn tác bằng ⌘Z / Ctrl+Z.
- Cách viết số: số được viết **theo quy tắc** (theo TDK: 1–9 bằng chữ, từ 10 trở lên bằng chữ số), **tất cả bằng
  chữ số**, hoặc giữ nguyên nếu muốn. Hậu tố, số thứ tự, ngày và giờ cũng được viết đúng
  ("Saat 15.30'da 15 kişi geldi").
- Thời gian ở mức từ: nhấp vào một từ để bản ghi nhảy tới lúc đó; khi phát, từ đang được nói được làm nổi.
- Chỉnh sửa: nhấp đúp vào dòng để sửa, xóa dòng, hoàn tác bằng ⌘Z. Thời gian của các từ không thay đổi được
  giữ nguyên.
- Chỉnh thời gian: di chuột lên dòng trong transcript và nhấp vào biểu tượng đồng hồ. Thời gian bắt đầu và kết thúc của
  dòng hoặc của một từ được chọn được thay đổi bằng cách nhập, theo bước ±0,1 giây (0,5 với Shift) hoặc bằng **Bây giờ**
  để đưa về vị trí hiện tại của trình phát; **Alt + ← / →** để dịch chuyển. Khi dòng dài ra hoặc ngắn lại, các từ được dàn
  theo cùng tỉ lệ. Thời gian không vượt qua từ trước và sau; từ liền kề dài ra hoặc ngắn lại cùng với ranh giới chung.
  **Văn bản → Căn thời gian** đưa toàn bộ phụ đề cùng bản dịch sớm hơn hoặc muộn hơn 0,1 / 0,5 giây (**[** và **]**,
  0,5 giây với Shift). Tất cả đều hoàn tác được bằng ⌘Z / Ctrl+Z. (Chuyển thể từ fork
  [emguts/harfiyen](https://github.com/emguts/harfiyen).)
- Căn văn bản theo âm thanh: dán văn bản đúng mà bạn có (lời bài hát, bài phát biểu, thơ) bằng nút ở tiêu đề transcript.
  Từ lấy từ văn bản, thời gian lấy từ bản chuyển: văn bản được khớp với bản chuyển theo cách viết, các từ bị nghe sai
  nhưng viết gần giống cũng được khớp; các từ không khớp được xếp giữa các từ lân cận theo tốc độ nói. Với văn bản có
  dòng ngắn (lời bài hát, thơ), mỗi dòng thành một dòng phụ đề riêng, các kiểu phụ đề cũng ngắt ở đó; với đoạn văn thì
  tắt sẵn, có thể đổi nếu muốn. Các tiêu đề đứng riêng như `[Nakarat]`, `(x2)` được bỏ qua.
  Khi bật **Tinh chỉnh theo âm thanh**, Whisper tìm trực tiếp các từ của văn bản trong âm thanh theo đoạn tối đa 30 giây;
  các từ mà bản chuyển bỏ sót cũng có thời gian thật. Các đoạn lệch hơn 2 giây so với các từ đã khớp giữ thời gian cũ.
  Khác biệt rõ với bài hát và bản ghi nhiều tạp âm; chậm hơn. Với những đoạn bản chuyển hoàn toàn không nghe được, dùng
  **Gõ nhịp thủ công**: bản ghi phát từ đầu (nếu đã cắt thì từ đầu đoạn), bấm **Enter** khi mỗi dòng
(nếu tắt ngắt dòng thì
  mỗi câu) bắt đầu. **Backspace** xóa dấu cuối, **←** / **→** tua 5 giây (khi lùi lại, các dấu sau bị xóa), **Space**
  tạm dừng, **+** / **−** đổi độ bù phản xạ 25 ms (trừ vào mỗi lần bấm, mặc định 150 ms), **Esc** kết thúc. Các từ trong
  dòng lấy thời gian của các từ nghe được trong khoảng đó; các dòng không được đánh dấu được xếp sau dòng cuối. ⌘Z / Ctrl+Z
  để hoàn tác. (Chuyển thể từ fork [emguts/harfiyen](https://github.com/emguts/harfiyen).)
- Tìm và thay thế (⌘F / Ctrl+F): sửa một từ hoặc tên bị nhận dạng sai trong toàn bộ transcript. Không phân biệt chữ
  hoa/thường, nếu muốn có thể chỉ tìm nguyên từ.
- Mở SRT và VTT: phụ đề có sẵn được mở, tạo kiểu và ghi vào video. Dòng và thời gian được giữ nguyên;
  phụ đề đã sửa có thể tải lại với cùng các dòng. Ngoài UTF-8, file mã hóa Windows-1254 cũng
  đọc được.

### Phụ đề

- Mười một kiểu, chia ba nhóm:
  - **Nhẹ nhàng:** **Klasik** (hai dòng trong hộp tối), **Sade** (không hộp, đổ bóng nhẹ), **Cam** (video phía sau
    bị làm mờ như kính mờ).
  - **Nhấn:** **Karaoke** (các từ đang nói nổi bật), **Tô màu** (từ đang nói được tô màu từ trái sang phải theo tốc độ
    nói), **Dòng chảy** (các từ hiện ra tại chỗ khi được nói), **Tiêu điểm** (các từ đi từ mờ đến rõ), **Nhấn** (từ đang
    nói nằm trong hộp màu).
  - **Lớn:** **Pop** (các từ lớn nảy ở giữa), **Một từ** (chỉ từ đang nói ở giữa), **Rõ nét** (một từ lớn hiện ra từ
    mờ đến rõ).
- **Nhấn theo giọng:** các từ được nói to hơn xung quanh được viết lớn và bằng màu nhấn.
- Mười font, tất cả đều đủ ký tự tiếng Thổ Nhĩ Kỳ: Google Sans Flex, Montserrat, Poppins, Inter, Anton,
  Bebas Neue, Bangers, Luckiest Guy, Schibsted Grotesk, Literata. Có thể thêm font của riêng bạn (TTF, OTF, WOFF, WOFF2);
  được lưu trong trình duyệt.
- **Độ đậm, nghiêng, khoảng cách chữ:** độ đậm được chỉnh trong dải của từng font với font biến thiên (Montserrat, Inter,
  Schibsted Grotesk, Literata và các font biến thiên bạn tải lên). Với font có kiểu nghiêng thật, chữ nghiêng dùng file
  riêng của font, với font khác thì được vẽ nghiêng.
- **Từ bị bíp:** chọn cách từ bị bíp hiển thị trong phụ đề: **Dấu sao** (s****), **Làm mờ** (chỗ của từ bị pixel hóa
  cùng cỡ chữ), **Dải** (dải tối phía trên), **Ẩn** hoặc **Hiện** (chỉ bíp âm thanh). Trong SRT và VTT, làm mờ và dải
  được ghi thành dấu sao; kinetic typography cũng dùng dấu sao (xem Hình ảnh và xuất).
- Kích thước, vị trí, nền (hộp, viền, bóng), màu chữ và màu nhấn, chữ hoa theo quy tắc tiếng Thổ Nhĩ Kỳ
  (i → İ).
- Nếu tắt **Hiện phụ đề**, trình phát và video không có phụ đề; dùng để xuất video có lồng tiếng nhưng không phụ đề.
  Lựa chọn được lưu cùng project, project mới bắt đầu có phụ đề. SRT/VTT không bị ảnh hưởng.
- Logo: logo của bạn (PNG, SVG, WebP, JPEG) nằm ở góc bạn chọn, với kích thước và độ trong suốt tùy ý. Được lưu trong
  trình duyệt này, sẵn sàng cho các project sau; có thể ẩn ở từng project.

### Cảnh và kinetic typography

- Trong tab **Cảnh**, chọn chữ trên màn hình: **Phụ đề**, **Kinetic** hoặc **Không có**. Phía sau là gì cũng chọn ở
  đây: với video là chính hình ảnh hoặc bản làm mờ, với file âm thanh là một aura hoặc nền trơn.
  Cũng có thể đặt aura thay cho hình ảnh của video; khi đó chỉ dùng âm thanh của file.
- **Kinetic typography** dùng toàn bộ màn hình thay cho phụ đề. Có tám kiểu:
  - **Nút 3D:** dòng chữ chạy trên một nút thắt 3D tự xoay.
  - **Bảng:** như bảng giờ khởi hành ở sân bay, mỗi dòng lật lách cách rồi vào chỗ.
  - **Vật lý (Matter.js):** mỗi từ được nói rơi vào cảnh, va chạm, đổ và chồng lên nhau.
  - **Camera 2D:** mỗi câu thành một khối căn đều hai bên, khi câu kết thúc camera xoay sang câu tiếp theo.
  - **Poster:** chữ bóng ma khổng lồ phía sau, ở giữa là khối poster xếp ở nhiều tỉ lệ khác nhau.
  - **Nhịp:** các từ toàn màn hình phóng to theo năng lượng âm thanh.
  - **Mặt nạ:** các chữ nhô lên từ sau một đường vô hình, phía dưới từ đang nói được tô đầy.
  - **Đường hầm:** các từ đến từ xa, dừng lại khi được nói, rồi bay qua camera.
- Có thể chọn năm bảng màu (Đêm & Vàng, Đen & Neon, Kem & Mực, San hô & Trắng, Gạch men & Ngọc lam) và mọi font (cả font
  bạn tải lên). Trình phát và MP4 có phụ đề trông giống nhau.
- **Aura:** **Aura** (gradient mềm và đường sóng), **Halo** (các vòng uốn theo tần số âm thanh),
  **Ufuk** (địa hình sóng retro bay trên những giây cuối của âm thanh), **Küre** (giọt 3D óng ánh đổi hình theo âm thanh)
  và **Sırtlar** (các đường sáng xếp chồng). Có năm bảng màu: Gạch men, Hoàng hôn, Rừng, Oải hương, Đêm.
- **Video:** có thể đặt video (MP4, WebM, MOV; tối đa 250 MB) làm nền thay cho ảnh. Phát không tiếng và lặp lại, phủ kín
  khung; chọn **Rõ** hoặc **Mờ** (làm tối). Giống ảnh, được lưu trong trình duyệt này.
- **Ảnh:** ảnh của bạn (JPEG, PNG, WebP; ví dụ ảnh bìa podcast) làm nền phủ kín khung, phần thừa bị cắt.
  Chọn **Rõ** hoặc **Mờ**; khi mờ, chữ đọc được trên mọi ảnh. Kinetic typography nằm trên một lớp phủ mỏng. Ảnh được lưu
  trong trình duyệt này, sẵn sàng cho các project sau; khi chọn với video thì chỉ dùng âm thanh của video.

### Hình ảnh và xuất

- Trình phát WebGPU: những gì bạn thấy trong bản xem trước giống hệt video được xuất.
- Khung hình: bằng nút cắt khung phía trên trình phát (hoặc **C**) chọn 9:16, 4:5, 1:1, 16:9 hoặc tỉ lệ tự do.
  **Lấp đầy** phủ kín khung; khung có thể kéo, đổi kích thước từ các góc, phần thừa bị cắt. **Vừa khung**
  đặt toàn bộ video vào trong khung; khoảng trống được làm mờ hoặc tô đen. Phụ đề được đặt theo khung mới.
  Từ video ngang 4K với khung 9:16 sẽ ra video dọc 1080×1920 (Reels, Shorts); menu xuất đề xuất 1080p ở 9:16.
- Cắt đoạn: chọn một đoạn của video bằng **Cắt** ở cuối dòng thời gian; phần được chọn được tô màu, khi kéo hai đầu
  thì trình phát hiển thị khung hình đó. Chỉ đoạn đó được chuyển thành văn bản, phát và xuất; thời gian của video,
  SRT và VTT bắt đầu từ 0:00. Sau **Xong**, dòng thời gian chỉ phủ đoạn được chọn (thời gian trong transcript và
  trình phát vẫn là của file); bấm **Cắt** lần nữa để thấy toàn bộ file.
- **Dựng từ văn bản:** chọn từ trong transcript và cắt khỏi video bằng **Delete** (hoặc **Alt+nhấp**). Khi bật chế độ
  **Dựng**, chỉ cần nhấp vào từ hoặc kéo qua. Nút kéo của dòng cắt cả dòng, các huy hiệu **⏸** giữa các từ rút ngắn
  khoảng lặng đó. Chỗ bị cắt hiện gạch ngang, nhấp lại để khôi phục; cũng hoàn tác được bằng ⌘Z / Ctrl+Z. Trình phát bỏ
  qua chỗ bị cắt; video, SRT và VTT được xuất ở dạng đã cắt. Khi đang hiển thị bản dịch thì không cắt và bíp được.
- **Bíp từ:** chọn từ trong transcript và bấm **B** (hoặc **Bíp từ**); âm thanh của từ bị xóa hẳn, thay bằng tiếng bíp.
  Nghe được trong trình phát và MP4 có phụ đề; cách hiển thị trong phụ đề có thể chọn (xem Phụ đề). Từ bị bíp hiện màu
  cam và gạch chân lượn sóng; bỏ bằng cùng phím.
- Cắt khoảng trống (jump cut): khi bật **Bỏ khoảng lặng** trong tab **Văn bản**, các khoảng lặng dài giữa các từ bị cắt
  khỏi video, các câu nối liền nhau. Khoảng lặng được tìm từ thời gian của từ trong transcript và tinh chỉnh theo mức
  âm thanh: âm thanh không có trong transcript (tiếng cười, tiếng ho) không bị cắt. **Ngắn nhất** quy định khoảng lặng
  bao nhiêu giây thì bị cắt, **Đệm** quy định giữ lại bao nhiêu khoảng lặng hai bên lời nói; âm đệm như "ııı", "eee",
  "hmm" cũng có thể bị cắt nếu muốn và không hiện trong phụ đề. Khi phát, chỗ bị cắt được bỏ qua, trên dòng thời gian
  hiện mờ. Video, SRT và VTT được xuất ở dạng đã cắt, âm thanh có đoạn chuyển vài mili giây ở mỗi chỗ cắt. Nếu bật lồng
  tiếng, câu đang được đọc không bị cắt. Transcript và thời gian không đổi; tắt đi thì video trở lại như cũ.
- MP4 có phụ đề: khung hình được ghép trên card đồ họa, video được mã hóa H.264 hoặc HEVC, âm thanh được sao chép.
  Nếu trình duyệt hỗ trợ thì dùng card đồ họa, nếu không thì dùng CPU; menu cho biết cái nào sẽ được dùng.
- Khi xuất, chọn độ phân giải (bằng nguồn, nhỏ hơn hoặc lớn hơn tới 1080p) và chất lượng; kích thước file ước tính
  hiện ra khi chọn. Video nhỏ hơn 1080p mặc định được ghi ở 1080p: hình được phóng to, phụ đề được vẽ ở kích thước này
  nên sắc nét.
- File âm thanh và bản ghi có thể được xuất thành MP4 có phụ đề với aura hoặc kinetic typography (xem Cảnh và kinetic
  typography) ở 720p, 1080p hoặc 4K.
- Âm lượng: di chuột lên nút âm thanh trên thanh phát để mở thanh trượt. Giảm cả lồng tiếng lẫn âm thanh gốc,
  mức được trình duyệt ghi nhớ; không ảnh hưởng tới video được xuất.
- SRT, WebVTT, văn bản thuần, JSON có thời gian từng từ và sao chép vào clipboard.

### Lồng tiếng

- **Tiếng Thổ Nhĩ Kỳ:** transcript được đọc lại bằng giọng nhân tạo tiếng Thổ Nhĩ Kỳ với
  [EMA Lightning](https://huggingface.co/canberkkkkkk/ema-lightning),
  [Antalia Mini](https://huggingface.co/cloud0day3/antalia-mini),
  [Ahenk Cep](https://huggingface.co/ozgurguler/ahenk-cep-tr) hoặc
  [Supertonic 3](https://huggingface.co/Supertone/supertonic-3). Mỗi dòng phụ đề bắt đầu đúng thời điểm của nó; dòng không
  vừa được đọc nhanh tối đa 1,35 lần. Ahenk Cep là giọng đọc chữ số, ngày tháng và chữ viết tắt tốt nhất; chậm hơn
  các giọng khác một chút.
- **Ngôn ngữ khác (voice-over):** transcript hoặc bản dịch tiếng Anh, Đức, Pháp, Tây Ban Nha và Nga được đọc bằng
  Supertonic 3. Nếu chưa có bản dịch, **Dịch và lồng tiếng** dịch trước rồi đọc; tiến trình hiện trên một thanh. Mỗi câu
  bắt đầu đúng lúc câu gốc bắt đầu; câu không vừa bắt đầu sớm hơn một chút vào khoảng lặng phía trước, nếu cần được đọc
  nhanh tối đa 1,15 lần (Supertonic nuốt cuối câu khi nhanh hơn). Chọn trong mười giọng
  (Alex, James, Robert, Sam, Daniel, Sarah, Lily, Jessica, Olivia, Emily).
- **Đọc văn bản:** với **Đọc văn bản** ở màn hình trống, văn bản được viết hoặc dán được đọc bằng giọng nhân tạo mà
  không cần file. Các từ được đặt vào phụ đề và trình phát cùng thời gian; với aura hoặc kinetic typography sẽ thành video.
- Khoảng lặng mà model đặt ở đầu và cuối câu được cắt bỏ; nhờ vậy các câu không đẩy nhau, lồng tiếng không bị chậm
  sau video.
- Các câu cuối tràn quá cuối video (hoặc đoạn được chọn) được dời về phía các khoảng ngắt phía trước, nếu cần các câu
  trong 20 giây cuối được đọc nhanh hơn một chút. Nếu vẫn không vừa, ứng dụng cho biết tràn bao nhiêu giây; có thể rút
  gọn câu bằng **Tới câu**, nếu có đoạn được chọn thì dùng phần tiếp theo của video bằng **Kéo dài đoạn**.
- Tông giọng có thể chỉnh trầm hơn hoặc cao hơn theo bước nửa cung; thời lượng các dòng không đổi (Supertonic không có,
  nhưng có mười giọng). Seed cho cùng một giọng đọc với ngữ điệu khác. Có thể nghe thử thiết lập với dòng đầu tiên
  trước khi lồng tiếng.
- Khi bật, trình phát và MP4 có phụ đề dùng giọng nhân tạo. **Âm thanh gốc** chỉnh từ 0% đến 50%: ở 0% hoàn toàn không
  nghe, cao hơn thì nghe nhỏ bên dưới giọng nhân tạo (lời nói, nhạc và âm thanh môi trường còn lại nhẹ).
- Nếu phụ đề cùng ngôn ngữ với lồng tiếng thì đi theo giọng đọc: mỗi câu hiện đúng lúc giọng của nó bắt đầu và kết thúc.
  Trình phát, dòng thời gian, SRT/VTT và MP4 có phụ đề dùng các thời điểm này; transcript giữ thời gian gốc.
- Lồng tiếng được lưu cùng project trong trình duyệt: khi mở lại project là có sẵn, thiết lập âm thanh cũng đi kèm.
  Nếu sau đó transcript hoặc bản dịch thay đổi, ứng dụng báo lồng tiếng đã cũ. Một video 10 phút chiếm khoảng 40 MB.
- Giọng nhân tạo cũng có thể tải riêng dạng WAV (không trộn âm thanh gốc). Model được tải ở lần dùng đầu:
  EMA Lightning khoảng 36 MB, Antalia Mini 23 MB, Ahenk Cep 18 MB, Supertonic 3 203 MB.

### Dịch

- Dịch từng câu giữa tiếng Thổ Nhĩ Kỳ, Anh, Đức, Pháp, Tây Ban Nha và Nga; chọn **Ngôn ngữ đích** trong
  **Văn bản → Dịch**. Giữa tiếng Thổ Nhĩ Kỳ và tiếng Anh dùng
  [opus-mt-tc-big-tr-en](https://huggingface.co/Helsinki-NLP/opus-mt-tc-big-tr-en) và
  [opus-mt-tc-big-en-tr](https://huggingface.co/Helsinki-NLP/opus-mt-tc-big-en-tr), giữa các ngôn ngữ khác và tiếng Anh
  dùng các model opus-mt của Helsinki-NLP. Hai ngôn ngữ không phải tiếng Anh (ví dụ tiếng Thổ Nhĩ Kỳ → tiếng Đức) được dịch
  hai bước qua tiếng Anh; có thể nhiều lỗi hơn một chút. Mỗi câu hiện đúng thời điểm của câu gốc; các từ chia thời lượng
  đó theo độ dài.
- Nút ngôn ngữ phía trên transcript (ví dụ **TR / EN**) chọn ngôn ngữ hiển thị: phụ đề, dòng thời gian,
  SRT/VTT/văn bản và MP4 có phụ đề dùng ngôn ngữ đó (với bản dịch, mã ngôn ngữ được thêm vào tên file, ví dụ `.en`).
  Bản dịch cũng có thể sửa, tìm và thay thế.
- Bản dịch cũng có thể được đọc bằng lồng tiếng: tiếng Anh hoặc Đức cho video tiếng Thổ Nhĩ Kỳ, voice-over tiếng Thổ Nhĩ Kỳ
  cho video tiếng nước ngoài (xem Lồng tiếng).
- Bản dịch được lưu cùng project. Nếu sau đó transcript thay đổi, ứng dụng báo bản dịch đã cũ. Model của mỗi chiều được
  tải ở lần dùng đầu (Thổ Nhĩ Kỳ–Anh khoảng 360 MB, các chiều khác khoảng 135 MB) và chạy trên CPU (WASM).

### Người nói

- **Tách người nói** trong tab **Văn bản** tìm ra ai nói lúc nào từ giọng nói. Lượt nói được xác định từ thời gian của
  từng từ, dấu vân giọng của mỗi đoạn 1,5 giây được trích bằng
  [3D-Speaker CAM++](https://www.modelscope.cn/models/iic/speech_campplus_sv_zh_en_16k-common_advanced),
  các dấu vân được nhóm theo người. Có thể chọn số người nói hoặc để ứng dụng tự tìm; nếu biết thì chọn sẽ cho kết quả
  tốt hơn. Người nói được đặt tên "Người nói 1", "Người nói 2", hệ thống không biết họ là ai.
- Trong transcript, tên người nói được viết bằng màu ở đầu mỗi lượt nói; dòng được tách khi người nói thay đổi. Nhấp vào
  tên để giao lượt nói đó, nút người phía trên dòng để giao một dòng cho người khác hoặc cho người nói mới. Có thể đổi
  tên; nếu cùng một người xuất hiện hai lần thì gộp lại. Tất cả hoàn tác được bằng ⌘Z.
- Khi bật **Hiện tên người nói** trong tab **Phụ đề**, mỗi khi người nói thay đổi, tên cùng chấm màu hiện phía trên phụ đề.
  Tên dùng giao diện của kiểu phụ đề: kiểu có hộp thì là hộp nhỏ, kiểu có viền thì có viền, kiểu có bóng thì có bóng,
  kiểu kính thì nền bán trong suốt; màu chữ và màu nhấn không đổi. Trong kinetic typography, để không lẫn với bố cục của
  kiểu, tên luôn nằm ở góc trên bên trái, đổi khi người nói thay đổi. Trình phát và MP4 có phụ đề giống nhau; khi chỉ có
  một người nói thì không hiện tên.
- Người nói được lưu dưới dạng khoảng thời gian: dù transcript được sửa, dịch hay cắt khoảng trống, mỗi từ vẫn tìm được
  người nói của nó. Trong SRT, tên được viết ở đầu dòng khi người nói thay đổi ("Ayşe: …"), trong WebVTT dùng thẻ giọng
  (`<v Ayşe>`), văn bản thuần và JSON cũng có tên. Người nói được lưu cùng project và file **.harfiyen**.
- Model tải khoảng 28 MB ở lần dùng đầu và chạy trên CPU (WASM); một phút âm thanh xong trong vài giây.

### Project

- Tự động lưu: transcript, chỉnh sửa, kiểu phụ đề, khung hình, đoạn được chọn và dạng sóng được lưu trong trình duyệt
  (IndexedDB); đóng tab cũng không mất. File chưa chuyển thành văn bản cũng nằm trong project.
- Project gần đây được liệt kê trong menu **Project** và ở màn hình trống; mở bằng một cú nhấp mà không chạy lại model.
  Project có thể đổi tên và xóa.
- Media được liên kết chứ không sao chép: Chrome và Edge lưu quyền truy cập vào chính file, các trình duyệt khác giữ bản
  sao của file tới 1 GB. Nếu trình duyệt xin quyền hoặc không tìm thấy file, liên kết lại bằng một nút; thời gian của từ
  được giữ nguyên.
- File project **.harfiyen**: tải project về dạng file, mở vào lúc khác hoặc ở trình duyệt khác. File media không được
  đưa vào, chọn một lần khi mở.

### Cài đặt và model

- **Cài đặt → Giao diện:** giao diện sáng hoặc tối; mặc định theo giao diện của máy tính hoặc điện thoại. Ngôn ngữ giao
  diện: tiếng Việt hoặc tiếng Anh. Xung quanh trình phát luôn tối ở cả hai giao diện.
- **Cài đặt → Model:** cho biết mỗi model đã được tải hay chưa và chiếm bao nhiêu dung lượng. Có thể tải và xóa từng
  model; mọi model phù hợp với thiết bị này được tải bằng một nút. File mà model khác cũng dùng sẽ không bị xóa.
- Model lớn được tải và lưu theo từng phần 32 MB; nếu mất kết nối hoặc đóng tab, việc tải tiếp tục từ chỗ đã dừng.
- Model nằm trong vùng trình duyệt dành cho trang này (Cache Storage). Xóa dữ liệu trang trong cài đặt trình duyệt cũng
  xóa cả project; để chỉ giải phóng dung lượng model, dùng Cài đặt.
- **Ngoại tuyến:** sau khi mở một lần, ứng dụng mở được cả khi không có internet; với các model đã tải, mọi thứ đều
  chạy. Khi có phiên bản mới, thông báo **Đã có phiên bản mới** hiện ở trên cùng, tải lại để dùng phiên bản mới.
- Khi đang chuyển thành văn bản và xuất, tiến trình hiện ở tiêu đề tab và favicon; theo dõi được cả khi đang ở tab khác.

> Seda và Mihu tạo văn bản chữ thường, không dấu câu; dấu câu và chữ hoa được thêm sau bằng một model riêng.
> Số được chuyển thành chữ số theo quy tắc đã chọn.

## Bắt đầu nhanh

Yêu cầu: Node.js 20+, Python 3.10+ (chỉ để chuẩn bị model một lần) và một trình duyệt hỗ trợ WebGPU
(khuyến nghị Chrome hoặc Edge bản desktop).

```bash
npm install
python3 -m pip install -r scripts/requirements.txt
npm run models     # tải và chuyển đổi cho trình duyệt các model nhận dạng giọng nói, dấu câu và dịch (một lần, kể cả Whisper ~4 GB)
npm run dev        # http://localhost:5173
```

Lần mở đầu, trình duyệt tải khoảng 190 MB (Seda và ONNX Runtime) và lưu lại; các lần sau chạy từ bộ nhớ đệm,
không cần internet. Nếu chọn Whisper Turbo, file đầu tiên tải thêm khoảng 1,5 GB (Hafif: 600 MB), nếu chọn Duyu thì
khoảng 85 MB. Lần đầu dùng dấu câu tải thêm khoảng 30 MB, dịch tiếng Anh khoảng 360 MB, lồng tiếng tiếng Anh
(Supertonic 3) khoảng 203 MB, rồi được lưu vào bộ nhớ đệm. Có thể tải trước hoặc xóa model ở **Cài đặt → Model**.
Âm thanh và văn bản không được gửi lên server để xử lý.

### Mở từ điện thoại hoặc thiết bị khác trong mạng

Micro, WebGPU và WASM đa luồng chỉ chạy trong secure context; `localhost` được coi là an toàn nhưng
`http://192.168.x.x` thì không. Hãy tạo một chứng chỉ cục bộ, dev server thấy thư mục `.cert/` sẽ tự mở ra mạng
bằng HTTPS (thư mục này không vào git):

```bash
mkcert -install
mkdir -p .cert
mkcert -cert-file .cert/dev.pem -key-file .cert/dev-key.pem localhost 127.0.0.1 <IP-cục-bộ-của-máy-tính>
npm run dev        # https://<IP-cục-bộ-của-máy-tính>:5173
```

Để mở trên điện thoại không bị cảnh báo, cài file `rootCA.pem` trong thư mục `mkcert -CAROOT` lên thiết bị và đặt là
tin cậy (iOS: Cài đặt → Cài đặt chung → Giới thiệu → Cài đặt tin cậy chứng nhận).

## Sử dụng

| Thao tác                      | Cách làm                                                                                   |
| ----------------------------- | ------------------------------------------------------------------------------------------ |
| Mở file                       | **Mở file** hoặc kéo file vào cửa sổ                                                       |
| Chuyển thành văn bản          | **Chuyển thành văn bản** trong bảng transcript; không tự bắt đầu khi mở file               |
| Ghi bằng micro                | Nút đỏ phía dưới hoặc **R**                                                                |
| Dừng việc chuyển              | **Dừng** trên thanh dưới; **Tiếp tục** để tiếp, **Hủy** để bỏ                              |
| Phát / tạm dừng               | **Space** hoặc nhấp vào hình                                                               |
| Lùi / tới 5 giây              | **←** / **→**                                                                              |
| Toàn màn hình                 | **F** hoặc nhấp đúp vào hình                                                               |
| Thêm logo                     | Bảng bên phải **Phụ đề → Logo → Thêm logo từ máy tính**                                    |
| Khung hình                    | Nút cắt khung phía trên trình phát hoặc **C**; **Enter** áp dụng, **Esc** hủy              |
| Chọn đoạn (cắt)               | **Cắt** ở cuối dòng thời gian, kéo hai đầu, **Xong**; khi phát dùng **I** / **O**          |
| Sửa dòng                      | Nhấp đúp vào dòng, **Enter** lưu, **Esc** hủy                                              |
| Sửa thời gian                 | Di chuột lên dòng, biểu tượng đồng hồ; **[** / **]** để dịch toàn bộ phụ đề                |
| Căn văn bản theo âm thanh     | Nút căn ở tiêu đề transcript, dán văn bản                                                  |
| Cắt khoảng lặng               | Bảng bên phải **Văn bản → Bỏ khoảng lặng**                                                 |
| Cắt từ văn bản                | Chọn từ, **Delete** hoặc **Alt+nhấp**; chế độ **Dựng** phía trên transcript               |
| Bíp từ                        | Chọn từ, **B**; cách hiển thị trong phụ đề ở **Phụ đề → Từ bị bíp**                        |
| Tách người nói                | Bảng bên phải **Văn bản → Tách người nói**                                                 |
| Kinetic typography, aura      | Bảng bên phải **Cảnh**                                                                     |
| Đọc văn bản                   | **Đọc văn bản** ở màn hình trống                                                           |
| Âm lượng                      | Di chuột lên nút âm thanh trên thanh dưới                                                  |
| Hoàn tác                      | **⌘Z** / **Ctrl+Z**                                                                        |
| Dấu câu tự động               | Bảng bên phải **Dấu câu và chữ hoa → Tự động thêm** (mặc định bật; lựa chọn được lưu)      |
| Áp dụng dấu câu thủ công      | Khi chuyển xong, **Áp dụng ngay** ở cùng mục                                               |
| Xuất                          | **Xuất** ở góc trên bên phải                                                               |
| Mở project đã lưu             | Menu **Project** hoặc **Project gần đây** ở màn hình trống                                 |
| Đổi tên project               | Nhấp vào tên project ở trên cùng, **Enter** lưu, **Esc** hủy                               |
| File project                  | **Project → Tải project dạng file**; để mở dùng **Mở file** hoặc kéo thả                   |
| Quản lý model                 | **Cài đặt → Model** trên thanh trên cùng                                                   |
| Phiên bản và liên kết         | **Cài đặt → Giới thiệu**                                                                   |

## Hiệu năng

Apple Silicon (Metal), Chrome, beam search với language model:

| Thao tác                    | Kết quả đo                                                             |
| --------------------------- | ---------------------------------------------------------------------- |
| Chuyển thành văn bản        | ~12 lần thời gian thực (encoder ~38 ms / đoạn 0,64 giây)               |
| Ghi phụ đề vào video        | ~70 khung/giây với video 640×360; video 1080p từ âm thanh ~3 lần thời gian thực |
| Lần mở đầu                  | tải ~190 MB, sau đó từ bộ nhớ đệm                                      |
| Lần đầu dùng dấu câu        | tải thêm ~30 MB, sau đó từ bộ nhớ đệm                                  |

Kết quả đo với các bản ghi thử ngắn; với file dài và độ phân giải cao có thể khác.

Độ chính xác trên model card (WER, càng thấp càng tốt; FLEURS-TR test). Với file, Harfiyen dùng cấu hình `accurate`
khi chọn **Chính xác nhất** (đoạn 5,12 giây, tìm kiếm tám nhánh và language model):

| Cấu hình   | seda-v0.1 | seda-v0.2 |
| ---------- | --------- | --------- |
| `fast`     |           | 9,38      |
| `balanced` |           | 7,26      |
| `accurate` | 11,60     | **6,38**  |

## MCP server

Các engine của Harfiyen cũng chạy dưới dạng server [MCP](https://modelcontextprotocol.io): chuyển thành văn bản, dấu câu,
dịch, tách người nói, lồng tiếng, dựng từ văn bản, bíp và video có phụ đề có thể dùng từ các công cụ AI như Claude Code.
Dùng cùng mã nguồn và cùng các model với ứng dụng web; âm thanh và video không rời khỏi máy tính.

```bash
claude mcp add harfiyen -- npx -y harfiyen-mcp
```

Cài đặt, yêu cầu (ffmpeg, Chrome) và danh sách tool có trong [mcp/README.md](mcp/README.md).

## Triển khai

Sau `npm run build`, `dist/` có thể được phục vụ từ bất kỳ server tĩnh nào. Về các header cần thiết và cách thiết lập
Cloudflare Pages + R2, xem [docs/DEPLOY.md](docs/DEPLOY.md).

Ứng dụng đi kèm web manifest; trên Chrome và Edge có thể cài như ứng dụng desktop từ thanh địa chỉ.

## Phát triển

```bash
npm run typecheck  # kiểm tra TypeScript
npm run test:whisper -- kayit.wav   # thử engine Whisper trong Node (WAV 16 bit)
npm run test:formatter              # so sánh dấu câu với đầu ra của sedalib (cần model)
npm run eval:punct                  # đo dấu câu bằng văn bản Wikipedia (cho điểm, cần model)
npm run test:numbers                # thử quy tắc chuyển số thành chữ số
npm run test:timing                 # thử chỉnh thời gian thủ công
npm run test:align                  # thử căn văn bản dán vào với bản chuyển
npm run test:cuts                   # thử cắt khoảng trống (jump cut)
npm run test:speakers               # thử chỉnh sửa người nói và xuất
npm run test:diarize -- ses.wav kim.txt  # đo tách người nói với một bản ghi đã biết (cần model)
npm run eval:numbers                # đo chuyển thành chữ số bằng văn bản Wikipedia (cho điểm)
npm run test:translate -- ref.json  # so sánh bản dịch với tham chiếu Python (scripts/make_mt_refs.py)
npm run build      # build production
npm run preview    # xem trước bản build trên máy
```

Giao diện được viết bằng [Tailwind CSS v4](https://tailwindcss.com) (plugin `@tailwindcss/vite`):

- `src/index.css`: file đầu vào của Tailwind. Không dùng Preflight (style reset); các biến thiết kế được nối với
  Tailwind bằng `@theme` (`bg-pane`, `text-fg-2`, `border-line`, `bg-cini`, `text-firuze`, `rounded-ui` ...).
  Animation và style thanh trượt / công tắc cũng ở đây.
- `src/styles.css`: biến màu và font cùng style cơ bản của các phần tử.
- `src/components/ui.tsx`, `Menu.tsx`, `Dropzone.tsx`, `Indicators.tsx`: các component dùng chung (nút, bảng,
  dòng form, menu thả xuống).
- `src/i18n/vi.ts` và `src/i18n/en.ts`: chuỗi giao diện tiếng Việt (mặc định) và tiếng Anh.

## Giới hạn đã biết

- Video có phụ đề được ghi ra đĩa trong khi tạo, nên với video dài bộ nhớ cũng không bị đầy: Chrome và Edge hỏi chỗ lưu
  trước, các trình duyệt khác chuẩn bị video trong vùng đĩa riêng của trình duyệt rồi tải về. Khi trang được mở qua mạng
  bằng `http://` thì không dùng được cả hai cách này, video được tạo trong bộ nhớ.
- Muốn căn văn bản theo âm thanh thì phải chuyển thành văn bản trước; thời gian lấy từ những chỗ bản chuyển nghe được.
  Các dòng ở những đoạn bản chuyển hoàn toàn không nghe được (phần nói bằng ngôn ngữ khác, chỗ nhạc lấn át) được đặt ước
  chừng cạnh các dòng lân cận; sửa bằng **Tinh chỉnh theo âm thanh** hoặc chỉnh thời gian. Tinh chỉnh theo âm thanh chỉ
  chạy khi model được chọn là Whisper (bản chuyển có thể đã làm bằng Seda) và cần file âm thanh.
- Chỉnh thời gian được làm từ transcript; không kéo được cạnh của từ hoặc dòng trên dòng thời gian. Khi thời gian của một
  từ hoặc một dòng thay đổi, bản dịch không tự dịch theo (dịch hàng loạt thì dịch cả hai).
- Chọn đoạn (**Cắt**) giới hạn ở một đoạn. Dựng từ văn bản cắt theo thời gian của từ; với từ bị lệch thời gian, ở cạnh chỗ
  cắt có thể còn sót một mẩu âm thanh. Nếu thời gian của từ bao luôn cả khoảng lặng (Whisper đôi khi làm vậy) thì không
  tìm được khoảng trống đó. Nếu mở rộng đoạn sau khi chuyển, phải chuyển lại phần còn thiếu.
- Tách người nói không tách được lời nói chồng lên nhau: ở chỗ nói cùng lúc, các từ được giao cho một người. Các câu chen
  ngắn như "Evet", "hı hı" và những chỗ cùng một người nói bằng giọng rất khác có thể bị giao nhầm người hoặc thành người
  nói mới; sửa trong transcript. Trong video chỉ hiện tên; màu hoặc vị trí phụ đề không đổi theo người nói, lồng tiếng
  đọc mọi người nói bằng cùng một giọng. Phụ đề theo lồng tiếng không hiện tên. Nếu tiếp tục chuyển sau đó, phải tách lại
  cho phần mới.
- Khung hình cố định cho toàn bộ video; không có khung hình di chuyển theo thời gian. Ở **Vừa khung** không đổi được kích
  thước và vị trí của video trong khung.
- Khi lồng tiếng, các model tiếng Thổ Nhĩ Kỳ chỉ có một giọng; người nói không được tách, mọi người nói được đọc bằng cùng
  giọng. Âm thanh gốc chỉ giảm được toàn bộ; lời nói không tách khỏi nhạc. Không khớp với cử động môi. Lồng tiếng không
  được đưa vào file project **.harfiyen**; chỉ được lưu cùng project trong trình duyệt này.
- Lồng tiếng bản dịch có thể dài hơn bản gốc; với lời nói dày đặc, câu có thể bắt đầu muộn hơn bản gốc vài trăm mili
  giây. Trong phụ đề theo lồng tiếng, thời gian của từ được ước tính từ số chữ cái.
- 21 trong 31 ngôn ngữ của Whisper là thử nghiệm; danh sách chỉ gồm các ngôn ngữ viết từ trái sang phải và có khoảng
  trắng giữa các từ (không có tiếng Trung, Nhật, Ả Rập, Do Thái).
- Dịch chỉ giữa sáu ngôn ngữ (Thổ Nhĩ Kỳ, Anh, Đức, Pháp, Tây Ban Nha, Nga); các cặp không có tiếng Anh được dịch qua
  tiếng Anh nên có thể nhiều lỗi hơn. Từ đã dịch không có thời gian riêng, vì vậy "Nhấn theo giọng" không chạy với bản
  dịch; khi hiển thị bản dịch thì không cắt từ văn bản và không bíp được. Tên món ăn, tên riêng và tiếng lóng có thể bị
  dịch sai.
- Tiếng bíp chỉ được đặt theo thời gian của từ (thêm đệm 0,07 giây hai bên); với từ bị lệch thời gian, có thể nghe được
  âm đầu hoặc âm cuối. Trong kinetic typography không vẽ được làm mờ và dải, dùng dấu sao thay thế.
- Trong MP4 tạo từ file âm thanh, âm thanh được mã hóa bằng AAC; nếu trình duyệt không mã hóa được AAC thì dùng Opus.
  MP4 có Opus có thể không mở được trong QuickTime và Ảnh trên iPhone (Chrome, VLC và các nền tảng mạng xã hội mở được).

## Việc cần làm

Theo thứ tự ưu tiên đề xuất:

- [x] **Lưu và mở lại project:** tự động lưu cục bộ transcript và chỉnh sửa;
      tải project về dạng file và mở lại.
- [x] **Chỉnh thời gian của từ:** thay đổi thời gian bắt đầu và kết thúc;
      dịch thời gian hàng loạt cho toàn bộ phụ đề.
- [x] **Xuất video dài:** ghi đầu ra lớn thẳng ra đĩa mà không làm cạn bộ nhớ.
- [x] **Test tiếng Thổ Nhĩ Kỳ cho dấu câu:** so sánh khớp từng phần với sedalib và áp dụng lại;
      đo dấu nháy, chữ hoa và dấu câu bằng văn bản Wikipedia.
- [x] **Tùy chọn chuyển số thành chữ số:** "bin dokuz yüz yirmi üç" → "1923";
      theo quy tắc, tất cả bằng chữ số hoặc giữ nguyên; ngày và giờ luôn bằng chữ số.
- [x] **Tìm và thay thế trong transcript:** sửa một từ hoặc tên bị nhận dạng sai trong toàn bộ bản ghi.
- [x] **Nhập SRT / VTT:** mở phụ đề có sẵn, tạo kiểu và ghi vào video.
- [x] **Video dọc và chọn đoạn:** khung hình (Lấp đầy / Vừa khung), cắt và chỉ chuyển đoạn được chọn.
- [x] **Lồng tiếng tiếng Anh (voice-over):** đọc bản dịch bằng giọng nhân tạo, giữ âm thanh gốc bên dưới, căn phụ đề
      theo giọng đọc.
- [x] **Tách người nói:** tìm ai nói lúc nào, sửa trong transcript, tên khi xuất và trong video.
- [ ] **Phụ đề và giọng theo người nói:** màu hoặc vị trí phụ đề theo người nói (không lẫn với màu nhấn);
      mỗi người nói một giọng khi lồng tiếng.
- [x] **Jump cut:** cắt khoảng lặng và âm đệm ("ııı", "eee").
- [x] **Cắt từ transcript:** xóa từ hoặc câu là cắt khỏi video; hoàn tác từng chỗ cắt.
- [x] **Độ đậm và nghiêng cho font biến thiên:** thanh trượt độ đậm (trong dải của font) và công tắc nghiêng cho font
      biến thiên có sẵn và được tải lên.

---

## Giấy phép và lời cảm ơn

Harfiyen dùng giấy phép [MIT](LICENSE); bạn có thể tùy ý sử dụng, thay đổi và phân phối. Nếu bạn dùng ở đâu đó hoặc thấy hữu ích, mình sẽ rất vui khi được báo hoặc được nhắc tên, nhưng không bắt buộc.

Giấy phép bao gồm mã nguồn của chính Harfiyen. Các model, dữ liệu và thư viện dưới đây đi kèm giấy phép riêng:

- Model nhận dạng giọng nói [atasoglu/seda-v0.2](https://huggingface.co/atasoglu/seda-v0.2): CC BY-SA 4.0. Dấu câu
  được thêm bằng formatter trong đó (CC BY-SA 4.0; dựa trên [ytu-ce-cosmos/turkish-small-bert-uncased](https://huggingface.co/ytu-ce-cosmos/turkish-small-bert-uncased),
  MIT); các bước chạy được chuyển thể từ [sedalib](https://github.com/atasoglu/seda) (Apache-2.0).
- [KaanAydinli/Duyu-small](https://huggingface.co/KaanAydinli/Duyu-small): Apache-2.0.
- Model nhận dạng giọng nói Mihu [mihuai/turkish-stt-66m-v2](https://huggingface.co/mihuai/turkish-stt-66m-v2):
  **Powered by mihu.** mihu Community License 1.0; không phải mã nguồn mở, không thuộc phạm vi MIT. Miễn phí cho bên có
  doanh thu năm dưới 500.000 đô la (khi dùng thương mại, mihu có thể yêu cầu đăng ký); bên có doanh thu cao hơn cần thỏa
  thuận riêng với mihu (support@mihu.ai). Không được dùng để huấn luyện model giọng nói hoặc model đa năng cạnh tranh. Văn
  bản giấy phép đi kèm model trong các file `LICENSE` và `NOTICE`. Được chuyển đổi cho WebGPU bằng
  `scripts/prepare_models.py`.
- [openai/whisper-large-v3-turbo](https://huggingface.co/openai/whisper-large-v3-turbo) (MIT), bản ONNX của
  [onnx-community](https://huggingface.co/onnx-community/whisper-large-v3-turbo_timestamped);
  căn thời gian từ được chuyển thể từ [openai-whisper](https://github.com/openai/whisper) (MIT).
- Model người nói 3D-Speaker CAM++
  ([iic/speech_campplus_sv_zh_en_16k-common_advanced](https://www.modelscope.cn/models/iic/speech_campplus_sv_zh_en_16k-common_advanced),
  [3D-Speaker](https://github.com/modelscope/3D-Speaker)): Apache-2.0. Bản ONNX của sherpa-onnx.
- [Silero VAD](https://github.com/snakers4/silero-vad) v5 (Whisper) và v6 (Seda, đi kèm seda-v0.2): MIT.
- Model dịch [Helsinki-NLP/opus-mt-tc-big-tr-en](https://huggingface.co/Helsinki-NLP/opus-mt-tc-big-tr-en)
  và [Helsinki-NLP/opus-mt-tc-big-en-tr](https://huggingface.co/Helsinki-NLP/opus-mt-tc-big-en-tr) (OPUS-MT,
  Tatoeba Challenge): CC-BY 4.0. Các ngôn ngữ khác được dịch bằng model OPUS-MT của Helsinki-NLP:
  [opus-mt-en-de](https://huggingface.co/Helsinki-NLP/opus-mt-en-de) và
  [opus-mt-ru-en](https://huggingface.co/Helsinki-NLP/opus-mt-ru-en) CC-BY 4.0;
  [opus-mt-de-en](https://huggingface.co/Helsinki-NLP/opus-mt-de-en),
  [opus-mt-en-fr](https://huggingface.co/Helsinki-NLP/opus-mt-en-fr),
  [opus-mt-fr-en](https://huggingface.co/Helsinki-NLP/opus-mt-fr-en),
  [opus-mt-en-es](https://huggingface.co/Helsinki-NLP/opus-mt-en-es),
  [opus-mt-es-en](https://huggingface.co/Helsinki-NLP/opus-mt-es-en) và
  [opus-mt-en-ru](https://huggingface.co/Helsinki-NLP/opus-mt-en-ru) Apache-2.0. Tất cả được chuyển sang ONNX bằng
  `scripts/prepare_models.py`.
- Model lồng tiếng [canberkkkkkk/ema-lightning](https://huggingface.co/canberkkkkkk/ema-lightning):
  Apache-2.0; chuẩn hóa văn bản [normalizer-tr](https://github.com/erdemtuna/normalizer-tr) (Apache-2.0).
- Model lồng tiếng thứ hai Antalia-2 Mini, Patientdesk.ai,
  [cloud0day3/antalia-mini](https://huggingface.co/cloud0day3/antalia-mini): Apache-2.0 (mã, xử lý văn bản và
  trọng số). Hai file trong `src/tts/antalia-mini/` được lấy nguyên từ Space của model.
- Model lồng tiếng thứ ba [ozgurguler/ahenk-cep-tr](https://huggingface.co/ozgurguler/ahenk-cep-tr):
  trọng số CC BY 4.0. Model nhỏ theo kiến trúc EMA Lightning (Apache-2.0), học từ giọng Ahenk vốn bắt nguồn từ dữ liệu
  Alania (PatientDesk AI, CC BY 4.0). Các bước đọc và chuẩn hóa văn bản (`src/tts/trnorm/`) được chuyển thể từ
  [ozguradmin/ahenk-turkish-tts](https://github.com/ozguradmin/ahenk-turkish-tts) (Apache-2.0).
- Model lồng tiếng thứ tư (tiếng Anh và tiếng Thổ Nhĩ Kỳ) [Supertone/supertonic-3](https://huggingface.co/Supertone/supertonic-3):
  BigScience OpenRAIL-M. Trọng số được thu nhỏ bằng `scripts/prepare_models.py` để lưu ở float16 (phép tính vẫn là
  float32); các bước chạy được chuyển thể từ ví dụ web của model.
- File language model (`rnnlm`, `2gram`): CC BY-SA 4.0 (huấn luyện trên Wikipedia tiếng Thổ Nhĩ Kỳ).
- Văn bản đo dấu câu (`tests/data/`): Wikipedia tiếng Thổ Nhĩ Kỳ, CC BY-SA 4.0; bài viết nguồn ghi trong các file.
- Thuật toán được chuyển thể từ [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) (Apache-2.0).
- [ONNX Runtime Web](https://onnxruntime.ai) (MIT), [mediabunny](https://mediabunny.dev) (MPL-2.0),
  [React](https://react.dev) (MIT), [Tailwind CSS](https://tailwindcss.com) (MIT),
  [Matter.js](https://brm.io/matter-js/) (MIT, kiểu Vật lý của kinetic typography).
- Chỉnh thời gian, căn văn bản theo âm thanh và gõ nhịp thủ công được chuyển thể từ fork
  [emguts/harfiyen](https://github.com/emguts/harfiyen) của [emguts](https://github.com/emguts); thanh trượt âm lượng do
  [vuxenn1](https://github.com/vuxenn1) thêm vào. Cảm ơn các bạn.
- Font: SIL Open Font License 1.1.
