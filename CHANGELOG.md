# Thay đổi

Phiên bản mới ở trên cùng.

## v0.7.0 (4 tháng 12, 2026)

- **Khung hình theo người nói:** Ở khung dọc (hẹp như 9:16), khi bật **Theo người nói**, các khuôn mặt trong video được
  tìm ra, khung hình dời sang người đang nói lúc đó. Nếu đã tách người nói, mỗi người nói được ghép với khuôn mặt của
  mình; người có mặt nhưng không hề nói có thể được đánh dấu **Không nói** và giữ ngoài khung. Model tìm khuôn mặt (YuNet)
  nhỏ hơn 1 MB và chạy trên CPU.
- **Phụ đề tránh khuôn mặt:** Khi bật **Tránh khuôn mặt**, nếu phụ đề rơi lên một khuôn mặt thì sẽ dời lên hoặc xuống.
  Nếu chồng lấn ít thì giữ nguyên, khi dời thì đứng ở vị trí của phụ đề trước đó.
- **Mỗi người một giọng của chính mình:** Khi video được dịch sang ngôn ngữ khác và lồng tiếng bằng Chatterbox, mỗi người
  nói được đọc bằng giọng của chính họ. Giọng được lấy từ đoạn sạch nhất trong file mà người đó nói một mình. Giọng của
  chính họ chỉ được dùng khi lồng tiếng sang ngôn ngữ khác; không bắt ai nói điều họ chưa nói trong cùng ngôn ngữ.
  Chatterbox còn có sẵn giọng nam và giọng nữ.
- **Giọng theo người nói:** Bằng bộ chọn **Của ai** trong mục **Giọng**, mỗi người nói được giao một giọng riêng; dòng
  được tách khi người nói thay đổi. Giọng được lưu vào project cùng người nói.
- **Mẫu:** Kiểu phụ đề, khung hình và cắt khoảng lặng được lưu vào một mẫu và áp dụng cho project bằng một cú nhấp.
  Mẫu mặc định tự được dùng ở mỗi project mới; quản lý mẫu ở **Cài đặt → Mẫu của tôi**.
- **Từ riêng:** Tên, thương hiệu và thuật ngữ mà model không biết được ghi vào một danh sách; khi chuyển thành văn bản
  xong, các cách viết sai được sửa. Danh sách riêng của project nằm ở tab **Văn bản**, danh sách dùng cho mọi project ở
  **Cài đặt → Từ điển của tôi**.
- **Giao diện tiếng Thổ Nhĩ Kỳ và tiếng Anh:** Ngôn ngữ giao diện được chọn theo trình duyệt, đổi ở **Cài đặt → Giao
  diện**. Trang Giao diện cũng được làm mới: chọn giao diện bằng các bản xem trước nhỏ của ứng dụng.
- **MCP 0.0.4:** Thêm tool `find_faces`. `render_captions` ghi khung hình theo người nói (`follow_speaker`) và phụ đề
  tránh khuôn mặt (`avoid_faces`). `dub` đọc mỗi người nói bằng giọng của chính họ với Chatterbox và dùng giọng người nói
  trong project. Từ riêng cũng có hiệu lực trong MCP.

**Sửa lỗi**

- Mở project không còn thay đổi giao diện dùng gần nhất, jump cut và giọng lồng tiếng; project mới bắt đầu với lựa chọn
  của chính người dùng.
- Giao người nói không còn làm mất giọng trong lồng tiếng.

## v0.6.0 (7 tháng 11, 2026)

- **Dựng từ văn bản:** Chọn từ trong transcript và cắt khỏi video bằng **Delete** (hoặc **Alt+nhấp**). Ở chế độ
  **Dựng**, chỉ cần nhấp vào từ hoặc kéo qua. Nút kéo của dòng cắt cả dòng, các huy hiệu **⏸** giữa các từ rút ngắn
  từng khoảng lặng; tiếng "eee" hay hơi thở trong khoảng trống cũng bị bỏ theo. Chỗ bị cắt hiện gạch ngang, nhấp lại để
  khôi phục; cũng hoàn tác được bằng ⌘Z / Ctrl+Z. Trình phát, video, SRT và VTT dùng bản đã cắt.
- **Bíp từ:** Các từ được chọn trong transcript được thay bằng tiếng bíp với **B** (hoặc **Bíp từ**). Âm thanh của từ
  bị xóa hẳn. Cách hiển thị trong phụ đề được chọn ở **Phụ đề → Từ bị bíp**: **Dấu sao** (s****), **Làm mờ** (chỗ của
  từ bị pixel hóa cùng cỡ chữ), **Dải**, **Ẩn** hoặc **Hiện**. Trong SRT và VTT, làm mờ và dải được ghi thành dấu sao.
- **Mihu:** Thêm model nhận dạng giọng nói tiếng Thổ Nhĩ Kỳ
  [mihuai/turkish-stt-66m-v2](https://huggingface.co/mihuai/turkish-stt-66m-v2) (~70 MB). Rất nhanh, độ trễ thấp,
  chạy với micro trực tiếp và trên mọi thiết bị.
- **31 ngôn ngữ với Whisper:** **Ngôn ngữ trong video** chuyển từ hai nút sang menu thả xuống. Ngoài tiếng Thổ Nhĩ Kỳ và
  tiếng Anh, Whisper chuyển thành văn bản tiếng Đức, Pháp, Tây Ban Nha, Ý, Bồ Đào Nha, Hà Lan, Nga, Ba Lan và 21 ngôn
  ngữ khác (21 ngôn ngữ này là thử nghiệm). Seda, Mihu và Duyu chỉ biết tiếng Thổ Nhĩ Kỳ; khi chọn ngôn ngữ khác, model
  chuyển sang Whisper Turbo Hafif.
- **Dịch giữa sáu ngôn ngữ:** Dịch giữa tiếng Thổ Nhĩ Kỳ, Anh, Đức, Pháp, Tây Ban Nha và Nga; **Ngôn ngữ đích** được
  chọn trong menu. Các cặp không có tiếng Anh được dịch hai bước qua tiếng Anh. Lồng tiếng bản dịch (Supertonic 3) đọc
  được tất cả các ngôn ngữ này.
- **Độ đậm, nghiêng và khoảng cách chữ:** Phụ đề có ba thiết lập mới. Độ đậm được chỉnh trong dải của từng font với font
  biến thiên (Montserrat, Inter, Schibsted Grotesk, Literata và font biến thiên bạn tải lên). Với font có kiểu nghiêng
  thật, chữ nghiêng dùng file riêng của font, với font khác thì được vẽ nghiêng.
- **Video làm nền:** Ở **Cảnh → Nền**, ngoài ảnh còn đặt được video (MP4, WebM, MOV; tối đa 250 MB). Phát không tiếng
  và lặp lại, phủ kín khung; chọn **Rõ** hoặc **Mờ**.
- **Chạy ngoại tuyến:** Sau khi mở một lần, ứng dụng mở được cả khi không có internet. Khi có phiên bản mới, thông báo
  **Đã có phiên bản mới** hiện ở trên cùng; tải lại để dùng phiên bản mới.
- **Tiến trình trên tab:** Khi đang chuyển thành văn bản và xuất, tiến trình hiện ở tiêu đề tab và favicon; theo dõi
  được cả khi đang ở tab khác.
- **MCP server:** Các engine của Harfiyen cũng chạy dưới dạng server [MCP](https://modelcontextprotocol.io)
  (`harfiyen-mcp`, chi tiết trong [mcp/README.md](mcp/README.md)). Chuyển thành văn bản, dịch, tách người nói, lồng
  tiếng, dựng từ văn bản, bíp và video có phụ đề có thể dùng từ các công cụ AI như Claude Code.
- Thêm huy hiệu ngôn ngữ, số sao trên nút GitHub và `llms.txt`.

**Sửa lỗi**

- Khi dịch lại sang ngôn ngữ khác rồi hoàn tác, bản dịch nay trở lại cùng ngôn ngữ cũ.
- Ngôn ngữ trong video trở về tiếng Thổ Nhĩ Kỳ ở file mới và project mới; không còn nhớ ngôn ngữ của project trước.
- Service worker chỉ lưu vào bộ nhớ đệm các file của phiên bản này; trang dự phòng do server trả về không còn bị lưu
  như script hoặc manifest.

## v0.5.0 (23 tháng 10, 2026)

Chỉnh thời gian, căn văn bản theo âm thanh và gõ nhịp thủ công trong phiên bản này được chuyển thể từ fork
[emguts/harfiyen](https://github.com/emguts/harfiyen) của [emguts](https://github.com/emguts);
thanh trượt âm lượng do [vuxenn1](https://github.com/vuxenn1) thêm vào. Cảm ơn cả hai.

- **Kinetic typography:** Trong tab **Cảnh** mới, chọn chữ trên màn hình: phụ đề, kinetic typography hoặc không có.
  Kinetic typography dùng toàn bộ màn hình thay cho phụ đề; có tám kiểu: Nút 3D, Bảng, Vật lý (Matter.js),
  Camera 2D, Poster, Nhịp, Mặt nạ và Đường hầm. Có thể chọn năm bảng màu và mọi font (cả font bạn tải lên).
  Với file âm thanh nằm trên aura hoặc nền trơn, với video nằm trên hình ảnh (nguyên bản hoặc làm mờ);
  cũng có thể đặt aura thay cho hình của video và chỉ dùng âm thanh. Trình phát và MP4 có phụ đề trông giống nhau.
- **Aura mới:** Bên cạnh Aura có thêm Halo, Ufuk, Küre và Sırtlar; có năm bảng màu (Gạch men, Hoàng hôn, Rừng,
  Oải hương, Đêm). Khung hình cũng dùng được với file âm thanh.
- **Nền ảnh:** Ở **Cảnh → Nền**, bên cạnh aura còn dùng được ảnh của bạn (JPEG, PNG, WebP; ví dụ ảnh bìa podcast).
  Phủ kín khung, phần thừa bị cắt; chọn **Rõ** hoặc **Mờ**. Kinetic typography nằm trên một lớp phủ mỏng. Giống logo,
  ảnh được lưu trong trình duyệt này, sẵn sàng cho các project sau; khi chọn với video thì chỉ dùng âm thanh của video.
- **Nền riêng trên thẻ kiểu:** Thẻ kiểu phụ đề và kinetic hiển thị phía sau nền của chính project:
  khung hình của video, ảnh hoặc aura đang chọn. Khi chọn kiểu sẽ thấy chữ đọc trên nền đó ra sao.
- **Đọc văn bản:** Với **Đọc văn bản** ở màn hình trống, văn bản bạn viết hoặc dán được đọc bằng giọng nhân tạo mà
  không cần file; các từ được đặt vào phụ đề và trình phát cùng thời gian, với aura hoặc kinetic typography sẽ thành
  video.
- **Chỉnh thời gian:** Thời gian bắt đầu và kết thúc của dòng hoặc một từ được thay đổi từ transcript: bằng cách nhập,
  theo bước ±0,1 giây, bằng **Bây giờ** hoặc bằng **Alt + ← / →**. Các từ liền kề dài ra và ngắn lại cùng ranh giới chung.
  **Văn bản → Căn thời gian** đưa toàn bộ phụ đề cùng bản dịch sớm hơn hoặc muộn hơn (**[** / **]**).
- **Căn văn bản theo âm thanh:** Dán văn bản đúng mà bạn có (lời bài hát, bài phát biểu, thơ); từ lấy từ văn bản,
  thời gian lấy từ bản chuyển. Với văn bản có dòng ngắn, mỗi dòng thành một dòng phụ đề riêng. **Tinh chỉnh theo âm
  thanh** dùng Whisper tìm trực tiếp các từ trong âm thanh; khác biệt rõ với bài hát và bản ghi nhiều tạp âm.
- **Gõ nhịp thủ công:** Với các đoạn bản chuyển không nghe được, bấm **Enter** ở đầu mỗi dòng khi bản ghi đang phát;
  các từ trong dòng lấy thời gian nghe được trong khoảng đó. Độ bù phản xạ chỉnh bằng **+** / **−**.
- **Cắt khoảng trống (jump cut):** Trong tab **Văn bản**, **Bỏ khoảng lặng** cắt các khoảng lặng dài giữa các từ
  khỏi video; âm đệm như "ııı", "eee" cũng có thể bị cắt nếu muốn. Chỉnh được khoảng lặng ngắn nhất và phần đệm giữ lại
  hai bên lời nói. Video, SRT và VTT được xuất ở dạng đã cắt; tắt đi thì video trở lại như cũ.
- **Tách người nói:** **Tách người nói** tìm ra ai nói lúc nào từ giọng nói
  ([3D-Speaker CAM++](https://github.com/modelscope/3D-Speaker), khoảng 28 MB). Số người nói được chọn hoặc tự tìm.
  Trong transcript tên được viết bằng màu; lượt nói có thể giao cho người khác, đổi tên, gộp cùng một người.
  SRT, VTT, văn bản và JSON có tên; nếu muốn, tên cũng hiện trong phụ đề và kinetic typography.
- **Âm lượng:** Di chuột lên nút âm thanh trên thanh phát để mở thanh trượt âm lượng. Giảm cả lồng tiếng lẫn âm thanh
  gốc; mức được trình duyệt ghi nhớ.
- **Whisper ít bịa hơn với bài hát và khoảng lặng:** Đoạn bị lặp vòng được giải mã lại từ chỗ dừng, phần sau không bị
  mất. Lời hát trên nền nhạc cũng được chuyển thành văn bản. Các dòng bịa ra trong khoảng lặng như
  "İzlediğiniz için teşekkürler", "Abone olmayı unutmayın" bị loại bỏ.
- **Phụ đề sắc nét trên video nhỏ:** Video nhỏ hơn 1080p mặc định được xuất ở 1080p; hình được phóng to, phụ đề được
  vẽ ở kích thước này nên sắc nét. Cũng có thể chọn cùng kích thước với nguồn.
- **Tay nắm cắt:** Dày hơn và dễ nắm hơn. Sau khi cắt, dòng thời gian chỉ phủ đoạn được chọn, bấm **Cắt** thì chuyển mượt
  về toàn bộ file. Đã sửa hiện tượng rung khi kéo tay nắm cuối tới tận cùng.
- **Tên tab:** Tab **Chuyển thành văn bản** ở bảng bên phải đổi tên thành **Văn bản**.

## v0.4.1 (20 tháng 10, 2026)

- **Video không cần card đồ họa:** Trên trình duyệt không hỗ trợ WebGPU và máy tính không có card đồ họa cũng tạo được
  video có phụ đề. Hình được vẽ trên canvas 2D; chậm hơn, kính mờ và aura được giản lược. Menu xuất hiển thị điều này
  như một ghi chú.

## v0.4.0 (19 tháng 10, 2026)

- **Seda v0.2:** Seda chuyển sang [seda-v0.2](https://huggingface.co/atasoglu/seda-v0.2). Được huấn luyện với nhiều dữ
  liệu hơn; ít lỗi hơn, đặc biệt với âm thanh nhiễu, vang và chất lượng điện thoại. Language model lớn hơn. File v0.1
  cũ có thể xóa ở **Cài đặt**. Giấy phép CC BY-SA 4.0.
- **Seda chính xác hơn với file:** File được chuyển thành văn bản bằng bản `final` của model chạy theo đoạn 5,12 giây,
  với tìm kiếm tám nhánh (lỗi 6,4% trên FLEURS-TR). Micro vẫn dùng đoạn 0,64 giây để viết ngay. Lần tải đầu khoảng
  190 MB.
- **Seda nhanh hơn trên card đồ họa:** Khi chọn card đồ họa, language model của Seda dùng nhiều nhân CPU; việc chuyển
  thành văn bản xong nhanh hơn.
- **Câu được chốt khi ngắt nghỉ:** Seda tìm cuối câu bằng bộ phát hiện hoạt động giọng nói (Silero VAD) thay cho quy tắc
  im lặng 1,2 giây; khi ghi trực tiếp, văn bản được chốt sau một khoảng ngắt ngắn. Lời nói dài được chia tại các khoảng
  ngắt.
- **Dấu câu tốt hơn:** Dấu câu, chữ hoa và dấu nháy cho bản chuyển của Seda được thêm bằng model formatter đi kèm
  seda-v0.2. Cuối câu, tên riêng và dấu nháy chính xác hơn nhiều ("TBMM'de", "Ahmet Bey'in"); model khoảng 30 MB,
  tải ở lần dùng đầu. File model dấu câu cũ có thể xóa ở **Cài đặt**.
- **Dịch và lồng tiếng:** Lồng tiếng cần dịch giờ chỉ có một nút thay vì hai; dịch trước rồi đọc. Việc tải model dịch,
  dịch và lồng tiếng hiển thị ở cùng một chỗ với phần trăm và thanh tiến trình, có thể dừng bằng **Dừng**.
- **Video tiếng Anh:** Trước khi chuyển, chọn ngôn ngữ trong video (tiếng Thổ Nhĩ Kỳ hoặc tiếng Anh); video tiếng Anh
  được chuyển thành văn bản tiếng Anh bằng Whisper, phụ đề và SRT/VTT là tiếng Anh, có thể lồng tiếng Anh bằng
  Supertonic. Ngôn ngữ được lưu cùng project.
- **Dịch từ tiếng Anh sang tiếng Thổ Nhĩ Kỳ:** Transcript của video tiếng Anh được dịch sang tiếng Thổ Nhĩ Kỳ bằng
  [opus-mt-tc-big-en-tr](https://huggingface.co/Helsinki-NLP/opus-mt-tc-big-en-tr) (khoảng 360 MB, tải ở lần dùng đầu).
  Có thể làm phụ đề và lồng tiếng (voice-over) tiếng Thổ Nhĩ Kỳ.
- **Lồng tiếng được lưu cùng project:** Khi mở lại project, lồng tiếng có sẵn mà không cần làm lại; thiết lập âm thanh
  cũng đi kèm. Nếu sau đó transcript hoặc bản dịch thay đổi, ứng dụng báo đã cũ. Khi xóa project, lồng tiếng cũng bị xóa.
- **Video không phụ đề:** Khi tắt **Hiện phụ đề** trong tab Phụ đề, trình phát và video được xuất không có phụ đề;
  khung hình, logo và lồng tiếng (nếu có) vẫn giữ. Tên file là `.seslendirme.mp4` (hoặc `.mp4`) thay cho
  `.altyazili.mp4`. Lựa chọn được lưu cùng project; project mới bắt đầu có phụ đề.
- **Giao diện sáng:** Chọn Hệ thống, Sáng hoặc Tối ở **Cài đặt → Giao diện**. Mặc định theo giao diện hệ thống; khi
  giao diện hệ thống đổi thì ứng dụng cũng đổi. Xung quanh trình phát luôn tối ở cả hai giao diện để màu video hiển thị
  đúng.
- **Lồng tiếng tiếng Anh (voice-over):** Khi chọn ngôn ngữ tiếng Anh trong tab Lồng tiếng, bản dịch được đọc bằng
  [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) (203 MB, tải ở lần dùng đầu). Mỗi câu bắt đầu đúng lúc
  câu tiếng Thổ Nhĩ Kỳ bắt đầu. Có mười giọng: Alex, James, Robert, Sam, Daniel, Sarah, Lily, Jessica, Olivia, Emily.
  Supertonic cũng đọc tiếng Thổ Nhĩ Kỳ; có thể chọn làm giọng thứ tư khi lồng tiếng tiếng Thổ Nhĩ Kỳ.
- **Mức âm thanh gốc:** Khi bật lồng tiếng, âm thanh gốc có thể nghe bên dưới ở mức 0% đến 50%; trình phát và MP4 có
  phụ đề dùng cùng bản trộn.
- **Phụ đề theo lồng tiếng:** Nếu phụ đề cùng ngôn ngữ với lồng tiếng, mỗi câu hiện đúng lúc giọng của nó bắt đầu và kết
  thúc; SRT/VTT và MP4 có phụ đề cũng dùng các thời điểm này.
- **Lồng tiếng vừa với video:** Khoảng lặng mà model đặt ở đầu và cuối câu được cắt, lồng tiếng không bị chậm dần.
  Các câu tràn quá cuối video được dời về trước và nếu cần đọc nhanh hơn một chút; nếu vẫn không vừa sẽ có cảnh báo,
  sửa bằng **Tới câu** và **Kéo dài đoạn** khi có đoạn được chọn.
- **Nút cắt khung:** Chữ không còn biến mất khi di chuột lên tỉ lệ và chế độ đang chọn.
- **Logo:** Có thể thêm logo của bạn (PNG, SVG, WebP hoặc JPEG) từ tab Phụ đề. Nằm ở góc bạn chọn; chỉnh được kích thước
  và độ trong suốt. Trông giống nhau trong bản xem trước và video có phụ đề, với video có khung hình thì đặt theo khung
  mới. Logo được lưu trong trình duyệt này và sẵn sàng cho các project sau; có thể ẩn ở từng project.
- **Khung hình:** Bằng nút cắt khung phía trên trình phát (hoặc **C**), video được đặt khung theo tỉ lệ 9:16, 4:5, 1:1,
  16:9 hoặc tự do. **Lấp đầy** phủ kín khung; khung có thể kéo, đổi kích thước từ các góc, phần thừa bị cắt.
  **Vừa khung** đặt toàn bộ video vào trong khung; khoảng trống được làm mờ hoặc tô đen. Phụ đề được đặt theo khung
  mới, khung hình được lưu cùng project. Để làm Reels dọc từ video ngang 4K: ở 9:16, menu xuất đề xuất 1080×1920.
- **Cắt:** Bằng nút **Cắt** ở cuối dòng thời gian, chọn đoạn sẽ dùng của video; kéo hai đầu hoặc đánh dấu bằng **I**
  và **O** khi đang phát. Chỉ đoạn đó được chuyển thành văn bản, phát và xuất; thời gian của video và SRT/VTT bắt đầu
  từ 0:00. Chọn 30 giây từ video 20 phút thì chỉ 30 giây được xử lý.
- **Chuyển thành văn bản bắt đầu bằng nút:** Khi mở file, việc chuyển không chạy ngay; có thể chọn khung hình và đoạn
  trước, sau đó bấm **Chuyển thành văn bản**. Chuyển lại không tạo project mới; transcript cũ khôi phục được bằng ⌘Z.
- **Dạng sóng hiện ngay:** Khi mở file, dạng sóng được vẽ, lúc chọn đoạn sẽ thấy chỗ có lời nói. Phần chưa chuyển hiện
  mờ, khi việc chuyển tiến triển thì phần đã chuyển được tô màu.
- **Model lồng tiếng** được chọn từ danh sách thả xuống; danh sách hiển thị kích thước và mô tả ngắn của từng giọng.
- **Giọng mới Ahenk Cep:** Thêm [Ahenk Cep](https://huggingface.co/ozgurguler/ahenk-cep-tr) làm giọng lồng tiếng thứ
  ba. 18 MB, không cần card đồ họa. Đọc chữ số, ngày tháng và chữ viết tắt chính xác hơn các giọng khác
  ("Dr.", "TBMM'de"); chậm hơn một chút.

## v0.3.0 (15 tháng 10, 2026)

- **Model mới Duyu:** Thêm [Duyu-small](https://huggingface.co/KaanAydinli/Duyu-small). 85 MB, không cần card đồ họa;
  tự viết dấu câu và chữ hoa. Chạy trên CPU, không dùng cho ghi trực tiếp.
- **Dừng, tiếp tục, hủy:** Việc chuyển thành văn bản có thể dừng và tiếp tục sau từ chỗ đã dừng; kể cả khi tải lại
  trang, chỗ đã dừng vẫn được nhớ. File sai được bỏ bằng Hủy, với việc dài thì ứng dụng hỏi xác nhận trước.
  Trong khi chuyển, bản xem trước đi theo phần đang được viết; khi phát hoặc tua thì việc đi theo dừng lại.
- **Dịch sang tiếng Anh:** Transcript được dịch từng câu sang tiếng Anh; mỗi câu hiện đúng thời điểm của câu tiếng Thổ
  Nhĩ Kỳ. Với TR / EN phía trên transcript, phụ đề, bản xuất và video dùng ngôn ngữ mong muốn. Bản dịch có thể sửa và
  được lưu cùng project. Việc dịch cũng được làm trong trình duyệt, văn bản không rời khỏi máy tính của bạn.
- **Cài đặt và quản lý model:** Trong cửa sổ Cài đặt mới, bạn có thể xem model nào đã được tải, chiếm bao nhiêu dung
  lượng; tải và xóa từng model. Mọi model phù hợp với thiết bị này có thể tải bằng một nút. Muốn xóa thì không còn
  phải xóa dữ liệu trang của trình duyệt (và cùng với đó là project).
- **Tải tiếp từ chỗ đã dừng:** Model lớn được tải theo từng phần. Nếu mất kết nối hoặc đóng tab, việc tải tiếp tục từ chỗ
  đã dừng chứ không bắt đầu lại.
- **Kiểu phụ đề mới:** Dòng chảy, Một từ, Tô màu, Rõ nét, Cam và Tiêu điểm. Các kiểu được chia nhóm Nhẹ nhàng, Nhấn và
  Lớn. Ở Cam, video phía sau bị làm mờ như kính mờ; ở Tiêu điểm và Rõ nét, các từ đi từ mờ đến rõ.
- **Nhấn theo giọng:** Các từ được nói to sẽ phóng lớn trong phụ đề và được viết bằng màu nhấn. Project mới bắt đầu
  với tùy chọn này tắt.
- **Giữ thiết lập khi đổi kiểu:** Các thiết lập bạn tự đổi như nền, màu, kích thước không bị mất khi chuyển sang kiểu
  khác. **Về mặc định của kiểu** để trở lại giao diện gốc của kiểu.
- **Căn giữa phụ đề:** Phụ đề giờ được căn giữa theo chiều cao chữ hoa; không còn nằm lệch xuống dưới trong hộp. Chạy
  giống nhau với mọi font.
- **Font:** Thêm Bangers và Luckiest Guy. Bạn cũng có thể tải font của riêng mình (TTF, OTF, WOFF, WOFF2).
- **Cách viết số:** Số được viết theo quy tắc hoặc tất cả bằng chữ số; nếu muốn thì giữ nguyên. Hậu tố, số thứ tự,
  ngày và giờ cũng được viết đúng ("15.30'da"). Nút cho biết những số nào sẽ thay đổi.
- **Đầu ra video:** Khi xuất, bạn có thể chọn mã hóa video (H.264 hoặc HEVC), độ phân giải (bằng nguồn, 1080p hoặc
  720p) và chất lượng; kích thước file được ước tính trước. Video lớn được ghi ra đĩa thay vì bộ nhớ.
  Các mã hóa video mà trình duyệt không mở được được báo trước khi bắt đầu.
- **Thời gian từ chính xác hơn:** Đã sửa độ trễ khoảng 150 ms của Seda. Whisper không còn gộp khoảng lặng ở đầu và cuối
  câu vào từ, phụ đề khớp với lời nói hơn.
- **Dấu câu:** Đã sửa quy tắc dấu nháy ở tên riêng, mở rộng danh sách địa danh được nhận biết.
- **Giới thiệu và giấy phép:** Trong Cài đặt có mục Giới thiệu hiển thị phiên bản và liên kết. Harfiyen giờ dùng giấy
  phép MIT.
- **Di động:** Trên điện thoại, các nút model, CPU và cài đặt được gom vào một menu **⋯**.
- **Sửa lỗi:** Trên Safari không xóa được project, đã sửa. Xác nhận xóa project giờ được hỏi ngay trong danh sách, không
  còn ở cửa sổ bật lên của trình duyệt. File model đã tải được kiểm tra trước khi dùng; file bị hỏng hoặc tải dở được
  tải lại.

## v0.2.0 (12 tháng 10, 2026)

- **Lồng tiếng:** Transcript được đọc lại bằng giọng nhân tạo tiếng Thổ Nhĩ Kỳ với
  [EMA Lightning](https://huggingface.co/canberkkkkkk/ema-lightning) hoặc
  [Antalia Mini](https://huggingface.co/cloud0day3/antalia-mini). Mỗi dòng bắt đầu đúng thời điểm của nó. Trình phát và
  video có phụ đề có thể dùng giọng nhân tạo, âm thanh cũng tải được dạng WAV.
- **Tìm và thay thế (⌘F / Ctrl+F):** Sửa một từ hoặc tên bị nhận dạng sai trong toàn bộ transcript chỉ một lần. Không
  phân biệt chữ hoa/thường, khớp đúng chữ cái tiếng Thổ Nhĩ Kỳ; nếu muốn có thể chỉ tìm nguyên từ. Thay thế được hoàn
  tác trong một bước.
- **Mở SRT và VTT:** Mở phụ đề có sẵn, chọn kiểu, ghi vào video. Nếu đang mở một video, phụ đề được gắn vào video đó.
  Dòng và thời gian của phụ đề được giữ nguyên; bạn có thể sửa rồi tải lại dạng SRT hoặc VTT. File tiếng Thổ Nhĩ Kỳ
  được lưu bằng các công cụ Windows cũ cũng được đọc đúng.

## v0.1.0 (11 tháng 10, 2026)

Bản phát hành công khai đầu tiên. Harfiyen chuyển lời nói tiếng Thổ Nhĩ Kỳ thành văn bản ngay trong trình duyệt và ghi
phụ đề vào video. Âm thanh và video không rời khỏi máy tính của bạn.

- **Chuyển thành văn bản trong trình duyệt:** Model [seda-v0.1](https://huggingface.co/atasoglu/seda-v0.1) chạy trên
  card đồ họa (WebGPU). Nếu không có WebGPU có thể chuyển sang CPU.
- **Whisper Turbo và Whisper Turbo Hafif:** Ít lỗi hơn, tự viết dấu câu và chữ số. Chỉ chạy với file và với WebGPU.
- **File:** MP4, MOV, MKV, WebM, MP3, M4A, WAV, FLAC, OGG. File dài được xử lý từng phần.
- **Micro trực tiếp:** Khi nói, các từ hiện ra sau khoảng một giây (với model Seda).
- **Tự động thêm dấu câu và chữ hoa:** Dấu nháy cũng được thêm vào hậu tố của tên riêng ("İstanbul'da").
  Có thể hoàn tác bằng ⌘Z / Ctrl+Z.
- **Kiểu phụ đề:** Có thể xuất thành video có phụ đề.
- **Project:** Được lưu, sau đó mở lại từ chỗ bạn đã dừng.
