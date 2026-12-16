VIRTUAL TUNE - Tài liệu Đặc tả Yêu cầu (SRS) v1.0
Nền tảng SaaS B2B mô phỏng 3D và quản trị xưởng độ xe. Đồ án EXE101. Ngày lập: 13/10/2026.
1. Giới thiệu
   1.1 Mục tiêu sản phẩm
   VIRTUAL TUNE là phần mềm thuê bao dành cho chủ xưởng độ xe. Xưởng dùng Studio 3D để tư vấn trực tiếp cùng khách tại showroom, kiểm tra tương thích kỹ thuật và quy định lưu thông Việt Nam, lập báo giá, rồi chuyển thành lệnh thi công và quản lý khách hàng (CRM).
   1.2 Mô hình kinh doanh
   • Khách hàng trả tiền: chủ xưởng độ, mua gói thuê bao theo tháng hoặc năm.
   • Số tài khoản nhân viên được cấp theo gói đã mua.
   • Khách cuối (người sở hữu xe) không phải người dùng trả tiền và không bắt buộc có tài khoản.
   • Mọi giao dịch phụ tùng đều đi qua báo giá của xưởng, không có thanh toán trực tiếp trong cửa hàng.
   1.3 Phạm vi
   Trong phạm vi: Quản trị nền tảng, đăng ký xưởng, gói thuê bao, Studio 3D (ngoại thất và nội thất), Fitment mở rộng, cảnh báo quy định Việt Nam, danh mục và soạn báo giá, Work Order, kho nội bộ, CRM, Dashboard, quên mật khẩu qua email.
   Ngoài phạm vi (giai đoạn này): Thanh toán online, hóa đơn điện tử, bảo hành điện tử, booking/lịch hẹn, đa kho, mua hàng nhà cung cấp (PO), mobile app, tách cơ sở dữ liệu riêng từng xưởng.
   1.4 Thiết bị và môi trường
   Desktop và tablet (trình duyệt hiện đại, hỗ trợ WebGL 2). Mobile chỉ yêu cầu hiển thị chấp nhận được, không tối ưu.
   1.5 Thuật ngữ
   • Garage / Xưởng: một khách hàng thuê bao (tổ chức).
   • Build / Bản độ: cấu hình xe 3D đã lưu.
   • Fitment: kiểm tra tương thích kỹ thuật giữa phụ tùng và xe.
   • Compliance: kiểm tra tuân thủ quy định lưu thông Việt Nam.
   • Work Order (WO): lệnh thi công.
   • Lead: khách tiềm năng trong CRM.
2. Quyết định đã chốt và giả định
   2.1 Quyết định đã chốt
   • D1: chủ xưởng trả tiền, thuê bao theo tháng hoặc năm.
   • D2: dữ liệu dùng chung ở giai đoạn này; nâng cấp dữ liệu riêng từng xưởng sau.
   • D3: kho chỉ cập nhật tồn kho nội bộ.
   • D4: vai trò: thêm Admin nền tảng.
   • D5: xưởng tự đăng ký; nhân viên giới hạn theo gói.
   • D6: quên mật khẩu qua email.
   • D7: Studio 3D dùng tại showroom cùng khách; 6 xe cố định; Admin quản lý model 3D phụ tùng.
   • D8: 3D gồm ngoại thất và nội thất; cảnh báo bản độ không được phép lưu hành tại Việt Nam.
   • D9: chỉ gợi ý hạng mục phù hợp khung xe đang độ; mở rộng loại phụ tùng kiểm tra.
   • D10: giỏ hàng lưu DB; mọi giao dịch đi qua báo giá.
   • D11: CRM thật; không làm booking.
   • D12: báo giá/Work Order mở rộng, kho nâng cao, bảo hành điện tử: giữ nguyên hiện trạng.
   2.2 Giả định (cần xác nhận)
   • A1: Admin gán gói thủ công, mô phỏng thanh toán bằng nút "Kích hoạt gói". Lý do: demo, không tích hợp cổng thanh toán.
   • A2: xưởng đăng ký xong được dùng thử 14 ngày, không cần Admin duyệt. Lý do: giảm ma sát onboarding.
   • A3: khách cuối không có tài khoản; chỉ là hồ sơ CRM và xem bản độ qua link chia sẻ. Lý do: đơn giản hóa, khớp mô hình B2B.
   • A4: chỉ tiếng Việt và VND. Lý do: phạm vi demo.
   • A5: demo chạy H2; thiết kế tương thích SQL Server. Lý do: hiện trạng.
   • A6: lỗi không tương thích vật lý thì chặn; vi phạm quy định lưu thông thì chỉ cảnh báo, vẫn cho lưu và báo giá. Lý do: xe có thể phục vụ trình diễn hoặc đường đua.
   • A7: nội dung quy định pháp lý do Admin nhập và đối chiếu văn bản hiện hành, hệ thống không hard-code. Lý do: văn bản thay đổi theo thời gian.
3. Vai trò và phân quyền
   3.1 Danh sách vai trò
   • ADMIN: quản trị nền tảng: xưởng, gói, danh mục xe, phụ tùng, model 3D, quy tắc fitment/compliance.
   • GARAGE_OWNER: chủ xưởng: toàn quyền trong xưởng, quản lý nhân viên, cấu hình chiết khấu.
   • LEAD_TECHNICIAN: kỹ thuật viên trưởng: gán thợ, cập nhật WO, xem kho.
   • STAFF (Sales/Technician): nhân viên: tư vấn 3D, CRM, báo giá (theo quyền), thi công.
   • GUEST: người xem link chia sẻ bản độ, không đăng nhập.
   3.2 Ma trận phân quyền
   • Quản lý xưởng và gói thuê bao: ADMIN toàn quyền (tạo, xem, sửa, xóa); OWNER chỉ xem xưởng của mình; các vai trò còn lại không có quyền.
   • Quản lý xe, phụ tùng, model 3D, quy tắc: ADMIN toàn quyền; OWNER, LEAD, STAFF chỉ xem; GUEST không có quyền.
   • Quản lý nhân viên: OWNER toàn quyền; ADMIN chỉ xem; các vai trò còn lại không có quyền.
   • Studio 3D và lưu bản độ: OWNER toàn quyền; LEAD và STAFF tạo, xem, sửa; ADMIN chỉ xem; GUEST chỉ xem qua link chia sẻ.
   • CRM (khách, xe, lead): OWNER toàn quyền; LEAD và STAFF tạo, xem, sửa; ADMIN và GUEST không có quyền.
   • Báo giá: OWNER toàn quyền và là người duyệt; LEAD tạo, xem, sửa; STAFF tạo, xem, sửa trong ngưỡng chiết khấu; ADMIN và GUEST không có quyền.
   • Work Order: OWNER toàn quyền; LEAD tạo, xem, sửa; STAFF xem và cập nhật việc được giao.
   • Kho: OWNER và LEAD tạo, xem, sửa; STAFF chỉ xem.
   • Dashboard: ADMIN xem toàn nền tảng; OWNER xem toàn xưởng; LEAD xem phần vận hành; STAFF không có quyền.
   • Cấu hình chiết khấu: OWNER toàn quyền; LEAD và STAFF chỉ xem.
4. Gói thuê bao
   • Starter (xưởng nhỏ, dùng thử)
   ◦ Tài khoản nhân viên: 3
   ◦ Khoang thi công: 2
   ◦ Bản độ lưu tối đa: 50
   ◦ CRM: cơ bản
   ◦ Chu kỳ: tháng hoặc năm
   • Pro
   ◦ Tài khoản nhân viên: 10
   ◦ Khoang thi công: 6
   ◦ Bản độ lưu tối đa: 500
   ◦ CRM: đầy đủ
   ◦ Chu kỳ: tháng hoặc năm
   • Enterprise
   ◦ Tài khoản nhân viên: không giới hạn
   ◦ Khoang thi công: không giới hạn
   ◦ Bản độ lưu tối đa: không giới hạn
   ◦ CRM: đầy đủ
   ◦ Chu kỳ: tháng hoặc năm
   Số liệu minh họa, chủ dự án điều chỉnh. Gói năm nên giảm khoảng 15-20% so với trả tháng.
5. Yêu cầu chức năng
   Ưu tiên theo MoSCoW: M (Must), S (Should), C (Could), W (Won't, giai đoạn này).
   5.1 Xác thực, đăng ký và tài khoản (AUTH)
   • AUTH-01 (Must, đã có): đăng nhập JWT, phân quyền theo vai trò.
   • AUTH-02 (Must, chưa có): xưởng tự đăng ký gồm tên xưởng, chủ xưởng, email, SĐT, mật khẩu; tự tạo tài khoản OWNER và gói dùng thử.
   • AUTH-03 (Must, chưa có): quên mật khẩu: nhập email, nhận link đặt lại có thời hạn, dùng một lần.
   • AUTH-04 (Must, một phần): chủ xưởng tạo, khóa, xóa tài khoản nhân viên, không vượt hạn mức gói.
   • AUTH-05 (Must, đã có): quản lý hồ sơ cá nhân, đổi mật khẩu.
   • AUTH-06 (Should, chưa có): xác minh email khi đăng ký.
   Acceptance criteria
   • AUTH-02: Đăng ký hợp lệ tạo xưởng mới, tài khoản OWNER, gói dùng thử 14 ngày; email trùng bị từ chối với thông báo rõ ràng.
   • AUTH-03: Link hết hạn sau 30 phút (cấu hình được) và vô hiệu sau khi dùng; phản hồi không tiết lộ email có tồn tại hay không.
   • AUTH-04: Khi đạt hạn mức, nút tạo nhân viên bị vô hiệu kèm gợi ý nâng cấp gói.
   5.2 Quản trị nền tảng và thuê bao (ADM)
   • ADM-01 (Must): danh sách xưởng: trạng thái, gói, ngày hết hạn, số nhân viên.
   • ADM-02 (Must): định nghĩa gói thuê bao và hạn mức.
   • ADM-03 (Must): gán, kích hoạt, gia hạn gói cho xưởng (mô phỏng thanh toán).
   • ADM-04 (Must): khóa hoặc mở xưởng; xưởng hết hạn chuyển chế độ chỉ xem.
   • ADM-05 (Must): quản lý danh mục xe (6 xe cố định) và thông số kỹ thuật.
   • ADM-06 (Must): quản lý phụ tùng toàn cục: thông tin, thông số, xe tương thích, model 3D.
   • ADM-07 (Should): dashboard nền tảng: số xưởng, doanh thu thuê bao, xưởng sắp hết hạn.
   • ADM-08 (Should): nhật ký thay đổi (audit log) cho dữ liệu danh mục và quy tắc.
   Acceptance criteria
   • ADM-04: Xưởng hết hạn vẫn đăng nhập và xem được dữ liệu nhưng không tạo mới báo giá, WO, bản độ; hiển thị banner yêu cầu gia hạn.
   • ADM-06: Không thể xuất bản phụ tùng nếu thiếu trường bắt buộc (loại, thông số, xe tương thích).
   5.3 Studio 3D tại showroom (3D)
   • 3D-01 (Must, đã có): hiển thị 6 xe, đổi màu sơn, mâm, kính.
   • 3D-02 (Must, đã có): camera xoay tự do và các góc xem nhanh.
   • 3D-03 (Must, đã có): lưu, đổi tên, fork, xóa bản độ; mã chia sẻ và link xem công khai.
   • 3D-04 (Must, mới 1 xe và 2 loại): thay phụ tùng 3D vật lý ngoại thất (mâm, cánh gió, bodykit, pô, phuộc/hạ gầm) cho cả 6 xe.
   • 3D-05 (Must, mới đổi màu da): tùy biến nội thất: ghế, vô lăng, màu da, ốp nội thất; góc nhìn cabin.
   • 3D-06 (Must, chưa có): chỉ liệt kê phụ tùng tương thích với xe đang chọn (lọc theo fitment).
   • 3D-07 (Must, chưa có): panel cảnh báo thời gian thực về tuân thủ quy định Việt Nam (xem 5.5).
   • 3D-08 (Should, chưa có): chế độ trình chiếu cho tablet/màn hình showroom: UI lớn, thao tác chạm, ẩn giá.
   • 3D-09 (Must, chưa có): gắn bản độ với hồ sơ khách và xe trong CRM.
   • 3D-10 (Must, một phần): tổng chi phí tạm tính của bản độ, nút "Tạo báo giá".
   • 3D-11 (Could, chưa có): so sánh trước/sau (nguyên bản và bản độ).
   • 3D-12 (Could, chưa có): âm thanh pô, animation mở cửa.
   Acceptance criteria
   • 3D-04/05: Khi chọn phụ tùng, model thay đổi trong dưới 2 giây trên thiết bị tham chiếu; khi bỏ chọn, trở về nguyên bản.
   • 3D-06: Phụ tùng không tương thích không xuất hiện trong danh sách chọn của xe đó.
   • 3D-03: Link chia sẻ mở được khi không đăng nhập, chỉ xem, không lộ giá nhập hay thông tin khách.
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
   Quy tắc xử lý
   • FAIL (không tương thích vật lý): không cho thêm vào bản độ và báo giá.
   • WARNING: cho thêm, bắt buộc hiển thị lý do trên báo giá.
   • Dữ liệu do Admin nhập cho 6 xe, mỗi giá trị có nguồn dữ liệu và người cập nhật cuối.
   5.5 Cảnh báo tuân thủ quy định Việt Nam (COM)
   • COM-01 (Must): bảng quy tắc cấu hình được: hạng mục, điều kiện, mức độ (Thông tin / Cảnh báo / Nghiêm trọng), thông điệp, căn cứ pháp lý, ngày hiệu lực.
   • COM-02 (Must): đánh giá tự động mọi bản độ khi thay đổi; hiển thị danh sách vi phạm.
   • COM-03 (Must): huy hiệu tổng thể: "Có thể lưu hành" / "Cần lưu ý" / "Không đủ điều kiện lưu hành".
   • COM-04 (Must): báo giá và link chia sẻ in kèm các cảnh báo; chủ xưởng hoặc khách xác nhận đã đọc.
   • COM-05 (Should): đánh dấu bản độ là "Dùng trình diễn / đường đua" để giữ cảnh báo nhưng không chặn.
   • COM-06 (Should): Admin quản lý phiên bản bộ quy tắc, xem lịch sử.
   Nhóm quy tắc dự kiến (ngưỡng cụ thể Admin nhập sau khi đối chiếu văn bản hiện hành): hạ/nâng gầm và khoảng sáng gầm; mâm lồi ra ngoài thân xe; kích thước lốp/vành; độ ồn và khí thải pô; thay đổi kết cấu, kích thước thân xe; cánh gió/bodykit nhô ra; kính và độ tối; đèn chiếu sáng và màu đèn; thay đổi màu sơn so với giấy đăng ký (cần đăng ký lại).
   Acceptance criteria
   • COM-02: Thay đổi một hạng mục cập nhật kết quả trong dưới 1 giây, mỗi cảnh báo có lý do và căn cứ.
   • COM-03: Chỉ cần một quy tắc mức Nghiêm trọng thì huy hiệu chuyển "Không đủ điều kiện lưu hành".
   • Hệ thống hiển thị câu "Kết quả chỉ mang tính tham khảo, không thay thế kiểm định chính thức".
   5.6 Danh mục phụ tùng và soạn báo giá (CAT)
   • CAT-01 (Must, một phần): tra cứu, lọc, tìm kiếm phụ tùng theo loại, thương hiệu, xe tương thích.
   • CAT-02 (Must, chưa có): giỏ soạn báo giá lưu DB, đồng bộ nhiều thiết bị theo tài khoản.
   • CAT-03 (Should, chưa có): đổi tên giao diện "Cửa hàng/Giỏ hàng" thành "Danh mục/Soạn báo giá".
   • CAT-04 (Must, chưa có): xưởng tự đặt giá bán cho từng phụ tùng và tiền công mặc định.
   • CAT-05 (Must, chưa có): hạng khách (Thường, VIP, Đối tác) với % chiết khấu mặc định.
   • CAT-06 (Should, chưa có): nhân viên giảm thêm trong ngưỡng chủ xưởng đặt; vượt ngưỡng cần chủ xưởng duyệt.
   5.7 Báo giá và Work Order (QWO) - giữ nguyên hiện trạng
   • QWO-01 (Must, đã có): tạo báo giá từ bản độ hoặc giỏ; DRAFT → SENT → APPROVED/REJECTED.
   • QWO-02 (Must): báo giá ghi chiết khấu từng dòng và tổng.
   • QWO-03 (Must): báo giá gắn khách CRM và hiển thị cảnh báo fitment/compliance.
   • QWO-04 (Must, đã có): báo giá APPROVED sinh Work Order, gán khoang và thợ, cập nhật % tiến độ.
   • QWO-05 (Should): khi báo giá APPROVED, lead tự chuyển sang "Chốt".
   • QWO-06 (Won't): xuất PDF từ backend, thanh toán online, hóa đơn điện tử.
   5.8 Kho nội bộ (INV)
   • INV-01 (Must, đã có): xem tồn kho theo SKU, thương hiệu, cảnh báo tồn thấp.
   • INV-02 (Must, đã có): nhập thêm hàng cập nhật tồn kho tức thời.
   • INV-03 (Must): tồn kho tách theo xưởng (garage_id).
   • INV-04 (Should): ghi lịch sử biến động tồn (ai, khi nào, số lượng).
   • INV-05 (Won't): PO nhà cung cấp, đa kho, serial/lô.
   5.9 CRM (CRM)
   • CRM-01 (Must): hồ sơ khách: tên, SĐT, email, địa chỉ, hạng khách, nguồn khách.
   • CRM-02 (Must): hồ sơ xe của khách: mẫu xe (trong 6 xe), biển số, năm, số khung, màu.
   • CRM-03 (Must): lead pipeline: Mới → Đang tư vấn → Đã báo giá → Chốt / Mất (kèm lý do mất).
   • CRM-04 (Must): ghi chú tư vấn có thời gian và người ghi.
   • CRM-05 (Must): lịch sử bản độ, báo giá, work order theo khách.
   • CRM-06 (Should): việc cần theo dõi: nhắc gọi lại, báo giá chờ duyệt lâu (thay cho "Upcoming Consultations").
   • CRM-07 (Must): tìm kiếm, lọc theo trạng thái, người phụ trách.
   • CRM-08 (Should): phân công lead cho nhân viên.
   • CRM-09 (Could): nhập khách từ file CSV.
   Acceptance criteria
   • Dữ liệu CRM của xưởng A không bao giờ hiển thị cho xưởng B (kiểm thử bắt buộc).
   • CRM-03: Chuyển trạng thái "Mất" bắt buộc chọn lý do.
   • Xóa khách có báo giá/WO liên quan chỉ cho phép lưu trữ (soft delete).
   5.10 Dashboard (DSH)
   • DSH-01 (Must): doanh thu tháng (từ báo giá APPROVED).
   • DSH-02 (Must): số báo giá theo trạng thái.
   • DSH-03 (Must): tỷ lệ chốt báo giá.
   • DSH-04 (Must): công suất khoang thi công, tiến độ WO.
   • DSH-05 (Must): cảnh báo tồn kho thấp.
   • DSH-06 (Must): số khách/lead mới trong tháng.
   • DSH-07 (Must): thay dữ liệu mock bằng API thật /api/garage/metrics.
   • DSH-08 (Should): loại bỏ module lịch hẹn demo; thay bằng "Việc cần theo dõi".
   5.11 Khác
   • GP-01 (Should): hồ sơ xưởng chỉnh sửa được (logo, địa chỉ, dịch vụ) thay vì dữ liệu tĩnh.
   • KH-01 (Could): Knowledge Hub giữ dữ liệu tĩnh; Admin cập nhật bài viết.
   • WAR-01 (Won't / Should): bảo hành điện tử và Sales Workspace mockup giữ nguyên hiện trạng, ẩn khỏi menu hoặc gắn nhãn "Demo"; Sales Workspace được thay bằng CRM.
6. Yêu cầu phi chức năng
   • NFR-01 (Hiệu năng): tải trang Studio 3D dưới 5 giây trên mạng thường; giữ trên 30 FPS trên laptop tầm trung và tablet đời gần đây.
   • NFR-02 (Hiệu năng): model .GLB tối ưu (nén Draco/Meshopt), mỗi xe dưới khoảng 15 MB.
   • NFR-03 (Bảo mật): mật khẩu băm (BCrypt), JWT có hạn, giới hạn số lần đăng nhập sai, link đặt lại dùng một lần.
   • NFR-04 (Bảo mật): cô lập dữ liệu theo xưởng ở tầng service/repository; cột garage_id bắt buộc.
   • NFR-05 (Tin cậy): seed dữ liệu demo tự động khi chạy H2; script SQL Server đồng bộ.
   • NFR-06 (Khả dụng): giao diện tablet: nút chạm tối thiểu 44px, không phụ thuộc hover.
   • NFR-07 (Ngôn ngữ): tiếng Việt, VND, múi giờ Việt Nam.
   • NFR-08 (Kiểm toán): audit log cho thay đổi danh mục, quy tắc, gói, trạng thái báo giá.
   • NFR-09 (Khả năng mở rộng): thiết kế sẵn để tách schema/DB riêng từng xưởng ở giai đoạn sau.
   • NFR-10 (Tương thích): Chrome, Edge, Safari bản mới; Safari trên iPad.
7. Thay đổi mô hình dữ liệu
   • Garage (mới): id, tên, địa chỉ, trạng thái, subscription_id.
   • Plan (mới): tên, hạn mức nhân viên/khoang/bản độ, giá tháng/năm.
   • Subscription (mới): garage, plan, chu kỳ, ngày bắt đầu/hết hạn, trạng thái (TRIAL, ACTIVE, EXPIRED, LOCKED).
   • User: thêm garage_id; vai trò ADMIN, OWNER, LEAD, STAFF.
   • PasswordResetToken (mới): user, token băm, hạn dùng, đã dùng.
   • Customer, CustomerVehicle, Lead, ConsultationNote (mới): CRM, đều có garage_id.
   • Car, Part (toàn cục): thêm thông số fitment mở rộng, nguồn dữ liệu, người cập nhật, model 3D, loại phụ tùng, xe tương thích.
   • FitmentRule, ComplianceRule (mới): quy tắc cấu hình được, có phiên bản và căn cứ.
   • CarBuild: thêm garage_id, customer_id, vehicle_id, kết quả compliance, cờ trình diễn.
   • Quotation, WorkOrder, Inventory: thêm garage_id; Quotation thêm customer_id, giá bán theo xưởng.
   • PartPrice (mới): garage, part, giá bán, giá nhập (tùy chọn).
   • CartItem (mới): user, part, số lượng.
   • DiscountTier (mới): garage, hạng khách, % mặc định, ngưỡng nhân viên.
8. Đối chiếu hiện trạng và việc cần làm
   • Auth: hiện trạng xong. Còn thiếu: đăng ký xưởng, quên mật khẩu, hạn mức nhân viên. Ưu tiên: cao.
   • Thuê bao/Admin: chưa có. Còn thiếu: Garage, Plan, Subscription, màn hình Admin. Ưu tiên: cao.
   • Studio 3D: cơ bản. Còn thiếu: phụ tùng 3D cho 5 xe, nội thất, lọc theo fitment, gắn CRM. Ưu tiên: cao.
   • Fitment: mâm xong. Còn thiếu: lốp, phuộc, phanh, bodykit, pô, nội thất. Ưu tiên: cao.
   • Compliance VN: chưa có. Còn thiếu: bảng quy tắc, engine, UI cảnh báo. Ưu tiên: cao.
   • Danh mục/Giỏ: cơ bản. Còn thiếu: giỏ lưu DB, giá bán theo xưởng, chiết khấu theo hạng. Ưu tiên: trung bình.
   • Báo giá/WO: xong. Còn thiếu: gắn CRM, hiển thị cảnh báo. Ưu tiên: trung bình.
   • Kho: xong. Còn thiếu: tách theo xưởng, lịch sử tồn. Ưu tiên: trung bình.
   • CRM: mockup. Còn thiếu: xây mới toàn bộ. Ưu tiên: cao.
   • Dashboard: bán hoàn thiện. Còn thiếu: API thật, bỏ lịch hẹn demo. Ưu tiên: trung bình.
   • Cô lập dữ liệu: chưa có. Còn thiếu: thêm garage_id và lọc ở mọi truy vấn. Ưu tiên: cao (làm trước).
9. Lộ trình đề xuất
   • Giai đoạn 1. Nền tảng: garage_id, Garage/Plan/Subscription, đăng ký xưởng, quên mật khẩu, Admin cơ bản. Kết quả: đa xưởng chạy được trên dữ liệu chung.
   • Giai đoạn 2. Dữ liệu kỹ thuật: mở rộng thông số xe/phụ tùng, FitmentRule, ComplianceRule, màn hình Admin. Kết quả: có dữ liệu chuẩn cho 6 xe.
   • Giai đoạn 3. Studio 3D: phụ tùng 3D cho 6 xe, nội thất, lọc fitment, cảnh báo thời gian thực. Kết quả: lõi giá trị sản phẩm.
   • Giai đoạn 4. CRM và báo giá: CRM, gắn bản độ-khách-báo giá, giá bán/chiết khấu, giỏ lưu DB. Kết quả: luồng bán hàng liền mạch.
   • Giai đoạn 5. Hoàn thiện: Dashboard thật, kho theo xưởng, UI tablet, kiểm thử cô lập dữ liệu. Kết quả: sẵn sàng demo.
   Luồng demo đề xuất: Admin cấu hình xe/phụ tùng/quy tắc -> Chủ xưởng đăng ký và mời nhân viên -> Nhân viên tạo hồ sơ khách và xe trong CRM -> Tư vấn 3D cùng khách (ngoại và nội thất) -> Hệ thống cảnh báo fitment và quy định Việt Nam -> Tạo báo giá có chiết khấu -> Duyệt, sinh Work Order -> Dashboard cập nhật.
10. Câu hỏi còn mở
1. Xác nhận các giả định A1 đến A7 (mục 2.2).
2. Xác nhận số liệu ba gói thuê bao và mức giá.
3. Deadline đồ án và số thành viên để chốt phạm vi giai đoạn.
4. Ai nhập dữ liệu thông số kỹ thuật và quy định pháp lý ban đầu; có cần tôi tra cứu văn bản hiện hành và lập bảng quy tắc COM-01?
5. Nguồn model 3D phụ tùng cho 5 xe còn lại (tự tạo, mua, hay thư viện miễn phí có giấy phép phù hợp)?
6. Khách tại showroom có cần nhận bản độ qua email/link không (hiện giả định có link công khai)?