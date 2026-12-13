using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;

namespace QuanLyChiTieuAI.Api.Lenh;

public partial class MucTieuTietKiem
{
    public int MaMucTieu { get; set; }

    public int MaNguoiDung { get; set; }

    public string TenMucTieu { get; set; } = null!;

    public decimal SoTienMucTieu { get; set; }

    public decimal? SoTienHienTai { get; set; }

    public DateOnly HanHoanThanh { get; set; }

    public string? TrangThai { get; set; }

    public DateTime? NgayTao { get; set; }

    public virtual NguoiDung MaNguoiDungNavigation { get; set; } = null!;
    [InverseProperty(nameof(LichSuMucTieu.MaMucTieuNavigation))]
    public virtual ICollection<LichSuMucTieu> LichSuMucTieus { get; set; } = new List<LichSuMucTieu>();
}
