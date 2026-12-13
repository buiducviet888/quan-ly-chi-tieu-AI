using System.Collections.Concurrent;
using System.Net;
using System.Net.Mail;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QuanLyChiTieuAI.Api.Data;
using QuanLyChiTieuAI.Api.Lenh;

namespace QuanLyChiTieuAI.Api.Controllers;

public record RegisterRequest(
    string HoTen,
    string Email,
    string MatKhau,
    string? DonViTienTe,
    decimal? ThuNhapMucTieuThang
);

public record LoginRequest(
    string Email,
    string MatKhau
);

public record SendOtpRequest(
    string Email
);

public record VerifyOtpRequest(
    string Email,
    string Otp
);

public record ForgotPasswordRequest(
    string Email,
    string Otp,
    string MatKhauMoi
);

public record UpdateProfileRequest(
    string HoTen,
    string? DonViTienTe,
    decimal? ThuNhapMucTieuThang
);

public record ChangePasswordRequest(
    string MatKhauCu,
    string MatKhauMoi
);

[Route("api/[controller]")]
[ApiController]
public class NguoiDungController : ControllerBase
{
    private readonly QuanLyChiTieuAIDbContext _context;
    private readonly IConfiguration _config;

    private static readonly ConcurrentDictionary<string, (string Code, DateTime ExpireAt)> _otpStore = new();

    public NguoiDungController(QuanLyChiTieuAIDbContext context, IConfiguration config)
    {
        _context = context;
        _config = config;
    }

    // POST: api/NguoiDung/dang-ky
    [HttpPost("dang-ky")]
    public async Task<IActionResult> DangKy([FromBody] RegisterRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.HoTen) ||
            string.IsNullOrWhiteSpace(req.Email) ||
            string.IsNullOrWhiteSpace(req.MatKhau))
        {
            return BadRequest(new { message = "Vui lòng nhập đầy đủ họ tên, email và mật khẩu." });
        }

        string emailClean = req.Email.Trim().ToLowerInvariant();
        bool emailExists = await _context.NguoiDungs
            .AnyAsync(u => u.Email.ToLower() == emailClean);

        if (emailExists)
            return BadRequest(new { message = "Email này đã được sử dụng cho tài khoản khác." });

        string? loiMatKhau = KiemTraMatKhauManh(req.MatKhau);
        if (loiMatKhau != null)
            return BadRequest(new { message = loiMatKhau });

        var newUser = new NguoiDung
        {
            HoTen = req.HoTen.Trim(),
            Email = emailClean,
            MatKhauHash = HashSha256(req.MatKhau),
            DonViTienTe = string.IsNullOrWhiteSpace(req.DonViTienTe)
                ? "VND"
                : req.DonViTienTe.Trim().ToUpperInvariant(),
            ThuNhapMucTieuThang = req.ThuNhapMucTieuThang.HasValue && req.ThuNhapMucTieuThang.Value >= 0
                ? req.ThuNhapMucTieuThang.Value
                : 0m,
            NgayTao = DateTime.Now
        };

        _context.NguoiDungs.Add(newUser);
        await _context.SaveChangesAsync();

        // Tạo sẵn ví tiền mặt mặc định cho người dùng mới
        _context.ViTiens.Add(new ViTien
        {
            MaNguoiDung = newUser.MaNguoiDung,
            TenVi = "Tiền mặt",
            LoaiVi = "TIEN_MAT",
            SoDu = 0m,
            DangHoatDong = true,
            NgayTao = DateTime.Now
        });
        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Đăng ký tài khoản thành công!",
            user = new
            {
                newUser.MaNguoiDung,
                newUser.HoTen,
                newUser.Email,
                DonViTienTe = newUser.DonViTienTe ?? "VND",
                ThuNhapMucTieuThang = newUser.ThuNhapMucTieuThang ?? 0m,
                newUser.NgayTao
            }
        });
    }

    // POST: api/NguoiDung/dang-nhap
    [HttpPost("dang-nhap")]
    public async Task<IActionResult> DangNhap([FromBody] LoginRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.MatKhau))
            return BadRequest(new { message = "Vui lòng nhập email và mật khẩu." });

        string emailClean = req.Email.Trim().ToLowerInvariant();
        var user = await _context.NguoiDungs
            .FirstOrDefaultAsync(u => u.Email.ToLower() == emailClean);

        if (user == null)
            return Unauthorized(new { message = "Email hoặc mật khẩu không chính xác." });

        string inputHash = HashSha256(req.MatKhau);
        bool hopLe =
            string.Equals(user.MatKhauHash, inputHash, StringComparison.OrdinalIgnoreCase) ||
            string.Equals(user.MatKhauHash, req.MatKhau, StringComparison.Ordinal);

        if (!hopLe)
            return Unauthorized(new { message = "Email hoặc mật khẩu không chính xác." });

        return Ok(new
        {
            message = "Đăng nhập thành công!",
            user = new
            {
                user.MaNguoiDung,
                user.HoTen,
                user.Email,
                DonViTienTe = user.DonViTienTe ?? "VND",
                ThuNhapMucTieuThang = user.ThuNhapMucTieuThang ?? 0m,
                user.NgayTao
            }
        });
    }

    // POST: api/NguoiDung/gui-otp-quen-mk
    [HttpPost("gui-otp-quen-mk")]
    public async Task<IActionResult> GuiOtpQuenMatKhau([FromBody] SendOtpRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Email))
            return BadRequest(new { message = "Vui lòng nhập email đã đăng ký." });

        string emailClean = req.Email.Trim().ToLowerInvariant();
        var user = await _context.NguoiDungs
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Email.ToLower() == emailClean);

        if (user == null)
            return NotFound(new { message = "Không tìm thấy tài khoản nào đăng ký bằng email này." });

        string otpCode = Random.Shared.Next(100000, 999999).ToString();
        _otpStore[emailClean] = (otpCode, DateTime.Now.AddMinutes(5));

        try
        {
            await GuiEmailOtpAsync(emailClean, user.HoTen, otpCode);
            return Ok(new { message = "Đã gửi mã OTP 6 số tới Gmail của bạn (có hiệu lực 5 phút)." });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = "Không gửi được email OTP: " + ex.Message });
        }
    }

    // POST: api/NguoiDung/xac-thuc-otp-quen-mk
    [HttpPost("xac-thuc-otp-quen-mk")]
    public IActionResult XacThucOtpQuenMatKhau([FromBody] VerifyOtpRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Otp))
            return BadRequest(new { message = "Vui lòng nhập email và mã OTP 6 số." });

        string? loiOtp = KiemTraOtpHopLe(req.Email, req.Otp);
        if (loiOtp != null)
            return BadRequest(new { message = loiOtp });

        return Ok(new { message = "Xác thực OTP thành công! Hãy nhập mật khẩu mới." });
    }

    // POST: api/NguoiDung/quen-mat-khau
    [HttpPost("quen-mat-khau")]
    public async Task<IActionResult> QuenMatKhau([FromBody] ForgotPasswordRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Email) ||
            string.IsNullOrWhiteSpace(req.Otp) ||
            string.IsNullOrWhiteSpace(req.MatKhauMoi))
        {
            return BadRequest(new { message = "Vui lòng nhập đầy đủ email, mã OTP và mật khẩu mới." });
        }

        string? loiOtp = KiemTraOtpHopLe(req.Email, req.Otp);
        if (loiOtp != null)
            return BadRequest(new { message = loiOtp });

        string? loiMatKhau = KiemTraMatKhauManh(req.MatKhauMoi);
        if (loiMatKhau != null)
            return BadRequest(new { message = loiMatKhau });

        string emailClean = req.Email.Trim().ToLowerInvariant();
        var user = await _context.NguoiDungs
            .FirstOrDefaultAsync(u => u.Email.ToLower() == emailClean);

        if (user == null)
            return NotFound(new { message = "Không tìm thấy tài khoản với email này." });

        user.MatKhauHash = HashSha256(req.MatKhauMoi);
        await _context.SaveChangesAsync();

        _otpStore.TryRemove(emailClean, out _);

        return Ok(new { message = "Đặt lại mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới." });
    }

    // GET: api/NguoiDung/1
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetThongTin(int id)
    {
        var user = await _context.NguoiDungs
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.MaNguoiDung == id);

        if (user == null)
            return NotFound(new { message = "Không tìm thấy người dùng." });

        return Ok(new
        {
            user.MaNguoiDung,
            user.HoTen,
            user.Email,
            DonViTienTe = user.DonViTienTe ?? "VND",
            ThuNhapMucTieuThang = user.ThuNhapMucTieuThang ?? 0m,
            user.NgayTao
        });
    }

    // PUT: api/NguoiDung/1
    [HttpPut("{id:int}")]
    public async Task<IActionResult> CapNhatThongTin(int id, [FromBody] UpdateProfileRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.HoTen))
            return BadRequest(new { message = "Họ tên không được để trống." });

        var user = await _context.NguoiDungs.FirstOrDefaultAsync(u => u.MaNguoiDung == id);
        if (user == null)
            return NotFound(new { message = "Không tìm thấy người dùng." });

        user.HoTen = req.HoTen.Trim();
        if (!string.IsNullOrWhiteSpace(req.DonViTienTe))
            user.DonViTienTe = req.DonViTienTe.Trim().ToUpperInvariant();
        if (req.ThuNhapMucTieuThang.HasValue && req.ThuNhapMucTieuThang.Value >= 0)
            user.ThuNhapMucTieuThang = req.ThuNhapMucTieuThang.Value;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Đã cập nhật thông tin cá nhân.",
            user.MaNguoiDung,
            user.HoTen,
            user.Email,
            user.DonViTienTe,
            user.ThuNhapMucTieuThang,
            user.NgayTao
        });
    }

    // POST: api/NguoiDung/1/doi-mat-khau
    [HttpPost("{id:int}/doi-mat-khau")]
    public async Task<IActionResult> DoiMatKhau(int id, [FromBody] ChangePasswordRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.MatKhauCu) || string.IsNullOrWhiteSpace(req.MatKhauMoi))
            return BadRequest(new { message = "Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới." });

        string? loiMatKhau = KiemTraMatKhauManh(req.MatKhauMoi);
        if (loiMatKhau != null)
            return BadRequest(new { message = loiMatKhau });

        var user = await _context.NguoiDungs.FirstOrDefaultAsync(u => u.MaNguoiDung == id);
        if (user == null)
            return NotFound(new { message = "Không tìm thấy người dùng." });

        string oldHash = HashSha256(req.MatKhauCu);
        bool khopMatKhauCu =
            string.Equals(user.MatKhauHash, oldHash, StringComparison.OrdinalIgnoreCase) ||
            string.Equals(user.MatKhauHash, req.MatKhauCu, StringComparison.Ordinal);

        if (!khopMatKhauCu)
            return BadRequest(new { message = "Mật khẩu hiện tại không chính xác." });

        user.MatKhauHash = HashSha256(req.MatKhauMoi);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Đổi mật khẩu thành công!" });
    }

    private static string? KiemTraOtpHopLe(string email, string otp)
    {
        string emailClean = email.Trim().ToLowerInvariant();
        if (!_otpStore.TryGetValue(emailClean, out var entry))
            return "Bạn chưa gửi mã OTP hoặc mã đã hết hạn.";

        if (DateTime.Now > entry.ExpireAt)
        {
            _otpStore.TryRemove(emailClean, out _);
            return "Mã OTP đã hết hạn (quá 5 phút). Vui lòng gửi lại mã mới.";
        }

        if (!string.Equals(entry.Code, otp.Trim(), StringComparison.Ordinal))
            return "Mã OTP không chính xác.";

        return null;
    }

    private async Task GuiEmailOtpAsync(string toEmail, string hoTen, string otpCode)
    {
        string host = _config["SmtpSettings:Host"] ?? "smtp.gmail.com";
        int port = int.TryParse(_config["SmtpSettings:Port"], out var p) ? p : 587;
        string senderEmail = _config["SmtpSettings:SenderEmail"] ?? "";
        string senderName = _config["SmtpSettings:SenderName"] ?? "Quản Lý Chi Tiêu AI";
        string appPassword = (_config["SmtpSettings:AppPassword"] ?? "").Replace(" ", "");

        if (string.IsNullOrWhiteSpace(senderEmail) || string.IsNullOrWhiteSpace(appPassword))
            throw new InvalidOperationException("Chưa cấu hình SenderEmail hoặc AppPassword trong SmtpSettings.");

        using var message = new MailMessage();
        message.From = new MailAddress(senderEmail, senderName);
        message.To.Add(new MailAddress(toEmail));
        message.Subject = $"[{otpCode}] Mã xác nhận đặt lại mật khẩu - Quản Lý Chi Tiêu AI";
        message.IsBodyHtml = true;
        message.Body = $@"
            <div style='font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:20px;border:1px solid #e2e8f0;border-radius:12px'>
                <h2 style='color:#1d4ed8;margin-top:0'>Đặt lại mật khẩu</h2>
                <p>Xin chào <b>{WebUtility.HtmlEncode(hoTen)}</b>,</p>
                <p>Mã xác nhận (OTP) để đặt lại mật khẩu của bạn là:</p>
                <div style='font-size:28px;font-weight:bold;letter-spacing:6px;color:#1e3a8a;background:#eff6ff;padding:12px 16px;border-radius:8px;text-align:center;margin:16px 0'>
                    {otpCode}
                </div>
                <p style='color:#64748b;font-size:13px'>Mã có hiệu lực trong vòng <b>5 phút</b>. Nếu bạn không yêu cầu thao tác này, hãy bỏ qua email này.</p>
            </div>";

        using var smtp = new SmtpClient(host, port)
        {
            Credentials = new NetworkCredential(senderEmail, appPassword),
            EnableSsl = true
        };

        await smtp.SendMailAsync(message);
    }

    private static string? KiemTraMatKhauManh(string password)
    {
        if (string.IsNullOrEmpty(password) || password.Length < 6)
            return "Mật khẩu phải có ít nhất 6 ký tự.";
        if (!password.Any(char.IsUpper))
            return "Mật khẩu phải có ít nhất 1 chữ hoa (A-Z).";
        if (!password.Any(char.IsLower))
            return "Mật khẩu phải có ít nhất 1 chữ thường (a-z).";
        if (!password.Any(char.IsDigit))
            return "Mật khẩu phải có ít nhất 1 chữ số (0-9).";
        if (!password.Any(ch => !char.IsLetterOrDigit(ch)))
            return "Mật khẩu phải có ít nhất 1 ký tự đặc biệt (VD: @, #, !, $...).";

        return null;
    }

    private static string HashSha256(string input)
    {
        byte[] bytes = SHA256.HashData(Encoding.UTF8.GetBytes(input));
        return Convert.ToHexString(bytes);
    }
}