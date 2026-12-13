const STOP_WORDS = new Set([
    "het",
    "khoang",
    "chi",
    "cho",
    "tien",
    "thanh",
    "toan",
    "tra",
    "mat",
    "bi",
    "vao",
    "luc",
    "hom",
    "nay",
    "qua",
    "di",
    "an",
    "uong",
    "dong",
    "vnd",
    "nghin",
    "ngan",
    "trieu",
    "cu",
    "k",
    "tr",
]);

// Tập mẫu huấn luyện cơ sở (Seed Corpus) giúp Naïve Bayes chạy chính xác ngay cả khi lịch sử còn ít
const SEED_TRAINING_DATA = [
    {
        maDanhMuc: 1,
        loai: "CHI",
        text: "pho bo bun cha com tam banh mi tra sua an sang an trua an toi nha hang lau nuong sieu thi tap hoa",
    },
    {
        maDanhMuc: 2,
        loai: "CHI",
        text: "do xang xang xe grab be gojek gui xe sua xe thay nhot ve xe buyt cau duong",
    },
    {
        maDanhMuc: 3,
        loai: "CHI",
        text: "hoa don tien dien hoa don dien tien nuoc hoa don nuoc internet wifi 4g cuoc dien thoai tien nha chung cu",
    },
    {
        maDanhMuc: 4,
        loai: "CHI",
        text: "cafe ca phe xem phim rap cgv karaoke du lich vui choi giai tri game",
    },
    {
        maDanhMuc: 5,
        loai: "CHI",
        text: "mua sam mua dien thoai dien thoai iphone samsung oppo xiaomi laptop may tinh tai nghe dong ho quan ao giay dep my pham shopee lazada tiki tui xach",
    },
    {
        maDanhMuc: 6,
        loai: "CHI",
        text: "tiet kiem dau tu gui quy chung khoan vang bao hiem tich luy",
    },
    {
        maDanhMuc: 7,
        loai: "THU",
        text: "luong chinh nhan luong thang luong co ban chuyen khoan luong",
    },
    {
        maDanhMuc: 8,
        loai: "THU",
        text: "thu nhap them thuong freelance lam them ban hang lai tiet kiem hoan tien",
    },
];

export function boDauTiengViet(str = "") {
    return String(str)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D")
        .toLowerCase();
}

export function tokenizeVanBan(text = "") {
    const clean = boDauTiengViet(text)
        .replace(/[^a-z0-9\s]/g, " ")
        .trim();
    if (!clean) return [];

    const rawWords = clean
        .split(/\s+/)
        .filter((w) => w.length >= 1 && !/^\d+$/.test(w));

    const unigrams = rawWords.filter(
        (w) => w.length >= 2 && !STOP_WORDS.has(w)
    );

    const bigrams = [];
    for (let i = 0; i < rawWords.length - 1; i += 1) {
        const pair = `${rawWords[i]}_${rawWords[i + 1]}`;
        if (
            pair === "dien_thoai" ||
            pair === "mua_dien" ||
            pair === "tien_dien" ||
            pair === "tien_nuoc" ||
            pair === "cuoc_dien" ||
            pair === "mua_sam" ||
            pair === "xem_phim" ||
            pair === "do_xang"
        ) {
            bigrams.push(pair);
        }
    }

    return [...unigrams, ...bigrams];
}

/**
 * Quy đổi chuỗi nhập tiền tự do ("20tr", "20 triệu", "500k", "20.000.000") sang số VND
 */
export function parseSoTienTuDo(raw = "") {
    const clean = boDauTiengViet(String(raw)).trim();
    if (!clean) return 0;

    const match = clean.match(
        /^(\d+(?:[.,]\d+)?)\s*(tr|trieu|cu|k|nghin|ngan|d|dong|vnd)?$/
    );
    if (match) {
        const num = parseFloat(match[1].replace(",", "."));
        const unit = match[2] || "";
        if (unit === "tr" || unit === "trieu" || unit === "cu") {
            return Math.round(num * 1_000_000);
        }
        if (unit === "k" || unit === "nghin" || unit === "ngan") {
            return Math.round(num * 1_000);
        }
    }

    const digits = Number(clean.replace(/[^\d]/g, ""));
    return Number.isFinite(digits) ? digits : 0;
}

/**
 * Bóc tách thực thể ngôn ngữ tự nhiên (NLP / Regex)
 */
export function bocTachCauTuNhien(rawText = "") {
    const input = String(rawText).trim();
    if (!input) {
        return { soTien: null, loaiGiaoDich: "CHI", ghiChuSach: "", tuKhoa: [] };
    }

    const normalized = boDauTiengViet(input);
    let soTien = null;

    const moneyRegex =
        /(\d+(?:[.,]\d+)?)\s*(triệu|trieu|tr|củ|cu|tỷ|ty|nghìn|nghin|ngàn|ngan|đồng|dong|vnd|k|đ)(?=\s|$|[.,!?;:])/gi;

    let match;
    while ((match = moneyRegex.exec(normalized)) !== null) {
        const rawNum = match[1];
        const unit = (match[2] || "").toLowerCase();
        const num = parseFloat(rawNum.replace(",", "."));
        if (!Number.isFinite(num)) continue;

        let val = 0;
        if (unit === "tr" || unit === "trieu" || unit === "cu") {
            val = Math.round(num * 1_000_000);
        } else if (unit === "ty") {
            val = Math.round(num * 1_000_000_000);
        } else if (unit === "k" || unit === "nghin" || unit === "ngan") {
            val = Math.round(num * 1_000);
        } else {
            val = Math.round(num);
        }

        if (val > 0) {
            soTien = val;
            break;
        }
    }

    if (soTien === null) {
        const plainNumMatch = normalized.match(/\b(\d{1,3}(?:[.,]\d{3})+|\d{4,})\b/);
        if (plainNumMatch) {
            const val = Number(plainNumMatch[1].replace(/[.,]/g, ""));
            if (Number.isFinite(val) && val >= 1000) {
                soTien = val;
            }
        }
    }

    const isThu = /\b(luong|thuong|thu nhap|hoan tien|duoc tang|ban hang|lai)\b/.test(
        normalized
    );
    const loaiGiaoDich = isThu ? "THU" : "CHI";

    let ghiChuSach = input
        .replace(
            /(\d+(?:[.,]\d+)?)\s*(triệu|trieu|tr|củ|cu|tỷ|ty|nghìn|nghin|ngàn|ngan|đồng|dong|vnd|k|đ)(?=\s|$|[.,!?;:])/gi,
            " "
        )
        .replace(/\b(hết|het|khoảng|khoang|chi cho|tốn|ton)\b/gi, " ")
        .replace(/\s+/g, " ")
        .trim();

    if (
        soTien !== null &&
        !/(triệu|trieu|tr|củ|cu|tỷ|ty|nghìn|nghin|ngàn|ngan|đồng|dong|vnd|k|đ)/i.test(input)
    ) {
        ghiChuSach = ghiChuSach
            .replace(/\b(\d{1,3}(?:[.,]\d{3})+|\d{4,})\b/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    const finalNote = ghiChuSach || input;
    const tuKhoa = tokenizeVanBan(finalNote);

    return {
        soTien,
        loaiGiaoDich,
        ghiChuSach: finalNote,
        tuKhoa,
    };
}

/**
 * Thuật toán Multinomial Naïve Bayes (Laplace Smoothing + Log-Likelihood)
 */
export function duDoanDanhMucNaiveBayes(text, giaoDichs = [], loaiGiaoDich = "CHI") {
    const tokens = tokenizeVanBan(text);
    if (tokens.length === 0) {
        return {
            maDanhMuc: loaiGiaoDich === "THU" ? 7 : 1,
            doTinCay: 0,
            tokens: [],
        };
    }

    const docs = [
        ...SEED_TRAINING_DATA.filter((d) => d.loai === loaiGiaoDich).map((d) => ({
            maDanhMuc: d.maDanhMuc,
            words: tokenizeVanBan(d.text),
        })),
        ...giaoDichs
            .filter((g) => g.loaiGiaoDich === loaiGiaoDich && g.maDanhMuc && g.ghiChu)
            .map((g) => ({
                maDanhMuc: Number(g.maDanhMuc),
                words: tokenizeVanBan(g.ghiChu),
            })),
    ];

    const classDocCount = new Map();
    const classWordCounts = new Map();
    const classTotalWords = new Map();
    const vocab = new Set();

    docs.forEach((doc) => {
        const c = doc.maDanhMuc;
        classDocCount.set(c, (classDocCount.get(c) || 0) + 1);
        if (!classWordCounts.has(c)) classWordCounts.set(c, new Map());
        const wcMap = classWordCounts.get(c);

        doc.words.forEach((w) => {
            vocab.add(w);
            wcMap.set(w, (wcMap.get(w) || 0) + 1);
            classTotalWords.set(c, (classTotalWords.get(c) || 0) + 1);
        });
    });

    const totalDocs = docs.length || 1;
    const vocabSize = Math.max(1, vocab.size);
    const alpha = 1;

    const logScores = [];
    classDocCount.forEach((docCnt, c) => {
        let logProb = Math.log(docCnt / totalDocs);
        const wcMap = classWordCounts.get(c);
        const totalW = classTotalWords.get(c) || 0;

        tokens.forEach((w) => {
            const countW = wcMap.get(w) || 0;
            const likelihood = (countW + alpha) / (totalW + alpha * vocabSize);
            logProb += Math.log(likelihood);
        });

        logScores.push({ maDanhMuc: c, logProb });
    });

    logScores.sort((a, b) => b.logProb - a.logProb);
    const best = logScores[0] || { maDanhMuc: loaiGiaoDich === "THU" ? 7 : 1, logProb: 0 };

    const maxLog = best.logProb;
    const expSum = logScores.reduce((s, item) => s + Math.exp(item.logProb - maxLog), 0);
    const doTinCay = expSum > 0 ? Math.round((1 / expSum) * 100) : 50;

    return {
        maDanhMuc: best.maDanhMuc,
        doTinCay,
        tokens,
    };
}

/**
 * Phát hiện bất thường bằng Z-Score (Ngưỡng Z > 2.5)
 */
export function kiemTraBatThuongZScore(
    soTienMoi,
    maDanhMuc,
    giaoDichs = [],
    loaiGiaoDich = "CHI"
) {
    const val = Number(soTienMoi);
    if (loaiGiaoDich !== "CHI" || !Number.isFinite(val) || val <= 0) {
        return { batThuong: false, zScore: 0, trungBinh: 0, thongBao: "" };
    }

    const lichSuDm = giaoDichs
        .filter(
            (g) =>
                g.loaiGiaoDich === "CHI" &&
                Number(g.maDanhMuc) === Number(maDanhMuc) &&
                Number(g.soTien) > 0
        )
        .map((g) => Number(g.soTien));

    if (lichSuDm.length < 2) {
        return { batThuong: false, zScore: 0, trungBinh: lichSuDm[0] || 0, thongBao: "" };
    }

    const mean = lichSuDm.reduce((s, x) => s + x, 0) / lichSuDm.length;
    const variance =
        lichSuDm.reduce((s, x) => s + Math.pow(x - mean, 2), 0) / lichSuDm.length;
    const stdDev = Math.sqrt(variance);

    if (stdDev === 0) {
        const ratio = val / Math.max(1, mean);
        if (ratio >= 5) {
            return {
                batThuong: true,
                zScore: Number(ratio.toFixed(2)),
                trungBinh: Math.round(mean),
                thongBao: `Số tiền ${val.toLocaleString("vi-VN")} đ cao gấp ${ratio.toFixed(
                    1
                )} lần mức chi bình quân (${Math.round(mean).toLocaleString(
                    "vi-VN"
                )} đ) của danh mục này. Kiểm tra lại kẻo gõ thừa số 0!`,
            };
        }
        return { batThuong: false, zScore: 0, trungBinh: Math.round(mean), thongBao: "" };
    }

    const zScore = (val - mean) / stdDev;
    if (zScore > 2.5) {
        return {
            batThuong: true,
            zScore: Number(zScore.toFixed(2)),
            trungBinh: Math.round(mean),
            thongBao: `Cảnh báo bất thường (Z = ${zScore.toFixed(2)} > 2.5): Khoản ${val.toLocaleString(
                "vi-VN"
            )} đ cao bất thường so với trung bình ${Math.round(mean).toLocaleString(
                "vi-VN"
            )} đ của danh mục này. Vui lòng kiểm tra lại số tiền!`,
        };
    }

    return {
        batThuong: false,
        zScore: Number(zScore.toFixed(2)),
        trungBinh: Math.round(mean),
        thongBao: "",
    };
}

/**
 * Dự báo dòng tiền theo Chênh lệch ròng: Burn Rate, Dự báo chi cuối tháng & Runway
 */
export function tinhBurnRateVaRunway({
    gdTrongKy = [],
    tongChiKy = 0,
    tongThuKy = 0,
    nhomQuyTacMap = {},
    thang,
    nam,
}) {
    const chiTichLuy = gdTrongKy
        .filter(
            (x) =>
                x.loaiGiaoDich === "CHI" && nhomQuyTacMap[Number(x.maDanhMuc)] === "TIET_KIEM"
        )
        .reduce((sum, x) => sum + Number(x.soTien || 0), 0);

    const chiThucTe = Math.max(0, Number(tongChiKy || 0) - chiTichLuy);
    const chenhLechRong = Number(tongThuKy || 0) - Number(tongChiKy || 0);
    const tongNgayThang = new Date(Number(nam), Number(thang), 0).getDate();

    const now = new Date();
    const laThangHienTai =
        now.getFullYear() === Number(nam) && now.getMonth() + 1 === Number(thang);

    const soNgayDaQua = laThangHienTai
        ? Math.max(1, Math.min(tongNgayThang, now.getDate()))
        : tongNgayThang;
    const soNgayConLai = Math.max(0, tongNgayThang - soNgayDaQua);

    const burnRateNgay = chiThucTe > 0 ? Math.round(chiThucTe / soNgayDaQua) : 0;
    const duBaoChiCuoiThang = chiThucTe + burnRateNgay * soNgayConLai;

    const phanDuHienTai = Math.max(0, chenhLechRong);
    const runwayNgay =
        burnRateNgay > 0
            ? Math.floor(phanDuHienTai / burnRateNgay)
            : phanDuHienTai > 0
                ? 999
                : 0;

    const hanMucAnToanNgay =
        soNgayConLai > 0 ? Math.max(0, Math.floor(phanDuHienTai / soNgayConLai)) : 0;

    const nguyCoChayTui =
        chenhLechRong < 0 ||
        (burnRateNgay > 0 && runwayNgay < soNgayConLai) ||
        (Number(tongThuKy || 0) > 0 && duBaoChiCuoiThang > Number(tongThuKy || 0));

    return {
        chiThucTe,
        chenhLechRong,
        soNgayDaQua,
        soNgayConLai,
        burnRateNgay,
        duBaoChiCuoiThang,
        runwayNgay,
        hanMucAnToanNgay,
        nguyCoChayTui,
    };
}

/**
 * Phân tích kế hoạch & Mô phỏng Monte Carlo cho Mục tiêu tiết kiệm
 */
export function phanTichMucTieuThongMinh({
    mucTieu,
    lichSuGui = [],
    tongThuThang = 0,
    tongChiThang = 0,
    tongCanGopThangCacMucTieu = 0,
}) {
    const soTienCanDat = Math.max(0, Number(mucTieu?.soTienMucTieu || 0));
    const daTichLuy = Math.max(0, Number(mucTieu?.soTienHienTai || 0));
    const conThieu = Math.max(0, soTienCanDat - daTichLuy);
    const phanTram =
        soTienCanDat > 0 ? Math.min(100, Math.round((daTichLuy / soTienCanDat) * 100)) : 0;

    if (conThieu === 0 && soTienCanDat > 0) {
        return {
            phanTram: 100,
            conThieu: 0,
            soNgayConLai: 0,
            canGopThang: 0,
            canGopTuan: 0,
            canGopNgay: 0,
            gopHetKy: 0,
            xacSuatDatHan: 100,
            trangThai: "Hoàn thành",
            badgeClass: "done",
            loiKhuyen: "Bạn đã hoàn thành 100% mục tiêu này!",
        };
    }

    const now = new Date();
    const hanDate = mucTieu?.hanHoanThanh ? new Date(mucTieu.hanHoanThanh) : null;
    const hasValidDeadline = hanDate && !Number.isNaN(hanDate.getTime());

    const diffMs = hasValidDeadline ? hanDate.getTime() - now.getTime() : 180 * 86400000;
    const soNgayConLai = Math.max(1, Math.ceil(diffMs / 86400000));
    const soThangConLai = Math.max(1, soNgayConLai / 30);
    const soTuanConLai = Math.max(1, soNgayConLai / 7);

    const gopHetKy = soNgayConLai < 30 ? conThieu : 0;
    const canGopThang = soNgayConLai >= 30 ? Math.ceil(conThieu / soThangConLai) : gopHetKy;
    const canGopTuan = Math.ceil(conThieu / soTuanConLai);
    const canGopNgay = Math.ceil(conThieu / soNgayConLai);

    // 1. Ước lượng nhịp góp thực tế mỗi tháng từ lịch sử nạp + phần dư an toàn của tháng
    const tongDaGuiLichSu = lichSuGui.reduce((s, x) => s + Number(x.soTien || 0), 0);
    const tbMoiLanGui = lichSuGui.length > 0 ? tongDaGuiLichSu / lichSuGui.length : 0;

    let nhipGopThangTuLichSu = 0;
    if (lichSuGui.length > 0) {
        const timestamps = lichSuGui
            .map((x) => (x.ngayGui ? new Date(x.ngayGui).getTime() : NaN))
            .filter((t) => Number.isFinite(t))
            .sort((a, b) => a - b);

        if (timestamps.length >= 2) {
            const spanDays = Math.max(7, (timestamps[timestamps.length - 1] - timestamps[0]) / 86400000);
            nhipGopThangTuLichSu = (tongDaGuiLichSu / spanDays) * 30;
        } else {
            // Chỉ mới có 1 lần nạp: quy đổi theo tần suất góp thực tế (khoảng 2 lần/tháng nếu nạp đều)
            nhipGopThangTuLichSu = tbMoiLanGui * 2;
        }
    }

    const thangDuHienTai = Number(tongThuThang || 0) - Number(tongChiThang || 0);
    const duKhaDung = Math.max(0, thangDuHienTai);
    // Chỉ dùng tối đa 40% phần dư tháng (và có tính đến áp lực chia sẻ cho các mục tiêu khác)
    const phanBoAnToanThang = duKhaDung * 0.4;

    const nangLucTietKiemThang =
        nhipGopThangTuLichSu > 0
            ? Math.max(nhipGopThangTuLichSu, phanBoAnToanThang * 0.6)
            : phanBoAnToanThang;

    // 2. Mô phỏng Monte Carlo dựa trên nhịp góp thực tế và biến động dòng tiền
    let soLanDat = 0;
    const soVong = 500;
    const monthsSim = Math.max(1, Math.round(soThangConLai));
    const monthlyCapacity =
        nangLucTietKiemThang > 0
            ? nangLucTietKiemThang
            : soNgayConLai >= 30
                ? canGopThang * 0.35
                : canGopTuan * 4 * 0.35;

    for (let i = 0; i < soVong; i += 1) {
        let tichLuyMoPhong = daTichLuy;
        for (let m = 0; m < monthsSim; m += 1) {
            const bienDong = 0.7 + Math.random() * 0.5;
            tichLuyMoPhong += monthlyCapacity * bienDong;
        }
        if (tichLuyMoPhong >= soTienCanDat) soLanDat += 1;
    }

    let xacSuatDatHan = Math.round((soLanDat / soVong) * 100);
    const maxCap = lichSuGui.length >= 2 ? 90 : lichSuGui.length === 1 ? 82 : 75;
    xacSuatDatHan = Math.max(5, Math.min(xacSuatDatHan, maxCap));

    const tongGanhNangThang =
        tongCanGopThangCacMucTieu > 0 ? tongCanGopThangCacMucTieu : canGopThang;
    const cangDongTien = duKhaDung > 0 && tongGanhNangThang > duKhaDung;

    const goiYDuThang =
        thangDuHienTai < 0
            ? ` Tháng này đang âm ~${Math.abs(thangDuHienTai).toLocaleString("vi-VN")} đ do chi vượt thu, cần siết chi tiêu trước khi góp.`
            : duKhaDung > 0
                ? cangDongTien
                    ? ` Tháng này dư ~${duKhaDung.toLocaleString("vi-VN")} đ nhưng tổng nhịp góp các mục tiêu (~${tongGanhNangThang.toLocaleString("vi-VN")} đ/tháng) đang cao hơn phần dư hiện tại.`
                    : ` Tháng này đang dư ~${duKhaDung.toLocaleString("vi-VN")} đ, sức góp an toàn ước tính ~${Math.round(phanBoAnToanThang).toLocaleString("vi-VN")} đ/tháng.`
                : " Chưa có phần dư thu–chi tháng này, nên trích tiền ngay khi có thu nhập.";

    let trangThai = "Khả thi";
    let badgeClass = "done";
    let loiKhuyen =
        soNgayConLai >= 30
            ? `Nên góp đều ${canGopThang.toLocaleString("vi-VN")} đ/tháng (${canGopTuan.toLocaleString("vi-VN")} đ/tuần) để về đích đúng hạn.${goiYDuThang}`
            : `Còn ${soNgayConLai} ngày: cần tích lũy đủ ${conThieu.toLocaleString("vi-VN")} đ (tương đương ${canGopTuan.toLocaleString("vi-VN")} đ/tuần hoặc ${canGopNgay.toLocaleString("vi-VN")} đ/ngày) để kịp hạn.${goiYDuThang}`;

    if (hasValidDeadline && diffMs < 0) {
        trangThai = "Đã quá hạn";
        badgeClass = "over";
        loiKhuyen = `Mục tiêu đã quá hạn. Bạn cần bổ sung ${conThieu.toLocaleString("vi-VN")} đ hoặc gia hạn thêm thời gian.`;
    } else if (xacSuatDatHan < 45 || cangDongTien) {
        trangThai = cangDongTien && xacSuatDatHan >= 45 ? "Căng dòng tiền" : "Nguy cơ trễ hạn";
        badgeClass = "over";
        loiKhuyen = `Nhịp góp hiện tại đang tạo áp lực lên dòng tiền tháng (~${duKhaDung.toLocaleString("vi-VN")} đ dư). Nên ưu tiên mục tiêu gần hạn hoặc nới thời hạn.${goiYDuThang}`;
    } else if (xacSuatDatHan < 75) {
        trangThai = "Cần tăng tốc";
        badgeClass = "warn";
        loiKhuyen = `Xác suất đạt hạn ${xacSuatDatHan}%. Hãy ưu tiên góp đều ${canGopTuan.toLocaleString("vi-VN")} đ mỗi tuần.${goiYDuThang}`;
    }

    return {
        phanTram,
        conThieu,
        soNgayConLai,
        canGopThang,
        canGopTuan,
        canGopNgay,
        gopHetKy,
        xacSuatDatHan,
        trangThai,
        badgeClass,
        loiKhuyen,
    };
}