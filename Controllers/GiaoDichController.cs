using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QuanLyChiTieuAI.Api.Data;
using QuanLyChiTieuAI.Api.Lenh;

namespace QuanLyChiTieuAI.Api.Controllers;

public class GiaoDichCreateDto
{
    public int MaNguoiDung { get; set; } = 1;
    public int MaVi { get; set; } = 1;
    public int MaDanhMuc { get; set; } = 1;
    public decimal SoTien { get; set; }
    public string LoaiGiaoDich { get; set; } = "CHI";
    public DateTime NgayGiaoDich { get; set; }
    public string? GhiChu { get; set; }
    public bool? DoAitao { get; set; }
    public bool? ChiTieuBatThuong { get; set; }
}

[Route("api/[controller]")]
[ApiController]
public class GiaoDichController : ControllerBase
{
    private readonly QuanLyChiTieuAIDbContext _context;

    public GiaoDichController(QuanLyChiTieuAIDbContext context)
    {
        _context = context;
    }

    // GET: api/GiaoDich?maNguoiDung=1
    [HttpGet]
    public async Task<ActionResult<IEnumerable<GiaoDich>>> GetAll([FromQuery] int maNguoiDung = 1)
    {
        var items = await _context.GiaoDiches
            .Where(g => g.MaNguoiDung == maNguoiDung)
            .OrderByDescending(g => g.NgayGiaoDich)
            .ToListAsync();

        return Ok(items);
    }

    // POST: api/GiaoDich
    [HttpPost]
    public async Task<ActionResult<GiaoDich>> Create([FromBody] GiaoDichCreateDto input)
    {
        if (input.SoTien <= 0)
            return BadRequest(new { message = "Số tiền phải lớn hơn 0." });

        var entity = new GiaoDich
        {
            MaNguoiDung = input.MaNguoiDung > 0 ? input.MaNguoiDung : 1,
            MaVi = input.MaVi > 0 ? input.MaVi : 1,
            MaDanhMuc = input.MaDanhMuc > 0 ? input.MaDanhMuc : 1,
            SoTien = input.SoTien,
            LoaiGiaoDich = string.IsNullOrWhiteSpace(input.LoaiGiaoDich) ? "CHI" : input.LoaiGiaoDich.Trim().ToUpper(),
            NgayGiaoDich = input.NgayGiaoDich == default ? DateTime.Now : input.NgayGiaoDich,
            GhiChu = input.GhiChu,
            DoAitao = input.DoAitao ?? false,
            ChiTieuBatThuong = input.ChiTieuBatThuong ?? false,
            NgayTao = DateTime.Now
        };

        _context.GiaoDiches.Add(entity);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetAll), new { maNguoiDung = entity.MaNguoiDung }, entity);
    }

    // PUT: api/GiaoDich/5
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] GiaoDichCreateDto input)
    {
        var existing = await _context.GiaoDiches.FindAsync(id);
        if (existing == null)
            return NotFound(new { message = "Không tìm thấy giao dịch." });

        existing.MaVi = input.MaVi > 0 ? input.MaVi : existing.MaVi;
        existing.MaDanhMuc = input.MaDanhMuc > 0 ? input.MaDanhMuc : existing.MaDanhMuc;
        existing.SoTien = input.SoTien > 0 ? input.SoTien : existing.SoTien;
        existing.LoaiGiaoDich = string.IsNullOrWhiteSpace(input.LoaiGiaoDich)
            ? existing.LoaiGiaoDich
            : input.LoaiGiaoDich.Trim().ToUpper();
        existing.NgayGiaoDich = input.NgayGiaoDich == default ? existing.NgayGiaoDich : input.NgayGiaoDich;
        existing.GhiChu = input.GhiChu;
        existing.DoAitao = input.DoAitao ?? existing.DoAitao;
        existing.ChiTieuBatThuong = input.ChiTieuBatThuong ?? existing.ChiTieuBatThuong;

        await _context.SaveChangesAsync();
        return Ok(existing);
    }

    // DELETE: api/GiaoDich/5
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var existing = await _context.GiaoDiches.FindAsync(id);
        if (existing == null)
            return NotFound(new { message = "Không tìm thấy giao dịch." });

        _context.GiaoDiches.Remove(existing);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}