import { useEffect, useState } from "react";

const danhGiaMatKhauMoi = (pwd = "") => ({
    doDai: pwd.length >= 6,
    chuHoa: /[A-Z]/.test(pwd),
    chuThuong: /[a-z]/.test(pwd),
    chuSo: /\d/.test(pwd),
    kyTuDacBiet: /[^A-Za-z0-9]/.test(pwd),
});

export default function UserSecurityModal({
    open,
    onClose,
    apiBase,
    maNguoiDung,
    userInfo,
    onProfileUpdated,
}) {
    const [tab, setTab] = useState("profile"); // "profile" | "password"

    const [hoTen, setHoTen] = useState("");
    const [donViTienTe, setDonViTienTe] = useState("VND");
    const [thuNhapMucTieu, setThuNhapMucTieu] = useState("");
    const [savingProfile, setSavingProfile] = useState(false);

    const [matKhauCu, setMatKhauCu] = useState("");
    const [matKhauMoi, setMatKhauMoi] = useState("");
    const [xacNhanMatKhau, setXacNhanMatKhau] = useState("");
    const [showPass, setShowPass] = useState(false);
    const [savingPass, setSavingPass] = useState(false);

    const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });

    useEffect(() => {
        if (open && userInfo) {
            setHoTen(userInfo.hoTen || "");
            setDonViTienTe(userInfo.donViTienTe || "VND");
            setThuNhapMucTieu(String(userInfo.thuNhapMucTieuThang ?? 0));
            setMatKhauCu("");
            setMatKhauMoi("");
            setXacNhanMatKhau("");
            setStatusMsg({ type: "", text: "" });
        }
    }, [open, userInfo]);

    if (!open) return null;

    const luuThongTin = async (e) => {
        e.preventDefault();
        if (!hoTen.trim()) {
            setStatusMsg({ type: "error", text: "Vui lòng nhập họ tên." });
            return;
        }
        setSavingProfile(true);
        setStatusMsg({ type: "", text: "" });
        try {
            const res = await fetch(`${apiBase}/NguoiDung/${maNguoiDung}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    hoTen: hoTen.trim(),
                    donViTienTe,
                    thuNhapMucTieuThang: Number(thuNhapMucTieu) || 0,
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);

            setStatusMsg({ type: "success", text: "Đã lưu thông tin cá nhân!" });
            await onProfileUpdated?.();
        } catch (err) {
            setStatusMsg({ type: "error", text: err.message || "Lỗi cập nhật thông tin." });
        } finally {
            setSavingProfile(false);
        }
    };

    const xuLyDoiMatKhau = async (e) => {
        e.preventDefault();
        if (!matKhauCu || !matKhauMoi) {
            setStatusMsg({ type: "error", text: "Vui lòng nhập đầy đủ mật khẩu." });
            return;
        }

        const check = danhGiaMatKhauMoi(matKhauMoi);
        if (!check.doDai || !check.chuHoa || !check.chuThuong || !check.chuSo || !check.kyTuDacBiet) {
            setStatusMsg({
                type: "error",
                text: "Mật khẩu mới cần tối thiểu 6 ký tự, gồm 1 chữ hoa, 1 chữ thường, 1 số và 1 ký tự đặc biệt.",
            });
            return;
        }

        if (matKhauMoi !== xacNhanMatKhau) {
            setStatusMsg({ type: "error", text: "Xác nhận mật khẩu mới không khớp." });
            return;
        }

        setSavingPass(true);
        setStatusMsg({ type: "", text: "" });
        try {
            const res = await fetch(`${apiBase}/NguoiDung/${maNguoiDung}/doi-mat-khau`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    matKhauCu,
                    matKhauMoi,
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);

            setMatKhauCu("");
            setMatKhauMoi("");
            setXacNhanMatKhau("");
            setStatusMsg({ type: "success", text: "Đổi mật khẩu thành công!" });
        } catch (err) {
            setStatusMsg({ type: "error", text: err.message || "Đổi mật khẩu thất bại." });
        } finally {
            setSavingPass(false);
        }
    };

    const passCheck = danhGiaMatKhauMoi(matKhauMoi);
    const passRules = [
        { ok: passCheck.doDai, label: "Ít nhất 6 ký tự" },
        { ok: passCheck.chuHoa, label: "1 chữ hoa (A-Z)" },
        { ok: passCheck.chuThuong, label: "1 chữ thường (a-z)" },
        { ok: passCheck.chuSo, label: "1 chữ số (0-9)" },
        { ok: passCheck.kyTuDacBiet, label: "1 ký tự đặc biệt (@, #, !...)" },
    ];

    return (
        <div
            onClick={onClose}
            style={{
                position: "fixed",
                inset: 0,
                background: "rgba(15, 23, 42, 0.55)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 1100,
                padding: 16,
            }}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                style={{
                    width: 460,
                    maxWidth: "100%",
                    background: "#ffffff",
                    borderRadius: 18,
                    boxShadow: "0 24px 60px rgba(15, 23, 42, 0.3)",
                    overflow: "hidden",
                    border: "1px solid #cbd5e1",
                }}
            >
                <div
                    style={{
                        padding: "16px 20px",
                        background: "linear-gradient(135deg, #1e3a8a, #3b82f6)",
                        color: "#ffffff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                    }}
                >
                    <div>
                        <div style={{ fontWeight: 800, fontSize: 16 }}>
                            👤 Tài khoản & Bảo mật cá nhân
                        </div>
                        <div style={{ fontSize: 12, opacity: 0.9 }}>
                            {userInfo?.email || "Quản lý hồ sơ người dùng"}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        style={{
                            background: "rgba(255,255,255,0.2)",
                            border: "none",
                            color: "#fff",
                            width: 32,
                            height: 32,
                            borderRadius: 8,
                            cursor: "pointer",
                            fontWeight: 700,
                        }}
                    >
                        ✕
                    </button>
                </div>

                <div
                    style={{
                        display: "flex",
                        gap: 8,
                        padding: "12px 20px 0",
                        borderBottom: "1px solid #e2e8f0",
                    }}
                >
                    <button
                        type="button"
                        onClick={() => {
                            setTab("profile");
                            setStatusMsg({ type: "", text: "" });
                        }}
                        style={{
                            padding: "8px 14px",
                            border: "none",
                            background: "transparent",
                            borderBottom: tab === "profile" ? "3px solid #2563eb" : "3px solid transparent",
                            color: tab === "profile" ? "#1d4ed8" : "#64748b",
                            fontWeight: 700,
                            cursor: "pointer",
                        }}
                    >
                        Thông tin cá nhân
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setTab("password");
                            setStatusMsg({ type: "", text: "" });
                        }}
                        style={{
                            padding: "8px 14px",
                            border: "none",
                            background: "transparent",
                            borderBottom: tab === "password" ? "3px solid #2563eb" : "3px solid transparent",
                            color: tab === "password" ? "#1d4ed8" : "#64748b",
                            fontWeight: 700,
                            cursor: "pointer",
                        }}
                    >
                        🔒 Đổi mật khẩu
                    </button>
                </div>

                <div style={{ padding: 20 }}>
                    {statusMsg.text && (
                        <div
                            style={{
                                padding: "9px 12px",
                                borderRadius: 10,
                                marginBottom: 14,
                                fontSize: 13,
                                fontWeight: 600,
                                background: statusMsg.type === "error" ? "#fee2e2" : "#dcfce7",
                                color: statusMsg.type === "error" ? "#b91c1c" : "#15803d",
                            }}
                        >
                            {statusMsg.text}
                        </div>
                    )}

                    {tab === "profile" ? (
                        <form onSubmit={luuThongTin} style={{ display: "grid", gap: 12 }}>
                            <div className="input-group">
                                <label>Mã người dùng / Email</label>
                                <input
                                    type="text"
                                    disabled
                                    value={`#${userInfo?.maNguoiDung ?? maNguoiDung} · ${userInfo?.email || ""}`}
                                    style={{ background: "#f1f5f9", color: "#475569" }}
                                />
                            </div>

                            <div className="input-group">
                                <label>Họ và tên</label>
                                <input
                                    type="text"
                                    value={hoTen}
                                    onChange={(e) => setHoTen(e.target.value)}
                                />
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                                <div className="input-group">
                                    <label>Đơn vị tiền tệ</label>
                                    <select
                                        value={donViTienTe}
                                        onChange={(e) => setDonViTienTe(e.target.value)}
                                    >
                                        <option value="VND">VND (₫)</option>
                                        <option value="USD">USD ($)</option>
                                    </select>
                                </div>

                                <div className="input-group">
                                    <label>Thu nhập mục tiêu/tháng</label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="100000"
                                        value={thuNhapMucTieu}
                                        onChange={(e) => setThuNhapMucTieu(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div style={{ fontSize: 12, color: "#64748b" }}>
                                Ngày tạo tài khoản:{" "}
                                <strong>
                                    {userInfo?.ngayTao
                                        ? new Date(userInfo.ngayTao).toLocaleDateString("vi-VN")
                                        : "-"}
                                </strong>
                            </div>

                            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 }}>
                                <button type="button" className="btn-cancel" onClick={onClose}>
                                    Đóng
                                </button>
                                <button type="submit" className="btn-save" disabled={savingProfile}>
                                    {savingProfile ? "Đang lưu..." : "Lưu thông tin"}
                                </button>
                            </div>
                        </form>
                    ) : (
                        <form onSubmit={xuLyDoiMatKhau} style={{ display: "grid", gap: 12 }}>
                            <div className="input-group">
                                <label>Mật khẩu hiện tại</label>
                                <input
                                    type={showPass ? "text" : "password"}
                                    placeholder="Nhập mật khẩu hiện tại"
                                    value={matKhauCu}
                                    onChange={(e) => setMatKhauCu(e.target.value)}
                                />
                            </div>

                            <div className="input-group">
                                <label>Mật khẩu mới</label>
                                <input
                                    type={showPass ? "text" : "password"}
                                    placeholder="VD: Viet@2026"
                                    value={matKhauMoi}
                                    onChange={(e) => setMatKhauMoi(e.target.value)}
                                />
                                <div
                                    style={{
                                        display: "flex",
                                        flexWrap: "wrap",
                                        gap: "6px 12px",
                                        fontSize: 12,
                                        marginTop: 6,
                                    }}
                                >
                                    {passRules.map((it) => (
                                        <span
                                            key={it.label}
                                            style={{
                                                color: it.ok ? "#15803d" : "#64748b",
                                                fontWeight: it.ok ? 700 : 500,
                                            }}
                                        >
                                            {it.ok ? "✓" : "○"} {it.label}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            <div className="input-group">
                                <label>Xác nhận mật khẩu mới</label>
                                <input
                                    type={showPass ? "text" : "password"}
                                    placeholder="Nhập lại mật khẩu mới"
                                    value={xacNhanMatKhau}
                                    onChange={(e) => setXacNhanMatKhau(e.target.value)}
                                />
                            </div>

                            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "#475569", cursor: "pointer" }}>
                                <input
                                    type="checkbox"
                                    checked={showPass}
                                    onChange={(e) => setShowPass(e.target.checked)}
                                />
                                Hiện mật khẩu
                            </label>

                            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 }}>
                                <button type="button" className="btn-cancel" onClick={onClose}>
                                    Đóng
                                </button>
                                <button type="submit" className="btn-save" disabled={savingPass}>
                                    {savingPass ? "Đang đổi..." : "Cập nhật mật khẩu"}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}