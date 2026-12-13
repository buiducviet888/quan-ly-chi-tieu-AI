using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QuanLyChiTieuAI.Api.Data;
using QuanLyChiTieuAI.Api.Lenh;

namespace QuanLyChiTieuAI.Api.Controllers;

[Route("api/[controller]")]
[ApiController]
public class DanhMucController : ControllerBase
{
    private readonly QuanLyChiTieuAIDbContext _context;

    public DanhMucController(QuanLyChiTieuAIDbContext context)
    {
        _context = context;
    }

    public record TaoDanhMucRequest(
        int? MaNguoiDung,
        string TenDanhMuc,
        string? LoaiDanhMuc,
        string? NhomQuyTac,
        string? BieuTuong,
        string? MaMau
    );

    // GET: api/DanhMuc?maNguoiDung=1
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] int? maNguoiDung = 1)
    {
        var query = _context.DanhMucs.AsQueryable();

        if (maNguoiDung.HasValue)
        {
            query = query.Where(d => d.MaNguoiDung == null || d.MaNguoiDung == maNguoiDung.Value);
        }

        var items = await query
            .OrderBy(d => d.MaDanhMuc)
            .Select(d => new
            {
                d.MaDanhMuc,
                d.MaNguoiDung,
                d.TenDanhMuc,
                d.LoaiDanhMuc,
                d.NhomQuyTac,
                d.BieuTuong,
                d.MaMau
            })
            .ToListAsync();

        return Ok(items);
    }

    // POST: api/DanhMuc
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] TaoDanhMucRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.TenDanhMuc))
            return BadRequest(new { message = "Tên danh mục không được để trống." });

        var entity = new DanhMuc
        {
            MaNguoiDung = req.MaNguoiDung ?? 1,
            TenDanhMuc = req.TenDanhMuc.Trim(),
            LoaiDanhMuc = string.IsNullOrWhiteSpace(req.LoaiDanhMuc)
                ? "CHI"
                : req.LoaiDanhMuc.Trim().ToUpper(),
            NhomQuyTac = string.IsNullOrWhiteSpace(req.NhomQuyTac)
                ? "THIET_YEU"
                : req.NhomQuyTac.Trim().ToUpper(),
            BieuTuong = string.IsNullOrWhiteSpace(req.BieuTuong)
                ? "tag"
                : req.BieuTuong.Trim(),
            MaMau = string.IsNullOrWhiteSpace(req.MaMau)
                ? "#3b82f6"
                : req.MaMau.Trim()
        };

        _context.DanhMucs.Add(entity);
        await _context.SaveChangesAsync();

        return Ok(new
        {
            entity.MaDanhMuc,
            entity.MaNguoiDung,
            entity.TenDanhMuc,
            entity.LoaiDanhMuc,
            entity.NhomQuyTac,
            entity.BieuTuong,
            entity.MaMau
        });
    }
}