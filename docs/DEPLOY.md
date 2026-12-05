# Triển khai

Bản chạy thật nằm ở [harfiyen.dev](https://harfiyen.dev) trên Cloudflare Pages; các model được lấy từ một R2 bucket gắn với
subdomain `cdn.harfiyen.dev`. Các bước dưới đây dùng để triển khai bản sao của riêng bạn; hãy thay các placeholder như
`YOUR-DOMAIN` bằng địa chỉ của bạn.

## Server tĩnh

Sau `npm run build`, thư mục `dist/` có thể được phục vụ từ bất kỳ server tĩnh nào; các file model đi cùng ứng dụng trong
`dist/models/`. Server cần gửi hai header sau (dev server đã gửi sẵn):

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

## Cloudflare Pages và R2

Trên Pages, lệnh build phải là `npm run build`, thư mục đầu ra là `dist`. `public/_headers` thêm các header cần thiết
vào bản build. Có thể gắn tên miền riêng ở mục **Custom domains** của project Pages.

Do giới hạn kích thước file của Pages, các model và file WASM lớn của ONNX Runtime được lưu trên R2.
Gắn một subdomain cho bucket ở mục **Settings → Custom Domains** (ví dụ `cdn.YOUR-DOMAIN`); địa chỉ `r2.dev`
bị giới hạn tốc độ và không nên dùng cho production. Thêm các biến sau vào môi trường build:

```text
VITE_MODELS_BASE_URL=https://cdn.YOUR-DOMAIN/models
VITE_ORT_WASM_URL=https://cdn.YOUR-DOMAIN/runtime/ort-wasm-simd-threaded.asyncify.wasm
```

Các biến được nhúng vào mã khi build; sau khi thay đổi cần build lại.
Khi đặt `VITE_ORT_WASM_URL`, file WASM lớn không được đưa vào đầu ra của Pages. Nếu không đặt các biến,
file cục bộ sẽ được dùng.

### Tải file lên R2

Tải nội dung `public/models/` lên R2 vào `models/`, và file
`node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.wasm` của phiên bản ONNX Runtime đang dùng vào `runtime/`.
Việc này do `npm run upload-models` thực hiện (cần `boto3`): chỉ gửi các file mà ứng dụng tải về,
tải file lớn theo từng phần, bỏ qua các file đã có giống hệt trong bucket. `--dry-run` cho biết những gì sẽ được gửi.
Ghi thông tin R2 vào file `.env.local` (các biến `R2_*` trong `.env.example`; file này không vào git).

Khi build từ GitHub, các model vốn đã nằm ngoài repo; nếu bạn tự triển khai thư mục `dist/` cục bộ thì
đừng tải thư mục `models/` bên trong lên Pages.

### CORS

Subdomain của model được tính là một origin khác với ứng dụng, và thiết lập COEP chỉ chấp nhận các file này khi có header
CORS. Thiết lập **CORS Policy** của bucket:

```json
[
  {
    "AllowedOrigins": ["https://YOUR-DOMAIN", "https://www.YOUR-DOMAIN"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "MaxAgeSeconds": 86400
  }
]
```

Nếu bạn cũng mở trang từ địa chỉ `*.pages.dev`, hãy thêm địa chỉ đó vào danh sách.
