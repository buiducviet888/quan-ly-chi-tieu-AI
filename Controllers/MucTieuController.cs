using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QuanLyChiTieuAI.Api.Data;
using QuanLyChiTieuAI.Api.Lenh;

namespace QuanLyChiTieuAI.Api.Controllers;

public class MucTieuUpdateRequest
{
    public string? TenMucTieu { get; set; }
    public decimal? SoTienMucTieu { get; set; }
    public DateTime? HanHoanThanh { get; set; }
    public string? TrangThai { get; set; }
}

[Route("api/[controller]")]
[ApiController]
public class MucTieuController : ControllerBase
{
    private readonly QuanLyChiTieuAIDbContext _context;

    public MucTieuController(QuanLyChiTieuAIDbContext context)
    {
        _context = context;
    }

    // GET: api/MucTieu?maNguoiDung=1
    [HttpGet]
    public async Task<ActionResult<IEnumerable<MucTieuTietKiem>>> GetAll([FromQuery] int maNguoiDung = 1)
    {
        var items = await _context.MucTieuTietKiems
            .Where(m => m.MaNguoiDung == maNguoiDung)
            .OrderByDescending(m => m.MaMucTieu)
            .ToListAsync();

        return Ok(items);
    }

    // GET: api/MucTieu/1/lich-su
    [HttpGet("{id:int}/lich-su")]
    public async Task<ActionResult> GetLichSu(int id)
    {
        try
        {
            var list = await _context.LichSuMucTieus
                .Where(h => h.MaMucTieu == id)
                .OrderByDescending(h => h.NgayTao)
                .ThenByDescending(h => h.MaLichSu)
                .Select(h => new
                {
                    h.MaLichSu,
                    h.MaMucTieu,
                    h.SoTienGui,
                    h.GhiChu,
                    h.NgayTao
                })
                .ToListAsync();

            return Ok(list);
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = ex.InnerException?.Message ?? ex.Message });
        }
    }

    // POST: api/MucTieu
    [HttpPost]
    public async Task<ActionResult<MucTieuTietKiem>> Create([FromBody] MucTieuTietKiem item)
    {
        item.SoTienHienTai ??= 0m;
        item.TrangThai ??= "DANG_THUC_HIEN";
        item.NgayTao = DateTime.Now;

        _context.MucTieuTietKiems.Add(item);
        await _context.SaveChangesAsync();

        return Ok(item);
    }

    // PUT: api/MucTieu/1
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] MucTieuUpdateRequest req)
    {
        var goal = await _context.MucTieuTietKiems.FindAsync(id);
        if (goal == null)
            return NotFound(new { message = "Không tìm thấy mục tiêu tiết kiệm." });

        if (!string.IsNullOrWhiteSpace(req.TenMucTieu))
            goal.TenMucTieu = req.TenMucTieu.Trim();

        if (req.SoTienMucTieu.HasValue && req.SoTienMucTieu.Value > 0)
            goal.SoTienMucTieu = req.SoTienMucTieu.Value;

        if (req.HanHoanThanh.HasValue)
            goal.HanHoanThanh = DateOnly.FromDateTime(req.HanHoanThanh.Value);

        if (!string.IsNullOrWhiteSpace(req.TrangThai))
        {
            goal.TrangThai = req.TrangThai.Trim().ToUpper();
        }
        else if ((goal.SoTienHienTai ?? 0m) >= goal.SoTienMucTieu)
        {
            goal.TrangThai = "HOAN_THANH";
        }
        else
        {
            goal.TrangThai = "DANG_THUC_HIEN";
        }

        await _context.SaveChangesAsync();
        return Ok(goal);
    }

    // DELETE: api/MucTieu/1
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var goal = await _context.MucTieuTietKiems.FindAsync(id);
        if (goal == null)
            return NotFound(new { message = "Không tìm thấy mục tiêu tiết kiệm." });

        var histories = await _context.LichSuMucTieus
            .Where(h => h.MaMucTieu == id)
            .ToListAsync();

        if (histories.Count > 0)
            _context.LichSuMucTieus.RemoveRange(histories);

        _context.MucTieuTietKiems.Remove(goal);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    public record NapTienRequest(decimal SoTien, string? GhiChu);

    // POST: api/MucTieu/1/nap-tien
    [HttpPost("{id:int}/nap-tien")]
    public async Task<ActionResult> NapTien(int id, [FromBody] NapTienRequest req)
    {
        if (req.SoTien <= 0)
            return BadRequest(new { message = "Số tiền gửi vào mục tiêu phải lớn hơn 0." });

        try
        {
            var goal = await _context.MucTieuTietKiems.FindAsync(id);
            if (goal == null)
                return NotFound(new { message = "Không tìm thấy mục tiêu tiết kiệm." });

            goal.SoTienHienTai = (goal.SoTienHienTai ?? 0m) + req.SoTien;
            if (goal.SoTienHienTai >= goal.SoTienMucTieu)
            {
                goal.TrangThai = "HOAN_THANH";
            }

            _context.LichSuMucTieus.Add(new LichSuMucTieu
            {
                MaMucTieu = id,
                SoTienGui = req.SoTien,
                GhiChu = string.IsNullOrWhiteSpace(req.GhiChu) ? "Gửi thêm tiền tiết kiệm" : req.GhiChu.Trim(),
                NgayTao = DateTime.Now
            });

            await _context.SaveChangesAsync();

            return Ok(new
            {
                goal.MaMucTieu,
                goal.TenMucTieu,
                goal.SoTienMucTieu,
                goal.SoTienHienTai,
                goal.HanHoanThanh,
                goal.TrangThai
            });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new
            {
                message = ex.InnerException?.Message ?? ex.Message
            });
        }
    }
}