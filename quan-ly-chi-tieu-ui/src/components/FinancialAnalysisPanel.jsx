import { useEffect, useMemo, useState } from "react";
import { layIconDanhMuc } from "../App";
import { tinhBurnRateVaRunway } from "../utils/financeAiEngine";
import "./FinancialAnalysisPanel.css";

function formatTienNganGon(val) {
    if (!val || val <= 0) return "";
    if (val >= 1000000) {
        const tr = val / 1000000;
        return `${Number.isInteger(tr) ? tr : tr.toFixed(1).replace(".", ",")}tr`;
    }
    return `${Math.round(val / 1000).toLocaleString("vi-VN")}k`;
}

function BieuDoCotThuChi({ tongThu, tongChi }) {
    const maxVal = Math.max(tongThu, tongChi, 1);
    const thuPct = Math.round((tongThu / maxVal) * 100);
    const chiPct = Math.round((tongChi / maxVal) * 100);

    return (
        <div className="chart-box">
            <h3 className="chart-title">Tình hình Thu - Chi</h3>
            <div className="bar-chart-stage">
                <div className="bar-col">
                    <span className="bar-amount thu-txt">{tongThu.toLocaleString("vi-VN")} đ</span>
                    <div className="bar-track">
                        <div className="bar-fill thu-bar" style={{ height: `${thuPct}%` }} />
                    </div>
                    <span className="bar-label">Thu nhập</span>
                </div>

                <div className="bar-col">
                    <span className="bar-amount chi-txt">{tongChi.toLocaleString("vi-VN")} đ</span>
                    <div className="bar-track">
                        <div className="bar-fill chi-bar" style={{ height: `${chiPct}%` }} />
                    </div>
                    <span className="bar-label">Chi tiêu</span>
                </div>
            </div>
        </div>
    );
}

const MAU_BIEU_DO = ["#ef4444", "#3b82f6", "#f59e0b", "#8b5cf6", "#10b981", "#ec4899"];

function BieuDoTronCoCau({ items, tongChi }) {
    const slices = useMemo(() => {
        if (!items.length || tongChi <= 0) return [];
        let currentDeg = 0;
        return items.map((item, idx) => {
            const ratio = item.soTien / tongChi;
            const deg = ratio * 360;
            const startDeg = currentDeg;
            currentDeg += deg;
            return {
                ...item,
                color: MAU_BIEU_DO[idx % MAU_BIEU_DO.length],
                pct: Math.round(ratio * 100),
                startDeg,
                endDeg: currentDeg,
            };
        });
    }, [items, tongChi]);

    const polarToCartesian = (cx, cy, r, angleDeg) => {
        const rad = ((angleDeg - 90) * Math.PI) / 180;
        return {
            x: cx + r * Math.cos(rad),
            y: cy + r * Math.sin(rad),
        };
    };

    const createSlicePath = (cx, cy, r, startDeg, endDeg) => {
        if (endDeg - startDeg >= 359.99) {
            return `M ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r
                } ${cy} Z`;
        }
        const start = polarToCartesian(cx, cy, r, endDeg);
        const end = polarToCartesian(cx, cy, r, startDeg);
        const largeArc = endDeg - startDeg > 180 ? 1 : 0;
        return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
    };

    return (
        <div className="chart-box">
            <h3 className="chart-title">Cơ cấu chi tiêu tháng</h3>
            {slices.length === 0 ? (
                <div className="empty-msg">Chưa có dữ liệu chi tiêu để vẽ biểu đồ.</div>
            ) : (
                <div className="pie-layout">
                    <svg viewBox="0 0 180 180" className="pie-svg" aria-label="Cơ cấu chi tiêu tháng">
                        {slices.map((s) => (
                            <path
                                key={s.maDanhMuc}
                                d={createSlicePath(90, 90, 80, s.startDeg, s.endDeg)}
                                fill={s.color}
                                stroke="#ffffff"
                                strokeWidth="2"
                            />
                        ))}
                    </svg>

                    <div className="pie-legend">
                        {slices.map((s) => (
                            <div key={s.maDanhMuc} className="legend-row">
                                <span className="legend-dot" style={{ background: s.color }} />
                                <span className="legend-name">
                                    {s.icon} {s.ten}
                                </span>
                                <strong className="legend-pct">{s.pct}%</strong>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

function BieuDoThuChiTungThang({ thuTheoThang, chiTheoThang, nam }) {
    const maxVal = useMemo(() => {
        const all = [...thuTheoThang, ...chiTheoThang];
        return Math.max(...all, 1);
    }, [thuTheoThang, chiTheoThang]);

    return (
        <div className="chart-box">
            <h3 className="chart-title">So sánh Thu - Chi từng tháng (Năm {nam})</h3>
            <div className="monthly-bar-scroll">
                <div className="monthly-bar-stage" style={{ height: 215 }}>
                    {Array.from({ length: 12 }, (_, idx) => {
                        const m = idx + 1;
                        const thu = thuTheoThang[idx] || 0;
                        const chi = chiTheoThang[idx] || 0;
                        const thuH = thu > 0 ? Math.max(8, Math.round((thu / maxVal) * 100)) : 0;
                        const chiH = chi > 0 ? Math.max(8, Math.round((chi / maxVal) * 100)) : 0;

                        return (
                            <div key={m} className="m-col">
                                <div className="m-mini-val" style={{ minHeight: 14 }}>
                                    {thu > 0 || chi > 0
                                        ? `${formatTienNganGon(thu) || "0"} / ${formatTienNganGon(chi) || "0"}`
                                        : ""}
                                </div>
                                <div className="m-pair" style={{ height: 145 }}>
                                    <div
                                        className="m-bar-wrap"
                                        style={{ background: thu > 0 ? "#ecfdf5" : "transparent" }}
                                        title={`Thu T${m}: ${thu.toLocaleString("vi-VN")} đ`}
                                    >
                                        <div className="m-bar thu-bar" style={{ height: `${thuH}%` }} />
                                    </div>
                                    <div
                                        className="m-bar-wrap"
                                        style={{ background: chi > 0 ? "#fff1f2" : "transparent" }}
                                        title={`Chi T${m}: ${chi.toLocaleString("vi-VN")} đ`}
                                    >
                                        <div className="m-bar chi-bar" style={{ height: `${chiH}%` }} />
                                    </div>
                                </div>
                                <span className="m-label">T{m}</span>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="m-legend-inline">
                <span>
                    <i className="m-dot thu-bg" /> Thu nhập
                </span>
                <span>
                    <i className="m-dot chi-bg" /> Chi tiêu
                </span>
            </div>
        </div>
    );
}

function BieuDoDanhMucTungThang({
    giaoDichs,
    danhMucInfoMap,
    nam,
    maDanhMucChon,
    onChonDanhMuc,
}) {
    const dsDanhMucChi = useMemo(() => {
        const ids = new Set(Object.keys(danhMucInfoMap).map((k) => Number(k)));
        giaoDichs
            .filter((x) => x.loaiGiaoDich === "CHI" && x.maDanhMuc)
            .forEach((x) => ids.add(Number(x.maDanhMuc)));

        return Array.from(ids)
            .filter((id) => Number.isFinite(id) && id > 0)
            .map((id) => {
                const info = danhMucInfoMap[id] || {
                    ten: `Danh mục #${id}`,
                    icon: layIconDanhMuc(null, id),
                };
                return { maDanhMuc: id, ten: info.ten, icon: info.icon };
            });
    }, [giaoDichs, danhMucInfoMap]);

    const chiTheoThangCuaDm = useMemo(() => {
        const arr = Array(12).fill(0);
        giaoDichs.forEach((gd) => {
            if (gd.loaiGiaoDich !== "CHI" || !gd.ngayGiaoDich) return;
            if (Number(gd.maDanhMuc) !== Number(maDanhMucChon)) return;
            const d = new Date(gd.ngayGiaoDich);
            if (Number.isNaN(d.getTime())) return;
            if (d.getFullYear() === Number(nam)) {
                arr[d.getMonth()] += Number(gd.soTien || 0);
            }
        });
        return arr;
    }, [giaoDichs, maDanhMucChon, nam]);

    const maxChi = useMemo(() => Math.max(...chiTheoThangCuaDm, 1), [chiTheoThangCuaDm]);

    const tongNamDm = useMemo(
        () => chiTheoThangCuaDm.reduce((sum, v) => sum + v, 0),
        [chiTheoThangCuaDm]
    );

    const infoChon = danhMucInfoMap[Number(maDanhMucChon)] || {
        ten: `Danh mục #${maDanhMucChon}`,
        icon: layIconDanhMuc(null, maDanhMucChon),
    };

    return (
        <div className="chart-box">
            <div className="panel-head-flex" style={{ marginBottom: 12 }}>
                <h3 className="chart-title" style={{ margin: 0 }}>
                    Chi tiêu {infoChon.icon} {infoChon.ten} theo từng tháng ({nam})
                </h3>
                <select
                    aria-label="Chọn danh mục theo năm"
                    value={maDanhMucChon}
                    onChange={(e) => onChonDanhMuc(Number(e.target.value))}
                    style={{
                        height: 34,
                        padding: "0 10px",
                        borderRadius: 9,
                        border: "1.5px solid #cbd5e1",
                        fontWeight: 700,
                    }}
                >
                    {dsDanhMucChi.map((dm) => (
                        <option key={dm.maDanhMuc} value={dm.maDanhMuc}>
                            {dm.icon} {dm.ten}
                        </option>
                    ))}
                </select>
            </div>

            <div className="budget-head-summary" style={{ marginBottom: 12 }}>
                <span>Tổng chi danh mục trong năm {nam}:</span>
                <strong>{tongNamDm.toLocaleString("vi-VN")} đ</strong>
            </div>

            <div className="monthly-bar-scroll">
                <div className="monthly-bar-stage" style={{ height: 210 }}>
                    {chiTheoThangCuaDm.map((tien, idx) => {
                        const m = idx + 1;
                        const h = tien > 0 ? Math.max(10, Math.round((tien / maxChi) * 100)) : 0;
                        return (
                            <div key={m} className="m-col">
                                <span className="m-mini-val" style={{ minHeight: 14 }}>
                                    {formatTienNganGon(tien)}
                                </span>
                                <div
                                    className="m-bar-wrap"
                                    style={{ height: 140, background: tien > 0 ? "#fff1f2" : "transparent" }}
                                    title={`Tháng ${m}/${nam}: ${tien.toLocaleString("vi-VN")} đ`}
                                >
                                    <div className="m-bar chi-bar" style={{ height: `${h}%`, width: 22 }} />
                                </div>
                                <span className="m-label">T{m}</span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

function TopChiTieuNoiBat({
    giaoDichs = [],
    danhMucInfoMap = {},
    namMacDinh = 2026,
    thangMacDinh = 0,
    topLimit = 5,
}) {
    const [locNam, setLocNam] = useState(Number(namMacDinh) || 2026);
    const [locThang, setLocThang] = useState(Number(thangMacDinh) || 0); // 0 = Cả năm

    useEffect(() => {
        setLocNam(Number(namMacDinh) || 2026);
    }, [namMacDinh]);

    const dsNam = useMemo(() => {
        const s = new Set([2025, 2026, 2027, Number(namMacDinh) || 2026]);
        giaoDichs.forEach((gd) => {
            if (!gd.ngayGiaoDich) return;
            const d = new Date(gd.ngayGiaoDich);
            if (!Number.isNaN(d.getTime())) s.add(d.getFullYear());
        });
        return Array.from(s).sort((a, b) => b - a);
    }, [giaoDichs, namMacDinh]);

    const { topKhoanChi, topDanhMuc, tongChiLoc } = useMemo(() => {
        const list = giaoDichs.filter((gd) => {
            if (gd.loaiGiaoDich !== "CHI" || !gd.ngayGiaoDich) return false;
            const d = new Date(gd.ngayGiaoDich);
            if (Number.isNaN(d.getTime())) return false;
            if (d.getFullYear() !== Number(locNam)) return false;
            if (Number(locThang) > 0 && d.getMonth() + 1 !== Number(locThang)) return false;
            return true;
        });

        const total = list.reduce((sum, gd) => sum + Math.abs(Number(gd.soTien || 0)), 0);

        const sortedTx = [...list]
            .sort((a, b) => Math.abs(Number(b.soTien || 0)) - Math.abs(Number(a.soTien || 0)))
            .slice(0, topLimit);

        const dmMap = new Map();
        list.forEach((gd) => {
            const id = Number(gd.maDanhMuc || 0);
            const tien = Math.abs(Number(gd.soTien || 0));
            const cur = dmMap.get(id) || { maDanhMuc: id, tongTien: 0, soLan: 0 };
            cur.tongTien += tien;
            cur.soLan += 1;
            dmMap.set(id, cur);
        });

        const sortedDm = Array.from(dmMap.values())
            .sort((a, b) => b.tongTien - a.tongTien)
            .slice(0, topLimit)
            .map((item) => {
                const info = danhMucInfoMap[item.maDanhMuc] || {
                    ten: `Danh mục #${item.maDanhMuc}`,
                    icon: layIconDanhMuc(null, item.maDanhMuc),
                };
                return {
                    ...item,
                    tenHienThi: `${info.icon} ${info.ten}`,
                    tyTrong: total > 0 ? Math.round((item.tongTien / total) * 100) : 0,
                };
            });

        return { topKhoanChi: sortedTx, topDanhMuc: sortedDm, tongChiLoc: total };
    }, [giaoDichs, danhMucInfoMap, locNam, locThang, topLimit]);

    const nhanKy =
        Number(locThang) > 0
            ? `Tháng ${String(locThang).padStart(2, "0")}/${locNam}`
            : `Cả năm ${locNam}`;

    return (
        <div className="chart-box">
            <div className="panel-head-flex" style={{ marginBottom: 12, gap: 10, flexWrap: "wrap" }}>
                <div>
                    <h3 className="chart-title" style={{ margin: 0 }}>
                        Khoản chi lớn nhất & Danh mục tốn nhất — {nhanKy}
                    </h3>
                    <div style={{ fontSize: 12.5, color: "#64748b", marginTop: 2 }}>
                        Tổng chi kỳ lọc: <strong>{tongChiLoc.toLocaleString("vi-VN")} đ</strong>
                    </div>
                </div>

                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <select
                        aria-label="Lọc theo tháng"
                        value={locThang}
                        onChange={(e) => setLocThang(Number(e.target.value))}
                        style={{
                            height: 34,
                            padding: "0 10px",
                            borderRadius: 9,
                            border: "1.5px solid #cbd5e1",
                            fontWeight: 700,
                        }}
                    >
                        <option value={0}>Cả năm (12 tháng)</option>
                        {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                            <option key={m} value={m}>
                                Tháng {String(m).padStart(2, "0")}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Lọc theo năm"
                        value={locNam}
                        onChange={(e) => setLocNam(Number(e.target.value))}
                        style={{
                            height: 34,
                            padding: "0 10px",
                            borderRadius: 9,
                            border: "1.5px solid #cbd5e1",
                            fontWeight: 700,
                        }}
                    >
                        {dsNam.map((y) => (
                            <option key={y} value={y}>
                                Năm {y}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {topKhoanChi.length === 0 ? (
                <div className="empty-msg">Không có giao dịch chi tiêu nào trong {nhanKy}.</div>
            ) : (
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))",
                        gap: 14,
                    }}
                >
                    <div className="goal-card">
                        <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 8 }}>
                            Top {topKhoanChi.length} khoản chi lớn nhất
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                            {topKhoanChi.map((gd, idx) => {
                                const d = new Date(gd.ngayGiaoDich);
                                const info = danhMucInfoMap[Number(gd.maDanhMuc)];
                                return (
                                    <div
                                        key={gd.maGiaoDich ?? idx}
                                        style={{
                                            display: "flex",
                                            justifyContent: "space-between",
                                            alignItems: "center",
                                            gap: 8,
                                            padding: "6px 8px",
                                            borderRadius: 8,
                                            background: "#f8fafc",
                                        }}
                                    >
                                        <div style={{ minWidth: 0 }}>
                                            <div
                                                style={{
                                                    fontSize: 13,
                                                    fontWeight: 600,
                                                    whiteSpace: "nowrap",
                                                    overflow: "hidden",
                                                    textOverflow: "ellipsis",
                                                }}
                                            >
                                                #{idx + 1} · {gd.ghiChu || "Khoản chi"}
                                            </div>
                                            <div style={{ fontSize: 11.5, color: "#64748b" }}>
                                                {d.toLocaleDateString("vi-VN")} ·{" "}
                                                {info ? `${info.icon} ${info.ten}` : `DM #${gd.maDanhMuc}`}
                                            </div>
                                        </div>
                                        <strong style={{ color: "#dc2626", fontSize: 13, whiteSpace: "nowrap" }}>
                                            -{Math.abs(Number(gd.soTien || 0)).toLocaleString("vi-VN")} đ
                                        </strong>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="goal-card">
                        <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 8 }}>
                            Top {topDanhMuc.length} danh mục tốn nhiều nhất
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                            {topDanhMuc.map((dm, idx) => (
                                <div key={dm.maDanhMuc}>
                                    <div className="cat-row-head">
                                        <span>
                                            <strong>#{idx + 1}</strong> {dm.tenHienThi}{" "}
                                            <span style={{ color: "#64748b", fontSize: 11.5 }}>
                                                ({dm.soLan} lần · {dm.tyTrong}%)
                                            </span>
                                        </span>
                                        <strong style={{ color: "#dc2626" }}>
                                            -{dm.tongTien.toLocaleString("vi-VN")} đ
                                        </strong>
                                    </div>
                                    <div className="progress-track">
                                        <div
                                            className="progress-fill"
                                            style={{ width: `${dm.tyTrong}%`, background: "#ef4444" }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

const NHOM_MAC_DINH = {
    1: "THIET_YEU",
    2: "THIET_YEU",
    3: "THIET_YEU",
    4: "MONG_MUON",
    5: "MONG_MUON",
    6: "TIET_KIEM",
    7: "THIET_YEU",
    8: "MONG_MUON",
};

export default function FinancialAnalysisPanel({
    apiBase,
    maNguoiDung,
    giaoDichs,
    danhMucsDb = [],
    danhMucInfoMap = {},
    onReloadAll,
    onError,
}) {
    const [subTab, setSubTab] = useState("suc-khoe");
    const [thang, setThang] = useState(() => new Date().getMonth() + 1);
    const [nam, setNam] = useState(() => new Date().getFullYear());
    const [maDmNam, setMaDmNam] = useState(1);
    const [nganSachs, setNganSachs] = useState([]);

    const [thuNhapDeXuat, setThuNhapDeXuat] = useState("");
    const [dangApDung503020, setDangApDung503020] = useState(false);
    const [thongBaoLuu503020, setThongBaoLuu503020] = useState("");

    useEffect(() => {
        let active = true;
        (async () => {
            try {
                const resNs = await fetch(
                    `${apiBase}/NganSach?maNguoiDung=${maNguoiDung}&thang=${thang}&nam=${nam}`
                );
                if (!active) return;
                if (resNs.ok) {
                    const dataNs = await resNs.json();
                    setNganSachs(Array.isArray(dataNs) ? dataNs : []);
                }
            } catch {
                // Giữ giá trị dự phòng nếu lỗi mạng tạm thời
            }
        })();
        return () => {
            active = false;
        };
    }, [apiBase, maNguoiDung, thang, nam, giaoDichs.length]);

    const gdTrongKy = useMemo(() => {
        return giaoDichs.filter((gd) => {
            if (!gd.ngayGiaoDich) return false;
            const d = new Date(gd.ngayGiaoDich);
            if (Number.isNaN(d.getTime())) return false;
            return d.getMonth() + 1 === Number(thang) && d.getFullYear() === Number(nam);
        });
    }, [giaoDichs, thang, nam]);

    const tongThuKy = useMemo(
        () =>
            gdTrongKy
                .filter((x) => x.loaiGiaoDich === "THU")
                .reduce((sum, x) => sum + Number(x.soTien || 0), 0),
        [gdTrongKy]
    );

    const tongChiKy = useMemo(
        () =>
            gdTrongKy
                .filter((x) => x.loaiGiaoDich === "CHI")
                .reduce((sum, x) => sum + Number(x.soTien || 0), 0),
        [gdTrongKy]
    );

    useEffect(() => {
        if (tongThuKy > 0 && !thuNhapDeXuat) {
            setThuNhapDeXuat(String(tongThuKy));
        }
    }, [tongThuKy, thuNhapDeXuat]);

    const nhomQuyTacMap = useMemo(() => {
        const map = { ...NHOM_MAC_DINH };
        danhMucsDb.forEach((dm) => {
            if (dm.maDanhMuc && dm.nhomQuyTac) {
                map[Number(dm.maDanhMuc)] = dm.nhomQuyTac.toUpperCase();
            }
        });
        return map;
    }, [danhMucsDb]);

    const duBaoDongTien = useMemo(
        () =>
            tinhBurnRateVaRunway({
                gdTrongKy,
                tongChiKy,
                tongThuKy,
                nhomQuyTacMap,
                thang,
                nam,
            }),
        [gdTrongKy, tongChiKy, tongThuKy, nhomQuyTacMap, thang, nam]
    );

    // Kịch bản 6: Financial Health Score = S + D + R + B (100 điểm)
    const sucKhoeTaiChinh = useMemo(() => {
        const tongTichLuyThucTe = Math.max(0, tongThuKy - duBaoDongTien.chiThucTe);
        const tyLeTietKiem =
            tongThuKy > 0 ? Math.round((tongTichLuyThucTe / tongThuKy) * 100) : 0;

        let diemS = 0;
        if (tyLeTietKiem >= 20) diemS = 30;
        else if (tyLeTietKiem >= 15) diemS = 24;
        else if (tyLeTietKiem >= 10) diemS = 18;
        else if (tyLeTietKiem > 0) diemS = 10;

        const chiTheoDm = new Map();
        gdTrongKy
            .filter((x) => x.loaiGiaoDich === "CHI")
            .forEach((gd) => {
                const dm = Number(gd.maDanhMuc) || 1;
                chiTheoDm.set(dm, (chiTheoDm.get(dm) || 0) + Number(gd.soTien || 0));
            });

        let soDanhMucVuot = 0;
        nganSachs.forEach((ns) => {
            const daDung = chiTheoDm.get(Number(ns.maDanhMuc)) || 0;
            const hanMuc = Number(ns.hanMucChiTieu || 0);
            if (hanMuc > 0 && daDung > hanMuc) {
                soDanhMucVuot += 1;
            }
        });
        const diemD = Math.max(0, 25 - soDanhMucVuot * 7);

        const runwayNgay = duBaoDongTien.runwayNgay;
        let diemR = 8;
        if (runwayNgay >= 60) diemR = 25;
        else if (runwayNgay >= 30) diemR = 18;
        else if (runwayNgay >= 15) diemR = 12;

        const soGdBatThuong = gdTrongKy.filter((x) => x.chiTieuBatThuong).length;
        const mongMuonChi = gdTrongKy
            .filter(
                (x) =>
                    x.loaiGiaoDich === "CHI" && nhomQuyTacMap[Number(x.maDanhMuc)] === "MONG_MUON"
            )
            .reduce((sum, x) => sum + Number(x.soTien || 0), 0);
        const vuotMongMuon = tongThuKy > 0 && mongMuonChi > tongThuKy * 0.3 ? 1 : 0;

        const soNhomCanXemXet = soGdBatThuong + vuotMongMuon;
        const diemB = Math.max(0, 20 - soNhomCanXemXet * 5);

        const tongDiem = diemS + diemD + diemR + diemB;
        let xepLoai = "Cần cải thiện";
        let badgeClass = "over";
        if (tongDiem >= 80) {
            xepLoai = "Tốt (Khỏe mạnh)";
            badgeClass = "ok";
        } else if (tongDiem >= 60) {
            xepLoai = "Khá (Ổn định)";
            badgeClass = "warn";
        }

        return {
            tongDiem,
            xepLoai,
            badgeClass,
            rows: [
                {
                    ma: "S",
                    tieuChi: "Tỷ lệ tiết kiệm",
                    moTa: `Đạt ${tyLeTietKiem}% thu nhập (mục tiêu ≥ 20%)`,
                    toiDa: 30,
                    datDuoc: diemS,
                },
                {
                    ma: "D",
                    tieuChi: "Tuân thủ hạn mức ngân sách",
                    moTa:
                        soDanhMucVuot === 0
                            ? "Không có danh mục nào vượt hạn mức"
                            : `Có ${soDanhMucVuot} danh mục vượt ngân sách (trừ ${soDanhMucVuot * 7} điểm)`,
                    toiDa: 25,
                    datDuoc: diemD,
                },
                {
                    ma: "R",
                    tieuChi: "An toàn dòng tiền (Runway)",
                    moTa: `Chỉ số Runway đạt ${runwayNgay >= 999 ? "trên 999" : runwayNgay
                        } ngày (Chênh lệch ròng: ${duBaoDongTien.chenhLechRong.toLocaleString("vi-VN")} đ)`,
                    toiDa: 25,
                    datDuoc: diemR,
                },
                {
                    ma: "B",
                    tieuChi: "Hành vi chi tiêu",
                    moTa:
                        soNhomCanXemXet === 0
                            ? "Hành vi chi tiêu cân đối, không có khoản bất thường"
                            : `Có ${soNhomCanXemXet} nhóm/khoản giao dịch cần xem xét (trừ ${soNhomCanXemXet * 5
                            } điểm)`,
                    toiDa: 20,
                    datDuoc: diemB,
                },
            ],
        };
    }, [gdTrongKy, tongThuKy, nganSachs, nhomQuyTacMap, duBaoDongTien]);

    const phanBo503020 = useMemo(() => {
        const thuNhap = Math.max(0, Number(thuNhapDeXuat) || tongThuKy || 0);
        const nganSachThietYeu = Math.round(thuNhap * 0.5);
        const nganSachMongMuon = Math.round(thuNhap * 0.3);
        const nganSachTichLuy = thuNhap - nganSachThietYeu - nganSachMongMuon;

        const chiTheoNhom = { THIET_YEU: 0, MONG_MUON: 0, TIET_KIEM: 0 };
        gdTrongKy
            .filter((x) => x.loaiGiaoDich === "CHI")
            .forEach((gd) => {
                const nhom = nhomQuyTacMap[Number(gd.maDanhMuc)] || "THIET_YEU";
                chiTheoNhom[nhom] = (chiTheoNhom[nhom] || 0) + Number(gd.soTien || 0);
            });

        return {
            thuNhap,
            groups: [
                {
                    code: "THIET_YEU",
                    ten: "Thiết yếu (50%)",
                    tyLe: 50,
                    deXuat: nganSachThietYeu,
                    thucTe: chiTheoNhom.THIET_YEU,
                },
                {
                    code: "MONG_MUON",
                    ten: "Mong muốn (30%)",
                    tyLe: 30,
                    deXuat: nganSachMongMuon,
                    thucTe: chiTheoNhom.MONG_MUON,
                },
                {
                    code: "TIET_KIEM",
                    ten: "Tích lũy & Tiết kiệm (20%)",
                    tyLe: 20,
                    deXuat: nganSachTichLuy,
                    thucTe: chiTheoNhom.TIET_KIEM,
                },
            ],
        };
    }, [thuNhapDeXuat, tongThuKy, gdTrongKy, nhomQuyTacMap]);

    const apDungPhanBoVaoNganSach = async () => {
        const thuNhap = phanBo503020.thuNhap;
        if (thuNhap <= 0) {
            onError?.("Vui lòng nhập mức thu nhập tháng lớn hơn 0 để phân bổ 50/30/20.");
            return;
        }

        const dsDanhMucChi =
            danhMucsDb.length > 0
                ? danhMucsDb.filter((d) => (d.loaiDanhMuc || "CHI").toUpperCase() === "CHI")
                : [
                    { maDanhMuc: 1, nhomQuyTac: "THIET_YEU" },
                    { maDanhMuc: 2, nhomQuyTac: "THIET_YEU" },
                    { maDanhMuc: 3, nhomQuyTac: "THIET_YEU" },
                    { maDanhMuc: 4, nhomQuyTac: "MONG_MUON" },
                    { maDanhMuc: 5, nhomQuyTac: "MONG_MUON" },
                    { maDanhMuc: 6, nhomQuyTac: "TIET_KIEM" },
                ];

        const theoNhom = {
            THIET_YEU: dsDanhMucChi.filter(
                (d) => (d.nhomQuyTac || "THIET_YEU").toUpperCase() === "THIET_YEU"
            ),
            MONG_MUON: dsDanhMucChi.filter(
                (d) => (d.nhomQuyTac || "").toUpperCase() === "MONG_MUON"
            ),
            TIET_KIEM: dsDanhMucChi.filter(
                (d) => (d.nhomQuyTac || "").toUpperCase() === "TIET_KIEM"
            ),
        };

        const tongNhom = {
            THIET_YEU: phanBo503020.groups[0].deXuat,
            MONG_MUON: phanBo503020.groups[1].deXuat,
            TIET_KIEM: phanBo503020.groups[2].deXuat,
        };

        setDangApDung503020(true);
        setThongBaoLuu503020("");
        onError?.("");

        try {
            const requests = [];
            Object.entries(theoNhom).forEach(([nhom, listDm]) => {
                if (listDm.length === 0) return;
                const tongTienNhom = tongNhom[nhom] || 0;
                const chiaDeu = Math.floor(tongTienNhom / listDm.length);
                let phanDu = tongTienNhom - chiaDeu * listDm.length;

                listDm.forEach((dm) => {
                    const hanMucCon = Math.max(0, chiaDeu + (phanDu > 0 ? phanDu : 0));
                    phanDu = 0;
                    requests.push(
                        fetch(`${apiBase}/NganSach`, {
                            method: "PUT",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                                maNguoiDung,
                                maDanhMuc: Number(dm.maDanhMuc),
                                thang,
                                nam,
                                hanMucChiTieu: hanMucCon,
                                phanTramCanhBao: 80,
                            }),
                        })
                    );
                });
            });

            await Promise.all(requests);
            setThongBaoLuu503020(
                `Đã phân bổ ${thuNhap.toLocaleString("vi-VN")} đ theo quy tắc 50/30/20 và lưu vào CSDL cho kỳ ${thang}/${nam}.`
            );
            await onReloadAll?.();
        } catch (err) {
            onError?.(err.message || "Lỗi khi lưu phân bổ ngân sách 50/30/20");
        } finally {
            setDangApDung503020(false);
        }
    };

    const phanTichDanhMuc = useMemo(() => {
        const map = new Map();
        gdTrongKy
            .filter((x) => x.loaiGiaoDich === "CHI")
            .forEach((gd) => {
                const dm = gd.maDanhMuc || 1;
                map.set(dm, (map.get(dm) || 0) + Number(gd.soTien || 0));
            });

        return Array.from(map.entries())
            .map(([dm, tien]) => {
                const info = danhMucInfoMap[dm] || {
                    ten: `Danh mục #${dm}`,
                    icon: layIconDanhMuc(null, dm),
                };
                return {
                    maDanhMuc: dm,
                    ten: info.ten,
                    icon: info.icon,
                    soTien: tien,
                    tyLe: tongChiKy > 0 ? Math.min(100, Math.round((tien / tongChiKy) * 100)) : 0,
                };
            })
            .sort((a, b) => b.soTien - a.soTien);
    }, [gdTrongKy, tongChiKy, danhMucInfoMap]);

    const { thuTheoThang, chiTheoThang } = useMemo(() => {
        const thu = Array(12).fill(0);
        const chi = Array(12).fill(0);
        giaoDichs.forEach((gd) => {
            if (!gd.ngayGiaoDich) return;
            const d = new Date(gd.ngayGiaoDich);
            if (Number.isNaN(d.getTime())) return;
            if (d.getFullYear() === Number(nam)) {
                const idx = d.getMonth();
                if (gd.loaiGiaoDich === "THU") thu[idx] += Number(gd.soTien || 0);
                else if (gd.loaiGiaoDich === "CHI") chi[idx] += Number(gd.soTien || 0);
            }
        });
        return { thuTheoThang: thu, chiTheoThang: chi };
    }, [giaoDichs, nam]);

    return (
        <div className="analysis-workspace">
            <section className="box-panel">
                <div className="budget-toolbar-top" style={{ marginBottom: 14 }}>
                    <div>
                        <h2 className="box-heading" style={{ margin: 0 }}>
                            Phân tích tài chính kỳ {String(thang).padStart(2, "0")}/{nam}
                        </h2>
                    </div>

                    <div className="period-selectors">
                        <select
                            aria-label="Chọn tháng phân tích"
                            value={thang}
                            onChange={(e) => setThang(Number(e.target.value))}
                        >
                            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                                <option key={m} value={m}>
                                    Tháng {m}
                                </option>
                            ))}
                        </select>

                        <select
                            aria-label="Chọn năm phân tích"
                            value={nam}
                            onChange={(e) => setNam(Number(e.target.value))}
                        >
                            {[2025, 2026, 2027].map((y) => (
                                <option key={y} value={y}>
                                    {y}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="tab-bar" style={{ marginBottom: 0 }}>
                    <button
                        type="button"
                        className={`tab-btn ${subTab === "suc-khoe" ? "active" : ""}`}
                        onClick={() => setSubTab("suc-khoe")}
                    >
                        Sức khỏe tài chính ({sucKhoeTaiChinh.tongDiem}/100)
                    </button>
                    <button
                        type="button"
                        className={`tab-btn ${subTab === "50-30-20" ? "active" : ""}`}
                        onClick={() => setSubTab("50-30-20")}
                    >
                        Ngân sách 50/30/20
                    </button>
                    <button
                        type="button"
                        className={`tab-btn ${subTab === "co-cau" ? "active" : ""}`}
                        onClick={() => setSubTab("co-cau")}
                    >
                        Cơ cấu chi tiêu
                    </button>
                    <button
                        type="button"
                        className={`tab-btn ${subTab === "tong-hop-nam" ? "active" : ""}`}
                        onClick={() => setSubTab("tong-hop-nam")}
                    >
                        Tổng hợp năm ({nam})
                    </button>
                </div>
            </section>

            {subTab === "suc-khoe" && (
                <section className="box-panel">
                    <div className="panel-head-flex">
                        <div>
                            <h2 className="box-heading" style={{ margin: 0 }}>
                                Đánh giá Sức khỏe Tài chính (Financial Health Score)
                            </h2>
                            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#475569" }}>
                                Công thức: <strong>Score = S + D + R + B</strong> (Tối đa 100 điểm)
                            </p>
                        </div>

                        <div className={`health-score-badge ${sucKhoeTaiChinh.badgeClass}`}>
                            <span className="health-score-num">{sucKhoeTaiChinh.tongDiem}/100</span>
                            <span className="health-score-lbl">{sucKhoeTaiChinh.xepLoai}</span>
                        </div>
                    </div>

                    <div className="grid-scroll">
                        <table className="tx-grid">
                            <thead>
                                <tr>
                                    <th>Ký hiệu</th>
                                    <th>Tiêu chí đánh giá</th>
                                    <th>Tình trạng thực tế trong kỳ</th>
                                    <th>Điểm tối đa</th>
                                    <th>Điểm đạt được</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sucKhoeTaiChinh.rows.map((r) => (
                                    <tr key={r.ma}>
                                        <td>
                                            <span className="wallet-chip">{r.ma}</span>
                                        </td>
                                        <td style={{ fontWeight: 700 }}>{r.tieuChi}</td>
                                        <td>{r.moTa}</td>
                                        <td>{r.toiDa}</td>
                                        <td className="price-cell thu">{r.datDuoc}</td>
                                    </tr>
                                ))}
                                <tr style={{ background: "#eef2ff", fontWeight: 800 }}>
                                    <td colSpan="3">
                                        Tổng cộng: Financial Health Score ={" "}
                                        {sucKhoeTaiChinh.rows.map((r) => r.datDuoc).join(" + ")}
                                    </td>
                                    <td>100</td>
                                    <td style={{ color: "#1d4ed8", fontSize: 16 }}>
                                        {sucKhoeTaiChinh.tongDiem} điểm
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <div
                        className="alloc-three-grid"
                        style={{ marginTop: 18, gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}
                    >
                        <div className="goal-card">
                            <div className="goal-meta" style={{ marginBottom: 4 }}>
                                <span>Burn Rate / ngày</span>
                                <span>{duBaoDongTien.soNgayDaQua} ngày đã qua</span>
                            </div>
                            <div style={{ fontSize: 17, fontWeight: 800, color: "#be123c" }}>
                                {duBaoDongTien.burnRateNgay.toLocaleString("vi-VN")} đ/ngày
                            </div>
                        </div>

                        <div className="goal-card">
                            <div className="goal-meta" style={{ marginBottom: 4 }}>
                                <span>Dự báo chi cuối tháng</span>
                                <span>Còn {duBaoDongTien.soNgayConLai} ngày</span>
                            </div>
                            <div style={{ fontSize: 17, fontWeight: 800, color: "#1d4ed8" }}>
                                {duBaoDongTien.duBaoChiCuoiThang.toLocaleString("vi-VN")} đ
                            </div>
                        </div>

                        <div className="goal-card">
                            <div className="goal-meta" style={{ marginBottom: 4 }}>
                                <span>Runway an toàn</span>
                                <span>
                                    Dư ròng: {duBaoDongTien.chenhLechRong.toLocaleString("vi-VN")} đ
                                </span>
                            </div>
                            <div style={{ fontSize: 17, fontWeight: 800, color: "#047857" }}>
                                {duBaoDongTien.runwayNgay >= 999
                                    ? "Trên 999 ngày"
                                    : `${duBaoDongTien.runwayNgay} ngày`}
                            </div>
                        </div>

                        <div className="goal-card">
                            <div className="goal-meta" style={{ marginBottom: 4 }}>
                                <span>Cảnh báo cuối tháng</span>
                                <span>Thu kỳ: {tongThuKy.toLocaleString("vi-VN")} đ</span>
                            </div>
                            <div
                                style={{
                                    fontSize: 15,
                                    fontWeight: 800,
                                    color: duBaoDongTien.nguyCoChayTui ? "#be123c" : "#047857",
                                }}
                            >
                                {duBaoDongTien.nguyCoChayTui
                                    ? "⚠️ Nguy cơ vượt dư ròng"
                                    : "✅ Dòng tiền an toàn"}
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {subTab === "50-30-20" && (
                <section className="box-panel">
                    <div className="panel-head-flex">
                        <div>
                            <h2 className="box-heading" style={{ margin: 0 }}>
                                Tự động phân bổ ngân sách theo quy tắc 50 / 30 / 20
                            </h2>
                            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#475569" }}>
                                Thiết yếu 50% · Mong muốn 30% · Tích lũy 20% (Tự động lưu vào bảng Ngân sách)
                            </p>
                        </div>
                    </div>

                    <div className="alloc-toolbar">
                        <div className="input-group" style={{ minWidth: 220 }}>
                            <label htmlFor="thu-nhap-503020">Thu nhập tháng áp dụng (VND)</label>
                            <input
                                id="thu-nhap-503020"
                                type="number"
                                min="0"
                                step="100000"
                                value={thuNhapDeXuat}
                                onChange={(e) => setThuNhapDeXuat(e.target.value)}
                            />
                        </div>

                        <div className="preset-income-chips">
                            {[5000000, 8000000, 10000000, 12000000, 15000000, 20000000].map((val) => (
                                <button
                                    key={val}
                                    type="button"
                                    className={`preset-chip ${Number(thuNhapDeXuat) === val ? "active" : ""
                                        }`}
                                    onClick={() => setThuNhapDeXuat(String(val))}
                                >
                                    {(val / 1000000).toLocaleString("vi-VN")} tr
                                </button>
                            ))}
                        </div>

                        <button
                            type="button"
                            className="btn-save"
                            disabled={dangApDung503020}
                            onClick={apDungPhanBoVaoNganSach}
                        >
                            {dangApDung503020 ? "Đang lưu CSDL..." : "Áp dụng & Lưu hạn mức 50/30/20"}
                        </button>
                    </div>

                    {thongBaoLuu503020 && (
                        <div className="advice-card" style={{ marginTop: 0, marginBottom: 16 }}>
                            {thongBaoLuu503020}
                        </div>
                    )}

                    <div className="alloc-three-grid">
                        {phanBo503020.groups.map((g) => {
                            const pctSuDung =
                                g.deXuat > 0 ? Math.min(100, Math.round((g.thucTe / g.deXuat) * 100)) : 0;
                            const vuot = g.thucTe > g.deXuat && g.deXuat > 0;

                            return (
                                <div key={g.code} className="goal-card">
                                    <div className="goal-top">
                                        <span className="goal-name">{g.ten}</span>
                                        <span className={`goal-status ${vuot ? "" : "done"}`}>
                                            {g.tyLe}% thu nhập
                                        </span>
                                    </div>

                                    <div style={{ fontSize: 18, fontWeight: 800, color: "#1d4ed8" }}>
                                        Đề xuất: {g.deXuat.toLocaleString("vi-VN")} đ
                                    </div>

                                    <div className="progress-track">
                                        <div
                                            className="progress-fill"
                                            style={{
                                                width: `${pctSuDung}%`,
                                                background: vuot ? "#e11d48" : undefined,
                                            }}
                                        />
                                    </div>

                                    <div className="goal-meta" style={{ marginBottom: 0 }}>
                                        <span>
                                            Thực tế kỳ {thang}/{nam}: {g.thucTe.toLocaleString("vi-VN")} đ
                                        </span>
                                        <span>
                                            {vuot
                                                ? `Vượt ${(g.thucTe - g.deXuat).toLocaleString("vi-VN")} đ`
                                                : `Còn ${(g.deXuat - g.thucTe).toLocaleString("vi-VN")} đ`}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>
            )}

            {subTab === "co-cau" && (
                <section className="box-panel">
                    <h2 className="box-heading">Biểu đồ & Cơ cấu chi tiêu chi tiết</h2>

                    <div className="charts-two-col" style={{ marginBottom: 20 }}>
                        <BieuDoCotThuChi tongThu={tongThuKy} tongChi={tongChiKy} />
                        <BieuDoTronCoCau items={phanTichDanhMuc} tongChi={tongChiKy} />
                    </div>

                    {phanTichDanhMuc.length === 0 ? (
                        <div className="empty-msg">Chưa có dữ liệu chi tiêu trong kỳ {thang}/{nam}.</div>
                    ) : (
                        <div className="analysis-list">
                            {phanTichDanhMuc.map((item) => (
                                <div key={item.maDanhMuc}>
                                    <div className="cat-row-head">
                                        <span>
                                            {item.icon} {item.ten} (DM #{item.maDanhMuc})
                                        </span>
                                        <span>
                                            {item.soTien.toLocaleString("vi-VN")} đ ({item.tyLe}%)
                                        </span>
                                    </div>
                                    <div className="progress-track">
                                        <div className="progress-fill" style={{ width: `${item.tyLe}%` }} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}

            {subTab === "tong-hop-nam" && (
                <div className="left-stack">
                    <TopChiTieuNoiBat
                        giaoDichs={giaoDichs}
                        danhMucInfoMap={danhMucInfoMap}
                        namMacDinh={nam}
                    />

                    <BieuDoThuChiTungThang
                        thuTheoThang={thuTheoThang}
                        chiTheoThang={chiTheoThang}
                        nam={nam}
                    />

                    <BieuDoDanhMucTungThang
                        giaoDichs={giaoDichs}
                        danhMucInfoMap={danhMucInfoMap}
                        nam={nam}
                        maDanhMucChon={maDmNam}
                        onChonDanhMuc={setMaDmNam}
                    />
                </div>
            )}
        </div>
    );
}