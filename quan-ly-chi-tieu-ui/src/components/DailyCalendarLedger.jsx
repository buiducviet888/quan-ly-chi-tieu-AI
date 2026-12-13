import { useEffect, useMemo, useRef, useState } from "react";
import {
    bocTachCauTuNhien,
    duDoanDanhMucNaiveBayes,
    kiemTraBatThuongZScore,
} from "../utils/financeAiEngine";

const THU_TUAN = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function buildCalendarCells(year, month1Based) {
    const firstDay = new Date(year, month1Based - 1, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month1Based, 0).getDate();

    const cells = [];
    for (let i = 0; i < startOffset; i += 1) {
        cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
        cells.push(d);
    }
    while (cells.length % 7 !== 0) {
        cells.push(null);
    }
    return cells;
}

export default function DailyCalendarLedger({
    apiBase,
    maNguoiDung,
    giaoDichs,
    giaoDichDinhKys = [],
    tenDanhMuc,
    loaiDanhMucMap = {},
    maDanhMucMacDinh,
    calYear = 2026,
    calMonth = 11,
    selectedDay = 29,
    onSelectDay,
    onDoiThang,
    onSaved,
    onError,
}) {
    const [selectedTxId, setSelectedTxId] = useState(null);
    const [editingOriginalTx, setEditingOriginalTx] = useState(null);

    const [formMode, setFormMode] = useState(null); // null | "add" | "edit"
    const [loaiGiaoDich, setLoaiGiaoDich] = useState("CHI");
    const [soTien, setSoTien] = useState("");
    const [maDanhMuc, setMaDanhMuc] = useState(maDanhMucMacDinh || 1);
    const [ghiChu, setGhiChu] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [togglingId, setTogglingId] = useState(null);

    // State cho AI (NLP/Regex + Multinomial Naïve Bayes + Voice Speech-to-Text)
    const [cauNhapAi, setCauNhapAi] = useState("");
    const [aiInfo, setAiInfo] = useState(null);
    const [doAitao, setDoAitao] = useState(false);
    const [listening, setListening] = useState(false);
    const [interimVoice, setInterimVoice] = useState("");
    const recognitionRef = useRef(null);

    const danhMucTheoLoai = useMemo(() => {
        const entries = Object.entries(tenDanhMuc || {});
        const filtered = entries.filter(([id]) => {
            const loaiDm =
                loaiDanhMucMap[Number(id)] ||
                loaiDanhMucMap[String(id)] ||
                (Number(id) >= 7 ? "THU" : "CHI");
            return loaiDm === loaiGiaoDich;
        });
        return filtered.length > 0 ? filtered : entries;
    }, [tenDanhMuc, loaiDanhMucMap, loaiGiaoDich]);

    useEffect(() => {
        if (!formMode || danhMucTheoLoai.length === 0) return;
        const hopLe = danhMucTheoLoai.some(([id]) => Number(id) === Number(maDanhMuc));
        if (!hopLe) {
            setMaDanhMuc(Number(danhMucTheoLoai[0][0]));
        }
    }, [loaiGiaoDich, danhMucTheoLoai, formMode, maDanhMuc]);

    useEffect(() => {
        if (formMode === "add" && maDanhMucMacDinh) {
            setMaDanhMuc(maDanhMucMacDinh);
        }
    }, [maDanhMucMacDinh, formMode]);

    const calendarCells = useMemo(
        () => buildCalendarCells(calYear, calMonth),
        [calYear, calMonth]
    );

    const daysWithTx = useMemo(() => {
        const setDays = new Set();
        giaoDichs.forEach((gd) => {
            if (!gd.ngayGiaoDich) return;
            const d = new Date(gd.ngayGiaoDich);
            if (d.getFullYear() === calYear && d.getMonth() + 1 === calMonth) {
                setDays.add(d.getDate());
            }
        });
        return setDays;
    }, [giaoDichs, calYear, calMonth]);

    const txTrongNgay = useMemo(() => {
        return giaoDichs.filter((gd) => {
            if (!gd.ngayGiaoDich) return false;
            const d = new Date(gd.ngayGiaoDich);
            return (
                d.getFullYear() === calYear &&
                d.getMonth() + 1 === calMonth &&
                d.getDate() === Number(selectedDay)
            );
        });
    }, [giaoDichs, calYear, calMonth, selectedDay]);

    const isDinhKyActive = (gd) => {
        if (!gd) return false;
        const tien = Math.abs(Number(gd.soTien || 0));
        const note = (gd.ghiChu || "").trim() || "Khoản định kỳ";
        const loai = (gd.loaiGiaoDich || "CHI").toUpperCase();

        return giaoDichDinhKys.some((dk) => {
            const active = Boolean(dk.dangHoatDong ?? dk.DangHoatDong);
            if (!active) return false;
            const dmDk = Number(dk.maDanhMuc ?? dk.MaDanhMuc);
            const tienDk = Math.abs(Number(dk.soTien ?? dk.SoTien ?? 0));
            const loaiDk = String(dk.loaiGiaoDich ?? dk.LoaiGiaoDich ?? "CHI").toUpperCase();
            const tenDk = String(dk.tenKhoanDinhKy ?? dk.TenKhoanDinhKy ?? "").trim();

            return (
                dmDk === Number(gd.maDanhMuc) &&
                tienDk === tien &&
                loaiDk === loai &&
                tenDk === note
            );
        });
    };

    const handleToggleDinhKy = async (gd) => {
        const goc = gd.ngayGiaoDich
            ? new Date(gd.ngayGiaoDich)
            : new Date(calYear, calMonth - 1, selectedDay || 1);
        const dayGoc = Number.isNaN(goc.getTime()) ? selectedDay || 1 : goc.getDate();
        const tien = Math.abs(Number(gd.soTien || 0));
        if (tien <= 0) return;

        setTogglingId(gd.maGiaoDich);
        try {
            const res = await fetch(`${apiBase}/GiaoDichDinhKy/toggle`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    maNguoiDung,
                    maVi: gd.maVi || 1,
                    maDanhMuc: Number(gd.maDanhMuc || 1),
                    tenKhoanDinhKy: (gd.ghiChu || "").trim() || "Khoản định kỳ",
                    soTien: tien,
                    loaiGiaoDich: gd.loaiGiaoDich || "CHI",
                    ngayTrongThang: dayGoc,
                    namGoc: calYear,
                    thangGoc: calMonth,
                    gio: Number.isNaN(goc.getTime()) ? 8 : goc.getHours(),
                    phut: Number.isNaN(goc.getTime()) ? 0 : goc.getMinutes(),
                }),
            });

            if (!res.ok) {
                const txt = await res.text();
                throw new Error(txt || `Cập nhật định kỳ thất bại (HTTP ${res.status})`);
            }

            onError?.("");
            await onSaved?.();
        } catch (err) {
            onError?.(err.message || "Lỗi khi bật/tắt định kỳ");
        } finally {
            setTogglingId(null);
        }
    };

    const doiThang = (delta) => {
        setSelectedTxId(null);
        setEditingOriginalTx(null);
        setFormMode(null);
        onDoiThang?.(delta);
    };

    const moFormThem = () => {
        setSelectedTxId(null);
        setEditingOriginalTx(null);
        setFormMode("add");
        setLoaiGiaoDich("CHI");
        setSoTien("");
        setMaDanhMuc(maDanhMucMacDinh || 1);
        setGhiChu("");
        setCauNhapAi("");
        setAiInfo(null);
        setDoAitao(false);
    };

    const moFormSuaDong = (gd) => {
        setSelectedTxId(gd.maGiaoDich);
        setEditingOriginalTx(gd);
        setFormMode("edit");
        setLoaiGiaoDich(gd.loaiGiaoDich || "CHI");
        setSoTien(String(Math.abs(Number(gd.soTien || 0))));
        setMaDanhMuc(gd.maDanhMuc || 1);
        setGhiChu(gd.ghiChu || "");
        setCauNhapAi("");
        setAiInfo(null);
        setDoAitao(Boolean(gd.doAitao));
    };

    const phanTichCauBangAi = (rawInput) => {
        const text = rawInput ?? cauNhapAi;
        if (!text.trim()) return;

        const parsed = bocTachCauTuNhien(text);
        const nb = duDoanDanhMucNaiveBayes(
            parsed.ghiChuSach,
            giaoDichs,
            parsed.loaiGiaoDich
        );

        setLoaiGiaoDich(parsed.loaiGiaoDich);
        if (parsed.soTien) {
            setSoTien(String(parsed.soTien));
        }
        setMaDanhMuc(nb.maDanhMuc);
        setGhiChu(parsed.ghiChuSach);
        setDoAitao(true);
        setAiInfo({
            maDanhMuc: nb.maDanhMuc,
            doTinCay: nb.doTinCay,
            tokens: nb.tokens,
        });
    };

    useEffect(() => {
        if (typeof window === "undefined") return undefined;
        const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRec) return undefined;

        const recog = new SpeechRec();
        recog.lang = "vi-VN";
        recog.continuous = false;
        recog.interimResults = true;
        recog.maxAlternatives = 1;

        recog.onstart = () => {
            setListening(true);
            setInterimVoice("");
            onError?.("");
        };

        recog.onresult = (event) => {
            let finalChunk = "";
            let interimChunk = "";
            for (let i = event.resultIndex; i < event.results.length; i += 1) {
                const t = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    finalChunk += t;
                } else {
                    interimChunk += t;
                }
            }
            if (interimChunk) {
                setInterimVoice(interimChunk);
            }
            if (finalChunk) {
                const spokenText = finalChunk.trim();
                setInterimVoice("");
                setFormMode("add");
                setCauNhapAi(spokenText);
                phanTichCauBangAi(spokenText);
            }
        };

        recog.onerror = (event) => {
            setListening(false);
            setInterimVoice("");
            if (event.error === "not-allowed") {
                onError?.(
                    "Trình duyệt chưa được cấp quyền Micro. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ để cho phép Micro."
                );
            } else if (event.error !== "aborted") {
                onError?.(`Lỗi nhận dạng giọng nói: ${event.error}`);
            }
        };

        recog.onend = () => {
            setListening(false);
            setInterimVoice("");
        };

        recognitionRef.current = recog;
        return () => {
            try {
                recog.abort();
            } catch {
                // ignore
            }
        };
    }, [giaoDichs]);

    const batTatGhiAm = () => {
        if (!recognitionRef.current) {
            onError?.(
                "Trình duyệt hiện tại không hỗ trợ nhận dạng giọng nói (hãy dùng Chrome hoặc Edge)."
            );
            return;
        }
        if (listening) {
            recognitionRef.current.stop();
        } else {
            setFormMode("add");
            recognitionRef.current.start();
        }
    };

    const canhBaoZScore = useMemo(
        () => kiemTraBatThuongZScore(soTien, maDanhMuc, giaoDichs, loaiGiaoDich),
        [soTien, maDanhMuc, giaoDichs, loaiGiaoDich]
    );

    const xoaDong = async (maGiaoDich) => {
        try {
            const res = await fetch(`${apiBase}/GiaoDich/${maGiaoDich}`, {
                method: "DELETE",
            });
            if (!res.ok && res.status !== 204) {
                throw new Error(`Xóa giao dịch thất bại (HTTP ${res.status})`);
            }
            if (selectedTxId === maGiaoDich) {
                setSelectedTxId(null);
                setEditingOriginalTx(null);
                setFormMode(null);
            }
            await onSaved?.();
        } catch (err) {
            onError?.(err.message || "Lỗi khi xóa giao dịch");
        }
    };

    const luuForm = async (e) => {
        e.preventDefault();
        const tien = Number(soTien);
        if (!Number.isFinite(tien) || tien <= 0) {
            onError?.("Vui lòng nhập số tiền lớn hơn 0.");
            return;
        }

        const ngayChon = new Date(
            calYear,
            calMonth - 1,
            selectedDay || 1,
            new Date().getHours(),
            new Date().getMinutes()
        );

        const dmMoi = Math.max(1, Math.trunc(Number(maDanhMuc) || 1));
        const noteMoi = ghiChu.trim() || null;

        setSubmitting(true);
        try {
            const payload = {
                maNguoiDung,
                maVi: 1,
                maDanhMuc: dmMoi,
                soTien: tien,
                loaiGiaoDich,
                ngayGiaoDich: ngayChon.toISOString(),
                ghiChu: noteMoi,
                cauNhapGocAi: doAitao ? cauNhapAi.trim() || ghiChu.trim() : null,
                doAitao,
                chiTieuBatThuong: canhBaoZScore.batThuong,
            };

            const isEdit = formMode === "edit" && selectedTxId;
            const url = isEdit ? `${apiBase}/GiaoDich/${selectedTxId}` : `${apiBase}/GiaoDich`;
            const method = isEdit ? "PUT" : "POST";

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (!res.ok) {
                const text = await res.text();
                throw new Error(text || `Lưu giao dịch thất bại (HTTP ${res.status})`);
            }

            if (isEdit && editingOriginalTx && isDinhKyActive(editingOriginalTx)) {
                const goc = editingOriginalTx.ngayGiaoDich
                    ? new Date(editingOriginalTx.ngayGiaoDich)
                    : ngayChon;
                const dayGoc = Number.isNaN(goc.getTime()) ? selectedDay || 1 : goc.getDate();

                await fetch(`${apiBase}/GiaoDichDinhKy/sync-edit`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        maNguoiDung,
                        ngayTrongThang: dayGoc,
                        namGoc: calYear,
                        thangGoc: calMonth,
                        oldMaDanhMuc: Number(editingOriginalTx.maDanhMuc || 1),
                        oldSoTien: Math.abs(Number(editingOriginalTx.soTien || 0)),
                        oldLoaiGiaoDich: editingOriginalTx.loaiGiaoDich || "CHI",
                        oldTenKhoanDinhKy:
                            (editingOriginalTx.ghiChu || "").trim() || "Khoản định kỳ",
                        newMaDanhMuc: dmMoi,
                        newSoTien: tien,
                        newLoaiGiaoDich: loaiGiaoDich,
                        newTenKhoanDinhKy: noteMoi || "Khoản định kỳ",
                    }),
                }).catch(() => null);
            }

            setFormMode(null);
            setEditingOriginalTx(null);
            setCauNhapAi("");
            setAiInfo(null);
            setDoAitao(false);
            await onSaved?.();
        } catch (err) {
            onError?.(err.message || "Lỗi khi lưu giao dịch");
        } finally {
            setSubmitting(false);
        }
    };

    const iconBtnStyle = {
        width: 34,
        height: 34,
        padding: 0,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 15,
    };

    return (
        <div className="left-stack">
            <section className="box-panel">
                <div className="cal-header">
                    <button type="button" className="cal-nav-btn" onClick={() => doiThang(-1)}>
                        ‹
                    </button>
                    <h2 className="cal-title">
                        Tháng {String(calMonth).padStart(2, "0")} / {calYear}
                    </h2>
                    <button type="button" className="cal-nav-btn" onClick={() => doiThang(1)}>
                        ›
                    </button>
                </div>

                <div className="cal-weekdays">
                    {THU_TUAN.map((t) => (
                        <div key={t} className="cal-wd">
                            {t}
                        </div>
                    ))}
                </div>

                <div className="cal-days-grid">
                    {calendarCells.map((day, idx) => {
                        if (!day) {
                            return <div key={`empty-${idx}`} className="cal-cell empty" />;
                        }
                        const isSelected = Number(selectedDay) === day;
                        const hasData = daysWithTx.has(day);
                        return (
                            <button
                                key={day}
                                type="button"
                                className={`cal-cell ${isSelected ? "selected" : ""} ${hasData ? "has-tx" : ""
                                    }`}
                                onClick={() => {
                                    onSelectDay?.(day);
                                    setSelectedTxId(null);
                                }}
                            >
                                <span>{day}</span>
                                {hasData && <span className="cal-dot" />}
                            </button>
                        );
                    })}
                </div>
            </section>

            <section className="box-panel">
                <div className="ledger-top-bar">
                    <h2 className="box-heading" style={{ margin: 0 }}>
                        Nhật ký giao dịch ngày {selectedDay}/{calMonth}/{calYear}
                    </h2>
                    <div style={{ display: "flex", gap: 8 }}>
                        <button
                            type="button"
                            className="btn-crud-add"
                            style={{
                                background: listening ? "#dc2626" : "#4f46e5",
                                boxShadow: listening
                                    ? "0 0 0 3px rgba(220, 38, 38, 0.25)"
                                    : undefined,
                            }}
                            onClick={batTatGhiAm}
                        >
                            {listening ? "⏹ Đang nghe..." : "🎤 Nói"}
                        </button>
                        <button type="button" className="btn-crud-add" onClick={moFormThem}>
                            + Thêm
                        </button>
                    </div>
                </div>

                {formMode && (
                    <form className="ledger-inline-form" onSubmit={luuForm}>
                        {formMode === "add" && (
                            <div
                                style={{
                                    marginBottom: 14,
                                    padding: 12,
                                    borderRadius: 12,
                                    background: "#eef2ff",
                                    border: "1px dashed #6366f1",
                                }}
                            >
                                <label
                                    htmlFor="ai-nlp-input"
                                    style={{
                                        display: "block",
                                        fontSize: 12.5,
                                        fontWeight: 800,
                                        color: "#3730a3",
                                        marginBottom: 6,
                                    }}
                                >
                                    ✨ Nhập nhanh bằng AI hoặc Giọng nói (Regex bóc tiền + Naïve Bayes đoán danh mục)
                                </label>
                                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                    <input
                                        id="ai-nlp-input"
                                        type="text"
                                        placeholder="VD: Ăn sáng phở bò hết 55k, Đổ xăng 80 nghìn, Nhận lương 15tr..."
                                        value={listening && interimVoice ? interimVoice : cauNhapAi}
                                        onChange={(e) => setCauNhapAi(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                e.preventDefault();
                                                phanTichCauBangAi(cauNhapAi);
                                            }
                                        }}
                                        style={{
                                            flex: 1,
                                            minWidth: 200,
                                            height: 38,
                                            padding: "0 12px",
                                            borderRadius: 9,
                                            border: "1.5px solid #a5b4fc",
                                            background: "#ffffff",
                                        }}
                                    />
                                    <button
                                        type="button"
                                        className="btn-save"
                                        style={{
                                            height: 38,
                                            background: listening ? "#dc2626" : "#4f46e5",
                                        }}
                                        onClick={batTatGhiAm}
                                    >
                                        {listening ? "⏹ Dừng" : "🎤 Nói"}
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-save"
                                        style={{ height: 38 }}
                                        onClick={() => phanTichCauBangAi(cauNhapAi)}
                                    >
                                        AI Phân tích
                                    </button>
                                </div>

                                {listening && (
                                    <div
                                        style={{
                                            marginTop: 6,
                                            fontSize: 12,
                                            color: "#dc2626",
                                            fontWeight: 700,
                                        }}
                                    >
                                        🎙️ Đang thu âm tiếng Việt... Hãy nói câu giao dịch của bạn.
                                    </div>
                                )}

                                {aiInfo && (
                                    <div style={{ marginTop: 8, fontSize: 12.5, color: "#1e3a8a" }}>
                                        AI chọn:{" "}
                                        <strong>
                                            {tenDanhMuc[aiInfo.maDanhMuc] ||
                                                `Danh mục #${aiInfo.maDanhMuc}`}
                                        </strong>{" "}
                                        (Độ tin cậy: <strong>{aiInfo.doTinCay}%</strong> · Từ khóa:{" "}
                                        <code>{aiInfo.tokens.join(", ") || "-"}</code>)
                                    </div>
                                )}
                            </div>
                        )}

                        {canhBaoZScore.batThuong && (
                            <div className="err-box" style={{ marginBottom: 12 }}>
                                ⚠️ {canhBaoZScore.thongBao}
                            </div>
                        )}

                        <div className="ledger-form-grid">
                            <div className="input-group">
                                <label htmlFor="m-loai">Loại</label>
                                <select
                                    id="m-loai"
                                    value={loaiGiaoDich}
                                    onChange={(e) => setLoaiGiaoDich(e.target.value)}
                                >
                                    <option value="CHI">Chi tiêu (CHI)</option>
                                    <option value="THU">Thu nhập (THU)</option>
                                </select>
                            </div>

                            <div className="input-group">
                                <label htmlFor="m-tien">Số tiền (VND)</label>
                                <input
                                    id="m-tien"
                                    type="number"
                                    min="1"
                                    step="any"
                                    placeholder="VD: 55000"
                                    value={soTien}
                                    onChange={(e) => setSoTien(e.target.value)}
                                />
                            </div>

                            <div className="input-group">
                                <label htmlFor="m-dm">Danh mục</label>
                                <select
                                    id="m-dm"
                                    value={maDanhMuc}
                                    onChange={(e) => setMaDanhMuc(Number(e.target.value))}
                                >
                                    {danhMucTheoLoai.map(([id, ten]) => (
                                        <option key={id} value={id}>
                                            {ten}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="input-group ledger-note-col">
                                <label htmlFor="m-note">Ghi chú</label>
                                <input
                                    id="m-note"
                                    type="text"
                                    placeholder="VD: Ăn sáng phở bò, đổ xăng..."
                                    value={ghiChu}
                                    onChange={(e) => setGhiChu(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="ledger-form-actions">
                            <button type="submit" className="btn-save" disabled={submitting}>
                                {submitting
                                    ? "Đang lưu..."
                                    : formMode === "edit"
                                        ? "Cập nhật"
                                        : "Lưu"}
                            </button>
                            <button
                                type="button"
                                className="btn-cancel"
                                onClick={() => {
                                    setFormMode(null);
                                    setEditingOriginalTx(null);
                                }}
                            >
                                Đóng
                            </button>
                        </div>
                    </form>
                )}

                <div className="grid-scroll">
                    <table className="tx-grid">
                        <thead>
                            <tr>
                                <th>Ngày</th>
                                <th>Danh mục</th>
                                <th>Ghi chú</th>
                                <th>Số tiền</th>
                                <th>Loại</th>
                                <th>Thao tác</th>
                            </tr>
                        </thead>
                        <tbody>
                            {txTrongNgay.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="empty-msg">
                                        Không có giao dịch nào trong ngày {selectedDay}/{calMonth}/
                                        {calYear}.
                                    </td>
                                </tr>
                            ) : (
                                txTrongNgay.map((gd) => {
                                    const isThu = gd.loaiGiaoDich === "THU";
                                    const activeDk = isDinhKyActive(gd);
                                    const isBusy = togglingId === gd.maGiaoDich;

                                    return (
                                        <tr
                                            key={gd.maGiaoDich}
                                            className={
                                                selectedTxId === gd.maGiaoDich ? "row-selected" : ""
                                            }
                                        >
                                            <td className="date-cell">
                                                {selectedDay}/{calMonth}
                                            </td>
                                            <td>
                                                <span className="wallet-chip">
                                                    {tenDanhMuc[gd.maDanhMuc] ||
                                                        `DM #${gd.maDanhMuc}`}
                                                </span>
                                            </td>
                                            <td>
                                                {gd.ghiChu || "-"}
                                                {gd.chiTieuBatThuong && (
                                                    <span className="warn-chip">Bất thường</span>
                                                )}
                                            </td>
                                            <td className={`price-cell ${isThu ? "thu" : "chi"}`}>
                                                {isThu ? "+" : "-"}
                                                {Math.abs(Number(gd.soTien || 0)).toLocaleString(
                                                    "vi-VN"
                                                )}{" "}
                                                đ
                                            </td>
                                            <td className="date-cell">{gd.loaiGiaoDich}</td>
                                            <td>
                                                <div className="action-group" style={{ gap: 6 }}>
                                                    <button
                                                        type="button"
                                                        className="btn-edit"
                                                        disabled={isBusy}
                                                        aria-label={
                                                            activeDk
                                                                ? "Tắt giao dịch định kỳ"
                                                                : "Bật giao dịch định kỳ"
                                                        }
                                                        aria-pressed={activeDk}
                                                        style={{
                                                            ...iconBtnStyle,
                                                            ...(activeDk
                                                                ? {
                                                                    background: "#dcfce7",
                                                                    color: "#15803d",
                                                                    borderColor: "#86efac",
                                                                    boxShadow:
                                                                        "0 0 0 2px rgba(22, 163, 74, 0.18)",
                                                                }
                                                                : {}),
                                                        }}
                                                        title={
                                                            activeDk
                                                                ? "Định kỳ: ĐANG BẬT — bấm để tắt"
                                                                : "Định kỳ: ĐANG TẮT — bấm để bật lặp hằng tháng"
                                                        }
                                                        onClick={() => handleToggleDinhKy(gd)}
                                                    >
                                                        {isBusy ? "…" : activeDk ? "🔂" : "🔁"}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn-edit"
                                                        aria-label="Sửa giao dịch"
                                                        style={iconBtnStyle}
                                                        title="Sửa giao dịch"
                                                        onClick={() => moFormSuaDong(gd)}
                                                    >
                                                        ✏️
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn-delete"
                                                        aria-label="Xóa giao dịch"
                                                        style={iconBtnStyle}
                                                        title="Xóa giao dịch"
                                                        onClick={() => xoaDong(gd.maGiaoDich)}
                                                    >
                                                        🗑️
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}