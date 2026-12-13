using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;
using QuanLyChiTieuAI.Api.Lenh;

namespace QuanLyChiTieuAI.Api.Data;

public partial class QuanLyChiTieuAIDbContext : DbContext
{
    public QuanLyChiTieuAIDbContext(DbContextOptions<QuanLyChiTieuAIDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<CanhBaoAi> CanhBaoAis { get; set; }

    public virtual DbSet<DanhMuc> DanhMucs { get; set; }

    public virtual DbSet<GiaoDich> GiaoDiches { get; set; }

    public virtual DbSet<GiaoDichDinhKy> GiaoDichDinhKies { get; set; }

    public virtual DbSet<LichSuChatAi> LichSuChatAis { get; set; }

    public virtual DbSet<LichSuMucTieu> LichSuMucTieus { get; set; }

    public virtual DbSet<MucTieuTietKiem> MucTieuTietKiems { get; set; }

    public virtual DbSet<NganSach> NganSaches { get; set; }

    public virtual DbSet<NguoiDung> NguoiDungs { get; set; }

    public virtual DbSet<ViTien> ViTiens { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<CanhBaoAi>(entity =>
        {
            entity.HasKey(e => e.MaCanhBao).HasName("PK__CanhBaoA__73C23D9351E4854B");

            entity.ToTable("CanhBaoAI");

            entity.Property(e => e.DaDoc).HasDefaultValue(false);
            entity.Property(e => e.LoaiCanhBao)
                .HasMaxLength(30)
                .IsUnicode(false);
            entity.Property(e => e.NgayTao)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.TieuDe).HasMaxLength(200);

            entity.HasOne(d => d.MaDanhMucLienQuanNavigation).WithMany(p => p.CanhBaoAis)
                .HasForeignKey(d => d.MaDanhMucLienQuan)
                .HasConstraintName("FK__CanhBaoAI__MaDan__7F2BE32F");

            entity.HasOne(d => d.MaNguoiDungNavigation).WithMany(p => p.CanhBaoAis)
                .HasForeignKey(d => d.MaNguoiDung)
                .HasConstraintName("FK__CanhBaoAI__MaNgu__7E37BEF6");
        });

        modelBuilder.Entity<DanhMuc>(entity =>
        {
            entity.HasKey(e => e.MaDanhMuc).HasName("PK__DanhMuc__B37508877EC112EA");

            entity.ToTable("DanhMuc");

            entity.Property(e => e.BieuTuong)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.LoaiDanhMuc)
                .HasMaxLength(10)
                .IsUnicode(false);
            entity.Property(e => e.MaMau)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.NhomQuyTac)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("THIET_YEU");
            entity.Property(e => e.TenDanhMuc).HasMaxLength(100);

            entity.HasOne(d => d.MaNguoiDungNavigation).WithMany(p => p.DanhMucs)
                .HasForeignKey(d => d.MaNguoiDung)
                .HasConstraintName("FK__DanhMuc__MaNguoi__5629CD9C");
        });

        modelBuilder.Entity<GiaoDich>(entity =>
        {
            entity.HasKey(e => e.MaGiaoDich).HasName("PK__GiaoDich__0A2A24EB049994EC");

            entity.ToTable("GiaoDich");

            entity.HasIndex(e => new { e.MaNguoiDung, e.MaDanhMuc }, "IX_GiaoDich_NguoiDung_DanhMuc");

            entity.HasIndex(e => new { e.MaNguoiDung, e.NgayGiaoDich }, "IX_GiaoDich_NguoiDung_Ngay").IsDescending(false, true);

            entity.Property(e => e.CauNhapGocAi)
                .HasMaxLength(500)
                .HasColumnName("CauNhapGocAI");
            entity.Property(e => e.ChiTieuBatThuong).HasDefaultValue(false);
            entity.Property(e => e.DoAitao)
                .HasDefaultValue(false)
                .HasColumnName("DoAITao");
            entity.Property(e => e.GhiChu).HasMaxLength(255);
            entity.Property(e => e.LoaiGiaoDich)
                .HasMaxLength(10)
                .IsUnicode(false);
            entity.Property(e => e.NgayGiaoDich)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.NgayTao)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.SoTien).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.MaDanhMucNavigation).WithMany(p => p.GiaoDiches)
                .HasForeignKey(d => d.MaDanhMuc)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__GiaoDich__MaDanh__5DCAEF64");

            entity.HasOne(d => d.MaNguoiDungNavigation).WithMany(p => p.GiaoDiches)
                .HasForeignKey(d => d.MaNguoiDung)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__GiaoDich__MaNguo__5BE2A6F2");

            entity.HasOne(d => d.MaViNavigation).WithMany(p => p.GiaoDiches)
                .HasForeignKey(d => d.MaVi)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__GiaoDich__MaVi__5CD6CB2B");
        });

        modelBuilder.Entity<GiaoDichDinhKy>(entity =>
        {
            entity.HasKey(e => e.MaDinhKy).HasName("PK__GiaoDich__4A678D4CF7B5C5E1");

            entity.ToTable("GiaoDichDinhKy");

            entity.Property(e => e.DangHoatDong).HasDefaultValue(true);
            entity.Property(e => e.LoaiGiaoDich)
                .HasMaxLength(10)
                .IsUnicode(false);
            entity.Property(e => e.SoTien).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.TanSuat)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.TenKhoanDinhKy).HasMaxLength(150);

            entity.HasOne(d => d.MaDanhMucNavigation).WithMany(p => p.GiaoDichDinhKies)
                .HasForeignKey(d => d.MaDanhMuc)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__GiaoDichD__MaDan__787EE5A0");

            entity.HasOne(d => d.MaNguoiDungNavigation).WithMany(p => p.GiaoDichDinhKies)
                .HasForeignKey(d => d.MaNguoiDung)
                .HasConstraintName("FK__GiaoDichD__MaNgu__76969D2E");

            entity.HasOne(d => d.MaViNavigation).WithMany(p => p.GiaoDichDinhKies)
                .HasForeignKey(d => d.MaVi)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__GiaoDichDi__MaVi__778AC167");
        });

        modelBuilder.Entity<LichSuChatAi>(entity =>
        {
            entity.HasKey(e => e.MaChat).HasName("PK__LichSuCh__1B56CB6B96705BB4");

            entity.ToTable("LichSuChatAI");

            entity.Property(e => e.NgayTao)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.VaiTro)
                .HasMaxLength(15)
                .IsUnicode(false);

            entity.HasOne(d => d.MaNguoiDungNavigation).WithMany(p => p.LichSuChatAis)
                .HasForeignKey(d => d.MaNguoiDung)
                .HasConstraintName("FK__LichSuCha__MaNgu__03F0984C");
        });

        modelBuilder.Entity<LichSuMucTieu>(entity =>
        {
            entity.HasKey(e => e.MaLichSu);

            entity.ToTable("LichSuMucTieu");

            entity.Property(e => e.GhiChu).HasMaxLength(255);
            entity.Property(e => e.NgayTao)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.SoTienGui).HasColumnType("decimal(18, 2)");

            entity.HasOne(d => d.MaMucTieuNavigation).WithMany(p => p.LichSuMucTieus)
                .HasForeignKey(d => d.MaMucTieu)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("FK_LichSuMucTieu_MucTieu");
        });

        modelBuilder.Entity<MucTieuTietKiem>(entity =>
        {
            entity.HasKey(e => e.MaMucTieu).HasName("PK__MucTieuT__E587A3290DB95775");

            entity.ToTable("MucTieuTietKiem");

            entity.Property(e => e.NgayTao)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.SoTienHienTai)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 2)");
            entity.Property(e => e.SoTienMucTieu).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.TenMucTieu).HasMaxLength(150);
            entity.Property(e => e.TrangThai)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("DANG_THUC_HIEN");

            entity.HasOne(d => d.MaNguoiDungNavigation).WithMany(p => p.MucTieuTietKiems)
                .HasForeignKey(d => d.MaNguoiDung)
                .HasConstraintName("FK__MucTieuTi__MaNgu__6EF57B66");
        });

        modelBuilder.Entity<NganSach>(entity =>
        {
            entity.HasKey(e => e.MaNganSach).HasName("PK__NganSach__E8A10D32D32290C6");

            entity.ToTable("NganSach");

            entity.HasIndex(e => new { e.MaNguoiDung, e.MaDanhMuc, e.Thang, e.Nam }, "UQ_NguoiDung_DanhMuc_Thang").IsUnique();

            entity.Property(e => e.HanMucChiTieu).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.NgayTao)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.PhanTramCanhBao).HasDefaultValue(80);

            entity.HasOne(d => d.MaDanhMucNavigation).WithMany(p => p.NganSaches)
                .HasForeignKey(d => d.MaDanhMuc)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__NganSach__MaDanh__68487DD7");

            entity.HasOne(d => d.MaNguoiDungNavigation).WithMany(p => p.NganSaches)
                .HasForeignKey(d => d.MaNguoiDung)
                .HasConstraintName("FK__NganSach__MaNguo__6754599E");
        });

        modelBuilder.Entity<NguoiDung>(entity =>
        {
            entity.HasKey(e => e.MaNguoiDung).HasName("PK__NguoiDun__C539D762A2931A16");

            entity.ToTable("NguoiDung");

            entity.HasIndex(e => e.Email, "UQ__NguoiDun__A9D10534D9E5E37F").IsUnique();

            entity.Property(e => e.DonViTienTe)
                .HasMaxLength(10)
                .IsUnicode(false)
                .HasDefaultValue("VND");
            entity.Property(e => e.Email)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.HoTen).HasMaxLength(100);
            entity.Property(e => e.MatKhauHash)
                .HasMaxLength(255)
                .IsUnicode(false);
            entity.Property(e => e.NgayTao)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.ThuNhapMucTieuThang)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 2)");
        });

        modelBuilder.Entity<ViTien>(entity =>
        {
            entity.HasKey(e => e.MaVi).HasName("PK__ViTien__27251013A58F3F78");

            entity.ToTable("ViTien");

            entity.Property(e => e.DangHoatDong).HasDefaultValue(true);
            entity.Property(e => e.LoaiVi)
                .HasMaxLength(30)
                .IsUnicode(false);
            entity.Property(e => e.NgayTao)
                .HasDefaultValueSql("(getdate())")
                .HasColumnType("datetime");
            entity.Property(e => e.SoDu)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 2)");
            entity.Property(e => e.TenVi).HasMaxLength(100);

            entity.HasOne(d => d.MaNguoiDungNavigation).WithMany(p => p.ViTiens)
                .HasForeignKey(d => d.MaNguoiDung)
                .HasConstraintName("FK__ViTien__MaNguoiD__5070F446");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}