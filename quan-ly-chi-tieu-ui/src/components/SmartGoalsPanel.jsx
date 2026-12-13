import { useMemo, useState } from "react";
import { parseSoTienTuDo, phanTichMucTieuThongMinh } from "../utils/financeAiEngine";

function toDateInputValue(rawDate) {
    if (!rawDate) return "";
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) return "";
    return d.toISOString().slice(0, 10);
}

export default function SmartGoalsPanel({
    apiBase,
    maNguoiDung,
    mucTieus = [],
    lichSuGuiMap = {},
    tongThuThang = 0,
    tongChiThang = 0,
    onReloadAll,
    onError,
}) {
    const [tenMucTieu, setTenMucTieu] = useState("");
    const [soTienMucTieu, setSoTienMucTieu] = useState("");
    const [hanHoanThanh, setHanHoanThanh] = useState("2026-12-31");
    const [dangTao, setDangTao] = useState(false);

    const [editingId, setEditingId] = useState(null);
    const [editTen, setEditTen] = useState("");
    const [editSoTien, setEditSoTien] = useState("");
    const [editHan, setEditHan] = useState("");
    const [dangSua, setDangSua] = useState(false);
    const [dangXoaId, setDangXoaId] = useState(null);

    const [soTienGuiMap, setSoTienGuiMap] = useState({});
    const [dangGuiId, setDangGuiId] = useState(null);
    const [moLichSuMap, setMoLichSuMap] = useState({});

    const goiYQuyKhanCap = useMemo(() => {
        const base = tongChiThang > 0 ? tongChiThang * 6 : 30000000;
        return Math.round(base / 1000000) * 1000000;
    }, [tongChiThang]);

    // Tổng áp lực góp quy đổi tháng của tất cả mục tiêu đang hoạt động
    const tongCanGopThangCacMucTieu = useMemo(() => {
        const now = new Date();
        return mucTieus.reduce((sum, g) => {
            const target = Math.max(0, Number(g.soTienMucTieu || 0));
            const current = Math.max(0, Number(g.soTienHienTai || 0));
            const missing = Math.max(0, target - current);
            if (missing === 0) return sum;

            const hanDate = g.hanHoanThanh ? new Date(g.hanHoanThanh) : null;
            const hasDeadline = hanDate && !Number.isNaN(hanDate.getTime());
            const daysLeft = hasDeadline
                ? Math.max(1, Math.ceil((hanDate.getTime() - now.getTime()) / 86400000))
                : 180;

            if (hasDeadline && hanDate.getTime() < now.getTime()) return sum;

            const monthlyEquivalent =
                daysLeft >= 30
                    ? Math.ceil(missing / Math.max(1, daysLeft / 30))
                    : Math.ceil(missing / Math.max(1, daysLeft / 30));
            return sum + monthlyEquivalent;
        }, 0);
    }, [mucTieus]);

    const toggleLichSu = (id) => {
        setMoLichSuMap((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const apDungGoiY = (ten, soTien, thangThem) => {
        const d = new Date();
        d.setMonth(d.getMonth() + thangThem);
        setTenMucTieu(ten);
        setSoTienMucTieu(String(soTien));
        setHanHoanThanh(d.toISOString().slice(0, 10));
    };

    const taoMucTieuMoi = async (e) => {
        e.preventDefault();
        const target = parseSoTienTuDo(soTienMucTieu);
        if (!tenMucTieu.trim() || !Number.isFinite(target) || target <= 0) {
            onError?.(
                "Vui lòng nhập tên mục tiêu và số tiền mục tiêu hợp lệ (VD: 20tr hoặc 20000000)."
            );
            return;
        }

        setDangTao(true);
        onError?.("");
        try {
            const res = await fetch(`${apiBase}/MucTieu`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    maNguoiDung,
                    tenMucTieu: tenMucTieu.trim(),
                    soTienMucTieu: target,
                    soTienHienTai: 0,
                    hanHoanThanh: hanHoanThanh ? hanHoanThanh : null,
                    trangThai: "DANG_THUC_HIEN",
                }),
            });
            if (!res.ok) {
                const msg = await res.text();
                throw new Error(msg || `Tạo mục tiêu thất bại (HTTP ${res.status})`);
            }
            setTenMucTieu("");
            setSoTienMucTieu("");
            await onReloadAll?.();
        } catch (err) {
            onError?.(err.message || "Lỗi khi tạo mục tiêu tiết kiệm");
        } finally {
            setDangTao(false);
        }
    };

    const batDauSua = (goal) => {
        setEditingId(goal.maMucTieu);
        setEditTen(goal.tenMucTieu || "");
        setEditSoTien(String(Number(goal.soTienMucTieu || 0)));
        setEditHan(toDateInputValue(goal.hanHoanThanh));
    };

    const luuSuaMucTieu = async (e, id) => {
        e.preventDefault();
        const target = parseSoTienTuDo(editSoTien);
        if (!editTen.trim() || !Number.isFinite(target) || target <= 0) {
            onError?.(
                "Tên mục tiêu và số tiền mục tiêu phải hợp lệ (VD: 20tr hoặc 20000000)."
            );
            return;
        }

        setDangSua(true);
        onError?.("");
        try {
            const res = await fetch(`${apiBase}/MucTieu/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    tenMucTieu: editTen.trim(),
                    soTienMucTieu: target,
                    hanHoanThanh: editHan ? new Date(editHan).toISOString() : null,
                }),
            });
            if (!res.ok) {
                const msg = await res.text();
                throw new Error(msg || `Cập nhật mục tiêu thất bại (HTTP ${res.status})`);
            }
            setEditingId(null);
            await onReloadAll?.();
        } catch (err) {
            onError?.(err.message || "Lỗi khi sửa mục tiêu");
        } finally {
            setDangSua(false);
        }
    };

    const xoaMucTieu = async (goal) => {
        const id = goal.maMucTieu;
        setDangXoaId(id);
        onError?.("");
        try {
            const res = await fetch(`${apiBase}/MucTieu/${id}`, {
                method: "DELETE",
            });
            if (!res.ok && res.status !== 204) {
                const msg = await res.text();
                throw new Error(msg || `Xóa mục tiêu thất bại (HTTP ${res.status})`);
            }
            if (editingId === id) {
                setEditingId(null);
            }
            await onReloadAll?.();
        } catch (err) {
            onError?.(err.message || "Lỗi khi xóa mục tiêu");
        } finally {
            setDangXoaId(null);
        }
    };

    const guiThemTien = async (goal) => {
        const id = goal.maMucTieu;
        const tien = parseSoTienTuDo(soTienGuiMap[id] || "");
        if (!Number.isFinite(tien) || tien <= 0) {
            onError?.(
                "Vui lòng nhập số tiền gửi thêm hợp lệ (VD: 500k, 1tr hoặc 1000000)."
            );
            return;
        }

        setDangGuiId(id);
        onError?.("");
        try {
            const res = await fetch(`${apiBase}/MucTieu/${id}/nap-tien`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    soTien: tien,
                    ghiChu: "Gửi tiết kiệm theo kế hoạch AI",
                }),
            });
            if (!res.ok) {
                const msg = await res.text();
                throw new Error(msg || `Gửi tiền thất bại (HTTP ${res.status})`);
            }
            setSoTienGuiMap((prev) => ({ ...prev, [id]: "" }));
            await onReloadAll?.();
        } catch (err) {
            onError?.(err.message || "Lỗi khi gửi tiền vào mục tiêu");
        } finally {
            setDangGuiId(null);
        }
    };

    const soTienTaoPreview = parseSoTienTuDo(soTienMucTieu);

    return (
        <div className="goals-workspace">
            <section className="box-panel">
                <div className="panel-head-flex" style={{ marginBottom: 12 }}>
                    <div>
                        <h2 className="box-heading" style={{ margin: 0 }}>
                            Tạo mục tiêu tiết kiệm thông minh
                        </h2>
                        <p style={{ margin: "4px 0 0", fontSize: 13, color: "#475569" }}>
                            Chọn nhanh gợi ý từ dữ liệu chi tiêu thực tế hoặc nhập số tiền dạng{" "}
                            <strong>20tr</strong>, <strong>15.5tr</strong>, <strong>20000000</strong>
                        </p>
                    </div>

                    <div className="preset-income-chips">
                        <button
                            type="button"
                            className="preset-chip"
                            onClick={() =>
                                apDungGoiY("Quỹ dự phòng khẩn cấp 6 tháng", goiYQuyKhanCap, 12)
                            }
                        >
                            🛡️ Quỹ khẩn cấp ({(goiYQuyKhanCap / 1000000).toLocaleString("vi-VN")} tr)
                        </button>
                        <button
                            type="button"
                            className="preset-chip"
                            onClick={() => apDungGoiY("Du lịch gia đình", 15000000, 6)}
                        >
                            ✈️ Du lịch (15 tr / 6 tháng)
                        </button>
                        <button
                            type="button"
                            className="preset-chip"
                            onClick={() => apDungGoiY("Nâng cấp laptop / thiết bị", 25000000, 8)}
                        >
                            💻 Thiết bị (25 tr / 8 tháng)
                        </button>
                    </div>
                </div>

                <form
                    className="entry-form"
                    style={{ gridTemplateColumns: "1.4fr 1fr 180px auto" }}
                    onSubmit={taoMucTieuMoi}
                >
                    <div className="input-group">
                        <label htmlFor="goal-name-input">Tên mục tiêu</label>
                        <input
                            id="goal-name-input"
                            type="text"
                            placeholder="VD: Quỹ khẩn cấp, Du lịch..."
                            value={tenMucTieu}
                            onChange={(e) => setTenMucTieu(e.target.value)}
                        />
                    </div>

                    <div className="input-group">
                        <label htmlFor="goal-target-input">
                            Số tiền mục tiêu{" "}
                            {soTienTaoPreview > 0
                                ? `(${soTienTaoPreview.toLocaleString("vi-VN")} đ)`
                                : "(VND)"}
                        </label>
                        <input
                            id="goal-target-input"
                            type="text"
                            inputMode="text"
                            placeholder="VD: 20tr hoặc 20000000"
                            value={soTienMucTieu}
                            onChange={(e) => setSoTienMucTieu(e.target.value)}
                        />
                    </div>

                    <div className="input-group">
                        <label htmlFor="goal-deadline-input">Hạn hoàn thành</label>
                        <input
                            id="goal-deadline-input"
                            type="date"
                            value={hanHoanThanh}
                            onChange={(e) => setHanHoanThanh(e.target.value)}
                        />
                    </div>

                    <button type="submit" className="btn-save" disabled={dangTao}>
                        {dangTao ? "Đang tạo..." : "Thêm mục tiêu"}
                    </button>
                </form>
            </section>

            <section className="box-panel">
                <h2 className="box-heading">Theo dõi mục tiêu & Trợ lý phân bổ AI</h2>

                {mucTieus.length === 0 ? (
                    <div className="empty-msg">
                        Chưa có mục tiêu tiết kiệm nào. Hãy tạo mục tiêu phía trên.
                    </div>
                ) : (
                    <div className="goal-grid">
                        {mucTieus.map((g) => {
                            const id = g.maMucTieu;
                            const lichSu = (lichSuGuiMap[id] || []).map((item) => ({
                                ...item,
                                soTien: item.soTienGui ?? item.soTien ?? 0,
                                ngayGui: item.ngayTao ?? item.ngayGui,
                            }));

                            const aiPlan = phanTichMucTieuThongMinh({
                                mucTieu: g,
                                lichSuGui: lichSu,
                                tongThuThang,
                                tongChiThang,
                                tongCanGopThangCacMucTieu,
                            });

                            const hanText = g.hanHoanThanh
                                ? new Date(g.hanHoanThanh).toLocaleDateString("vi-VN")
                                : "Chưa đặt hạn";

                            const isEditing = editingId === id;
                            const editPreview = isEditing ? parseSoTienTuDo(editSoTien) : 0;
                            const isHistoryOpen = Boolean(moLichSuMap[id]);
                            const goiYThangBtnValue =
                                aiPlan.soNgayConLai >= 30 ? aiPlan.canGopThang : aiPlan.gopHetKy;

                            return (
                                <div key={id} className="goal-card">
                                    <div className="goal-top">
                                        <span className="goal-name">{g.tenMucTieu}</span>
                                        <div
                                            style={{
                                                display: "flex",
                                                gap: 6,
                                                alignItems: "center",
                                                flexWrap: "wrap",
                                            }}
                                        >
                                            <span
                                                className={`goal-status ${aiPlan.badgeClass === "done" ? "done" : ""
                                                    }`}
                                                style={
                                                    aiPlan.badgeClass === "over"
                                                        ? { background: "#ffe4e6", color: "#be123c" }
                                                        : aiPlan.badgeClass === "warn"
                                                            ? { background: "#fef08a", color: "#854d0e" }
                                                            : undefined
                                                }
                                            >
                                                {aiPlan.trangThai} (Đạt {aiPlan.phanTram}%)
                                            </span>
                                            <button
                                                type="button"
                                                className="btn-edit"
                                                onClick={() => (isEditing ? setEditingId(null) : batDauSua(g))}
                                            >
                                                {isEditing ? "Hủy" : "Sửa"}
                                            </button>
                                            <button
                                                type="button"
                                                className="btn-delete"
                                                disabled={dangXoaId === id}
                                                onClick={() => xoaMucTieu(g)}
                                            >
                                                {dangXoaId === id ? "Đang xóa..." : "Xóa"}
                                            </button>
                                        </div>
                                    </div>

                                    {isEditing && (
                                        <form
                                            onSubmit={(e) => luuSuaMucTieu(e, id)}
                                            style={{
                                                padding: 10,
                                                marginBottom: 12,
                                                borderRadius: 10,
                                                background: "#f8fafc",
                                                border: "1px solid #cbd5e1",
                                                display: "grid",
                                                gap: 8,
                                            }}
                                        >
                                            <div className="input-group">
                                                <label>Tên mục tiêu</label>
                                                <input
                                                    type="text"
                                                    value={editTen}
                                                    onChange={(e) => setEditTen(e.target.value)}
                                                />
                                            </div>
                                            <div
                                                style={{
                                                    display: "grid",
                                                    gridTemplateColumns: "1fr 1fr",
                                                    gap: 8,
                                                }}
                                            >
                                                <div className="input-group">
                                                    <label>
                                                        Số tiền mục tiêu{" "}
                                                        {editPreview > 0
                                                            ? `(${editPreview.toLocaleString("vi-VN")} đ)`
                                                            : "(VND)"}
                                                    </label>
                                                    <input
                                                        type="text"
                                                        inputMode="text"
                                                        placeholder="VD: 20tr hoặc 20000000"
                                                        value={editSoTien}
                                                        onChange={(e) => setEditSoTien(e.target.value)}
                                                    />
                                                </div>
                                                <div className="input-group">
                                                    <label>Hạn hoàn thành</label>
                                                    <input
                                                        type="date"
                                                        value={editHan}
                                                        onChange={(e) => setEditHan(e.target.value)}
                                                    />
                                                </div>
                                            </div>
                                            <div
                                                style={{
                                                    display: "flex",
                                                    gap: 8,
                                                    justifyContent: "flex-end",
                                                }}
                                            >
                                                <button type="submit" className="btn-save" disabled={dangSua}>
                                                    {dangSua ? "Đang lưu..." : "Lưu thay đổi"}
                                                </button>
                                            </div>
                                        </form>
                                    )}

                                    <div className="progress-track">
                                        <div
                                            className="progress-fill"
                                            style={{ width: `${aiPlan.phanTram}%` }}
                                        />
                                    </div>

                                    <div
                                        style={{
                                            display: "grid",
                                            gridTemplateColumns: "repeat(3, 1fr)",
                                            gap: 8,
                                            padding: "8px 10px",
                                            borderRadius: 10,
                                            background: "#f8fafc",
                                            border: "1px solid #e2e8f0",
                                            marginBottom: 12,
                                            fontSize: 12.5,
                                        }}
                                    >
                                        <div>
                                            <div style={{ color: "#64748b" }}>Đã gửi</div>
                                            <strong style={{ color: "#059669" }}>
                                                {Number(g.soTienHienTai || 0).toLocaleString("vi-VN")} đ
                                            </strong>
                                        </div>
                                        <div>
                                            <div style={{ color: "#64748b" }}>Còn thiếu</div>
                                            <strong style={{ color: "#dc2626" }}>
                                                {aiPlan.conThieu.toLocaleString("vi-VN")} đ
                                            </strong>
                                        </div>
                                        <div>
                                            <div style={{ color: "#64748b" }}>Mục tiêu</div>
                                            <strong style={{ color: "#1e293b" }}>
                                                {Number(g.soTienMucTieu || 0).toLocaleString("vi-VN")} đ
                                            </strong>
                                        </div>
                                    </div>

                                    <div
                                        style={{
                                            padding: "10px 12px",
                                            borderRadius: 10,
                                            background: "#eef2ff",
                                            border: "1px solid #c7d2fe",
                                            marginBottom: 12,
                                            fontSize: 12.5,
                                            color: "#1e1b4b",
                                        }}
                                    >
                                        <div
                                            style={{
                                                display: "flex",
                                                justifyContent: "space-between",
                                                fontWeight: 700,
                                                marginBottom: 4,
                                            }}
                                        >
                                            <span>
                                                📅 Hạn: {hanText} (còn {aiPlan.soNgayConLai} ngày)
                                            </span>
                                            <span>🎲 Xác suất đạt hạn: {aiPlan.xacSuatDatHan}%</span>
                                        </div>

                                        {aiPlan.conThieu > 0 && (
                                            <div style={{ marginBottom: 6 }}>
                                                Định mức gợi ý:{" "}
                                                {aiPlan.soNgayConLai >= 30 ? (
                                                    <strong>
                                                        {aiPlan.canGopThang.toLocaleString("vi-VN")} đ/tháng
                                                    </strong>
                                                ) : (
                                                    <strong>
                                                        Góp hết kỳ: {aiPlan.gopHetKy.toLocaleString("vi-VN")} đ
                                                    </strong>
                                                )}{" "}
                                                ·{" "}
                                                <strong>
                                                    {aiPlan.canGopTuan.toLocaleString("vi-VN")} đ/tuần
                                                </strong>{" "}
                                                ·{" "}
                                                <strong>
                                                    {aiPlan.canGopNgay.toLocaleString("vi-VN")} đ/ngày
                                                </strong>
                                            </div>
                                        )}

                                        <div style={{ color: "#3730a3", lineHeight: 1.4 }}>
                                            💡 {aiPlan.loiKhuyen}
                                        </div>

                                        {aiPlan.conThieu > 0 && (
                                            <div
                                                style={{
                                                    display: "flex",
                                                    gap: 6,
                                                    marginTop: 8,
                                                    flexWrap: "wrap",
                                                }}
                                            >
                                                <button
                                                    type="button"
                                                    className="btn-edit-limit"
                                                    onClick={() =>
                                                        setSoTienGuiMap((prev) => ({
                                                            ...prev,
                                                            [id]: String(aiPlan.canGopTuan),
                                                        }))
                                                    }
                                                >
                                                    + Góp tuần ({aiPlan.canGopTuan.toLocaleString("vi-VN")} đ)
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn-edit-limit"
                                                    onClick={() =>
                                                        setSoTienGuiMap((prev) => ({
                                                            ...prev,
                                                            [id]: String(goiYThangBtnValue),
                                                        }))
                                                    }
                                                >
                                                    {aiPlan.soNgayConLai >= 30
                                                        ? `+ Góp tháng (${aiPlan.canGopThang.toLocaleString("vi-VN")} đ)`
                                                        : `+ Góp đủ hạn (${aiPlan.gopHetKy.toLocaleString("vi-VN")} đ)`}
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    <div className="deposit-row">
                                        <input
                                            type="text"
                                            inputMode="text"
                                            placeholder="VD: 500k, 1tr hoặc 1000000"
                                            value={soTienGuiMap[id] || ""}
                                            onChange={(e) =>
                                                setSoTienGuiMap((prev) => ({
                                                    ...prev,
                                                    [id]: e.target.value,
                                                }))
                                            }
                                        />
                                        <button
                                            type="button"
                                            className="btn-deposit"
                                            disabled={dangGuiId === id}
                                            onClick={() => guiThemTien(g)}
                                        >
                                            {dangGuiId === id ? "Đang gửi..." : "Gửi tiền"}
                                        </button>
                                    </div>

                                    <div style={{ marginTop: 10 }}>
                                        <button
                                            type="button"
                                            onClick={() => toggleLichSu(id)}
                                            style={{
                                                border: "1px solid #cbd5e1",
                                                background: "#f8fafc",
                                                color: "#334155",
                                                borderRadius: 8,
                                                padding: "5px 10px",
                                                fontSize: 12,
                                                fontWeight: 700,
                                                cursor: "pointer",
                                            }}
                                        >
                                            {isHistoryOpen
                                                ? `▾ Ẩn lịch sử nạp (${lichSu.length})`
                                                : `▸ Lịch sử nạp (${lichSu.length})`}
                                        </button>

                                        {isHistoryOpen && (
                                            <div className="goal-history" style={{ marginTop: 8 }}>
                                                {lichSu.length === 0 ? (
                                                    <div className="goal-history-empty">
                                                        Chưa có lần gửi tiền nào.
                                                    </div>
                                                ) : (
                                                    <ul className="goal-history-list">
                                                        {lichSu.map((ls, idx) => (
                                                            <li key={ls.maLichSu || idx}>
                                                                <span>
                                                                    +{Number(ls.soTien || 0).toLocaleString("vi-VN")} đ
                                                                </span>
                                                                <span className="goal-history-note">
                                                                    {ls.ghiChu || ""}
                                                                </span>
                                                                <span className="goal-history-date">
                                                                    {ls.ngayGui
                                                                        ? new Date(ls.ngayGui).toLocaleDateString("vi-VN")
                                                                        : ""}
                                                                </span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}