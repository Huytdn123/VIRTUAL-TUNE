# VIRTUAL TUNE — Đặc tả Luồng Màn Hình Chi Tiết (Screen Flow)

> Căn cứ: `RequirementV2.MD` (SRS v1.2) · Cập nhật đồng bộ với mã nguồn thực tế trên nhánh `main`.  
> Quy ước trạng thái trong tài liệu: **[Đã có]** (đã chạy thật), **[Một phần / Mock]** (đã có UI hoặc mock, cần nối dữ liệu thật), **[Chưa có]** (cần xây mới).

---

## 1. Tổng quan Kiến trúc Điều hướng & Phân quyền (Navigation Overview)

Hệ thống phân chia 5 vai trò: `ADMIN`, `GARAGE_OWNER`, `LEAD_TECHNICIAN`, `STAFF` (nhóm `SALES` / `TECHNICIAN`), `GUEST`.

```mermaid
flowchart TD
    Landing["/ Trang chủ"] -->|"Đăng nhập"| Login["/login (LoginModal khi hết phiên)"]
    Landing -->|"Thử 3D"| StudioGuest["/configurator (Demo GUEST)"]
    Landing -->|"Link chia sẻ"| ShareView["/configurator?share=CODE (GUEST chỉ xem)"]

    Login -->|"Quên mật khẩu?"| Forgot["/forgot-password"]
    Forgot -->|"Link email 1 lần (30 phút)"| Reset["/reset-password?token=..."]
    Reset -->|"Đặt lại xong (hủy phiên cũ)"| Login

    Login -->|"Đăng ký xưởng mới"| Register["/register (5 trường + Luật 91/2025/QH15)"]
    Register -->|"Chưa auto-login"| Verify["/verify-email (24h · Gửi lại 60s)"]
    Verify -->|"Xác minh xong → Trial 14 ngày Pro"| Dashboard["/dashboard?onboarding=1"]

    Login -->|"ADMIN"| AdminPage["/admin (Xác minh thủ công ADM-09)"]
    Login -->|"GARAGE_OWNER / LEAD_TECHNICIAN"| Dashboard
    Login -->|"STAFF (Tư vấn)"| StudioStaff["/configurator (Tư vấn 3D)"]
    Login -->|"STAFF (Kỹ thuật)"| MyWOs["/quotation?tab=workorders&mine=1"]

    Dashboard --> CRM["/crm (Khách hàng & Lead)"]
    Dashboard --> StudioStaff
    Dashboard --> Quotations["/quotation (Báo giá & Work Order)"]
    Dashboard --> Inventory["/inventory (Kho nội bộ)"]
    Dashboard --> Profile["/profile (Hồ sơ & White-label)"]
    Dashboard --> Account["/account (Hồ sơ, Bảo mật, Nhân sự, Gói)"]
    Account -->|"Mời nhân viên (7 ngày)"| AcceptInvite["/accept-invite?token=..."]
    StudioStaff --> Quotations
    Shop["/shop (Danh mục)"] --> Cart["/cart (Giỏ soạn báo giá)"] --> Quotations
```

---

## 2. Chi tiết Screen Flow theo từng Chức năng

---

### Flow 1: Đăng ký Xưởng, Xác minh Email, Đăng nhập, Quên mật khẩu & Quản lý Nhân viên (`AUTH-01` → `AUTH-09`, `ADM-04`, `ADM-09`)

* **Màn hình liên quan**: `/login` (`LoginModal` khi hết phiên giữa chừng), `/register`, `/verify-email`, `/forgot-password`, `/reset-password`, `/accept-invite`, `/account` (tab Hồ sơ, Bảo mật, Nhân sự, Gói & Hạn mức), `/admin`
* **Trạng thái**: **[Đã có]** (`AUTH-01` → `AUTH-09`, `ADM-09`, ngoại lệ chế độ chỉ xem `ADM-04`)

#### 1A. Luồng Đăng ký & Xác minh Email (`AUTH-02`, `AUTH-06`, `ADM-09`)
```mermaid
flowchart LR
    Reg["/register (5 trường + Luật 91/2025/QH15 & NĐ 356/2025)"] -->|"onBlur Email"| CheckEmail["GET /api/auth/check-email (Rate-limit IP)"]
    CheckEmail -->|"Email đã xác minh"| DupVerified["Hiện nút Đăng nhập & Quên mật khẩu"]
    CheckEmail -->|"Email chưa xác minh"| DupUnverified["Không tạo xưởng trùng · Nút Gửi lại link"]
    Reg -->|"Submit hợp lệ"| CreateOwner["Tạo Garage + Owner (chưa xác minh · chưa tạo Trial)"]
    CreateOwner --> VerifyScreen["/verify-email (Đếm ngược 60s · Đổi email · Nhắc Spam)"]
    VerifyScreen -->|"Mở /verify-email?token=... (24h, 1 lần)"| Activate["Ghi email_verified_at + Tạo Trial 14 ngày Pro + Auto-login"]
    Activate --> Dashboard["/dashboard?onboarding=1"]
    VerifyScreen -->|"Quá 7 ngày chưa xác minh"| PurgeJob["Job định kỳ xóa tài khoản & giải phóng email"]
    AdminVerify["ADMIN tại /admin (ADM-09)"] -->|"Xác minh thủ công"| Activate
```

#### 1B. Luồng Quên & Đặt lại Mật khẩu (`AUTH-03`, `AUTH-09`)
```mermaid
flowchart LR
    Forgot["/forgot-password"] -->|"POST /api/auth/forgot-password (Rate-limit IP/Email 60s)"| SameResp["Luôn trả thông báo chung (không lộ email)"]
    SameResp -->|"Nếu tồn tại & ACTIVE"| EmailLink["Token SHA-256 (30 phút, 1 lần) + Email có câu bỏ qua"]
    EmailLink --> OpenReset["/reset-password?token=..."]
    OpenReset -->|"GET /validate ngay khi mở link"| CheckToken{"Token hợp lệ?"}
    CheckToken -->|"Hết hạn / đã dùng"| InvalidView["Hiện thông báo lỗi & link xin lại"]
    CheckToken -->|"Hợp lệ"| FormReset["Hiện 1 ô Mật khẩu mới (≥ 8 ký tự + độ mạnh)"]
    FormReset -->|"POST /reset-password"| Revoke["Đánh dấu đã dùng + tăng token_version (đăng xuất mọi phiên)"]
    Revoke --> LoginPrefill["Chuyển /login (điền sẵn email + banner Đã đổi mật khẩu)"]
```

#### 1C. Vòng đời Nhân viên, Hạn mức Ghế & Bàn giao (`AUTH-04`, `AUTH-07`, `AUTH-08`, `ADM-04`)
```mermaid
stateDiagram-v2
    [*] --> PENDING: Chủ xưởng mời qua email (7 ngày, SHA-256)
    PENDING --> ACTIVE: Nhân viên mở /accept-invite tự đặt mật khẩu & xác minh email
    PENDING --> [*]: Hủy lời mời / hết hạn 7 ngày (giải phóng ghế)
    ACTIVE --> LOCKED: Khóa (kiểm tra & bàn giao Lead/WO · đăng xuất tức thời)
    LOCKED --> ACTIVE: Mở khóa (chỉ khi không Read-only & còn ghế trống)
    ACTIVE --> ARCHIVED: Lưu trữ khi đã có dữ liệu liên quan (kèm bàn giao)
    LOCKED --> ARCHIVED: Lưu trữ khi đã có dữ liệu liên quan
    ACTIVE --> [*]: Xóa cứng (chỉ khi chưa có dữ liệu liên quan)
```

#### Bảng trạng thái triển khai Flow 1 (Cập nhật thực tế)
| Mã yêu cầu | Mô tả | Trạng thái |
| :--- | :--- | :--- |
| `AUTH-01` | Đăng nhập `/login` (JWT, `token_version`, khóa tạm 5 lần sai, điều hướng theo vai trò/nhóm) | **[Đã có]** |
| `AUTH-02` | Tự đăng ký xưởng (5 trường, Luật 91/2025/QH15, chưa tạo Trial trước khi xác minh) | **[Đã có]** |
| `AUTH-03` | Quên & đặt lại mật khẩu (token 30 phút, validate trước khi mở form, không lộ email) | **[Đã có]** |
| `AUTH-04` | Vòng đời nhân viên, tính ghế `ACTIVE + PENDING`, kiểm tra ghế khi mở khóa | **[Đã có]** |
| `AUTH-05` | Hồ sơ cá nhân & Đổi mật khẩu (bắt buộc mật khẩu cũ) | **[Đã có]** |
| `AUTH-06` | Xác minh email bắt buộc (24h, cooldown 60s, đổi email, job xóa sau 7 ngày) | **[Đã có]** |
| `AUTH-07` | Mời nhân viên qua email 7 ngày, tự đặt mật khẩu, gửi lại & hủy lời mời | **[Đã có]** |
| `AUTH-08` | Bàn giao Lead CRM & Work Order trước khi khóa hoặc lưu trữ nhân viên | **[Đã có]** |
| `AUTH-09` | Thu hồi toàn bộ phiên JWT (`token_version`) khi đổi/đặt lại mật khẩu hoặc khóa | **[Đã có]** |
| `ADM-04` (phần Flow 1) | Ngoại lệ chế độ chỉ xem (cho phép khóa, lưu trữ, hủy mời, gửi reset; chặn mời/mở khóa/đổi vai trò) | **[Đã có]** |
| `ADM-09` | Admin xác minh thủ công email chủ xưởng | **[Đã có]** |

---

### Flow 2: Quản trị Nền tảng & Gói thuê bao (`ADM-01` → `ADM-08`)

* **Màn hình liên quan**: `/admin` *(Màn hình mới)*
* **Vai trò**: Chỉ `ADMIN`
* **Trạng thái**: **[Chưa có]** (mới có bảng `Plans`, `Subscriptions` và `SubscriptionGuardInterceptor` ở Bước 0)

```mermaid
flowchart TD
    Admin["/admin (ADMIN)"] --> Tab1["Tab: Tổng quan nền tảng (ADM-07)"]
    Admin --> Tab2["Tab: Xưởng & Thuê bao (ADM-01, 03, 04)"]
    Admin --> Tab3["Tab: Định nghĩa Gói (ADM-02)"]
    Admin --> Tab4["Tab: Danh mục Xe & Phụ tùng (ADM-05, 06)"]
    Admin --> Tab5["Tab: Nhật ký Audit Log (ADM-08)"]

    Tab2 -->|"Kích hoạt / Gia hạn gói"| Activate["Chọn gói + chu kỳ Tháng/Năm → ACTIVE"]
    Tab2 -->|"Khóa / Mở xưởng"| Lock["Đổi trạng thái LOCKED ↔ ACTIVE"]
    Tab4 -->|"Thêm / Sửa Phụ tùng"| Validate["Kiểm tra đủ trường bắt buộc trước khi Publish"]
```

#### Luồng thao tác chi tiết
1. **Quản lý Xưởng & Thuê bao**:
   * Xem bảng danh sách xưởng: tên, trạng thái (`TRIAL`, `ACTIVE`, `EXPIRED`, `LOCKED`), gói hiện tại, ngày hết hạn, số nhân viên đang dùng.
   * Thao tác **Kích hoạt gói / Gia hạn** (chọn Starter / Pro / Business, chu kỳ Tháng/Năm — mô phỏng thanh toán thủ công theo A1) hoặc **Khóa / Mở khóa** xưởng.
   * Khi xưởng `EXPIRED` hoặc `LOCKED`: nhân viên/chủ xưởng vẫn đăng nhập xem dữ liệu được, banner cảnh báo hiện trên đầu trang, mọi thao tác tạo/sửa/xóa bị Guard chặn (`403 SUBSCRIPTION_EXPIRED` / `SUBSCRIPTION_LOCKED`).
2. **Định nghĩa Gói**: Cấu hình giá tháng/năm, hạn mức nhân viên/khoang/bản độ, cờ tính năng (`whiteLabelColor`, `hidePlatformBrand`, `exportVideo360`).
3. **Danh mục Xe & Phụ tùng toàn cục**: CRUD 5 xe MVP (và xe thứ 6 ở mức Could); CRUD phụ tùng kèm thông số kỹ thuật, xe tương thích, file `.GLB` — chặn xuất bản nếu thiếu trường bắt buộc (`ADM-06`).
4. **Dashboard nền tảng & Audit Log**: Thống kê tổng xưởng, doanh thu thuê bao, xưởng sắp hết hạn, tỷ lệ chuyển đổi Trial → Trả phí; ghi nhật ký thay đổi danh mục, quy tắc, gói.

---

### Flow 3: Onboarding & Trải nghiệm Dùng thử (`ONB-01` → `ONB-04`)

* **Màn hình liên quan**: `/dashboard`, Banner toàn cục trên `App.jsx`
* **Vai trò**: `GARAGE_OWNER`
* **Trạng thái**: **[Một phần]** (đã có `OnboardingChecklistCard` cơ bản trên `/dashboard` và banner hết hạn ở `App.jsx`; còn thiếu đếm ngược trial `ONB-02`, dữ liệu mẫu `ONB-04`, mã giới thiệu `ONB-03`)

#### Luồng thao tác chi tiết
1. Ngay sau khi đăng ký tại `/register`, chủ xưởng vào `/dashboard?onboarding=1` và thấy **Checklist bắt đầu nhanh** gồm:
   * Cập nhật địa chỉ & logo xưởng (`/profile`)
   * Nhập bảng giá phụ tùng xưởng (`/shop` / cấu hình giá)
   * Tạo tài khoản nhân viên (`/account?tab=team`)
   * Tạo bản độ 3D đầu tiên (`/configurator`)
   * Lập báo giá đầu tiên (`/quotation`)
2. Tự động tính `% hoàn thành` và tự ẩn khi hoàn thành 100% hoặc khi chủ xưởng bấm đóng (`ONB-01`).
3. **Banner dùng thử (`ONB-02`)**: Trong thời gian `TRIAL`, thanh thông báo hiển thị số ngày dùng thử còn lại và nút nâng cấp/liên hệ kích hoạt gói; khi `EXPIRED`/`LOCKED`, chuyển sang banner chế độ chỉ xem.

---

### Flow 4: Studio 3D Tư vấn, Split-Screen & Xuất Media (`3D-01` → `3D-13`, `MED-01` → `MED-03`)

* **Màn hình liên quan**: `/cars` → `/configurator` (và `/configurator?share=CODE`)
* **Vai trò**: `GARAGE_OWNER`, `LEAD_TECHNICIAN`, `STAFF` (tạo/sửa/xuất); `ADMIN` (chỉ xem); `GUEST` (chỉ xem qua link chia sẻ)
* **Trạng thái**: **[Một phần]** (đã có 3D cơ bản, đổi màu/mâm/cánh gió cho Ferrari 458, lưu & chia sẻ link, chụp PNG thô; còn thiếu phụ tùng 3D cho đủ 5 xe MVP, Split-screen `3D-11`, lọc fitment `3D-06`, panel cảnh báo VN `3D-07`, gắn CRM `3D-09`, xuất ảnh có logo + video 360° `MED-01/02`, tối ưu máy yếu `NFR-11/12`)

```mermaid
flowchart TD
    Cars["/cars (Chọn trong 5 xe MVP)"] -->|"Mở Studio"| Studio["/configurator"]
    Studio -->|"Gắn khách CRM (3D-09)"| PickCRM["Chọn Khách & Xe từ CRM"]
    Studio -->|"Tùy biến 3D"| Custom["Sơn, Mâm, Lốp, Phuộc, Bodykit, Pô, Phanh"]
    Custom -->|"Lazy-load GLB + Cache"| Render3D["Viewport 3D (< 2s)"]
    Custom -->|"Tự động kiểm tra"| FitCheck["Fitment Engine: Chặn FAIL / Cảnh báo WARNING"]
    Custom -->|"Tự động kiểm tra (< 1s)"| ComCheck["Compliance VN: Huy hiệu 3 cấp"]
    Studio -->|"Bật So sánh (3D-11)"| Split["Split-screen Trước/Sau đồng bộ Camera + Thanh kéo"]
    Studio -->|"Xuất Media"| Export["Xuất Ảnh PNG/JPG (gắn Logo + nhãn minh họa) / Video 360° (Pro+)"]
    Studio -->|"Lưu bản độ"| Save["Lưu DB (theo garage_id) + Sinh Link chia sẻ GUEST"]
    Studio -->|"Tạo báo giá"| Quote["Chuyển sang /quotation?build=SHARE_CODE"]
```

#### Luồng thao tác chi tiết
1. **Chọn xe & Gắn hồ sơ khách**: Chọn 1 trong 5 xe MVP tại `/cars` hoặc trong Studio; nhân viên chọn Khách hàng & Xe từ CRM để gắn vào bản độ (`3D-09`).
2. **Chọn phụ tùng & Kiểm tra tức thời**:
   * Danh sách phụ tùng chỉ hiển thị hạng mục tương thích với khung xe đang độ (`3D-06`, D9).
   * Tải lazy-loading model `.GLB` khi chọn, tự hạ chất lượng khi FPS giảm trên máy yếu (`NFR-11`, `NFR-12`).
   * Nếu phụ tùng `FAIL` vật lý → chặn không cho lắp; nếu `WARNING` → cho phép kèm ghi chú lý do.
   * Panel cảnh báo quy định VN cập nhật huy hiệu tổng thể: *Có thể lưu hành* / *Cần lưu ý* / *Không đủ điều kiện lưu hành*.
3. **So sánh Trước / Sau (Split-screen `3D-11`)**:
   * Bật không cần tải lại trang; 2 khung hiển thị xe nguyên bản và bản độ cạnh nhau với thanh kéo và camera xoay đồng bộ.
4. **Xuất ảnh / video (`MED-01` → `MED-03`)**:
   * Xuất ảnh PNG/JPG độ phân giải cao (< 5s) có chèn logo White-label xưởng; tự gắn nhãn *"Chỉ mang tính minh họa"* nếu bản độ có cảnh báo vi phạm; tuyệt đối không lộ giá nhập hay thông tin khách.
   * Gói Pro/Business được xuất thêm video xoay 360° (`MED-02`).
5. **Chia sẻ & Chốt báo giá**:
   * Lưu bản độ sinh mã chia sẻ công khai `/configurator?share=CODE` cho `GUEST` xem (chỉ xem, có logo xưởng A, không lộ giá nhập).
   * Bấm **Tạo báo giá** chuyển thẳng sang `/quotation?build=CODE` mang theo danh sách phụ tùng, ảnh chụp và cảnh báo.

---

### Flow 5: White-label Thương hiệu & Hồ sơ Xưởng (`WL-01` → `WL-04`, `GP-01`)

* **Màn hình liên quan**: `/profile`
* **Vai trò**: `GARAGE_OWNER` (toàn quyền); các vai trò khác trong xưởng (chỉ xem)
* **Trạng thái**: **[Một phần]** (backend đã có `displayName`, `logoUrl`, `primaryColor` trên `Garage`; frontend `GarageProfilePage.jsx` hiện vẫn là dữ liệu tĩnh demo)

#### Luồng thao tác chi tiết
1. Chủ xưởng vào `/profile`, chỉnh sửa: Tên hiển thị xưởng, Địa chỉ, Số điện thoại, Dịch vụ chuyên môn, Upload Logo (kiểm tra định dạng PNG/JPG/SVG và dung lượng tối đa).
2. Chọn màu chủ đạo (`WL-02`, mở từ gói **Pro**; nếu gói Starter thì khóa kèm gợi ý nâng cấp) và tùy chọn ẩn thương hiệu VIRTUAL TUNE (`WL-03`, chỉ gói **Business**).
3. Lưu thay đổi → `AuthContext` cập nhật ngay → Logo & màu chủ đạo hiển thị đồng bộ trên Studio 3D, Link chia sẻ công khai, Báo giá và Ảnh/Video xuất ra.

---

### Flow 6: Fitment Engine & Cảnh báo Tuân thủ Quy định VN (`FIT-01` → `FIT-09`, `COM-01` → `COM-07`)

* **Màn hình liên quan**: `/fitment` + nhúng trong `/configurator` và `/quotation`
* **Vai trò**: `ADMIN` (cấu hình quy tắc, quản lý phiên bản & rà soát định kỳ mỗi quý); `GARAGE_OWNER`, `LEAD_TECHNICIAN`, `STAFF` (tra cứu & nhận cảnh báo)
* **Trạng thái**: **[Một phần]** (đã có Fitment 4 cổng cho mâm/phanh cơ bản; còn thiếu lốp/phuộc/bodykit/pô/nội thất/kiểm tra chéo và toàn bộ hệ thống `ComplianceRule` thật thay cho mock ở `operationsService.js`)

#### Luồng thao tác chi tiết
1. **Tra cứu kỹ thuật (`/fitment`)**: Chọn Xe + Phụ tùng → kiểm tra đầy đủ:
   * Nhóm bắt buộc MVP: Mâm (PCD, ET, center bore, cùm phanh), Lốp (kích thước, chỉ số tải, độ lệch đường kính ngoài), Phuộc/lò xo (khoảng hạ gầm, khoảng sáng gầm tối thiểu), Bodykit/cánh gió theo dòng xe.
   * Nhóm mở rộng (`Should`): Phanh, Pô (dB, khí thải), Nội thất, Tương tác chéo giữa các phụ tùng cùng bản độ.
   * Trả kết quả `PASS / WARNING / FAIL` kèm lý do và gợi ý khắc phục (ví dụ: dùng spacer, đổi ET).
2. **Đánh giá quy định lưu thông Việt Nam (`COM`)**:
   * Đánh giá các quy tắc cấu hình được bởi Admin (tầng MVP: lốp/vành, mâm lồi thân xe, hạ/nâng gầm & khoảng sáng gầm).
   * Chỉ cần 1 quy tắc mức *Nghiêm trọng* → huy hiệu chuyển *"Không đủ điều kiện lưu hành"*; luôn hiển thị câu *"Kết quả chỉ mang tính tham khảo, không thay thế kiểm định chính thức"*.
   * Có tùy chọn đánh dấu *"Dùng trình diễn / đường đua"* (`COM-05`, *Should*) để giữ cảnh báo nhưng không chặn luồng.

---

### Flow 7: CRM Khách hàng, Xe của khách & Lead Pipeline (`CRM-01` → `CRM-10`)

* **Màn hình liên quan**: `/crm` *(Màn hình mới)*
* **Vai trò**: `GARAGE_OWNER` (toàn quyền), `LEAD_TECHNICIAN` & `STAFF` (tạo, xem, sửa); cô lập hoàn toàn theo `garage_id`
* **Trạng thái**: **[Chưa có]**

```mermaid
flowchart LR
    List["/crm: Danh sách Khách & Bộ lọc"] -->|"Tạo mới"| Create["Tạo Hồ sơ Khách + Xe (Biển số, VIN, Dòng xe)"]
    List -->|"Chọn Khách"| Detail["Chi tiết Khách hàng"]
    Detail --> TabNotes["Ghi chú tư vấn (người ghi + thời gian)"]
    Detail --> TabHistory["Lịch sử: Bản độ 3D · Báo giá · Work Order"]
    Detail -->|"Mở Studio gắn xe này"| Studio["/configurator?customerId=...&vehicleId=..."]

    Pipeline["/crm: Bảng Lead Pipeline"] -->|"Mới → Đang tư vấn → Đã báo giá"| WonLost{"Kết quả"}
    WonLost -->|"Báo giá APPROVED"| Won["Tự động chuyển: Chốt"]
    WonLost -->|"Khách từ chối"| Lost["Chuyển: Mất (Bắt buộc chọn lý do)"]
```

#### Luồng thao tác chi tiết
1. **Hồ sơ Khách & Xe**: Quản lý tên, SĐT, email, địa chỉ, hạng khách (`Thường`, `VIP`, `Đối tác`), nguồn khách (TikTok, Facebook, giới thiệu...); gắn nhiều xe của khách (mẫu xe, biển số, năm, số khung, màu).
2. **Pipeline Lead**: Theo dõi trạng thái `Mới → Đang tư vấn → Đã báo giá → Chốt / Mất`. Chuyển sang *"Mất"* bắt buộc chọn lý do; phân công nhân viên phụ trách (`CRM-08`).
3. **Xóa an toàn**: Khách đã có báo giá hoặc Work Order chỉ cho phép lưu trữ (`soft delete`), không xóa cứng.
4. **Mở rộng (`Could`)**: Nhập khách từ CSV (`CRM-09`) và xuất báo giá/dữ liệu khách chuẩn CSV/JSON (`CRM-10`).

---

### Flow 8: Danh mục Phụ tùng, Bảng giá Xưởng & Giỏ Soạn Báo giá (`CAT-01` → `CAT-06`)

* **Màn hình liên quan**: `/shop` (Danh mục) → `/cart` (Soạn báo giá)
* **Vai trò**: `GARAGE_OWNER`, `LEAD_TECHNICIAN`, `STAFF`
* **Trạng thái**: **[Một phần]** (`/shop` đã đọc `/api/parts`; `/cart` hiện là state cục bộ + USD mock, cần chuyển sang bảng `CartItem` lưu DB + VND + bảng giá `PartPrice` + ma trận chiết khấu `DiscountTier`)

#### Luồng thao tác chi tiết
1. **Danh mục (`/shop`)**: Tìm kiếm/lọc theo loại, thương hiệu, xe tương thích; hiển thị **giá bán riêng của xưởng** (`PartPrice`, `CAT-04`) và tiền công mặc định thay vì giá chung.
2. **Soạn báo giá (`/cart`)**:
   * Giỏ hàng lưu DB (`CartItem`) đồng bộ đa thiết bị theo tài khoản (`CAT-02`).
   * Chọn khách hàng CRM → tự áp `% chiết khấu mặc định` theo hạng khách (`DiscountTier`: Thường / VIP / Đối tác).
   * Nếu `STAFF` giảm thêm trong ngưỡng cho phép của chủ xưởng → cho phép ngay; nếu vượt ngưỡng → đánh dấu chờ `GARAGE_OWNER` duyệt (`CAT-06`).
   * Bấm **Tạo báo giá** → chuyển sang `/quotation`.

---

### Flow 9: Báo giá & Lệnh thi công Work Order (`QWO-01` → `QWO-07`)

* **Màn hình liên quan**: `/quotation` (Tab `Quotations` & Tab `Work Orders`)
* **Vai trò**: `GARAGE_OWNER` (duyệt báo giá & toàn quyền); `LEAD_TECHNICIAN` (tạo/sửa báo giá & WO); `STAFF` (tạo/sửa báo giá trong ngưỡng, cập nhật việc WO được giao)
* **Trạng thái**: **[Một phần]** (đã có luồng `DRAFT → SENT → APPROVED/REJECTED` → sinh WO gán khoang/thợ/tiến độ; còn thiếu chiết khấu từng dòng `QWO-02`, gắn CRM + logo White-label + ảnh bản độ + cảnh báo VN `QWO-03/07`, tự chuyển Lead sang *"Chốt"* `QWO-05`)

```mermaid
flowchart LR
    Source["Từ /configurator hoặc /cart"] --> Draft["Tạo Báo giá (DRAFT / SENT)"]
    Draft -->|"Gắn Khách CRM + Ảnh 3D + Cảnh báo VN + Logo xưởng"| Review["Khách/Chủ xưởng xem & xác nhận đã đọc cảnh báo"]
    Review -->|"Chủ xưởng duyệt"| Approved["APPROVED → Lead CRM tự chuyển 'Chốt'"]
    Review -->|"Từ chối"| Rejected["REJECTED"]
    Approved -->|"Dispatch Work Order"| WO["Tạo Work Order (PENDING)"]
    WO -->|"OWNER / LEAD gán Khoang & Thợ"| InProg["IN_PROGRESS (Cập nhật % tiến độ)"]
    InProg -->|"Hoàn tất 100%"| Done["COMPLETED"]
```

---

### Flow 10: Kho nội bộ theo Xưởng (`INV-01` → `INV-05`)

* **Màn hình liên quan**: `/inventory`
* **Vai trò**: `GARAGE_OWNER`, `LEAD_TECHNICIAN` (xem, nhập/cập nhật tồn); `STAFF` (chỉ xem)
* **Trạng thái**: **[Một phần]** (đã có xem SKU, cảnh báo tồn thấp, nhập hàng; cần tách tồn kho riêng theo `garage_id` `INV-03` và ghi lịch sử biến động tồn `INV-04`)

#### Luồng thao tác chi tiết
1. Mở `/inventory` → tải tồn kho riêng của xưởng (`GarageInventory` lọc theo `garage_id`), làm nổi bật các SKU dưới ngưỡng tối thiểu.
2. `OWNER` / `LEAD_TECHNICIAN` bấm nhập kho (cộng số lượng) → tồn kho cập nhật tức thời và ghi nhận 1 dòng `InventoryTransaction` (ai, khi nào, số lượng, lý do).

---

### Flow 11: Dashboard Vận hành & Các màn hình phụ (`DSH-01` → `DSH-09`, `KH-01`, `WAR-01`)

* **Màn hình liên quan**: `/dashboard`, `/knowledge`, `/warranty`
* **Vai trò**: `GARAGE_OWNER` (xem toàn xưởng), `LEAD_TECHNICIAN` (xem vận hành); `STAFF` bị chặn (`Access Denied`)
* **Trạng thái**: **[Một phần / Mock]** (`/dashboard` hiện còn gọi `/api/garage/metrics` trả `404` fallback mock và còn component lịch hẹn demo `DashboardConsultations.jsx`)

#### Luồng thao tác chi tiết
1. **Dashboard (`/dashboard`)**:
   * Nếu là chủ xưởng mới và chưa đóng checklist → hiện `OnboardingChecklistCard`.
   * Tải số liệu thật từ `GET /api/garage/metrics`: Doanh thu tháng (`APPROVED`), số báo giá theo trạng thái, tỷ lệ chốt, **so sánh tỷ lệ chốt có gắn bản độ 3D vs không gắn (`DSH-09`)**, công suất khoang & tiến độ WO, cảnh báo tồn kho thấp, số khách/lead mới trong tháng.
   * Thay block lịch hẹn demo bằng **"Việc cần theo dõi"** (nhắc gọi lại, báo giá chờ duyệt lâu từ CRM).
2. **Knowledge Hub (`/knowledge`)**: Giữ nội dung hướng dẫn tĩnh (`KH-01`).
3. **Bảo hành điện tử (`/warranty`)**: Ngoài phạm vi giai đoạn này → ẩn khỏi menu chính hoặc gắn nhãn **"Demo"** (`WAR-01`).

---

## 3. Luồng Demo End-to-End chuẩn (SRS Mục 9)

```mermaid
flowchart LR
    S1["1. Admin cấu hình xe, phụ tùng & quy tắc VN (/admin)"] --> S2["2. Chủ xưởng đăng ký & tải logo (/register → /profile)"]
    S2 --> S3["3. Mời nhân viên (/account?tab=team)"]
    S3 --> S4["4. Tạo Khách & Xe trong CRM (/crm)"]
    S4 --> S5["5. Tư vấn 3D, bật Split-screen & xem cảnh báo (/configurator)"]
    S5 --> S6["6. Xuất ảnh bản độ có logo xưởng"]
    S6 --> S7["7. Lập báo giá có thương hiệu & chiết khấu (/quotation)"]
    S7 --> S8["8. Duyệt báo giá → Lead 'Chốt' → Sinh Work Order"]
    S8 --> S9["9. Thi công xong → Dashboard cập nhật số liệu (/dashboard)"]
```
