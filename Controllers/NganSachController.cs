using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QuanLyChiTieuAI.Api.Data;
using QuanLyChiTieuAI.Api.Lenh;

namespace QuanLyChiTieuAI.Api.Controllers;

[Route("api/[controller]")]
[ApiController]
public class NganSachController : ControllerBase
{
    private readonly QuanLyChiTieuAIDbContext _context;

    public NganSachController(QuanLyChiTieuAIDbContext context)
    {
        _context = context;
    }

    // GET: api/NganSach?maNguoiDung=1&thang=11&nam=2026
    [HttpGet]
    public async Task<ActionResult<IEnumerable<NganSach>>> GetAll(
        [FromQuery] int maNguoiDung = 1,
        [FromQuery] int thang = 11,
        [FromQuery] int nam = 2026)
    {
        var items = await _context.NganSaches
            .Where(n => n.MaNguoiDung == maNguoiDung && n.Thang == thang && n.Nam == nam)
            .OrderBy(n => n.MaDanhMuc)
            .ToListAsync();

        return Ok(items);
    }

    public record CapNhatNganSachRequest(
        int MaNguoiDung,
        int MaDanhMuc,
        int Thang,
        int Nam,
        decimal HanMucChiTieu,
        int? PhanTramCanhBao
    );

    // PUT: api/NganSach
    [HttpPut]
    public async Task<ActionResult<NganSach>> Upsert([FromBody] CapNhatNganSachRequest req)
    {
        if (req.HanMucChiTieu < 0)
            return BadRequest(new { message = "Hạn mức chi tiêu không được âm." });

        var existing = await _context.NganSaches.FirstOrDefaultAsync(n =>
            n.MaNguoiDung == req.MaNguoiDung &&
            n.MaDanhMuc == req.MaDanhMuc &&
            n.Thang == req.Thang &&
            n.Nam == req.Nam);

        if (existing != null)
        {
            existing.HanMucChiTieu = req.HanMucChiTieu;
            if (req.PhanTramCanhBao.HasValue)
                existing.PhanTramCanhBao = req.PhanTramCanhBao.Value;
        }
        else
        {
            existing = new NganSach
            {
                MaNguoiDung = req.MaNguoiDung,
                MaDanhMuc = req.MaDanhMuc,
                Thang = req.Thang,
                Nam = req.Nam,
                HanMucChiTieu = req.HanMucChiTieu,
                PhanTramCanhBao = req.PhanTramCanhBao ?? 80,
                NgayTao = DateTime.Now
            };
            _context.NganSaches.Add(existing);
        }

        await _context.SaveChangesAsync();
        return Ok(existing);
    }

    // DELETE: api/NganSach/{id}
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteById(int id)
    {
        var entity = await _context.NganSaches.FindAsync(id);
        if (entity == null) return NotFound();

        _context.NganSaches.Remove(entity);
        await _context.SaveChangesAsync();
        return NoContent();
    }

    // DELETE: api/NganSach?maNguoiDung=1&maDanhMuc=6&thang=12&nam=2026
    [HttpDelete]
    public async Task<IActionResult> DeleteByPeriod(
        [FromQuery] int maNguoiDung,
        [FromQuery] int maDanhMuc,
        [FromQuery] int thang,
        [FromQuery] int nam)
    {
        var entity = await _context.NganSaches.FirstOrDefaultAsync(x =>
            x.MaNguoiDung == maNguoiDung &&
            x.MaDanhMuc == maDanhMuc &&
            x.Thang == thang &&
            x.Nam == nam);

        if (entity == null) return NotFound();

        _context.NganSaches.Remove(entity);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}