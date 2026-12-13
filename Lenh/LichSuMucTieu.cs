using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace QuanLyChiTieuAI.Api.Lenh;

[Table("LichSuMucTieu")]
public partial class LichSuMucTieu
{
    [Key]
    public int MaLichSu { get; set; }

    public int MaMucTieu { get; set; }

    [Column(TypeName = "decimal(18, 2)")]
    public decimal SoTienGui { get; set; }

    [StringLength(255)]
    public string? GhiChu { get; set; }

    public DateTime NgayTao { get; set; }

    [ForeignKey(nameof(MaMucTieu))]
    [InverseProperty(nameof(MucTieuTietKiem.LichSuMucTieus))]
    public virtual MucTieuTietKiem MaMucTieuNavigation { get; set; } = null!;
}