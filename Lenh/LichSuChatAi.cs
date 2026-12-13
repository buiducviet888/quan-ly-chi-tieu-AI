using System;
using System.Collections.Generic;

namespace QuanLyChiTieuAI.Api.Lenh;

public partial class LichSuChatAi
{
    public int MaChat { get; set; }

    public int MaNguoiDung { get; set; }

    public string VaiTro { get; set; } = null!;

    public string NoiDungTinNhan { get; set; } = null!;

    public DateTime? NgayTao { get; set; }

    public virtual NguoiDung MaNguoiDungNavigation { get; set; } = null!;
}
