VIRTUAL TUNE – Tài liệu Đặc tả Yêu cầu (SRS) v1.2
Nền tảng SaaS B2B mô phỏng 3D và hỗ trợ bán hàng, quản trị xưởng độ xe. Đồ án EXE101, Nhóm 1.
Ngày lập v1.0: 13/10/2026. Ngày cập nhật v1.1: 16/12/2026. Ngày cập nhật v1.2: 17/12/2026. Căn cứ đồng bộ: Final Report EXE101 Group 1.
Quy ước đánh dấu trong tài liệu: [MỚI] là yêu cầu hoặc mục thêm mới; [SỬA] là nội dung đã thay đổi; [CẦN XÁC NHẬN] là đề xuất nhóm phải chốt.
0. Tóm tắt thay đổi v1.1 → v1.2 (và v1.0 → v1.1)
• [SỬA] AUTH-02 (v1.2): đăng ký xưởng tạo Garage và OWNER ở trạng thái chưa xác minh; dùng thử 14 ngày chỉ bắt đầu khi xác minh email thành công.
• [SỬA] AUTH-04 (v1.2): hạn mức ghế nhân viên tính theo tài khoản ACTIVE + PENDING (không tính LOCKED và ARCHIVED); vòng đời PENDING → ACTIVE ↔ LOCKED → ARCHIVED; mở khóa phải kiểm tra còn ghế trống.
• [SỬA] AUTH-06 (v1.2): nâng từ Should lên Must; bắt buộc xác minh email trước khi vào app; liên kết hiệu lực 24 giờ dùng một lần, gửi lại cách nhau tối thiểu 60 giây, tự động xóa tài khoản chưa xác minh quá 7 ngày.
• [MỚI] AUTH-07 (Must, v1.2): mời nhân viên chỉ qua email (liên kết 7 ngày, dùng một lần, tự đặt mật khẩu và xác minh email), hỗ trợ gửi lại và hủy lời mời.
• [MỚI] AUTH-08 (Should, v1.2): bàn giao Lead CRM và Work Order đang phụ trách khi khóa hoặc lưu trữ nhân viên.
• [MỚI] AUTH-09 (Should, v1.2): đổi mật khẩu, đặt lại mật khẩu hoặc khóa tài khoản sẽ đăng xuất toàn bộ phiên đang hoạt động (token_version).
• [SỬA] ADM-04 (v1.2): quy định ngoại lệ ở chế độ chỉ xem (cho phép khóa, lưu trữ, hủy lời mời đang chờ, gửi link đặt lại mật khẩu; chặn mời mới, mở khóa, đổi vai trò).
• [MỚI] ADM-09 (Should, v1.2): Admin nền tảng xác minh thủ công email cho chủ xưởng khi cần hỗ trợ demo.
• [SỬA] Mục 3.1, 3.2 và 7 (v1.2): bổ sung Nhóm công việc (work_group: Tư vấn / Kỹ thuật) cho STAFF; thêm EmailVerificationTokens, Invitations, cột email_verified_at, status, work_group, token_version trên Users.
• [MỚI] Nhóm yêu cầu White-label (WL), Xuất ảnh/video (MED), Onboarding và giới thiệu (ONB).
• [SỬA] So sánh trước/sau (split-screen) nâng từ Could lên Must (3D-11).
• [SỬA] Gói thuê bao có giá cụ thể: Starter 499.000, Pro 899.000, Business 1.490.000 VND/tháng; đổi tên Enterprise thành Business; chỉnh hạn mức cho khớp xưởng 6–20 nhân viên.
• [SỬA] Desktop/laptop là thiết bị ưu tiên (62,9% khảo sát); tablet là chế độ phụ.
• [SỬA] Thống nhất số xe: 5 xe ở MVP (khớp báo cáo), xe thứ 6 ở mức Could.
• [SỬA] Cảnh báo quy định chia tầng: MVP bắt buộc nhóm lốp/mâm; các nhóm còn lại là Should.
• [SỬA] Nội thất hạ từ Must xuống Should (báo cáo xếp ở năm 2).
• [MỚI] Yêu cầu phi chức năng cho máy cấu hình thấp, lazy-loading, mức dễ dùng (NFR-11 đến 13).
• [MỚI] Mục 11 truy vết tới Final Report và mục 12 danh sách chỗ báo cáo cần cập nhật để khớp Hướng B.
• Giữ nguyên Hướng B: vẫn xây CRM, Work Order, kho nội bộ và Dashboard trong SRS.
1. Giới thiệu
1.1 Mục tiêu sản phẩm [SỬA]
VIRTUAL TUNE là phần mềm thuê bao dành cho chủ xưởng độ xe quy mô SME (khoảng 6–20 nhân viên), giai đoạn đầu tập trung tại Hà Nội. Giá trị cốt lõi là giúp khách hình dung chính xác bản độ trên xe của mình ngay tại bàn tư vấn, từ đó rút ngắn chu kỳ bán hàng và giảm tranh chấp sau thi công. Xưởng dùng Studio 3D để tư vấn cùng khách, kiểm tra tương thích kỹ thuật và quy định lưu thông Việt Nam, lập báo giá, rồi chuyển thành lệnh thi công và quản lý khách hàng (CRM) trong cùng một nền tảng.
Định vị (Hướng B): nền tảng bán hàng 3D tích hợp quản trị xưởng. Lớp 3D và pháp lý là điểm khác biệt chính; CRM, báo giá, Work Order, kho là lớp vận hành giúp xưởng không phải dùng thêm phần mềm khác.
1.2 Mô hình kinh doanh [SỬA]
• Khách hàng trả tiền: chủ xưởng độ, mua gói thuê bao theo tháng hoặc năm.
• Số tài khoản nhân viên và một số tính năng được cấp theo gói đã mua.
• Dùng thử miễn phí 14 ngày khi đăng ký, không cần duyệt (83,6% khảo sát yêu cầu dùng thử trước khi mua).
• Phân phối trực tiếp qua cổng web của VIRTUAL TUNE, không qua đại lý.
• Khách cuối (người sở hữu xe) không phải người dùng trả tiền và không bắt buộc có tài khoản.
• Mọi giao dịch phụ tùng đều đi qua báo giá của xưởng, không có thanh toán trực tiếp trong cửa hàng.
1.3 Phạm vi [SỬA]
Trong phạm vi: quản trị nền tảng, đăng ký xưởng, gói thuê bao, Studio 3D ngoại thất (và nội thất ở mức Should), so sánh trước/sau, White-label, xuất ảnh/video, Fitment mở rộng, cảnh báo quy định Việt Nam, danh mục và soạn báo giá, Work Order, kho nội bộ, CRM, Dashboard, quên mật khẩu qua email, onboarding.
Ngoài phạm vi (giai đoạn này): thanh toán online, hóa đơn điện tử, bảo hành điện tử, booking/lịch hẹn, đa kho, mua hàng nhà cung cấp (PO), mobile app, tách cơ sở dữ liệu riêng từng xưởng.
[MỚI] Ngoài phạm vi, thuộc lộ trình năm 2–3 của báo cáo: thực tế tăng cường (AR), API công khai đồng bộ CRM bên thứ ba, doanh thu B2B2B (nhà sản xuất trả phí hiển thị), listing tài trợ, dịch vụ dựng model 3D theo yêu cầu có thu phí, mở rộng TP.HCM và Đà Nẵng.
1.4 Thiết bị và môi trường [SỬA]
• Ưu tiên chính: desktop và laptop, trình duyệt hiện đại hỗ trợ WebGL 2, không cần cài đặt.
• Mức phụ: tablet (chế độ trình chiếu). Mobile chỉ yêu cầu hiển thị chấp nhận được.
• Máy tham chiếu: laptop tầm trung và một mức máy văn phòng cấu hình thấp (xem NFR-11).
1.5 Thuật ngữ [SỬA]
• Garage / Xưởng: một khách hàng thuê bao (tổ chức).
• Build / Bản độ: cấu hình xe 3D đã lưu.
• Fitment: kiểm tra tương thích kỹ thuật giữa phụ tùng và xe.
• Compliance: kiểm tra tuân thủ quy định lưu thông Việt Nam (theo tiêu chuẩn Đăng kiểm).
• Work Order (WO): lệnh thi công.
• Lead: khách tiềm năng trong CRM.
• White-label: gắn thương hiệu của xưởng (logo, màu) lên giao diện hệ thống.
• Split-screen: chế độ chia đôi màn hình so sánh xe nguyên bản và bản độ.
• Trial: giai đoạn dùng thử 14 ngày.
2. Quyết định đã chốt và giả định
2.1 Quyết định đã chốt
• D1: chủ xưởng trả tiền, thuê bao theo tháng hoặc năm.
• D2: dữ liệu dùng chung ở giai đoạn này; nâng cấp dữ liệu riêng từng xưởng sau.
• D3: kho chỉ cập nhật tồn kho nội bộ.
• D4: vai trò: thêm Admin nền tảng.
• D5: xưởng tự đăng ký; nhân viên giới hạn theo gói.
• D6: quên mật khẩu qua email.
• D7 [SỬA]: Studio 3D dùng tại bàn tư vấn cùng khách; 5 xe cố định ở MVP, xe thứ 6 ở mức Could; Admin quản lý model 3D phụ tùng.
• D8 [SỬA]: 3D gồm ngoại thất (Must) và nội thất (Should); cảnh báo bản độ không được phép lưu hành tại Việt Nam.
• D9: chỉ gợi ý hạng mục phù hợp khung xe đang độ; mở rộng loại phụ tùng kiểm tra.
• D10: giỏ hàng lưu DB; mọi giao dịch đi qua báo giá.
• D11: CRM thật; không làm booking.
• D12: báo giá/Work Order mở rộng, kho nâng cao, bảo hành điện tử: giữ nguyên hiện trạng.
• D13 [MỚI]: White-label là lợi thế cạnh tranh cốt lõi; mức White-label tăng theo gói.
• D14 [MỚI]: desktop/laptop là thiết bị ưu tiên, tablet là chế độ phụ.
• D15 [MỚI]: giữ Hướng B, tức SRS bao gồm CRM, Work Order, kho và Dashboard; báo cáo được cập nhật định vị cho khớp (mục 12).
2.2 Giả định (cần xác nhận)
• A1: Admin gán gói thủ công, mô phỏng thanh toán bằng nút "Kích hoạt gói". Lý do: demo, không tích hợp cổng thanh toán.
• A2: xưởng đăng ký xong được dùng thử 14 ngày, không cần Admin duyệt. Hết trial mà chưa kích hoạt gói thì chuyển chế độ chỉ xem.
• A3: khách cuối không có tài khoản; chỉ là hồ sơ CRM và xem bản độ qua link chia sẻ.
• A4: chỉ tiếng Việt và VND.
• A5: demo chạy H2; thiết kế tương thích SQL Server.
• A6: lỗi không tương thích vật lý thì chặn; vi phạm quy định lưu thông thì chỉ cảnh báo, vẫn cho lưu và báo giá.
• A7: nội dung quy định pháp lý do Admin nhập và đối chiếu văn bản hiện hành, hệ thống không hard-code.
• A8 [MỚI, CẦN XÁC NHẬN]: hạn mức nhân viên mỗi gói nâng lên (5/15/không giới hạn) để phù hợp xưởng 6–20 người.
• A9 [MỚI]: giai đoạn đầu chỉ triển khai thị trường Hà Nội; không có yêu cầu đa vùng.
3. Vai trò và phân quyền
3.1 Danh sách vai trò
• ADMIN: quản trị nền tảng: xưởng, gói, danh mục xe, phụ tùng, model 3D, quy tắc fitment/compliance.
• GARAGE_OWNER: chủ xưởng: toàn quyền trong xưởng, quản lý nhân viên, cấu hình chiết khấu và thương hiệu.
• LEAD_TECHNICIAN: kỹ thuật viên trưởng: gán thợ, cập nhật WO, xem kho.
• STAFF (Nhóm công việc: Tư vấn / Kỹ thuật): nhân viên: tư vấn 3D, CRM, báo giá (theo quyền), thi công. Nhóm Tư vấn mặc định vào Studio 3D (`/configurator`), nhóm Kỹ thuật vào danh sách Work Order được gán.
• GUEST: người xem link chia sẻ bản độ, không đăng nhập.
3.2 Ma trận phân quyền [SỬA]
• Quản lý xưởng và gói thuê bao: ADMIN toàn quyền; OWNER chỉ xem xưởng của mình; các vai trò còn lại không có quyền.
• Quản lý xe, phụ tùng, model 3D, quy tắc: ADMIN toàn quyền; OWNER, LEAD, STAFF chỉ xem; GUEST không có quyền.
• [SỬA] Quản lý nhân viên: OWNER toàn quyền mời qua email, phân nhóm công việc (Tư vấn / Kỹ thuật), khóa/mở khóa, lưu trữ/xóa và bàn giao công việc; ADMIN chỉ xem (lọc theo xưởng); các vai trò còn lại không có quyền.
• [MỚI] Xác minh email thủ công: ADMIN có quyền xác minh email thủ công cho chủ xưởng khi cần hỗ trợ demo (ADM-09).
• Studio 3D và lưu bản độ: OWNER toàn quyền; LEAD và STAFF tạo, xem, sửa; ADMIN chỉ xem; GUEST chỉ xem qua link chia sẻ.
• [MỚI] Cấu hình thương hiệu xưởng (White-label): OWNER toàn quyền; các vai trò còn lại chỉ xem.
• [MỚI] Xuất ảnh/video: OWNER, LEAD, STAFF được xuất; ADMIN và GUEST không có quyền.
• CRM (khách, xe, lead): OWNER toàn quyền; LEAD và STAFF tạo, xem, sửa; ADMIN và GUEST không có quyền.
• Báo giá: OWNER toàn quyền và là người duyệt; LEAD tạo, xem, sửa; STAFF tạo, xem, sửa trong ngưỡng chiết khấu; ADMIN và GUEST không có quyền.
• Work Order: OWNER toàn quyền; LEAD tạo, xem, sửa; STAFF xem và cập nhật việc được giao.
• Kho: OWNER và LEAD tạo, xem, sửa; STAFF chỉ xem.
• Dashboard: ADMIN xem toàn nền tảng; OWNER xem toàn xưởng; LEAD xem phần vận hành; STAFF không có quyền.
• Cấu hình chiết khấu: OWNER toàn quyền; LEAD và STAFF chỉ xem.
4. Gói thuê bao [SỬA]
Giá theo báo cáo (mục 3.4). Gói năm giảm khoảng 15–20% so với trả tháng. Hạn mức là đề xuất [CẦN XÁC NHẬN] theo A8.
Hạng mục
Starter
Pro
Business
Giá/tháng (VND)
499.000
899.000
1.490.000
Tài khoản nhân viên
5
15
Không giới hạn
Khoang thi công
2
6
Không giới hạn
Bản độ lưu tối đa
50
500
Không giới hạn
CRM
Cơ bản
Đầy đủ
Đầy đủ
White-label
Logo
Logo và màu chủ đạo
Logo, màu, ẩn thương hiệu VIRTUAL TUNE
Xuất ảnh
Có
Có
Có
Xuất video xoay 360°
Không
Có
Có
Chu kỳ
Tháng hoặc năm
Tháng hoặc năm
Tháng hoặc năm
Ghi chú: dùng thử 14 ngày áp dụng cho mọi xưởng mới, với đầy đủ tính năng của gói Pro trong thời gian trial [CẦN XÁC NHẬN]. Trial không phải là một gói riêng.
5. Yêu cầu chức năng
Ưu tiên theo MoSCoW: M (Must), S (Should), C (Could), W (Won't, giai đoạn này).
5.1 Xác thực, đăng ký và tài khoản (AUTH)
• AUTH-01 (Must, đã có): đăng nhập JWT, phân quyền theo vai trò và nhóm công việc, giới hạn số lần đăng nhập sai kèm đếm ngược khóa tạm thời.
• AUTH-02 (Must, đã có) [SỬA]: xưởng tự đăng ký gồm tên xưởng, chủ xưởng, email, SĐT, mật khẩu; tạo xưởng và OWNER ở trạng thái chưa xác minh (chưa auto-login); gói dùng thử 14 ngày (quyền gói Pro) chỉ bắt đầu tại thời điểm xác minh email.
• AUTH-03 (Must, đã có): quên mật khẩu: nhập email, nhận link đặt lại có thời hạn (30 phút), dùng một lần; kiểm tra tính hợp lệ của link trước khi mở form.
• AUTH-04 (Must, đã có) [SỬA]: chủ xưởng quản lý vòng đời nhân viên (`PENDING → ACTIVE ↔ LOCKED → ARCHIVED`), đổi vai trò/nhóm công việc, khóa/mở khóa, lưu trữ/xóa (xóa cứng chỉ khi chưa có dữ liệu liên quan); hạn mức ghế tính theo tài khoản `ACTIVE + PENDING` (không tính `LOCKED` và `ARCHIVED`); mở khóa phải kiểm tra còn ghế trống.
• AUTH-05 (Must, đã có): quản lý hồ sơ cá nhân, đổi mật khẩu (yêu cầu mật khẩu cũ).
• AUTH-06 (Must, đã có) [SỬA]: nâng từ Should lên Must; bắt buộc xác minh email trước khi vào ứng dụng; token SHA-256 hiệu lực 24 giờ, dùng một lần, gửi lại cách nhau tối thiểu 60 giây, cho phép đổi email trước khi xác minh, tự động xóa tài khoản chưa xác minh quá 7 ngày.
• AUTH-07 (Must, đã có) [MỚI]: mời nhân viên chỉ qua email (`/accept-invite?token=...`, token SHA-256 hiệu lực 7 ngày, dùng một lần), nhân viên tự đặt mật khẩu và đồng thời xác minh email; hỗ trợ gửi lại (vô hiệu link cũ) và hủy lời mời.
• AUTH-08 (Should, đã có) [MỚI]: trước khi khóa hoặc lưu trữ nhân viên, hiển thị số lượng Lead CRM và Work Order đang phụ trách để chủ xưởng chọn người nhận bàn giao và xác nhận.
• AUTH-09 (Should, đã có) [MỚI]: đổi mật khẩu, đặt lại mật khẩu hoặc khóa tài khoản sẽ thu hồi ngay mọi phiên đăng nhập đang hoạt động (`token_version`), đồng thời hỗ trợ nút đăng xuất khỏi tất cả thiết bị.
Acceptance criteria:
• AUTH-02/06: đăng ký hợp lệ tạo xưởng và OWNER chưa xác minh rồi chuyển sang `/verify-email` (chưa tạo Trial); liên kết xác minh hiệu lực 24 giờ và dùng một lần; gửi lại không sớm hơn 60 giây; mở link hợp lệ kích hoạt Trial 14 ngày và vào `/dashboard`; tài khoản chưa xác minh quá 7 ngày bị xóa tự động.
• AUTH-03/09: link đặt lại mật khẩu hết hạn sau 30 phút (cấu hình được), dùng một lần và không tiết lộ email có tồn tại hay không; đặt lại hoặc đổi mật khẩu đăng xuất mọi phiên cũ ngay lập tức.
• AUTH-04/07/08: mở liên kết mời nhân viên đồng thời xác minh email; hạn mức ghế đếm `ACTIVE + PENDING`; khi đạt hạn mức, nút mời và mở khóa bị vô hiệu và backend từ chối với mã lỗi rõ ràng (`SEAT_LIMIT_REACHED`); khóa/lưu trữ có Lead/WO đang mở bắt buộc chọn người nhận bàn giao.
5.2 Quản trị nền tảng và thuê bao (ADM)
• ADM-01 (Must): danh sách xưởng: trạng thái, gói, ngày hết hạn, số nhân viên.
• ADM-02 (Must): định nghĩa gói thuê bao, hạn mức và các tính năng theo gói (White-label, xuất video).
• ADM-03 (Must): gán, kích hoạt, gia hạn gói cho xưởng (mô phỏng thanh toán).
• ADM-04 (Must) [SỬA]: khóa hoặc mở xưởng; xưởng hết hạn/bị khóa chuyển chế độ chỉ xem nhưng vẫn cho phép khóa nhân viên, lưu trữ nhân viên, hủy lời mời đang chờ và gửi link đặt lại mật khẩu; chặn mời nhân viên mới, mở khóa nhân viên và đổi vai trò.
• ADM-09 (Should, đã có) [MỚI]: Admin nền tảng có thao tác xác minh thủ công email cho chủ xưởng để hỗ trợ khi gửi email gặp sự cố trong lúc demo.
• ADM-05 (Must) [SỬA]: quản lý danh mục xe (5 xe cố định ở MVP, xe thứ 6 là Could) và thông số kỹ thuật.
• ADM-06 (Must): quản lý phụ tùng toàn cục: thông tin, thông số, xe tương thích, model 3D.
• ADM-07 (Should) [SỬA]: dashboard nền tảng: số xưởng, doanh thu thuê bao, xưởng sắp hết hạn, tỷ lệ chuyển từ dùng thử sang trả phí.
• ADM-08 (Should): nhật ký thay đổi (audit log) cho dữ liệu danh mục và quy tắc.
Acceptance criteria:
• ADM-04: xưởng hết hạn vẫn đăng nhập và xem được dữ liệu nhưng không tạo mới báo giá, WO, bản độ; hiển thị banner yêu cầu gia hạn.
• ADM-06: không thể xuất bản phụ tùng nếu thiếu trường bắt buộc (loại, thông số, xe tương thích).
5.3 Studio 3D tại bàn tư vấn (3D) [SỬA]
• 3D-01 (Must, đã có): hiển thị xe, đổi màu sơn, mâm, kính.
• 3D-02 (Must, đã có): camera xoay tự do và các góc xem nhanh.
• 3D-03 (Must, đã có): lưu, đổi tên, fork, xóa bản độ; mã chia sẻ và link xem công khai.
• 3D-04 (Must, mới 1 xe và 2 loại): thay phụ tùng 3D vật lý ngoại thất (mâm, cánh gió, bodykit, pô, phuộc/hạ gầm) cho cả 5 xe MVP.
• 3D-05 (Should, mới đổi màu da) [SỬA]: tùy biến nội thất: ghế, vô lăng, màu da, ốp nội thất; góc nhìn cabin. Hạ từ Must theo lộ trình báo cáo.
• 3D-06 (Must, chưa có): chỉ liệt kê phụ tùng tương thích với xe đang chọn (lọc theo fitment).
• 3D-07 (Must, chưa có): panel cảnh báo thời gian thực về tuân thủ quy định Việt Nam (xem 5.5).
• 3D-08 (Could, chưa có) [SỬA]: chế độ trình chiếu cho tablet/màn hình showroom: UI lớn, thao tác chạm, ẩn giá. Hạ từ Should theo D14.
• 3D-09 (Must, chưa có): gắn bản độ với hồ sơ khách và xe trong CRM.
• 3D-10 (Must, một phần): tổng chi phí tạm tính của bản độ, nút "Tạo báo giá".
• 3D-11 (Must, chưa có) [SỬA]: chế độ so sánh trước/sau dạng split-screen: hai khung cạnh nhau (xe nguyên bản và bản độ), camera đồng bộ, có thanh kéo. Nâng từ Could lên Must (85,2% khảo sát yêu cầu).
• 3D-12 (Could, chưa có): âm thanh pô, animation mở cửa.
• 3D-13 (Could, chưa có) [MỚI]: xe thứ 6 trong danh mục.
Acceptance criteria:
• 3D-04/05: khi chọn phụ tùng, model thay đổi trong dưới 2 giây trên thiết bị tham chiếu; khi bỏ chọn, trở về nguyên bản.
• 3D-06: phụ tùng không tương thích không xuất hiện trong danh sách chọn của xe đó.
• 3D-03: link chia sẻ mở được khi không đăng nhập, chỉ xem, không lộ giá nhập hay thông tin khách.
• 3D-11: bật/tắt split-screen không cần tải lại trang; hai khung giữ cùng góc camera khi người dùng xoay, và bản nguyên bản luôn đúng với xe đang chọn.
5.4 Fitment Engine mở rộng (FIT)
• FIT-01 (Must, đã có): mâm: PCD, hốc bánh, ET, center bore, cùm phanh (4 cổng).
• FIT-02 (Must, chưa có): lốp: kích thước, chỉ số tải, độ lệch đường kính ngoài so với nguyên bản.
• FIT-03 (Must, chưa có): phuộc/lò xo: khoảng hạ gầm cho phép, khoảng sáng gầm tối thiểu.
• FIT-04 (Should, một phần): phanh: kích thước cùm và đĩa so với mâm.
• FIT-05 (Must, chưa có): bodykit, cánh gió: chỉ áp dụng cho dòng xe thiết kế riêng.
• FIT-06 (Should, chưa có): pô: mức ồn (dB), tiêu chuẩn khí thải.
• FIT-07 (Should, chưa có): nội thất: tương thích theo mẫu xe.
• FIT-08 (Should, chưa có): kiểm tra tương tác giữa các phụ tùng trong cùng bản độ (ví dụ mâm mới với phanh mới).
• FIT-09 (Must, đã có): kết quả PASS / WARNING / FAIL kèm lý do và gợi ý khắc phục (spacer, đổi ET...).
Quy tắc xử lý:
• FAIL (không tương thích vật lý): không cho thêm vào bản độ và báo giá.
• WARNING: cho thêm, bắt buộc hiển thị lý do trên báo giá.
• Dữ liệu do Admin nhập cho các xe trong danh mục, mỗi giá trị có nguồn dữ liệu và người cập nhật cuối.
5.5 Cảnh báo tuân thủ quy định Việt Nam (COM) [SỬA]
• COM-01 (Must): bảng quy tắc cấu hình được: hạng mục, điều kiện, mức độ (Thông tin / Cảnh báo / Nghiêm trọng), thông điệp, căn cứ pháp lý, ngày hiệu lực.
• COM-02 (Must): đánh giá tự động mọi bản độ khi thay đổi; hiển thị danh sách vi phạm.
• COM-03 (Must): huy hiệu tổng thể: "Có thể lưu hành" / "Cần lưu ý" / "Không đủ điều kiện lưu hành".
• COM-04 (Must): báo giá và link chia sẻ in kèm các cảnh báo; chủ xưởng hoặc khách xác nhận đã đọc.
• COM-05 (Should): đánh dấu bản độ là "Dùng trình diễn / đường đua" để giữ cảnh báo nhưng không chặn.
• COM-06 (Should): Admin quản lý phiên bản bộ quy tắc, xem lịch sử.
• COM-07 (Should) [MỚI]: lưu ngày rà soát gần nhất và người rà soát (tư vấn đăng kiểm) cho từng bộ quy tắc; nhắc Admin rà soát định kỳ mỗi quý.
Phân tầng quy tắc [MỚI]: hạng mục bắt buộc (Must) ở MVP là kích thước lốp/vành, mâm lồi ra ngoài thân xe, hạ/nâng gầm và khoảng sáng gầm. Các nhóm còn lại là Should và triển khai khi có dữ liệu pháp lý đã đối chiếu: độ ồn và khí thải pô; thay đổi kết cấu, kích thước thân xe; cánh gió/bodykit nhô ra; kính và độ tối; đèn chiếu sáng và màu đèn; thay đổi màu sơn so với giấy đăng ký. Ngưỡng cụ thể do Admin nhập sau khi đối chiếu văn bản hiện hành.
Acceptance criteria:
• COM-02: thay đổi một hạng mục cập nhật kết quả trong dưới 1 giây, mỗi cảnh báo có lý do và căn cứ.
• COM-03: chỉ cần một quy tắc mức Nghiêm trọng thì huy hiệu chuyển "Không đủ điều kiện lưu hành".
• Hệ thống hiển thị câu "Kết quả chỉ mang tính tham khảo, không thay thế kiểm định chính thức".
5.6 White-label thương hiệu xưởng (WL) [MỚI]
• WL-01 (Must): chủ xưởng tải logo và nhập tên hiển thị của xưởng; logo hiển thị trên Studio 3D, báo giá, link chia sẻ và ảnh/video xuất ra.
• WL-02 (Should): chọn màu chủ đạo, áp dụng cho giao diện khách nhìn thấy (link chia sẻ, báo giá). Từ gói Pro.
• WL-03 (Could): ẩn thương hiệu VIRTUAL TUNE trên link chia sẻ và báo giá. Chỉ gói Business.
• WL-04 (Should): bảng giá và ma trận chiết khấu của xưởng được áp dụng khi lập báo giá (liên kết CAT-04, CAT-05).
Acceptance criteria:
• WL-01: link chia sẻ và báo giá của xưởng A chỉ hiển thị thương hiệu xưởng A, không bao giờ hiển thị thương hiệu xưởng khác.
• WL-01: tệp logo giới hạn định dạng PNG/JPG/SVG và dung lượng tối đa (cấu hình được); logo sai định dạng bị từ chối kèm thông báo rõ ràng.
• WL-02/03: tính năng bị khóa theo gói hiển thị gợi ý nâng cấp thay vì lỗi.
5.7 Xuất ảnh và video (MED) [MỚI]
• MED-01 (Must): xuất ảnh bản độ độ phân giải cao (PNG/JPG) từ góc camera hiện tại, kèm logo xưởng.
• MED-02 (Should): xuất video xoay 360° ngắn để xưởng đăng TikTok/Facebook. Từ gói Pro.
• MED-03 (Should): ảnh/video có thể kèm nhãn "Chỉ mang tính minh họa" khi bản độ có cảnh báo quy định.
Acceptance criteria:
• MED-01/02: tệp xuất ra không chứa giá nhập, thông tin khách hay dữ liệu nội bộ.
• MED-01: ảnh xuất hoàn tất trong dưới 5 giây trên thiết bị tham chiếu.
5.8 Danh mục phụ tùng và soạn báo giá (CAT)
• CAT-01 (Must, một phần): tra cứu, lọc, tìm kiếm phụ tùng theo loại, thương hiệu, xe tương thích.
• CAT-02 (Must, chưa có): giỏ soạn báo giá lưu DB, đồng bộ nhiều thiết bị theo tài khoản.
• CAT-03 (Should, chưa có): đổi tên giao diện "Cửa hàng/Giỏ hàng" thành "Danh mục/Soạn báo giá".
• CAT-04 (Must, chưa có): xưởng tự đặt giá bán cho từng phụ tùng và tiền công mặc định (bảng giá riêng của xưởng).
• CAT-05 (Must, chưa có): hạng khách (Thường, VIP, Đối tác) với % chiết khấu mặc định (ma trận chiết khấu).
• CAT-06 (Should, chưa có): nhân viên giảm thêm trong ngưỡng chủ xưởng đặt; vượt ngưỡng cần chủ xưởng duyệt.
5.9 Báo giá và Work Order (QWO)
• QWO-01 (Must, đã có): tạo báo giá từ bản độ hoặc giỏ; DRAFT → SENT → APPROVED/REJECTED.
• QWO-02 (Must): báo giá ghi chiết khấu từng dòng và tổng.
• QWO-03 (Must) [SỬA]: báo giá gắn khách CRM, hiển thị cảnh báo fitment/compliance và thương hiệu xưởng theo WL-01.
• QWO-04 (Must, đã có): báo giá APPROVED sinh Work Order, gán khoang và thợ, cập nhật % tiến độ.
• QWO-05 (Should): khi báo giá APPROVED, lead tự chuyển sang "Chốt".
• QWO-06 (Won't): xuất PDF từ backend, thanh toán online, hóa đơn điện tử.
• QWO-07 (Should) [MỚI]: báo giá hiển thị ảnh chụp bản độ (từ MED-01) để khách xem lại hình dung sau buổi tư vấn.
5.10 Kho nội bộ (INV)
• INV-01 (Must, đã có): xem tồn kho theo SKU, thương hiệu, cảnh báo tồn thấp.
• INV-02 (Must, đã có): nhập thêm hàng cập nhật tồn kho tức thời.
• INV-03 (Must): tồn kho tách theo xưởng (garage_id).
• INV-04 (Should): ghi lịch sử biến động tồn (ai, khi nào, số lượng).
• INV-05 (Won't): PO nhà cung cấp, đa kho, serial/lô.
5.11 CRM (CRM)
• CRM-01 (Must): hồ sơ khách: tên, SĐT, email, địa chỉ, hạng khách, nguồn khách (gồm các nguồn như TikTok, Facebook, giới thiệu từ xưởng khác).
• CRM-02 (Must): hồ sơ xe của khách: mẫu xe (trong danh mục xe), biển số, năm, số khung, màu.
• CRM-03 (Must): lead pipeline: Mới → Đang tư vấn → Đã báo giá → Chốt / Mất (kèm lý do mất).
• CRM-04 (Must): ghi chú tư vấn có thời gian và người ghi.
• CRM-05 (Must): lịch sử bản độ, báo giá, work order theo khách.
• CRM-06 (Should): việc cần theo dõi: nhắc gọi lại, báo giá chờ duyệt lâu (thay cho "Upcoming Consultations").
• CRM-07 (Must): tìm kiếm, lọc theo trạng thái, người phụ trách.
• CRM-08 (Should): phân công lead cho nhân viên.
• CRM-09 (Could): nhập khách từ file CSV.
• CRM-10 (Could) [MỚI]: xuất báo giá và dữ liệu khách ở dạng chuẩn (CSV/JSON) để xưởng chuyển sang hệ thống CRM của họ. Đây là cầu nối với API đồng bộ CRM ở lộ trình năm 2 của báo cáo.
Acceptance criteria:
• Dữ liệu CRM của xưởng A không bao giờ hiển thị cho xưởng B (kiểm thử bắt buộc).
• CRM-03: chuyển trạng thái "Mất" bắt buộc chọn lý do.
• Xóa khách có báo giá/WO liên quan chỉ cho phép lưu trữ (soft delete).
5.12 Dashboard (DSH)
• DSH-01 (Must): doanh thu tháng (từ báo giá APPROVED).
• DSH-02 (Must): số báo giá theo trạng thái.
• DSH-03 (Must): tỷ lệ chốt báo giá.
• DSH-04 (Must): công suất khoang thi công, tiến độ WO.
• DSH-05 (Must): cảnh báo tồn kho thấp.
• DSH-06 (Must): số khách/lead mới trong tháng.
• DSH-07 (Must): thay dữ liệu mock bằng API thật /api/garage/metrics.
• DSH-08 (Should): loại bỏ module lịch hẹn demo; thay bằng "Việc cần theo dõi".
• DSH-09 (Should) [MỚI]: so sánh tỷ lệ chốt của báo giá có gắn bản độ 3D với báo giá không gắn. Chỉ số này giúp xưởng thấy lợi ích đo được của Studio 3D, đúng thông điệp "tăng tỷ lệ chuyển đổi" của báo cáo.
5.13 Onboarding và tăng trưởng (ONB) [MỚI]
• ONB-01 (Should): checklist onboarding trong tuần đầu: tải logo, nhập bảng giá, tạo nhân viên, tạo bản độ đầu tiên, tạo báo giá đầu tiên; hiển thị % hoàn thành.
• ONB-02 (Should): banner đếm ngược ngày dùng thử còn lại và nút nâng cấp gói.
• ONB-03 (Could): chương trình giới thiệu: xưởng cũ có mã giới thiệu; xưởng mới đăng ký bằng mã giúp cả hai được giảm giá thuê bao hoặc hoa hồng (mức do Admin cấu hình).
• ONB-04 (Could): dữ liệu mẫu (khách, bản độ, báo giá) tự tạo khi đăng ký để xưởng dùng thử ngay mà không phải nhập từ đầu.
Acceptance criteria:
• ONB-01: checklist chỉ hiển thị cho OWNER và tự ẩn khi hoàn thành hoặc khi người dùng đóng.
• ONB-03: mã giới thiệu mỗi xưởng là duy nhất; một xưởng không thể tự giới thiệu chính mình.
5.14 Khác
• GP-01 (Should): hồ sơ xưởng chỉnh sửa được (logo, địa chỉ, dịch vụ) thay vì dữ liệu tĩnh. Dùng chung dữ liệu với WL-01.
• KH-01 (Could): Knowledge Hub giữ dữ liệu tĩnh; Admin cập nhật bài viết.
• WAR-01 (Won't / Should): bảo hành điện tử và Sales Workspace mockup giữ nguyên hiện trạng, ẩn khỏi menu hoặc gắn nhãn "Demo"; Sales Workspace được thay bằng CRM.
6. Yêu cầu phi chức năng
• NFR-01 (Hiệu năng) [SỬA]: tải trang Studio 3D dưới 5 giây trên mạng thường; giữ trên 30 FPS trên laptop tầm trung.
• NFR-02 (Hiệu năng): model .GLB tối ưu (nén Draco/Meshopt), mỗi xe dưới khoảng 15 MB.
• NFR-03 (Bảo mật): mật khẩu băm (BCrypt), JWT có hạn, giới hạn số lần đăng nhập sai, link đặt lại dùng một lần.
• NFR-04 (Bảo mật): cô lập dữ liệu theo xưởng ở tầng service/repository; cột garage_id bắt buộc.
• NFR-05 (Tin cậy): seed dữ liệu demo tự động khi chạy H2; script SQL Server đồng bộ.
• NFR-06 (Khả dụng) [SỬA]: chỉ áp dụng cho chế độ trình chiếu tablet (3D-08): nút chạm tối thiểu 44px, không phụ thuộc hover. Giao diện desktop tối ưu cho chuột và bàn phím.
• NFR-07 (Ngôn ngữ): tiếng Việt, VND, múi giờ Việt Nam.
• NFR-08 (Kiểm toán): audit log cho thay đổi danh mục, quy tắc, gói, trạng thái báo giá.
• NFR-09 (Khả năng mở rộng): thiết kế sẵn để tách schema/DB riêng từng xưởng ở giai đoạn sau.
• NFR-10 (Tương thích): Chrome, Edge, Safari bản mới; Safari trên iPad.
• NFR-11 (Hiệu năng, máy yếu) [MỚI]: Studio 3D chạy được trên máy văn phòng cấu hình thấp. Nhóm chốt cấu hình chuẩn kiểm thử (đề xuất: 8 GB RAM, đồ họa tích hợp) và tự động chuyển sang chế độ chất lượng thấp khi FPS giảm dưới ngưỡng. Đây là rủi ro lớn nhất báo cáo nêu ra.
• NFR-12 (Hiệu năng, tải tài nguyên) [MỚI]: lazy-loading model phụ tùng, chỉ tải khi chọn; giới hạn số polygon mỗi model theo chuẩn retopology; hiển thị tiến trình tải; dùng cache để tải lại không bị giật.
• NFR-13 (Dễ dùng) [MỚI]: 87% khảo sát coi dễ dùng là yếu tố quyết định. Acceptance: nhân viên mới hoàn thành một buổi tư vấn cơ bản (chọn xe, đổi mâm, bật split-screen, tạo báo giá) không cần hướng dẫn, kiểm thử với một nhóm nhỏ người dùng thật và ghi lại tỷ lệ hoàn thành.
7. Thay đổi mô hình dữ liệu
• Garage (mới) [SỬA]: id, tên, địa chỉ, trạng thái, subscription_id, logo, màu chủ đạo, tên hiển thị, mã giới thiệu.
• Plan (mới) [SỬA]: tên, hạn mức nhân viên/khoang/bản độ, giá tháng/năm, cờ tính năng (màu chủ đạo, ẩn thương hiệu, xuất video).
• Subscription (mới): garage, plan, chu kỳ, ngày bắt đầu/hết hạn, trạng thái (TRIAL, ACTIVE, EXPIRED, LOCKED).
• User [SỬA]: thêm `garage_id`, `work_group` (`SALES` / `TECHNICIAN`), `email_verified_at`, `status` (`PENDING` / `ACTIVE` / `LOCKED` / `ARCHIVED`), `token_version`, `failed_login_attempts`, `locked_until`; vai trò `ADMIN`, `GARAGE_OWNER`, `LEAD_TECHNICIAN`, `STAFF`, `GUEST`.
• EmailVerificationToken (mới) [MỚI]: `user`, `token_hash` (SHA-256), `expires_at` (24 giờ), `used`, `used_at`.
• Invitation (mới) [MỚI]: `garage`, `user`, `invited_by`, `email`, `full_name`, `role_code`, `work_group`, `token_hash` (SHA-256), `status` (`PENDING`/`ACCEPTED`/`CANCELLED`/`EXPIRED`), `expires_at` (7 ngày).
• PasswordResetToken (mới): `user`, `token_hash` (SHA-256), `expires_at` (30 phút), `used`, `used_at`.
• Customer, CustomerVehicle, Lead, ConsultationNote (mới): CRM, đều có garage_id.
• Car, Part (toàn cục): thêm thông số fitment mở rộng, nguồn dữ liệu, người cập nhật, model 3D, loại phụ tùng, xe tương thích.
• FitmentRule, ComplianceRule (mới) [SỬA]: quy tắc cấu hình được, có phiên bản, căn cứ, tầng triển khai (MVP/mở rộng), ngày rà soát và người rà soát.
• CarBuild: thêm garage_id, customer_id, vehicle_id, kết quả compliance, cờ trình diễn.
• Quotation, WorkOrder, Inventory: thêm garage_id; Quotation thêm customer_id, giá bán theo xưởng, ảnh bản độ.
• PartPrice (mới): garage, part, giá bán, giá nhập (tùy chọn).
• CartItem (mới): user, part, số lượng.
• DiscountTier (mới): garage, hạng khách, % mặc định, ngưỡng nhân viên.
• MediaExport (mới) [MỚI]: garage, build, người xuất, loại (ảnh/video), thời điểm; phục vụ giới hạn theo gói và thống kê.
• Referral (mới) [MỚI]: garage giới thiệu, garage được giới thiệu, trạng thái, ưu đãi.
8. Đối chiếu hiện trạng và việc cần làm
• Auth [SỬA]: đã hoàn thành đầy đủ Flow 1 (đăng ký xưởng, xác minh email 24h, tự động dọn tài khoản >7 ngày, đăng nhập `/login` + khóa tạm 5 lần sai, quên/đặt lại mật khẩu 30 phút, thu hồi phiên `token_version`, mời nhân viên qua email 7 ngày, hạn mức ghế `ACTIVE + PENDING`, bàn giao Lead/WO, ngoại lệ chế độ chỉ xem 4B, xác minh thủ công `ADM-09`). Ưu tiên: đã xong.
• Thuê bao/Admin: chưa có. Còn thiếu: Garage, Plan, Subscription, màn hình Admin. Ưu tiên: cao.
• Studio 3D [SỬA]: cơ bản. Còn thiếu: phụ tùng 3D cho 5 xe, split-screen, lọc theo fitment, gắn CRM, nội thất (Should). Ưu tiên: cao.
• White-label và xuất ảnh/video [MỚI]: chưa có. Còn thiếu: toàn bộ. Ưu tiên: cao (là lợi thế cạnh tranh trong báo cáo).
• Fitment: mâm xong. Còn thiếu: lốp, phuộc, phanh, bodykit, pô, nội thất. Ưu tiên: cao.
• Compliance VN: chưa có. Còn thiếu: bảng quy tắc, engine, UI cảnh báo. Ưu tiên: cao cho nhóm lốp/mâm/gầm; trung bình cho các nhóm còn lại.
• Danh mục/Giỏ: cơ bản. Còn thiếu: giỏ lưu DB, giá bán theo xưởng, chiết khấu theo hạng. Ưu tiên: trung bình.
• Báo giá/WO: xong. Còn thiếu: gắn CRM, hiển thị cảnh báo, thương hiệu xưởng. Ưu tiên: trung bình.
• Kho: xong. Còn thiếu: tách theo xưởng, lịch sử tồn. Ưu tiên: trung bình.
• CRM: mockup. Còn thiếu: xây mới toàn bộ. Ưu tiên: cao.
• Dashboard: bán hoàn thiện. Còn thiếu: API thật, bỏ lịch hẹn demo, chỉ số hiệu quả 3D. Ưu tiên: trung bình.
• Onboarding [MỚI]: chưa có. Ưu tiên: trung bình.
• Cô lập dữ liệu: chưa có. Còn thiếu: thêm garage_id và lọc ở mọi truy vấn. Ưu tiên: cao (làm trước).
9. Lộ trình đề xuất [SỬA]
• Giai đoạn 1. Nền tảng: garage_id, Garage/Plan/Subscription, đăng ký xưởng, quên mật khẩu, Admin cơ bản. Kết quả: đa xưởng chạy được trên dữ liệu chung.
• Giai đoạn 2. Dữ liệu kỹ thuật: mở rộng thông số xe/phụ tùng cho 5 xe, FitmentRule, ComplianceRule nhóm lốp/mâm/gầm, màn hình Admin. Kết quả: có dữ liệu chuẩn cho 5 xe.
• Giai đoạn 3. Studio 3D: phụ tùng 3D ngoại thất cho 5 xe, split-screen, lọc fitment, cảnh báo thời gian thực, White-label cơ bản, xuất ảnh. Kết quả: lõi giá trị sản phẩm và điểm khác biệt của báo cáo.
• Giai đoạn 4. CRM và báo giá: CRM, gắn bản độ-khách-báo giá, giá bán/chiết khấu, giỏ lưu DB. Kết quả: luồng bán hàng liền mạch.
• Giai đoạn 5. Hoàn thiện: Dashboard thật, kho theo xưởng, onboarding, tối ưu máy yếu, kiểm thử cô lập dữ liệu. Kết quả: sẵn sàng demo.
• Giai đoạn 6 (nếu còn thời gian hoặc sau MVP): nội thất, xe thứ 6, xuất video, chế độ trình chiếu tablet, chương trình giới thiệu.
Luồng demo đề xuất: Admin cấu hình xe/phụ tùng/quy tắc → Chủ xưởng đăng ký, tải logo, mời nhân viên → Nhân viên tạo hồ sơ khách và xe trong CRM → Tư vấn 3D cùng khách, bật split-screen trước/sau → Hệ thống cảnh báo fitment và quy định Việt Nam → Xuất ảnh bản độ → Tạo báo giá có thương hiệu xưởng và chiết khấu → Duyệt, sinh Work Order → Dashboard cập nhật.
10. Câu hỏi còn mở [SỬA]
1.  Xác nhận các giả định A1 đến A9 (mục 2.2).
2.  Xác nhận hạn mức ba gói (5/15/không giới hạn nhân viên) và các tính năng khóa theo gói (mục 4).
3.  Trial 14 ngày có mở đủ tính năng gói Pro không?
4.  Chốt danh sách 5 xe MVP (báo cáo gọi là "top 5 xe được độ nhiều nhất") và xe thứ 6 nếu làm.
5.  Deadline đồ án và số thành viên để chốt phạm vi giai đoạn, vì Hướng B có khối lượng lớn hơn.
6.  Ai nhập dữ liệu thông số kỹ thuật và quy định pháp lý ban đầu; có cần tra cứu văn bản hiện hành để lập bảng quy tắc COM-01?
7.  Nguồn model 3D phụ tùng cho 5 xe (tự tạo, mua, hợp tác nhà sản xuất cung cấp CAD, hay thư viện miễn phí có giấy phép phù hợp)?
8.  Khách tại showroom có cần nhận bản độ qua email/link không (hiện giả định có link công khai)?
9.  Cấu hình máy chuẩn để kiểm thử NFR-11.
11. Truy vết với Final Report EXE101
Mục báo cáo
Nội dung
Yêu cầu SRS tương ứng
1.3 Khách hàng mục tiêu
SME 6–20 nhân viên, Hà Nội trước
1.1, A9, A8, gói thuê bao (mục 4)
2.2 Khảo sát
Desktop ưu tiên, dễ dùng, split-screen, dùng thử
D14, 1.4, NFR-13, 3D-11, A2
2.3 Pain relievers
Split-screen, lọc linh kiện, legal-check
3D-11, FIT, 3D-06, COM
2.3 Gain creators
White-label, xuất ảnh/video
WL-01 đến 04, MED-01 đến 03
3.1 Business Model Canvas
Thuê bao, dùng thử 14 ngày, onboarding 1-1
Mục 4, AUTH-02, ONB-01 đến 04
3.4 Mô hình tài chính
499.000 / 899.000 / 1.490.000 VND
Mục 4, ADM-02, ADM-07
4.1 Chiến lược sản phẩm
MVP gọn, 5 xe, ngoại thất, cảnh báo lốp/mâm
D7, 3D-04, COM tầng MVP
4.4 Quảng bá
Video demo, giới thiệu xưởng
MED-02, ONB-03
5.1 Rủi ro
Máy yếu, nguồn model 3D, luật thay đổi
NFR-11, NFR-12, câu hỏi 7, COM-06, COM-07
5.2 Lộ trình 3 năm
Nội thất, API CRM, AR, B2B2B vào năm 2–3
3D-05, CRM-10, mục 1.3 (ngoài phạm vi)
12. Việc cần cập nhật trong Final Report để khớp Hướng B [MỚI]
Hướng B giữ CRM, Work Order, kho và Dashboard trong SRS, nên các chỗ sau của báo cáo cần chỉnh để hai tài liệu không mâu thuẫn:
• Executive Summary và 1.1: đổi định vị từ "công cụ hỗ trợ bán hàng" thành "nền tảng bán hàng 3D tích hợp quản trị xưởng".
• 1.1 và 2.1: bỏ nhận định thị trường "hoàn toàn thiếu" công cụ số; thay bằng việc phần mềm hiện có chỉ lo kho/kế toán và không có lớp 3D, nên VIRTUAL TUNE gộp cả hai.
• 3.3 và 5.2: sửa dòng "API đồng bộ báo giá sang CRM cũ" thành "VIRTUAL TUNE có CRM riêng; năm 2 bổ sung API đồng bộ cho chuỗi lớn đã có CRM".
• 4.1: bổ sung CRM cơ bản, báo giá và Work Order vào danh sách tính năng MVP, hoặc nêu rõ phần nào ở giai đoạn sau MVP.
• 4.1: ghi rõ cảnh báo quy định ở MVP chỉ gồm nhóm lốp/mâm/gầm.
• 3.4: thêm hạn mức từng gói (mục 4 SRS) và đổi tên gói thống nhất là Starter, Pro, Business.
• 4.2: sửa chữ "freemium" thành "dùng thử miễn phí 14 ngày".
• Record of Changes: sửa thứ tự ngày (hiện có ngày 21/09 và 22/09 xen giữa các dòng 09/11).
