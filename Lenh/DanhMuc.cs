using System;
using System.Collections.Generic;

namespace QuanLyChiTieuAI.Api.Lenh;

public partial class DanhMuc
{
    public int MaDanhMuc { get; set; }

    public int? MaNguoiDung { get; set; }

    public string TenDanhMuc { get; set; } = null!;

    public string LoaiDanhMuc { get; set; } = null!;

    public string? NhomQuyTac { get; set; }

    public string? BieuTuong { get; set; }

    public string? MaMau { get; set; }

    public virtual ICollection<CanhBaoAi> CanhBaoAis { get; set; } = new List<CanhBaoAi>();

    public virtual ICollection<GiaoDichDinhKy> GiaoDichDinhKies { get; set; } = new List<GiaoDichDinhKy>();

    public virtual ICollection<GiaoDich> GiaoDiches { get; set; } = new List<GiaoDich>();

    public virtual NguoiDung? MaNguoiDungNavigation { get; set; }

    public virtual ICollection<NganSach> NganSaches { get; set; } = new List<NganSach>();
}
