# Quản Lý Chi Tiêu AI (AI Smart Finance Dashboard)

Ứng dụng quản lý tài chính cá nhân thông minh tích hợp trí tuệ nhân tạo, xây dựng theo kiến trúc **ASP.NET Core Web API** kết hợp **SQL Server**, **Groq LLM (`openai/gpt-oss-20b`)** và giao diện **React**.

## Tính năng chính

- **Quản lý thu – chi, ví tiền và ngân sách:** Theo dõi giao dịch theo ngày/tháng, kiểm soát hạn mức từng danh mục, cảnh báo ngay khi vượt ngân sách và gợi ý định mức chi tiêu hợp lý.
- **Trợ lý Cố vấn Tài chính AI (`AiAdvisorController`):** Phân tích dữ liệu thu chi thực tế của người dùng (dư tháng, chênh lệch ròng lũy kế, tình trạng vượt hạn mức danh mục, mục tiêu tiết kiệm), lưu lịch sử hội thoại và đưa ra tư vấn ngắn gọn, sát số liệu.
- **Phân loại & phát hiện bất thường thông minh (`financeAiEngine.js`):**
  - Bóc tách số tiền, loại giao dịch và ghi chú từ câu nhập tự nhiên.
  - Phân loại danh mục giao dịch bằng **Multinomial Naïve Bayes** (kết hợp tập mẫu cơ sở và lịch sử giao dịch của người dùng).
  - Phát hiện khoản chi bất thường theo danh mục bằng **Z-score** và ước lượng dòng tiền/runway.
- **Mục tiêu tiết kiệm & trợ lý phân bổ (`SmartGoalsPanel.jsx`):** Tạo mục tiêu nhanh (nhập dạng `20tr`, `500k` hoặc số nguyên), tính nhịp góp ngày/tuần/tháng, ước lượng xác suất đạt hạn bằng mô phỏng Monte Carlo, cảnh báo căng dòng tiền khi có nhiều mục tiêu song song và thu gọn lịch sử nạp tiền theo từng mục tiêu.
- **Xác thực & khôi phục mật khẩu qua OTP Gmail (`NguoiDungController.cs` & `AuthScreen.jsx`):** Đăng ký/đăng nhập với mật khẩu mạnh và băm **SHA-256**; luồng quên mật khẩu gửi mã OTP 6 số qua **SMTP Gmail**, chỉ mở ô nhập mật khẩu mới sau khi xác thực OTP thành công.

## Công nghệ sử dụng

- **Backend:** ASP.NET Core Web API, Entity Framework Core, SQL Server.
- **AI / Phân tích dữ liệu:** Groq Chat Completions API (`openai/gpt-oss-20b`), Multinomial Naïve Bayes, Z-score, mô phỏng Monte Carlo.
- **Frontend:** React, Vite, JavaScript (ES6+).
- **Gửi email:** Gmail SMTP (`SmtpSettings` trong `appsettings.json`).

## Cấu trúc dự án

    QuanLyChiTieuAI.Api/
    ├── Controllers/
    │   ├── AiAdvisorController.cs
    │   ├── NguoiDungController.cs
    │   └── ...
    ├── Data/
    │   └── QuanLyChiTieuAIDbContext.cs
    ├── Lenh/
    ├── appsettings.json
    └── quan-ly-chi-tieu-ui/
        └── src/
            ├── components/
            │   ├── AiAdvisorChatWidget.jsx
            │   ├── AuthScreen.jsx
            │   ├── BudgetProgressPanel.jsx
            │   ├── DailyCalendarLedger.jsx
            │   ├── FinancialAnalysisPanel.jsx
            │   ├── SmartGoalsPanel.jsx
            │   └── UserSecurityModal.jsx
            ├── utils/
            │   └── financeAiEngine.js
            └── App.jsx

## Hướng dẫn cài đặt và chạy

### 1. Cấu hình và chạy Backend (ASP.NET Core)

Mở `appsettings.json` tại thư mục gốc `QuanLyChiTieuAI.Api/` và kiểm tra các mục:

- `ConnectionStrings:DefaultConnection`: chuỗi kết nối tới cơ sở dữ liệu `QuanLyChiTieuAI` trên SQL Server.
- `Groq:ApiKey` và `Groq:Model`: khóa API và mô hình Groq (`openai/gpt-oss-20b`).
- `SmtpSettings`: cấu hình `Host` (`smtp.gmail.com`), `Port` (`587`), `SenderEmail`, `SenderName` và `AppPassword` (Mật khẩu ứng dụng Gmail 16 ký tự).

Chạy ứng dụng backend từ Visual Studio hoặc PowerShell:

    dotnet run

### 2. Cài đặt và chạy Frontend (React)

Mở terminal tại thư mục `quan-ly-chi-tieu-ui` và chạy:

    npm install
    npm run dev

## Lưu ý bảo mật

- Không commit mật khẩu ứng dụng Gmail thật, khóa API cá nhân hoặc chuỗi kết nối nhạy cảm lên kho lưu trữ công khai.
- Kiểm tra kỹ `git status` trước khi đẩy mã nguồn mới lên GitHub (`https://github.com/buiducviet888/quan-ly-chi-tieu-AI`).
