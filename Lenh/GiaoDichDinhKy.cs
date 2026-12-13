using System;
using System.Collections.Generic;

namespace QuanLyChiTieuAI.Api.Lenh;

public partial class GiaoDichDinhKy
{
    public int MaDinhKy { get; set; }

    public int MaNguoiDung { get; set; }

    public int MaVi { get; set; }

    public int MaDanhMuc { get; set; }

    public string TenKhoanDinhKy { get; set; } = null!;

    public decimal SoTien { get; set; }

    public string LoaiGiaoDich { get; set; } = null!;

    public string TanSuat { get; set; } = null!;

    public DateOnly NgayChayTiepTheo { get; set; }

    public bool? DangHoatDong { get; set; }

    public virtual DanhMuc MaDanhMucNavigation { get; set; } = null!;

    public virtual NguoiDung MaNguoiDungNavigation { get; set; } = null!;

    public virtual ViTien MaViNavigation { get; set; } = null!;
}
