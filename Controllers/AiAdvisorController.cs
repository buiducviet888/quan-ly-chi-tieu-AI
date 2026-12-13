using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QuanLyChiTieuAI.Api.Data;
using QuanLyChiTieuAI.Api.Lenh;

namespace QuanLyChiTieuAI.Api.Controllers;

public record ChatTurnDto(string Role, string Content);
public record ChatAdvisorRequest(int MaNguoiDung, string Message, List<ChatTurnDto>? History);

[Route("api/[controller]")]
[ApiController]
public class AiAdvisorController : ControllerBase
{
    private readonly QuanLyChiTieuAIDbContext _context;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _config;

    public AiAdvisorController(
        QuanLyChiTieuAIDbContext context,
        IHttpClientFactory httpClientFactory,
        IConfiguration config)
    {
        _context = context;
        _httpClientFactory = httpClientFactory;
        _config = config;
    }

    // GET: api/AiAdvisor/lich-su?maNguoiDung=1
    [HttpGet("lich-su")]
    public async Task<IActionResult> GetLichSu([FromQuery] int maNguoiDung = 1)
    {
        var items = await _context.LichSuChatAis
            .Where(x => x.MaNguoiDung == maNguoiDung)
            .OrderByDescending(x => x.MaChat)
            .Take(20)
            .OrderBy(x => x.MaChat)
            .Select(x => new
            {
                x.MaChat,
                Role = x.VaiTro == "USER" ? "user" : "assistant",
                Content = x.NoiDungTinNhan ?? ""
            })
            .ToListAsync();

        return Ok(items);
    }

    // POST: api/AiAdvisor/chat
    [HttpPost("chat")]
    public async Task<IActionResult> Chat([FromBody] ChatAdvisorRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Message))
            return BadRequest(new { message = "Vui lòng nhập câu hỏi tư vấn." });

        int userId = req.MaNguoiDung > 0 ? req.MaNguoiDung : 1;
        string userQuestion = req.Message.Trim();
        var now = DateTime.Now;
        int thang = now.Month;
        int nam = now.Year;

        // 1. Lấy giao dịch của người dùng
        var allGd = await _context.GiaoDiches
            .Where(g => g.MaNguoiDung == userId)
            .ToListAsync();

        // Chênh lệch ròng lũy kế khớp với thẻ trên dashboard
        decimal tongThu = allGd.Where(g => g.LoaiGiaoDich == "THU").Sum(g => g.SoTien);
        decimal tongChi = allGd.Where(g => g.LoaiGiaoDich == "CHI").Sum(g => g.SoTien);
        decimal chenhLechRong = tongThu - tongChi;

        int tongNgayThang = DateTime.DaysInMonth(nam, thang);
        int soNgayConLai = Math.Max(1, tongNgayThang - now.Day + 1);

        // Dữ liệu riêng tháng hiện tại
        var gdThang = allGd
            .Where(g => g.NgayGiaoDich.Month == thang && g.NgayGiaoDich.Year == nam)
            .ToList();

        decimal tongThuThang = gdThang.Where(g => g.LoaiGiaoDich == "THU").Sum(g => g.SoTien);
        decimal tongChiThang = gdThang.Where(g => g.LoaiGiaoDich == "CHI").Sum(g => g.SoTien);
        decimal chenhLechThang = tongThuThang - tongChiThang;

        decimal mucChiNgayTuRongLuyKe = chenhLechRong > 0
            ? Math.Floor(chenhLechRong / soNgayConLai)
            : 0m;

        decimal mucChiNgayTuDuThang = chenhLechThang > 0
            ? Math.Floor(chenhLechThang / soNgayConLai)
            : 0m;

        // Dữ liệu tháng trước liền kề để tham chiếu đề xuất ngân sách
        var thangTruocDate = now.AddMonths(-1);
        int thangTruoc = thangTruocDate.Month;
        int namTruoc = thangTruocDate.Year;

        var gdThangTruoc = allGd
            .Where(g => g.NgayGiaoDich.Month == thangTruoc && g.NgayGiaoDich.Year == namTruoc)
            .ToList();

        decimal tongThuThangTruoc = gdThangTruoc.Where(g => g.LoaiGiaoDich == "THU").Sum(g => g.SoTien);
        decimal tongChiThangTruoc = gdThangTruoc.Where(g => g.LoaiGiaoDich == "CHI").Sum(g => g.SoTien);

        var danhMucs = await _context.DanhMucs
            .ToDictionaryAsync(d => d.MaDanhMuc, d => d.TenDanhMuc);

        var chiTheoDm = allGd
            .Where(g => g.LoaiGiaoDich == "CHI")
            .GroupBy(g => g.MaDanhMuc)
            .Select(grp => new
            {
                MaDanhMuc = grp.Key,
                TenDanhMuc = danhMucs.TryGetValue(grp.Key, out var ten) ? ten : $"Danh mục #{grp.Key}",
                TongTien = grp.Sum(x => x.SoTien)
            })
            .OrderByDescending(x => x.TongTien)
            .ToList();

        var chiThangTheoDm = gdThang
            .Where(g => g.LoaiGiaoDich == "CHI")
            .GroupBy(g => g.MaDanhMuc)
            .Select(grp => new
            {
                MaDanhMuc = grp.Key,
                TenDanhMuc = danhMucs.TryGetValue(grp.Key, out var ten) ? ten : $"Danh mục #{grp.Key}",
                TongTien = grp.Sum(x => x.SoTien)
            })
            .OrderByDescending(x => x.TongTien)
            .ToList();

        var chiThangDict = chiThangTheoDm.ToDictionary(x => x.MaDanhMuc, x => x.TongTien);

        var chiThangTruocTheoDm = gdThangTruoc
            .Where(g => g.LoaiGiaoDich == "CHI")
            .GroupBy(g => g.MaDanhMuc)
            .Select(grp => new
            {
                TenDanhMuc = danhMucs.TryGetValue(grp.Key, out var ten) ? ten : $"Danh mục #{grp.Key}",
                TongTien = grp.Sum(x => x.SoTien)
            })
            .OrderByDescending(x => x.TongTien)
            .ToList();

        // Lấy ngân sách của tháng hiện tại (ưu tiên bản ghi đúng tháng/năm, fallback bản ghi chung Thang == 0)
        var allNganSachUser = await _context.NganSaches
            .Where(n => n.MaNguoiDung == userId && n.HanMucChiTieu > 0)
            .ToListAsync();

        var nganSachs = allNganSachUser
            .Where(n => n.Thang == thang && n.Nam == nam)
            .ToList();

        if (nganSachs.Count == 0)
        {
            nganSachs = allNganSachUser
                .Where(n => n.Thang == 0 || n.Nam == 0)
                .ToList();
        }

        var vuotNganSach = new List<string>();
        var chiTietNganSach = new List<string>();

        foreach (var ns in nganSachs)
        {
            decimal daChi = chiThangDict.TryGetValue(ns.MaDanhMuc, out var c) ? c : 0m;
            string tenDm = danhMucs.TryGetValue(ns.MaDanhMuc, out var t) ? t : $"DM #{ns.MaDanhMuc}";
            decimal phanTram = Math.Round((daChi / ns.HanMucChiTieu) * 100m, 0);

            if (daChi > ns.HanMucChiTieu)
            {
                decimal vuotThem = daChi - ns.HanMucChiTieu;
                string dong = $"{tenDm}: ĐÃ VƯỢT HẠN MỨC (chi {daChi:N0} đ / hạn mức {ns.HanMucChiTieu:N0} đ, chiếm {phanTram}%, vượt {vuotThem:N0} đ)";
                vuotNganSach.Add(dong);
                chiTietNganSach.Add(dong);
            }
            else
            {
                chiTietNganSach.Add($"{tenDm}: trong hạn mức (chi {daChi:N0} đ / hạn mức {ns.HanMucChiTieu:N0} đ, {phanTram}%)");
            }
        }

        var mucTieus = await _context.MucTieuTietKiems
            .Where(m => m.MaNguoiDung == userId)
            .ToListAsync();

        string topChiText = chiTheoDm.Count > 0
            ? string.Join("; ", chiTheoDm.Take(4).Select(x => $"{x.TenDanhMuc}: {x.TongTien:N0} đ"))
            : "Chưa có khoản chi";

        string chiTietThangText = chiThangTheoDm.Count > 0
            ? string.Join("; ", chiThangTheoDm.Select(x => $"{x.TenDanhMuc}: {x.TongTien:N0} đ"))
            : "Chưa có khoản chi trong tháng này";

        string chiTietThangTruocText = chiThangTruocTheoDm.Count > 0
            ? string.Join("; ", chiThangTruocTheoDm.Select(x => $"{x.TenDanhMuc}: {x.TongTien:N0} đ"))
            : "Chưa có chi tiêu";

        string mucTieuText = mucTieus.Count > 0
            ? string.Join("; ", mucTieus.Select(m =>
                $"{m.TenMucTieu} (đã gửi {(m.SoTienHienTai ?? 0):N0} đ / mục tiêu {m.SoTienMucTieu:N0} đ, hạn {m.HanHoanThanh:dd/MM/yyyy})"))
            : "Chưa có mục tiêu tiết kiệm";

        string vuotNsText = vuotNganSach.Count > 0
            ? string.Join("; ", vuotNganSach)
            : "Không có danh mục nào vượt hạn mức";

        string nganSachChiTietText = chiTietNganSach.Count > 0
            ? string.Join("; ", chiTietNganSach)
            : "Chưa thiết lập hạn mức tháng này";

        string contextSummary =
            $"- Mốc hiện tại: ngày {now:dd/MM/yyyy} (tháng {thang:D2}/{nam}, còn {soNgayConLai} ngày đến cuối tháng)\n" +
            $"- Riêng tháng {thang:D2}/{nam} (chuẩn chính để đánh giá chi tiêu & định mức ngày): Thu {tongThuThang:N0} đ | Chi {tongChiThang:N0} đ | Dư tháng {chenhLechThang:N0} đ -> mức chi tối đa mỗi ngày theo dư tháng là {mucChiNgayTuDuThang:N0} đ/ngày (KHÔNG gọi là chi tiêu trung bình)\n" +
            $"- Chênh lệch ròng lũy kế trên thẻ tổng: {chenhLechRong:N0} đ -> nếu chia {soNgayConLai} ngày = {mucChiNgayTuRongLuyKe:N0} đ/ngày\n" +
            $"- Chi tiết chi tiêu theo danh mục tháng {thang:D2}/{nam}: {chiTietThangText}\n" +
            $"- Tình trạng vượt ngân sách tháng {thang:D2}/{nam}: {vuotNsText}\n" +
            $"- Theo dõi từng hạn mức tháng {thang:D2}/{nam}: {nganSachChiTietText}\n" +
            $"- Tháng trước ({thangTruoc:D2}/{namTruoc}): Thu {tongThuThangTruoc:N0} đ | Chi {tongChiThangTruoc:N0} đ ({chiTietThangTruocText})\n" +
            $"- Top danh mục chi nhiều nhất từ trước tới nay: {topChiText}\n" +
            $"- Mục tiêu tiết kiệm: {mucTieuText}";

        string replyText = "";

        // 2. Gọi Groq API
        string? apiKey = _config["Groq:ApiKey"];
        string model = _config["Groq:Model"] ?? "openai/gpt-oss-20b";

        if (!string.IsNullOrWhiteSpace(apiKey) && !apiKey.Contains("YOUR_GROQ"))
        {
            try
            {
                var messages = new List<object>
                {
                    new
                    {
                        role = "system",
                        content =
                            "Bạn là Trợ lý Cố vấn Tài chính Cá nhân AI. Hãy trả lời bằng tiếng Việt tự nhiên, ngắn gọn, dễ đọc trên khung chat nhỏ. " +
                            $"QUY TẮC TÍNH TOÁN & ĐÁNH GIÁ BẮT BUỘC: " +
                            $"1) Khi đánh giá chi tiêu tháng này có hợp lý không: bắt buộc kiểm tra mục 'Tình trạng vượt ngân sách'. Nếu có danh mục ĐÃ VƯỢT HẠN MỨC (ví dụ vượt > 100% hạn mức), phải nêu rõ tên danh mục, số đã chi, hạn mức, % vượt và kết luận tháng này CHƯA HỢP LÝ / CẦN KIỂM SOÁT ở danh mục đó — tuyệt đối KHÔNG nói không có danh mục nào vượt hạn mức. " +
                            $"2) Phải khớp đúng cặp số liệu định mức ngày: ưu tiên dùng Dư riêng tháng {thang:D2}/{nam} ({chenhLechThang:N0} đ) -> mức chi tối đa {mucChiNgayTuDuThang:N0} đ/ngày; chỉ nhắc Chênh lệch ròng lũy kế ({chenhLechRong:N0} đ -> {mucChiNgayTuRongLuyKe:N0} đ/ngày) khi người dùng hỏi về tổng tích lũy. Không gọi mức chi tối đa là chi tiêu trung bình và không nhắc số dư ví. " +
                            $"3) Khi người dùng hỏi chi tiết danh mục hoặc trả lời ngắn như 'tất cả đi' hoặc tên danh mục, liệt kê ngay số liệu có sẵn của tháng tương ứng, không hỏi ngược lại. " +
                            $"4) Khi đề xuất ngân sách tháng sau, chỉ liệt kê đúng các danh mục chi của tháng trước, đề xuất giảm 5-15% ở danh mục lớn hoặc không thiết yếu, giữ tổng ngân sách <= tổng chi tháng trước. " +
                            "QUY TẮC ĐỊNH DẠNG BẮT BUỘC: Tuyệt đối KHÔNG dùng bảng Markdown (không dùng ký tự | hay ---), KHÔNG dùng dấu ** hoặc ###. Chỉ dùng đoạn ngắn và gạch đầu dòng (- ), mỗi ý tối đa 1-2 câu, kết thúc trọn vẹn câu cuối cùng. " +
                            "Phân tích trực tiếp dựa trên dữ liệu tài chính thực tế sau của người dùng:\n" +
                            contextSummary
                    }
                };

                if (req.History != null)
                {
                    foreach (var turn in req.History.TakeLast(6))
                    {
                        if (!string.IsNullOrWhiteSpace(turn.Content))
                        {
                            messages.Add(new
                            {
                                role = turn.Role == "assistant" ? "assistant" : "user",
                                content = turn.Content
                            });
                        }
                    }
                }

                messages.Add(new { role = "user", content = userQuestion });

                var client = _httpClientFactory.CreateClient();
                client.Timeout = TimeSpan.FromSeconds(25);
                client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);

                var payload = new
                {
                    model,
                    messages,
                    temperature = 0.3,
                    max_tokens = 1500
                };

                var response = await client.PostAsync(
                    "https://api.groq.com/openai/v1/chat/completions",
                    new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json"));

                if (response.IsSuccessStatusCode)
                {
                    var json = await response.Content.ReadAsStringAsync();
                    using var doc = JsonDocument.Parse(json);
                    var content = doc.RootElement
                        .GetProperty("choices")[0]
                        .GetProperty("message")
                        .GetProperty("content")
                        .GetString();

                    if (!string.IsNullOrWhiteSpace(content))
                    {
                        replyText = content.Trim();
                    }
                }
            }
            catch
            {
                // Fallback bên dưới nếu mất kết nối Groq
            }
        }

        // 3. Fallback cục bộ nếu API ngoài lỗi
        if (string.IsNullOrWhiteSpace(replyText))
        {
            replyText = TaoTuVanCucBo(
                thang,
                nam,
                tongThuThang,
                tongChiThang,
                chenhLechThang,
                chenhLechRong,
                soNgayConLai,
                mucChiNgayTuDuThang,
                mucChiNgayTuRongLuyKe,
                tongThuThangTruoc,
                tongChiThangTruoc,
                thangTruoc,
                namTruoc,
                chiTietThangText,
                vuotNsText,
                mucTieus);
        }

        replyText = LamSachMarkdown(replyText);

        // 4. Lưu lịch sử vào bảng LichSuChatAI
        try
        {
            bool userExists = await _context.NguoiDungs.AnyAsync(u => u.MaNguoiDung == userId);
            if (userExists)
            {
                _context.LichSuChatAis.Add(new LichSuChatAi
                {
                    MaNguoiDung = userId,
                    VaiTro = "USER",
                    NoiDungTinNhan = userQuestion,
                    NgayTao = DateTime.Now
                });
                _context.LichSuChatAis.Add(new LichSuChatAi
                {
                    MaNguoiDung = userId,
                    VaiTro = "ASSISTANT",
                    NoiDungTinNhan = replyText,
                    NgayTao = DateTime.Now
                });
                await _context.SaveChangesAsync();
            }
        }
        catch
        {
            // Không làm gián đoạn phản hồi chat nếu lỗi ghi log lịch sử
        }

        return Ok(new { reply = replyText });
    }

    private static string LamSachMarkdown(string raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return "";

        var lines = raw
            .Replace("\r\n", "\n")
            .Split('\n')
            .Select(line => line.Trim())
            .Where(line => !Regex.IsMatch(line, @"^\|?[\s:-]+\|[\s|:-]*$"))
            .Select(line =>
            {
                if (line.StartsWith("|") && line.EndsWith("|"))
                {
                    var cells = line.Trim('|')
                        .Split('|')
                        .Select(c => c.Trim())
                        .Where(c => c.Length > 0)
                        .ToArray();
                    if (cells.Length >= 2)
                        return "- " + string.Join(" · ", cells);
                }
                return Regex.Replace(line, @"^#{1,6}\s*", "");
            });

        return string.Join("\n", lines)
            .Replace("**", "")
            .Replace("__", "")
            .Replace("`", "")
            .Trim();
    }

    private static string TaoTuVanCucBo(
        int thang,
        int nam,
        decimal tongThuThang,
        decimal tongChiThang,
        decimal chenhLechThang,
        decimal chenhLechRong,
        int soNgayConLai,
        decimal mucChiNgayTuDuThang,
        decimal mucChiNgayTuRongLuyKe,
        decimal tongThuThangTruoc,
        decimal tongChiThangTruoc,
        int thangTruoc,
        int namTruoc,
        string chiTietThangText,
        string vuotNsText,
        List<MucTieuTietKiem> mucTieus)
    {
        var sb = new StringBuilder();

        sb.AppendLine($"📊 Tổng quan tài chính tháng {thang:D2}/{nam}:");
        sb.AppendLine($"- Thu tháng: {tongThuThang:N0} đ | Chi tháng: {tongChiThang:N0} đ | Dư tháng: {chenhLechThang:N0} đ (mức chi tối đa {mucChiNgayTuDuThang:N0} đ/ngày cho {soNgayConLai} ngày còn lại).");
        sb.AppendLine($"- Chênh lệch ròng lũy kế: {chenhLechRong:N0} đ (tương đương {mucChiNgayTuRongLuyKe:N0} đ/ngày).");
        sb.AppendLine($"- Chi theo danh mục tháng này: {chiTietThangText}.");
        sb.AppendLine($"- Tình trạng ngân sách tháng này: {vuotNsText}.");
        sb.AppendLine($"- Tháng trước ({thangTruoc:D2}/{namTruoc}): Thu {tongThuThangTruoc:N0} đ | Chi {tongChiThangTruoc:N0} đ.");

        if (mucTieus.Count > 0)
        {
            var mt = mucTieus.First();
            decimal conThieu = Math.Max(0, mt.SoTienMucTieu - (mt.SoTienHienTai ?? 0));
            sb.AppendLine($"🎯 Mục tiêu ({mt.TenMucTieu}): Còn thiếu {conThieu:N0} đ trước hạn {mt.HanHoanThanh:dd/MM/yyyy}.");
        }

        return sb.ToString().Trim();
    }
}