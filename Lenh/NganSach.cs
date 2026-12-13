using System;
using System.Collections.Generic;

namespace QuanLyChiTieuAI.Api.Lenh;

public partial class NganSach
{
    public int MaNganSach { get; set; }

    public int MaNguoiDung { get; set; }

    public int MaDanhMuc { get; set; }

    public decimal HanMucChiTieu { get; set; }

    public int Thang { get; set; }

    public int Nam { get; set; }

    public int? PhanTramCanhBao { get; set; }

    public DateTime? NgayTao { get; set; }

    public virtual DanhMuc MaDanhMucNavigation { get; set; } = null!;

    public virtual NguoiDung MaNguoiDungNavigation { get; set; } = null!;
}
