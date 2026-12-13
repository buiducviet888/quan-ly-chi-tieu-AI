using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QuanLyChiTieuAI.Api.Data;

namespace QuanLyChiTieuAI.Api.Controllers;

[Route("api/[controller]")]
[ApiController]
public class ViController : ControllerBase
{
    private readonly QuanLyChiTieuAIDbContext _context;

    public ViController(QuanLyChiTieuAIDbContext context)
    {
        _context = context;
    }

    // GET: api/Vi?maNguoiDung=1
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] int maNguoiDung = 1)
    {
        var items = await _context.ViTiens
            .Where(v => v.MaNguoiDung == maNguoiDung && (v.DangHoatDong == null || v.DangHoatDong == true))
            .OrderBy(v => v.MaVi)
            .Select(v => new
            {
                v.MaVi,
                v.TenVi,
                v.LoaiVi,
                v.SoDu
            })
            .ToListAsync();

        return Ok(items);
    }
}