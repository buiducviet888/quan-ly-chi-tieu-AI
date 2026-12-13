using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QuanLyChiTieuAI.Api.Data;
using QuanLyChiTieuAI.Api.Lenh;

namespace QuanLyChiTieuAI.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class GiaoDichDinhKyController : ControllerBase
{
    private readonly QuanLyChiTieuAIDbContext _context;

    public GiaoDichDinhKyController(QuanLyChiTieuAIDbContext context)
    {
        _context = context;
    }

    public class ToggleDinhKyRequest
    {
        public int MaNguoiDung { get; set; }
        public int? MaVi { get; set; }
        public int MaDanhMuc { get; set; }
        public string? TenKhoanDinhKy { get; set; }
        public decimal SoTien { get; set; }
        public string LoaiGiaoDich { get; set; } = "CHI";
        public int NgayTrongThang { get; set; } = 1;
        public int NamGoc { get; set; }
        public int ThangGoc { get; set; }
        public int? Gio { get; set; }
        public int? Phut { get; set; }
    }

    public class SyncEditDinhKyRequest
    {
        public int MaNguoiDung { get; set; }
        public int NgayTrongThang { get; set; }
        public int NamGoc { get; set; }
        public int ThangGoc { get; set; }

        public int OldMaDanhMuc { get; set; }
        public decimal OldSoTien { get; set; }
        public string OldLoaiGiaoDich { get; set; } = "CHI";
        public string? OldTenKhoanDinhKy { get; set; }

        public int NewMaDanhMuc { get; set; }
        public decimal NewSoTien { get; set; }
        public string NewLoaiGiaoDich { get; set; } = "CHI";
        public string? NewTenKhoanDinhKy { get; set; }
    }

    // GET: api/GiaoDichDinhKy?maNguoiDung=1
    // Cuốn chiếu nhiều tháng: mỗi khi tới ngày chạy theo thời gian thực thì sinh giao dịch và đẩy NgayChayTiepTheo sang tháng sau
    [HttpGet]
    public async Task<IActionResult> GetByUser([FromQuery] int maNguoiDung)
    {
        if (maNguoiDung <= 0) return BadRequest("maNguoiDung không hợp lệ.");

        var items = await _context.GiaoDichDinhKies
            .Where(x => x.MaNguoiDung == maNguoiDung)
            .OrderByDescending(x => x.DangHoatDong)
            .ThenBy(x => x.MaDinhKy)
            .ToListAsync();

        var hasChanges = false;
        var today = DateOnly.FromDateTime(DateTime.Now);

        foreach (var dk in items.Where(x => x.DangHoatDong == true))
        {
            var ngayChay = dk.NgayChayTiepTheo;
            var dayPref = Math.Max(1, ngayChay.Day);

            int guard = 0;
            while (ngayChay <= today && guard < 24)
            {
                guard++;
                var targetDateOnly = new DateOnly(
                    ngayChay.Year,
                    ngayChay.Month,
                    Math.Min(dayPref, DateTime.DaysInMonth(ngayChay.Year, ngayChay.Month))
                );

                var daTonTai = await _context.GiaoDiches.AnyAsync(gd =>
                    gd.MaNguoiDung == dk.MaNguoiDung &&
                    gd.LoaiGiaoDich == dk.LoaiGiaoDich &&
                    gd.MaDanhMuc == dk.MaDanhMuc &&
                    gd.SoTien == dk.SoTien &&
                    (gd.GhiChu ?? "").Trim() == (dk.TenKhoanDinhKy ?? "").Trim() &&
                    gd.NgayGiaoDich.Year == targetDateOnly.Year &&
                    gd.NgayGiaoDich.Month == targetDateOnly.Month &&
                    gd.NgayGiaoDich.Day == targetDateOnly.Day);

                if (!daTonTai)
                {
                    var viId = await ResolveValidWalletId(dk.MaNguoiDung, dk.MaVi);
                    _context.GiaoDiches.Add(new GiaoDich
                    {
                        MaNguoiDung = dk.MaNguoiDung,
                        MaVi = viId,
                        MaDanhMuc = dk.MaDanhMuc,
                        SoTien = dk.SoTien,
                        LoaiGiaoDich = dk.LoaiGiaoDich,
                        NgayGiaoDich = targetDateOnly.ToDateTime(new TimeOnly(8, 0, 0)),
                        GhiChu = dk.TenKhoanDinhKy,
                        DoAitao = false,
                        ChiTieuBatThuong = false,
                        NgayTao = DateTime.Now
                    });
                }

                var nextMonth = targetDateOnly.AddMonths(1);
                ngayChay = new DateOnly(
                    nextMonth.Year,
                    nextMonth.Month,
                    Math.Min(dayPref, DateTime.DaysInMonth(nextMonth.Year, nextMonth.Month))
                );
                dk.NgayChayTiepTheo = ngayChay;
                hasChanges = true;
            }
        }

        if (hasChanges)
        {
            await _context.SaveChangesAsync();
        }

        return Ok(items);
    }

    // POST: api/GiaoDichDinhKy/toggle
    // Bật ở tháng N -> tạo bản ghi tháng kế tiếp và duy trì lặp nhiều tháng. Tắt -> dừng DangHoatDong và giữ lịch sử tháng đã qua.
    [HttpPost("toggle")]
    public async Task<IActionResult> Toggle([FromBody] ToggleDinhKyRequest req)
    {
        if (req.MaNguoiDung <= 0 || req.SoTien <= 0)
            return BadRequest("Dữ liệu định kỳ không hợp lệ.");

        var loai = string.IsNullOrWhiteSpace(req.LoaiGiaoDich) ? "CHI" : req.LoaiGiaoDich.Trim().ToUpper();
        var tenKhoan = string.IsNullOrWhiteSpace(req.TenKhoanDinhKy) ? "Khoản định kỳ" : req.TenKhoanDinhKy.Trim();
        var ngayGoc = Math.Clamp(req.NgayTrongThang, 1, 31);
        var namGoc = req.NamGoc > 0 ? req.NamGoc : DateTime.Now.Year;
        var thangGoc = req.ThangGoc is >= 1 and <= 12 ? req.ThangGoc : DateTime.Now.Month;
        var gio = Math.Clamp(req.Gio ?? 8, 0, 23);
        var phut = Math.Clamp(req.Phut ?? 0, 0, 59);

        var existing = await _context.GiaoDichDinhKies
            .Where(x =>
                x.MaNguoiDung == req.MaNguoiDung &&
                x.LoaiGiaoDich == loai &&
                x.MaDanhMuc == req.MaDanhMuc &&
                x.SoTien == req.SoTien &&
                x.TenKhoanDinhKy.Trim() == tenKhoan)
            .OrderByDescending(x => x.DangHoatDong)
            .ThenByDescending(x => x.MaDinhKy)
            .FirstOrDefaultAsync();

        // 1. Đang BẬT -> bấm lần nữa để TẮT (giữ nguyên các tháng đã qua, chỉ xóa phần tự sinh từ tháng kế tiếp trở đi)
        if (existing != null && existing.DangHoatDong == true)
        {
            existing.DangHoatDong = false;
            existing.TanSuat = "HANG_THANG";

            var nextMonthStart = new DateOnly(namGoc, thangGoc, 1).AddMonths(1);
            var cutoffDateTime = new DateTime(nextMonthStart.Year, nextMonthStart.Month, 1);

            var futureTxList = await _context.GiaoDiches
                .Where(gd =>
                    gd.MaNguoiDung == req.MaNguoiDung &&
                    gd.LoaiGiaoDich == loai &&
                    gd.MaDanhMuc == req.MaDanhMuc &&
                    gd.SoTien == req.SoTien &&
                    (gd.GhiChu ?? "").Trim() == tenKhoan &&
                    gd.NgayGiaoDich >= cutoffDateTime)
                .ToListAsync();

            if (futureTxList.Count > 0)
            {
                _context.GiaoDiches.RemoveRange(futureTxList);
            }

            await _context.SaveChangesAsync();
            return Ok(new { active = false, item = existing });
        }

        // 2. BẬT định kỳ hằng tháng bắt đầu từ tháng kế tiếp
        var baseMonthDate = new DateOnly(namGoc, thangGoc, 1).AddMonths(1);
        var targetDayNextMonth = Math.Min(ngayGoc, DateTime.DaysInMonth(baseMonthDate.Year, baseMonthDate.Month));
        var ngayChayTiepTheo = new DateOnly(baseMonthDate.Year, baseMonthDate.Month, targetDayNextMonth);

        if (existing != null)
        {
            existing.DangHoatDong = true;
            existing.TanSuat = "HANG_THANG";
            existing.NgayChayTiepTheo = ngayChayTiepTheo;
        }
        else
        {
            var viId = await ResolveValidWalletId(req.MaNguoiDung, req.MaVi);
            existing = new GiaoDichDinhKy
            {
                MaNguoiDung = req.MaNguoiDung,
                MaVi = viId,
                MaDanhMuc = req.MaDanhMuc,
                TenKhoanDinhKy = tenKhoan,
                SoTien = req.SoTien,
                LoaiGiaoDich = loai,
                TanSuat = "HANG_THANG",
                NgayChayTiepTheo = ngayChayTiepTheo,
                DangHoatDong = true
            };
            _context.GiaoDichDinhKies.Add(existing);
        }

        var daCoThangSau = await _context.GiaoDiches.AnyAsync(gd =>
            gd.MaNguoiDung == req.MaNguoiDung &&
            gd.LoaiGiaoDich == loai &&
            gd.MaDanhMuc == req.MaDanhMuc &&
            gd.SoTien == req.SoTien &&
            (gd.GhiChu ?? "").Trim() == tenKhoan &&
            gd.NgayGiaoDich.Year == ngayChayTiepTheo.Year &&
            gd.NgayGiaoDich.Month == ngayChayTiepTheo.Month &&
            gd.NgayGiaoDich.Day == ngayChayTiepTheo.Day);

        if (!daCoThangSau)
        {
            var viId = await ResolveValidWalletId(req.MaNguoiDung, req.MaVi);
            _context.GiaoDiches.Add(new GiaoDich
            {
                MaNguoiDung = req.MaNguoiDung,
                MaVi = viId,
                MaDanhMuc = req.MaDanhMuc,
                SoTien = req.SoTien,
                LoaiGiaoDich = loai,
                NgayGiaoDich = ngayChayTiepTheo.ToDateTime(new TimeOnly(gio, phut, 0)),
                GhiChu = tenKhoan,
                DoAitao = false,
                ChiTieuBatThuong = false,
                NgayTao = DateTime.Now
            });
        }

        await _context.SaveChangesAsync();
        return Ok(new { active = true, item = existing });
    }

    // PUT: api/GiaoDichDinhKy/sync-edit
    [HttpPut("sync-edit")]
    public async Task<IActionResult> SyncEdit([FromBody] SyncEditDinhKyRequest req)
    {
        if (req.MaNguoiDung <= 0 || req.NewSoTien <= 0)
            return BadRequest("Dữ liệu cập nhật định kỳ không hợp lệ.");

        var oldLoai = string.IsNullOrWhiteSpace(req.OldLoaiGiaoDich) ? "CHI" : req.OldLoaiGiaoDich.Trim().ToUpper();
        var oldTen = string.IsNullOrWhiteSpace(req.OldTenKhoanDinhKy) ? "Khoản định kỳ" : req.OldTenKhoanDinhKy.Trim();

        var newLoai = string.IsNullOrWhiteSpace(req.NewLoaiGiaoDich) ? "CHI" : req.NewLoaiGiaoDich.Trim().ToUpper();
        var newTen = string.IsNullOrWhiteSpace(req.NewTenKhoanDinhKy) ? "Khoản định kỳ" : req.NewTenKhoanDinhKy.Trim();

        var existing = await _context.GiaoDichDinhKies.FirstOrDefaultAsync(x =>
            x.MaNguoiDung == req.MaNguoiDung &&
            x.DangHoatDong == true &&
            x.LoaiGiaoDich == oldLoai &&
            x.MaDanhMuc == req.OldMaDanhMuc &&
            x.SoTien == req.OldSoTien &&
            x.TenKhoanDinhKy.Trim() == oldTen);

        if (existing == null)
        {
            return Ok(new { updated = false });
        }

        var nextRun = existing.NgayChayTiepTheo;

        existing.MaDanhMuc = req.NewMaDanhMuc;
        existing.SoTien = req.NewSoTien;
        existing.LoaiGiaoDich = newLoai;
        existing.TenKhoanDinhKy = newTen;

        var futureTxList = await _context.GiaoDiches
            .Where(gd =>
                gd.MaNguoiDung == req.MaNguoiDung &&
                gd.LoaiGiaoDich == oldLoai &&
                gd.MaDanhMuc == req.OldMaDanhMuc &&
                gd.SoTien == req.OldSoTien &&
                (gd.GhiChu ?? "").Trim() == oldTen &&
                gd.NgayGiaoDich.Year == nextRun.Year &&
                gd.NgayGiaoDich.Month == nextRun.Month &&
                gd.NgayGiaoDich.Day == nextRun.Day)
            .ToListAsync();

        foreach (var tx in futureTxList)
        {
            tx.MaDanhMuc = req.NewMaDanhMuc;
            tx.SoTien = req.NewSoTien;
            tx.LoaiGiaoDich = newLoai;
            tx.GhiChu = newTen;
        }

        await _context.SaveChangesAsync();
        return Ok(new { updated = true, item = existing });
    }

    private async Task<int> ResolveValidWalletId(int maNguoiDung, int? preferredWalletId)
    {
        if (preferredWalletId.HasValue && preferredWalletId.Value > 0)
        {
            var exists = await _context.ViTiens.AnyAsync(v => v.MaVi == preferredWalletId.Value);
            if (exists) return preferredWalletId.Value;
        }

        var userWallet = await _context.ViTiens
            .Where(v => v.MaNguoiDung == maNguoiDung)
            .OrderBy(v => v.MaVi)
            .Select(v => (int?)v.MaVi)
            .FirstOrDefaultAsync();

        if (userWallet.HasValue) return userWallet.Value;

        var anyWallet = await _context.ViTiens
            .OrderBy(v => v.MaVi)
            .Select(v => (int?)v.MaVi)
            .FirstOrDefaultAsync();

        return anyWallet ?? 1;
    }
}