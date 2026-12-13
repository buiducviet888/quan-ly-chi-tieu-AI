using System;
using System.Collections.Generic;

namespace QuanLyChiTieuAI.Api.Lenh;

public partial class CanhBaoAi
{
    public int MaCanhBao { get; set; }

    public int MaNguoiDung { get; set; }

    public string LoaiCanhBao { get; set; } = null!;

    public string TieuDe { get; set; } = null!;

    public string NoiDung { get; set; } = null!;

    public int? MaDanhMucLienQuan { get; set; }

    public bool? DaDoc { get; set; }

    public DateTime? NgayTao { get; set; }

    public virtual DanhMuc? MaDanhMucLienQuanNavigation { get; set; }

    public virtual NguoiDung MaNguoiDungNavigation { get; set; } = null!;
}
