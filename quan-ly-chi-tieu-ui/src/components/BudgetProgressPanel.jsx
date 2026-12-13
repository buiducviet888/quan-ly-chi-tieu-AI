import { useEffect, useMemo, useState } from "react";
import { layIconDanhMuc } from "../App";

const HAN_MUC_MAC_DINH = [
    { maDanhMuc: 1, hanMucChiTieu: 4500000, phanTramCanhBao: 80 },
    { maDanhMuc: 2, hanMucChiTieu: 1500000, phanTramCanhBao: 80 },
    { maDanhMuc: 3, hanMucChiTieu: 2000000, phanTramCanhBao: 85 },
    { maDanhMuc: 4, hanMucChiTieu: 1500000, phanTramCanhBao: 80 },
    { maDanhMuc: 5, hanMucChiTieu: 2000000, phanTramCanhBao: 80 },
];

function getPrevMonthYear(month, year) {
    if (Number(month) === 1) {
        return { prevMonth: 12, prevYear: Number(year) - 1 };
    }
    return { prevMonth: Number(month) - 1, prevYear: Number(year) };
}

export default function BudgetProgressPanel({
    apiBase,
    maNguoiDung,
    giaoDichs,
    danhMucInfoMap = {},
    loaiDanhMucMap = {},
    onReloadAll,
    maDanhMucDangChon,
    onChonDanhMuc,
    thang = 11,
    nam = 2026,
    refreshKey,
    onError,
}) {
    const [nganSachs, setNganSachs] = useState([]);
    const [dangKeThuaThangTruoc, setDangKeThuaThangTruoc] = useState(false);
    const [hiddenDefaultIds, setHiddenDefaultIds] = useState([]);
    const [dangTaiHanMuc, setDangTaiHanMuc] = useState(false);

    const [showAddBudget, setShowAddBudget] = useState(false);
    const [selectedNewDm, setSelectedNewDm] = useState("");
    const [newCatLimit, setNewCatLimit] = useState("1500000");
    const [addingBudget, setAddingBudget] = useState(false);

    const [editingDm, setEditingDm] = useState(null);
    const [draftHanMuc, setDraftHanMuc] = useState("");
    const [savingBudget, setSavingBudget] = useState(false);
    const [deletingDm, setDeletingDm] = useState(null);

    const fetchNganSachKy = async (m, y) => {
        const res = await fetch(
            `${apiBase}/NganSach?maNguoiDung=${maNguoiDung}&thang=${m}&nam=${y}`
        );
        if (!res.ok) return [];
        const data = await res.json();
        return Array.isArray(data) ? data : [];
    };

    const taiHanMucTheoKy = async (targetThang = thang, targetNam = nam) => {
        setDangTaiHanMuc(true);
        setHiddenDefaultIds([]);
        try {
            const currentData = await fetchNganSachKy(targetThang, targetNam);
            if (currentData.length > 0) {
                setNganSachs(currentData);
                setDangKeThuaThangTruoc(false);
                return;
            }

            // Nếu tháng hiện tại chưa cấu hình hạn mức -> tự lấy của tháng trước
            const { prevMonth, prevYear } = getPrevMonthYear(targetThang, targetNam);
            const prevData = await fetchNganSachKy(prevMonth, prevYear);
            if (prevData.length > 0) {
                setNganSachs(prevData);
                setDangKeThuaThangTruoc(true);
            } else {
                setNganSachs([]);
                setDangKeThuaThangTruoc(false);
            }
        } catch {
            setNganSachs([]);
            setDangKeThuaThangTruoc(false);
        } finally {
            setDangTaiHanMuc(false);
        }
    };

    useEffect(() => {
        taiHanMucTheoKy(thang, nam);
    }, [apiBase, maNguoiDung, thang, nam, refreshKey]);

    const dsHanMucHienTai = useMemo(() => {
        const base = nganSachs.length > 0 ? nganSachs : HAN_MUC_MAC_DINH;
        const hiddenSet = new Set(hiddenDefaultIds.map(Number));
        return base.filter((ns) => !hiddenSet.has(Number(ns.maDanhMuc ?? ns.MaDanhMuc)));
    }, [nganSachs, hiddenDefaultIds]);

    const danhMucChuaCoHanMuc = useMemo(() => {
        const daCoSet = new Set(
            dsHanMucHienTai.map((ns) => Number(ns.maDanhMuc ?? ns.MaDanhMuc))
        );
        const allIds = new Set([
            ...Object.keys(danhMucInfoMap).map(Number),
            ...Object.keys(loaiDanhMucMap).map(Number),
        ]);

        return Array.from(allIds)
            .filter((id) => Number.isFinite(id) && id > 0)
            .map((id) => {
                const info = danhMucInfoMap[id];
                const loai =
                    loaiDanhMucMap[id] ||
                    loaiDanhMucMap[String(id)] ||
                    (id === 7 || id === 8 ? "THU" : "CHI");
                return {
                    maDanhMuc: id,
                    ten: info?.ten || `Danh mục #${id}`,
                    icon: info?.icon || layIconDanhMuc(null, id),
                    loai,
                };
            })
            .filter((dm) => dm.loai === "CHI" && !daCoSet.has(dm.maDanhMuc))
            .sort((a, b) => a.maDanhMuc - b.maDanhMuc);
    }, [danhMucInfoMap, loaiDanhMucMap, dsHanMucHienTai]);

    useEffect(() => {
        if (danhMucChuaCoHanMuc.length === 0) {
            setSelectedNewDm("");
            return;
        }
        const conHopLe = danhMucChuaCoHanMuc.some(
            (dm) => Number(dm.maDanhMuc) === Number(selectedNewDm)
        );
        if (!conHopLe) {
            setSelectedNewDm(String(danhMucChuaCoHanMuc[0].maDanhMuc));
        }
    }, [danhMucChuaCoHanMuc, selectedNewDm]);

    const themHanMucDanhMuc = async (e) => {
        e.preventDefault();
        const maDmChon = Number(selectedNewDm);
        const hanMucMoi = Number(newCatLimit);

        if (!Number.isFinite(maDmChon) || maDmChon <= 0) {
            onError?.("Vui lòng chọn một danh mục chưa có hạn mức.");
            return;
        }
        if (!Number.isFinite(hanMucMoi) || hanMucMoi <= 0) {
            onError?.("Hạn mức danh mục phải lớn hơn 0.");
            return;
        }

        setAddingBudget(true);
        try {
            const resNs = await fetch(`${apiBase}/NganSach`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    maNguoiDung,
                    maDanhMuc: maDmChon,
                    thang,
                    nam,
                    hanMucChiTieu: hanMucMoi,
                    phanTramCanhBao: 80,
                }),
            });

            if (!resNs.ok) {
                throw new Error(`Lưu hạn mức thất bại (HTTP ${resNs.status})`);
            }

            setNewCatLimit("1500000");
            setShowAddBudget(false);
            await onReloadAll?.();
            await taiHanMucTheoKy(thang, nam);
        } catch (err) {
            onError?.(err.message || "Lỗi khi thêm hạn mức cho danh mục");
        } finally {
            setAddingBudget(false);
        }
    };

    const batDauChinhHanMuc = (e, item) => {
        e.stopPropagation();
        setEditingDm(item.maDanhMuc);
        setDraftHanMuc(String(item.hanMuc));
    };

    const luuHanMucThang = async (e, maDanhMuc) => {
        e.stopPropagation();
        const val = Number(draftHanMuc);
        if (!Number.isFinite(val) || val <= 0) {
            onError?.("Hạn mức tháng phải lớn hơn 0.");
            return;
        }

        setSavingBudget(true);
        try {
            const res = await fetch(`${apiBase}/NganSach`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    maNguoiDung,
                    maDanhMuc,
                    thang,
                    nam,
                    hanMucChiTieu: val,
                    phanTramCanhBao: 80,
                }),
            });
            if (!res.ok) {
                throw new Error(`Lưu hạn mức thất bại (HTTP ${res.status})`);
            }
            setEditingDm(null);
            await taiHanMucTheoKy(thang, nam);
        } catch (err) {
            onError?.(err.message || "Lỗi khi cập nhật hạn mức tháng");
        } finally {
            setSavingBudget(false);
        }
    };

    const xoaDanhMucChuaChi = async (e, item) => {
        e.stopPropagation();
        if (Number(item.daDung || 0) > 0) {
            onError?.("Danh mục đã có chi tiêu trong kỳ này nên không thể xóa.");
            return;
        }

        setDeletingDm(item.maDanhMuc);
        try {
            if (!dangKeThuaThangTruoc) {
                const res = await fetch(
                    `${apiBase}/NganSach?maNguoiDung=${maNguoiDung}&maDanhMuc=${item.maDanhMuc}&thang=${thang}&nam=${nam}`,
                    { method: "DELETE" }
                );
                if (!res.ok && res.status !== 404 && res.status !== 204) {
                    throw new Error(`Xóa danh mục hạn mức thất bại (HTTP ${res.status})`);
                }
            }

            setHiddenDefaultIds((prev) =>
                prev.includes(item.maDanhMuc) ? prev : [...prev, item.maDanhMuc]
            );
            setNganSachs((prev) =>
                prev.filter(
                    (ns) => Number(ns.maDanhMuc ?? ns.MaDanhMuc) !== Number(item.maDanhMuc)
                )
            );
            onError?.("");
        } catch (err) {
            onError?.(err.message || "Lỗi khi xóa danh mục hạn mức");
        } finally {
            setDeletingDm(null);
        }
    };

    const tienDoDanhMuc = useMemo(() => {
        const chiTheoDanhMuc = new Map();

        giaoDichs
            .filter((gd) => {
                if (gd.loaiGiaoDich !== "CHI" || !gd.ngayGiaoDich) return false;
                const d = new Date(gd.ngayGiaoDich);
                if (Number.isNaN(d.getTime())) return false;
                return d.getMonth() + 1 === Number(thang) && d.getFullYear() === Number(nam);
            })
            .forEach((gd) => {
                const dm = Number(gd.maDanhMuc) || 1;
                chiTheoDanhMuc.set(dm, (chiTheoDanhMuc.get(dm) || 0) + Number(gd.soTien || 0));
            });

        const tongHanMuc = dsHanMucHienTai.reduce(
            (sum, item) => sum + Number(item.hanMucChiTieu || 0),
            0
        );
        const tongDaDung = dsHanMucHienTai.reduce(
            (sum, item) => sum + (chiTheoDanhMuc.get(Number(item.maDanhMuc)) || 0),
            0
        );

        const items = dsHanMucHienTai.map((ns) => {
            const dm = Number(ns.maDanhMuc);
            const hanMuc = Math.max(1, Number(ns.hanMucChiTieu || 0));
            const daDung = chiTheoDanhMuc.get(dm) || 0;
            const pct = Math.round((daDung / hanMuc) * 100);
            const barPct = Math.min(100, pct);
            const nguongCanhBao = Number(ns.phanTramCanhBao || 80);
            const info = danhMucInfoMap[dm] || {
                ten: `Danh mục #${dm}`,
                icon: layIconDanhMuc(null, dm),
            };

            let mucDo = "ok";
            if (pct >= 100) mucDo = "over";
            else if (pct >= nguongCanhBao) mucDo = "warn";

            return {
                maDanhMuc: dm,
                icon: info.icon,
                tenDanhMuc: info.ten,
                daDung,
                hanMuc,
                pct,
                barPct,
                mucDo,
            };
        });

        return {
            items,
            tongDaDung,
            tongHanMuc,
            tongPct: tongHanMuc > 0 ? Math.round((tongDaDung / tongHanMuc) * 100) : 0,
        };
    }, [giaoDichs, dsHanMucHienTai, thang, nam, danhMucInfoMap]);

    return (
        <aside className="box-panel budget-side">
            <div className="budget-toolbar-top">
                <h2 className="box-heading" style={{ margin: 0 }}>
                    Hạn mức chi ({tienDoDanhMuc.tongPct}%)
                </h2>

                <button
                    type="button"
                    className="btn-add-cat"
                    onClick={() => setShowAddBudget((prev) => !prev)}
                >
                    {showAddBudget ? "Đóng" : "+ Thêm"}
                </button>
            </div>

            {showAddBudget && (
                <form className="add-cat-box" onSubmit={themHanMucDanhMuc}>
                    {danhMucChuaCoHanMuc.length === 0 ? (
                        <div className="empty-msg" style={{ padding: "8px 0" }}>
                            Tất cả danh mục chi đều đã được đặt hạn mức trong kỳ{" "}
                            {String(thang).padStart(2, "0")}/{nam}.
                        </div>
                    ) : (
                        <>
                            <div className="input-group">
                                <label htmlFor="select-missing-cat">
                                    Danh mục chưa có hạn mức ({String(thang).padStart(2, "0")}/
                                    {nam})
                                </label>
                                <select
                                    id="select-missing-cat"
                                    value={selectedNewDm}
                                    onChange={(e) => setSelectedNewDm(e.target.value)}
                                >
                                    {danhMucChuaCoHanMuc.map((dm) => (
                                        <option key={dm.maDanhMuc} value={dm.maDanhMuc}>
                                            {dm.icon} {dm.ten}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="input-group">
                                <label htmlFor="new-cat-limit">
                                    Hạn mức tháng {thang}/{nam} (VND)
                                </label>
                                <input
                                    id="new-cat-limit"
                                    type="number"
                                    min="1000"
                                    step="1000"
                                    value={newCatLimit}
                                    onChange={(e) => setNewCatLimit(e.target.value)}
                                />
                            </div>

                            <div className="action-group">
                                <button
                                    type="submit"
                                    className="btn-save-limit"
                                    disabled={addingBudget}
                                >
                                    {addingBudget ? "Đang lưu..." : "Lưu hạn mức"}
                                </button>
                                <button
                                    type="button"
                                    className="btn-cancel-limit"
                                    onClick={() => setShowAddBudget(false)}
                                >
                                    Hủy
                                </button>
                            </div>
                        </>
                    )}
                </form>
            )}

            <div className="budget-head-summary">
                <span>
                    Kỳ {String(thang).padStart(2, "0")}/{nam}:
                </span>
                <strong>
                    {tienDoDanhMuc.tongDaDung.toLocaleString("vi-VN")} đ /{" "}
                    {tienDoDanhMuc.tongHanMuc.toLocaleString("vi-VN")} đ
                </strong>
                {dangKeThuaThangTruoc && (
                    <span style={{ color: "#4f46e5", fontSize: 12, marginLeft: 6 }}>
                        (Theo tháng trước)
                    </span>
                )}
                {tienDoDanhMuc.tongDaDung > tienDoDanhMuc.tongHanMuc && (
                    <span style={{ color: "#dc2626", fontSize: 12, marginLeft: 6 }}>
                        (Vượt{" "}
                        {(
                            tienDoDanhMuc.tongDaDung - tienDoDanhMuc.tongHanMuc
                        ).toLocaleString("vi-VN")}{" "}
                        đ)
                    </span>
                )}
            </div>

            {dangTaiHanMuc ? (
                <div className="empty-msg">Đang tải hạn mức kỳ {thang}/{nam}...</div>
            ) : (
                <div className="budget-cards">
                    {tienDoDanhMuc.items.map((item) => {
                        const isSelected = Number(maDanhMucDangChon) === item.maDanhMuc;
                        const isEditingThis = editingDm === item.maDanhMuc;
                        const canDelete = Number(item.daDung || 0) === 0;
                        const isDeletingThis = deletingDm === item.maDanhMuc;

                        return (
                            <div
                                key={item.maDanhMuc}
                                className={`budget-item-card ${isSelected ? "selected" : ""} ${item.mucDo === "over" ? "over" : ""
                                    }`}
                                onClick={() => onChonDanhMuc(item.maDanhMuc)}
                            >
                                <div className="budget-top">
                                    <span className="budget-cat-name">
                                        <span style={{ marginRight: 6 }}>{item.icon}</span>
                                        {item.tenDanhMuc}
                                    </span>
                                    <div className="budget-top-right">
                                        <span
                                            className={`budget-pct ${item.mucDo === "over"
                                                    ? "over"
                                                    : item.mucDo === "warn"
                                                        ? "warn"
                                                        : ""
                                                }`}
                                        >
                                            {item.pct}%
                                        </span>
                                        <button
                                            type="button"
                                            className="btn-edit-limit"
                                            onClick={(e) => batDauChinhHanMuc(e, item)}
                                        >
                                            Sửa hạn mức
                                        </button>
                                        {canDelete && (
                                            <button
                                                type="button"
                                                className="btn-delete"
                                                disabled={isDeletingThis}
                                                onClick={(e) => xoaDanhMucChuaChi(e, item)}
                                            >
                                                {isDeletingThis ? "..." : "Xóa"}
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {isEditingThis ? (
                                    <div
                                        className="limit-edit-row"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <input
                                            type="number"
                                            min="1000"
                                            step="1000"
                                            value={draftHanMuc}
                                            onChange={(e) => setDraftHanMuc(e.target.value)}
                                        />
                                        <button
                                            type="button"
                                            className="btn-save-limit"
                                            disabled={savingBudget}
                                            onClick={(e) => luuHanMucThang(e, item.maDanhMuc)}
                                        >
                                            Lưu
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-cancel-limit"
                                            onClick={() => setEditingDm(null)}
                                        >
                                            Hủy
                                        </button>
                                    </div>
                                ) : (
                                    <div className="budget-limit-text">
                                        Hạn mức: {item.hanMuc.toLocaleString("vi-VN")} đ
                                    </div>
                                )}

                                <div className="budget-bar-track">
                                    <div
                                        className={`budget-bar-fill ${item.mucDo === "over"
                                                ? "over"
                                                : item.mucDo === "warn"
                                                    ? "warn"
                                                    : ""
                                            }`}
                                        style={{ width: `${item.barPct}%` }}
                                    />
                                </div>

                                <div className="budget-foot">
                                    <span>Đã dùng: {item.daDung.toLocaleString("vi-VN")} đ</span>
                                    <span>
                                        Còn lại:{" "}
                                        {Math.max(0, item.hanMuc - item.daDung).toLocaleString(
                                            "vi-VN"
                                        )}{" "}
                                        đ
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </aside>
    );
}