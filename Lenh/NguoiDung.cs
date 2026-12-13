using System;
using System.Collections.Generic;

namespace QuanLyChiTieuAI.Api.Lenh;

public partial class NguoiDung
{
    public int MaNguoiDung { get; set; }

    public string HoTen { get; set; } = null!;

    public string Email { get; set; } = null!;

    public string MatKhauHash { get; set; } = null!;

    public decimal? ThuNhapMucTieuThang { get; set; }

    public string? DonViTienTe { get; set; }

    public DateTime? NgayTao { get; set; }

    public virtual ICollection<CanhBaoAi> CanhBaoAis { get; set; } = new List<CanhBaoAi>();

    public virtual ICollection<DanhMuc> DanhMucs { get; set; } = new List<DanhMuc>();

    public virtual ICollection<GiaoDichDinhKy> GiaoDichDinhKies { get; set; } = new List<GiaoDichDinhKy>();

    public virtual ICollection<GiaoDich> GiaoDiches { get; set; } = new List<GiaoDich>();

    public virtual ICollection<LichSuChatAi> LichSuChatAis { get; set; } = new List<LichSuChatAi>();

    public virtual ICollection<MucTieuTietKiem> MucTieuTietKiems { get; set; } = new List<MucTieuTietKiem>();

    public virtual ICollection<NganSach> NganSaches { get; set; } = new List<NganSach>();

    public virtual ICollection<ViTien> ViTiens { get; set; } = new List<ViTien>();
}
