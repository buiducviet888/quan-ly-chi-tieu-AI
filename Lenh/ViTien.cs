using System;
using System.Collections.Generic;

namespace QuanLyChiTieuAI.Api.Lenh;

public partial class ViTien
{
    public int MaVi { get; set; }

    public int MaNguoiDung { get; set; }

    public string TenVi { get; set; } = null!;

    public string LoaiVi { get; set; } = null!;

    public decimal? SoDu { get; set; }

    public bool? DangHoatDong { get; set; }

    public DateTime? NgayTao { get; set; }

    public virtual ICollection<GiaoDichDinhKy> GiaoDichDinhKies { get; set; } = new List<GiaoDichDinhKy>();

    public virtual ICollection<GiaoDich> GiaoDiches { get; set; } = new List<GiaoDich>();

    public virtual NguoiDung MaNguoiDungNavigation { get; set; } = null!;
}
