using System;
using System.Collections.Generic;

namespace QuanLyChiTieuAI.Api.Lenh;

public partial class GiaoDich
{
    public int MaGiaoDich { get; set; }

    public int MaNguoiDung { get; set; }

    public int MaVi { get; set; }

    public int MaDanhMuc { get; set; }
    public int? MaDinhKy { get; set; }
    public decimal SoTien { get; set; }

    public string LoaiGiaoDich { get; set; } = null!;

    public DateTime NgayGiaoDich { get; set; }

    public string? GhiChu { get; set; }

    public string? CauNhapGocAi { get; set; }

    public bool? DoAitao { get; set; }

    public bool? ChiTieuBatThuong { get; set; }

    public DateTime? NgayTao { get; set; }

    public virtual DanhMuc MaDanhMucNavigation { get; set; } = null!;

    public virtual NguoiDung MaNguoiDungNavigation { get; set; } = null!;

    public virtual ViTien MaViNavigation { get; set; } = null!;
}
