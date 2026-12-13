import { useEffect, useMemo, useState } from "react";
import AiAdvisorChatWidget from "./components/AiAdvisorChatWidget";
import AuthScreen from "./components/AuthScreen";
import BudgetProgressPanel from "./components/BudgetProgressPanel";
import DailyCalendarLedger from "./components/DailyCalendarLedger";
import FinancialAnalysisPanel from "./components/FinancialAnalysisPanel";
import SmartGoalsPanel from "./components/SmartGoalsPanel";
import UserSecurityModal from "./components/UserSecurityModal";
import "./App.css";

const API_BASE = "https://localhost:7019/api";
const STORAGE_USER_KEY = "qltc_current_user";

const TEN_DANH_MUC_MAC_DINH = {
    1: "Ăn uống",
    2: "Di chuyển & Xăng xe",
    3: "Hóa đơn (Điện/Nước/Net)",
    4: "Giải trí & Cafe",
    5: "Mua sắm cá nhân",
    6: "Tiết kiệm & Đầu tư",
    7: "Lương chính",
    8: "Thu nhập thêm",
};

const BIEU_TUONG_MAP = {
    utensils: "🍜",
    car: "🛵",
    bolt: "🧾",
    coffee: "☕",
    bag: "🛍️",
    "piggy-bank": "💰",
    wallet: "💼",
    coins: "✨",
    hospital: "🏥",
    book: "📚",
    baby: "🍼",
    plane: "✈️",
    home: "🏠",
    tag: "📌",
};

export function layIconDanhMuc(bieuTuong, maDanhMuc) {
    if (bieuTuong && BIEU_TUONG_MAP[bieuTuong]) {
        return BIEU_TUONG_MAP[bieuTuong];
    }
    if (bieuTuong && !/^[a-z0-9-]+$/i.test(bieuTuong.trim())) {
        return bieuTuong.trim();
    }
    const fallbackById = {
        1: "🍜",
        2: "🛵",
        3: "🧾",
        4: "☕",
        5: "🛍️",
        6: "💰",
        7: "💼",
        8: "✨",
    };
    return fallbackById[Number(maDanhMuc)] || "📌";
}

const MAU_BIEU_DO = ["#ef4444", "#3b82f6", "#f59e0b", "#8b5cf6", "#10b981", "#ec4899"];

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

export default function App() {
    const [pageTab, setPageTab] = useState("tong-quan");

    // Kỳ tháng/năm dùng chung cho Lịch giao dịch (trái) và Hạn mức chi (phải)
    const [calYear, setCalYear] = useState(2026);
    const [calMonth, setCalMonth] = useState(11);
    const [selectedDay, setSelectedDay] = useState(29);
    const [chiTietDanhMucId, setChiTietDanhMucId] = useState(null);

    const doiThang = (delta) => {
        const dt = new Date(calYear, calMonth - 1 + delta, 1);
        setCalYear(dt.getFullYear());
        setCalMonth(dt.getMonth() + 1);
        setSelectedDay(1);
    };

    const handleMoTrangDanhMuc = (idDm) => {
        const targetId = Number(idDm);
        setMaDanhMuc(targetId);
        setChiTietDanhMucId(targetId);
        setPageTab("chi-tiet-danh-muc");
    };

    const handleDongTrangDanhMuc = (targetPage = "giao-dich") => {
        setChiTietDanhMucId(null);
        setPageTab(targetPage);
    };

    const [currentUser, setCurrentUser] = useState(() => {
        try {
            const raw = localStorage.getItem(STORAGE_USER_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    });

    const maNguoiDung = Number(currentUser?.maNguoiDung || 0);

    const [giaoDichs, setGiaoDichs] = useState([]);
    const [giaoDichDinhKys, setGiaoDichDinhKys] = useState([]);
    const [danhMucsDb, setDanhMucsDb] = useState([]);
    const [maDanhMuc, setMaDanhMuc] = useState(1);
    const [mucTieus, setMucTieus] = useState([]);
    const [lichSuGuiMap, setLichSuGuiMap] = useState({});

    const [userInfo, setUserInfo] = useState(() => currentUser);
    const [openUserModal, setOpenUserModal] = useState(false);

    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const handleAuthSuccess = (user) => {
        if (!user?.maNguoiDung) return;
        setCurrentUser(user);
        setUserInfo(user);
        setChiTietDanhMucId(null);
        setPageTab("tong-quan");
        try {
            localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
        } catch {
            // ignore
        }
    };

    const handleLogout = () => {
        setCurrentUser(null);
        setUserInfo(null);
        setOpenUserModal(false);
        setChiTietDanhMucId(null);
        setGiaoDichs([]);
        setGiaoDichDinhKys([]);
        setMucTieus([]);
        setLichSuGuiMap({});
        try {
            localStorage.removeItem(STORAGE_USER_KEY);
        } catch {
            // ignore
        }
    };

    const danhMucInfoMap = useMemo(() => {
        const map = {};
        Object.entries(TEN_DANH_MUC_MAC_DINH).forEach(([id, ten]) => {
            map[Number(id)] = {
                ten,
                icon: layIconDanhMuc(null, Number(id)),
            };
        });
        danhMucsDb.forEach((dm) => {
            const id = Number(dm.maDanhMuc ?? dm.MaDanhMuc);
            if (!id) return;
            const tenDm = dm.tenDanhMuc ?? dm.TenDanhMuc;
            const iconDm = dm.bieuTuong ?? dm.BieuTuong;
            map[id] = {
                ten: tenDm || map[id]?.ten || `Danh mục #${id}`,
                icon: layIconDanhMuc(iconDm, id),
            };
        });
        return map;
    }, [danhMucsDb]);

    const tenDanhMucMap = useMemo(() => {
        const map = {};
        Object.entries(danhMucInfoMap).forEach(([id, info]) => {
            map[Number(id)] = `${info.icon} ${info.ten}`;
        });
        return map;
    }, [danhMucInfoMap]);

    const loaiDanhMucMap = useMemo(() => {
        const map = {
            1: "CHI",
            2: "CHI",
            3: "CHI",
            4: "CHI",
            5: "CHI",
            6: "CHI",
            7: "THU",
            8: "THU",
        };
        danhMucsDb.forEach((dm) => {
            const id = Number(dm.maDanhMuc ?? dm.MaDanhMuc);
            const loai = dm.loaiDanhMuc ?? dm.LoaiDanhMuc;
            if (id && loai) {
                map[id] = String(loai).toUpperCase();
            }
        });
        return map;
    }, [danhMucsDb]);

    const taiDuLieu = async () => {
        if (!maNguoiDung) return;
        setLoading(true);
        setErrorMsg("");
        try {
            const [resDk, resMt, resDm, resUser] = await Promise.all([
                fetch(
                    `${API_BASE}/GiaoDichDinhKy?maNguoiDung=${maNguoiDung}&thang=${calMonth}&nam=${calYear}`
                ).catch(() => null),
                fetch(`${API_BASE}/MucTieu?maNguoiDung=${maNguoiDung}`),
                fetch(`${API_BASE}/DanhMuc?maNguoiDung=${maNguoiDung}`),
                fetch(`${API_BASE}/NguoiDung/${maNguoiDung}`).catch(() => null),
            ]);

            if (resDk && resDk.ok) {
                const dataDk = await resDk.json();
                setGiaoDichDinhKys(Array.isArray(dataDk) ? dataDk : []);
            }

            const resGd = await fetch(`${API_BASE}/GiaoDich?maNguoiDung=${maNguoiDung}`);
            if (!resGd.ok) throw new Error(`Lỗi tải giao dịch (HTTP ${resGd.status})`);
            const dataGd = await resGd.json();
            setGiaoDichs(Array.isArray(dataGd) ? dataGd : []);

            if (resUser && resUser.ok) {
                const dataUser = await resUser.json();
                setUserInfo(dataUser);
            }

            if (resMt.ok) {
                const dataMt = await resMt.json();
                const listMt = Array.isArray(dataMt) ? dataMt : [];
                setMucTieus(listMt);

                const histories = await Promise.all(
                    listMt.map(async (mt) => {
                        try {
                            const r = await fetch(`${API_BASE}/MucTieu/${mt.maMucTieu}/lich-su`);
                            if (!r.ok) return [mt.maMucTieu, []];
                            const d = await r.json();
                            return [mt.maMucTieu, Array.isArray(d) ? d : []];
                        } catch {
                            return [mt.maMucTieu, []];
                        }
                    })
                );
                setLichSuGuiMap(Object.fromEntries(histories));
            }

            if (resDm.ok) {
                const dataDm = await resDm.json();
                if (Array.isArray(dataDm)) {
                    setDanhMucsDb(dataDm);
                }
            }
        } catch (err) {
            setErrorMsg(
                `${err.message || "Không kết nối được tới API"}. Kiểm tra backend tại ${API_BASE}.`
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (maNguoiDung > 0) {
            taiDuLieu();
        }
    }, [maNguoiDung, calMonth, calYear]);

    const tongThu = useMemo(
        () =>
            giaoDichs
                .filter((x) => x.loaiGiaoDich === "THU")
                .reduce((sum, x) => sum + Number(x.soTien || 0), 0),
        [giaoDichs]
    );

    const tongChi = useMemo(
        () =>
            giaoDichs
                .filter((x) => x.loaiGiaoDich === "CHI")
                .reduce((sum, x) => sum + Number(x.soTien || 0), 0),
        [giaoDichs]
    );

    const tongTichLuyMucTieu = useMemo(
        () => mucTieus.reduce((sum, m) => sum + Number(m.soTienHienTai || 0), 0),
        [mucTieus]
    );

    const namChiGanNhat = useMemo(
        () => giaoDichs.filter((x) => x.loaiGiaoDich === "CHI").slice(0, 5),
        [giaoDichs]
    );

    const phanTichDanhMuc = useMemo(() => {
        const map = new Map();
        giaoDichs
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
                    tyLe: tongChi > 0 ? Math.min(100, Math.round((tien / tongChi) * 100)) : 0,
                };
            })
            .sort((a, b) => b.soTien - a.soTien);
    }, [giaoDichs, tongChi, danhMucInfoMap]);

    const giaoDichTheoDanhMucTrang = useMemo(() => {
        if (!chiTietDanhMucId) return [];
        return giaoDichs.filter((gd) => {
            if (!gd.ngayGiaoDich) return false;
            const d = new Date(gd.ngayGiaoDich);
            if (Number.isNaN(d.getTime())) return false;
            return (
                Number(gd.maDanhMuc) === Number(chiTietDanhMucId) &&
                d.getMonth() + 1 === Number(calMonth) &&
                d.getFullYear() === Number(calYear)
            );
        });
    }, [giaoDichs, chiTietDanhMucId, calMonth, calYear]);

    const tongThuDmTrang = useMemo(
        () =>
            giaoDichTheoDanhMucTrang
                .filter((x) => x.loaiGiaoDich === "THU")
                .reduce((s, x) => s + Number(x.soTien || 0), 0),
        [giaoDichTheoDanhMucTrang]
    );

    const tongChiDmTrang = useMemo(
        () =>
            giaoDichTheoDanhMucTrang
                .filter((x) => x.loaiGiaoDich === "CHI")
                .reduce((s, x) => s + Number(x.soTien || 0), 0),
        [giaoDichTheoDanhMucTrang]
    );

    if (!maNguoiDung) {
        return <AuthScreen apiBase={API_BASE} onAuthSuccess={handleAuthSuccess} />;
    }

    if (pageTab === "chi-tiet-danh-muc" && chiTietDanhMucId) {
        const dmInfo = danhMucInfoMap[chiTietDanhMucId] || {
            ten: `Danh mục #${chiTietDanhMucId}`,
            icon: layIconDanhMuc(null, chiTietDanhMucId),
        };

        return (
            <div className="full-app">
                <header className="hero-banner">
                    <div>
                        <span className="hero-tag">Chi tiết danh mục</span>
                        <h1>
                            {dmInfo.icon} {dmInfo.ten}
                        </h1>
                        <p>
                            Tất cả các khoản thu và chi thuộc danh mục trong kỳ{" "}
                            {String(calMonth).padStart(2, "0")}/{calYear}
                        </p>
                    </div>
                    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                        <button
                            type="button"
                            className="btn-reload"
                            onClick={() => handleDongTrangDanhMuc("giao-dich")}
                        >
                            ← Quay lại Giao dịch
                        </button>
                        <button
                            type="button"
                            className="btn-reload"
                            onClick={() => handleDongTrangDanhMuc("tong-quan")}
                            style={{ background: "rgba(15, 23, 42, 0.28)", color: "#ffffff" }}
                        >
                            Trang chính
                        </button>
                    </div>
                </header>

                <section
                    className="kpi-grid"
                    style={{ gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))" }}
                >
                    <div className="kpi-card thu">
                        <div className="kpi-title">Tổng thu danh mục</div>
                        <div className="kpi-amount">
                            +{tongThuDmTrang.toLocaleString("vi-VN")} đ
                        </div>
                    </div>
                    <div className="kpi-card chi">
                        <div className="kpi-title">Tổng chi danh mục</div>
                        <div className="kpi-amount">
                            -{tongChiDmTrang.toLocaleString("vi-VN")} đ
                        </div>
                    </div>
                    <div className="kpi-card net">
                        <div className="kpi-title">Chênh lệch danh mục</div>
                        <div className="kpi-amount">
                            {(tongThuDmTrang - tongChiDmTrang).toLocaleString("vi-VN")} đ
                        </div>
                    </div>
                </section>

                <section className="box-panel">
                    <div className="panel-head-flex">
                        <h2 className="box-heading" style={{ margin: 0 }}>
                            Tất cả khoản thu / chi ({giaoDichTheoDanhMucTrang.length} giao dịch)
                        </h2>
                    </div>

                    <div className="grid-scroll" style={{ marginTop: 14 }}>
                        <table className="tx-grid">
                            <thead>
                                <tr>
                                    <th>Mã GD</th>
                                    <th>Ngày</th>
                                    <th>Loại</th>
                                    <th>Ghi chú</th>
                                    <th>Số tiền</th>
                                </tr>
                            </thead>
                            <tbody>
                                {giaoDichTheoDanhMucTrang.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="empty-msg">
                                            Không có khoản thu hoặc chi nào thuộc danh mục này trong
                                            kỳ {String(calMonth).padStart(2, "0")}/{calYear}.
                                        </td>
                                    </tr>
                                ) : (
                                    giaoDichTheoDanhMucTrang.map((gd) => {
                                        const isThu = gd.loaiGiaoDich === "THU";
                                        const d = gd.ngayGiaoDich ? new Date(gd.ngayGiaoDich) : null;
                                        const ngayStr =
                                            d && !Number.isNaN(d.getTime())
                                                ? d.toLocaleDateString("vi-VN")
                                                : "-";

                                        return (
                                            <tr key={gd.maGiaoDich}>
                                                <td>#{gd.maGiaoDich}</td>
                                                <td className="date-cell">{ngayStr}</td>
                                                <td className="date-cell">{gd.loaiGiaoDich}</td>
                                                <td>{gd.ghiChu || "-"}</td>
                                                <td className={`price-cell ${isThu ? "thu" : "chi"}`}>
                                                    {isThu ? "+" : "-"}
                                                    {Math.abs(Number(gd.soTien || 0)).toLocaleString(
                                                        "vi-VN"
                                                    )}{" "}
                                                    đ
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                <AiAdvisorChatWidget apiBase={API_BASE} maNguoiDung={maNguoiDung} />
            </div>
        );
    }

    return (
        <div className="full-app">
            <header className="hero-banner">
                <div>
                    <span className="hero-tag">AI Smart Finance Dashboard</span>
                    <h1>Quản Lý Chi Tiêu AI</h1>
                    <p>Theo dõi thu chi, mục tiêu tiết kiệm và cơ cấu chi tiêu tháng</p>
                </div>
                <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                    <button
                        type="button"
                        className="btn-reload"
                        onClick={() => setOpenUserModal(true)}
                        style={{ display: "flex", alignItems: "center", gap: 6 }}
                    >
                        <span>👤</span>
                        <span>{userInfo?.hoTen || currentUser?.hoTen || "Tài khoản"}</span>
                    </button>
                    <button type="button" className="btn-reload" onClick={taiDuLieu}>
                        Làm mới dữ liệu
                    </button>
                    <button
                        type="button"
                        className="btn-reload"
                        onClick={handleLogout}
                        style={{ background: "rgba(15, 23, 42, 0.28)", color: "#ffffff" }}
                    >
                        Đăng xuất
                    </button>
                </div>
            </header>

            <section
                className="kpi-grid"
                style={{ gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))" }}
            >
                <div className="kpi-card thu">
                    <div className="kpi-title">Tổng thu nhập</div>
                    <div className="kpi-amount">+{tongThu.toLocaleString("vi-VN")} đ</div>
                </div>
                <div className="kpi-card chi">
                    <div className="kpi-title">Tổng chi tiêu</div>
                    <div className="kpi-amount">-{tongChi.toLocaleString("vi-VN")} đ</div>
                </div>
                <div className="kpi-card net">
                    <div className="kpi-title">Chênh lệch ròng</div>
                    <div className="kpi-amount">{(tongThu - tongChi).toLocaleString("vi-VN")} đ</div>
                </div>
                <div
                    className="kpi-card"
                    style={{
                        borderTop: "4px solid #7c3aed",
                        background: "linear-gradient(180deg, #faf5ff 0%, #ffffff 100%)",
                    }}
                >
                    <div className="kpi-title" style={{ color: "#6d28d9" }}>
                        🎯 Đang tích lũy mục tiêu
                    </div>
                    <div className="kpi-amount" style={{ color: "#5b21b6" }}>
                        {tongTichLuyMucTieu.toLocaleString("vi-VN")} đ
                    </div>
                    <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                        Còn tự do sau mục tiêu:{" "}
                        <strong style={{ color: "#334155" }}>
                            {(tongThu - tongChi - tongTichLuyMucTieu).toLocaleString("vi-VN")} đ
                        </strong>
                    </div>
                </div>
            </section>

            <nav className="tab-bar" aria-label="Điều hướng trang">
                {pageTab !== "tong-quan" && (
                    <button
                        type="button"
                        className="tab-btn back-home-btn"
                        onClick={() => setPageTab("tong-quan")}
                    >
                        ← Trang chính
                    </button>
                )}
                <button
                    type="button"
                    className={`tab-btn ${pageTab === "giao-dich" ? "active" : ""}`}
                    onClick={() => setPageTab("giao-dich")}
                >
                    1. Giao dịch
                </button>
                <button
                    type="button"
                    className={`tab-btn ${pageTab === "muc-tieu" ? "active" : ""}`}
                    onClick={() => setPageTab("muc-tieu")}
                >
                    2. Mục tiêu ({mucTieus.length})
                </button>
                <button
                    type="button"
                    className={`tab-btn ${pageTab === "phan-tich" ? "active" : ""}`}
                    onClick={() => setPageTab("phan-tich")}
                >
                    3. Phân tích chi tiêu
                </button>
            </nav>

            {errorMsg && <div className="err-box">{errorMsg}</div>}

            {pageTab === "tong-quan" && (
                <>
                    <section className="box-panel">
                        <div className="panel-head-flex">
                            <h2 className="box-heading" style={{ margin: 0 }}>
                                5 chi tiêu gần nhất
                            </h2>
                            <button
                                type="button"
                                className="link-action-btn"
                                onClick={() => setPageTab("giao-dich")}
                            >
                                Quản lý giao dịch →
                            </button>
                        </div>

                        {loading ? (
                            <div className="empty-msg">Đang tải dữ liệu...</div>
                        ) : (
                            <div className="grid-scroll">
                                <table className="tx-grid">
                                    <thead>
                                        <tr>
                                            <th>Mã GD</th>
                                            <th>Danh mục</th>
                                            <th>Số tiền</th>
                                            <th>Ghi chú</th>
                                            <th>Ngày giao dịch</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {namChiGanNhat.length === 0 ? (
                                            <tr>
                                                <td colSpan="5" className="empty-msg">
                                                    Chưa có khoản chi tiêu nào.
                                                </td>
                                            </tr>
                                        ) : (
                                            namChiGanNhat.map((gd) => {
                                                const info = danhMucInfoMap[gd.maDanhMuc];
                                                return (
                                                    <tr key={gd.maGiaoDich}>
                                                        <td>#{gd.maGiaoDich}</td>
                                                        <td>
                                                            <span className="wallet-chip">
                                                                {info
                                                                    ? `${info.icon} ${info.ten}`
                                                                    : `DM #${gd.maDanhMuc}`}
                                                            </span>
                                                        </td>
                                                        <td className="price-cell chi">
                                                            -{Math.abs(Number(gd.soTien || 0)).toLocaleString("vi-VN")} đ
                                                        </td>
                                                        <td>
                                                            {gd.ghiChu || "-"}
                                                            {gd.chiTieuBatThuong && (
                                                                <span className="warn-chip">Bất thường</span>
                                                            )}
                                                        </td>
                                                        <td className="date-cell">
                                                            {gd.ngayGiaoDich
                                                                ? new Date(gd.ngayGiaoDich).toLocaleString("vi-VN")
                                                                : "-"}
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>

                    <section className="charts-two-col">
                        <BieuDoCotThuChi tongThu={tongThu} tongChi={tongChi} />
                        <BieuDoTronCoCau items={phanTichDanhMuc} tongChi={tongChi} />
                    </section>
                </>
            )}

            {pageTab === "giao-dich" && (
                <div className="split-workspace">
                    <DailyCalendarLedger
                        apiBase={API_BASE}
                        maNguoiDung={maNguoiDung}
                        giaoDichs={giaoDichs}
                        giaoDichDinhKys={giaoDichDinhKys}
                        tenDanhMuc={tenDanhMucMap}
                        loaiDanhMucMap={loaiDanhMucMap}
                        maDanhMucMacDinh={maDanhMuc}
                        calYear={calYear}
                        calMonth={calMonth}
                        selectedDay={selectedDay}
                        onSelectDay={setSelectedDay}
                        onDoiThang={doiThang}
                        onSaved={taiDuLieu}
                        onError={setErrorMsg}
                    />

                    <BudgetProgressPanel
                        apiBase={API_BASE}
                        maNguoiDung={maNguoiDung}
                        giaoDichs={giaoDichs}
                        danhMucInfoMap={danhMucInfoMap}
                        loaiDanhMucMap={loaiDanhMucMap}
                        onReloadAll={taiDuLieu}
                        maDanhMucDangChon={maDanhMuc}
                        onChonDanhMuc={handleMoTrangDanhMuc}
                        thang={calMonth}
                        nam={calYear}
                        refreshKey={`${giaoDichs.length}-${danhMucsDb.length}`}
                        onError={setErrorMsg}
                    />
                </div>
            )}

            {pageTab === "muc-tieu" && (
                <SmartGoalsPanel
                    apiBase={API_BASE}
                    maNguoiDung={maNguoiDung}
                    mucTieus={mucTieus}
                    lichSuGuiMap={lichSuGuiMap}
                    tongThuThang={tongThu}
                    tongChiThang={tongChi}
                    onReloadAll={taiDuLieu}
                    onError={setErrorMsg}
                />
            )}

            {pageTab === "phan-tich" && (
                <FinancialAnalysisPanel
                    apiBase={API_BASE}
                    maNguoiDung={maNguoiDung}
                    giaoDichs={giaoDichs}
                    danhMucsDb={danhMucsDb}
                    danhMucInfoMap={danhMucInfoMap}
                    onReloadAll={taiDuLieu}
                    onError={setErrorMsg}
                />
            )}

            <UserSecurityModal
                open={openUserModal}
                onClose={() => setOpenUserModal(false)}
                apiBase={API_BASE}
                maNguoiDung={maNguoiDung}
                userInfo={userInfo}
                onProfileUpdated={taiDuLieu}
            />

            <AiAdvisorChatWidget apiBase={API_BASE} maNguoiDung={maNguoiDung} />
        </div>
    );
}