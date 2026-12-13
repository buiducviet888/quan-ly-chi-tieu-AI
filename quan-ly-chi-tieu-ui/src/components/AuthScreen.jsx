import { useState } from "react";

const kiemTraMatKhau = (pwd = "") => ({
    doDai: pwd.length >= 6,
    chuHoa: /[A-Z]/.test(pwd),
    chuThuong: /[a-z]/.test(pwd),
    chuSo: /\d/.test(pwd),
    kyTuDacBiet: /[^A-Za-z0-9]/.test(pwd),
});

export default function AuthScreen({ apiBase, onAuthSuccess }) {
    const [mode, setMode] = useState("login"); // "login" | "register" | "forgot"

    // Đăng nhập
    const [loginEmail, setLoginEmail] = useState("");
    const [loginPassword, setLoginPassword] = useState("");

    // Đăng ký
    const [hoTen, setHoTen] = useState("");
    const [regEmail, setRegEmail] = useState("");
    const [regPassword, setRegPassword] = useState("");
    const [regConfirm, setRegConfirm] = useState("");
    const [thuNhapMucTieu, setThuNhapMucTieu] = useState("15000000");

    // Quên mật khẩu theo từng bước OTP
    const [forgotEmail, setForgotEmail] = useState("");
    const [otpSent, setOtpSent] = useState(false);
    const [otpCode, setOtpCode] = useState("");
    const [otpVerified, setOtpVerified] = useState(false);
    const [forgotPassword, setForgotPassword] = useState("");
    const [forgotConfirm, setForgotConfirm] = useState("");

    const [showPass, setShowPass] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    const isPassValid = (pwd) => {
        const check = kiemTraMatKhau(pwd);
        return (
            check.doDai &&
            check.chuHoa &&
            check.chuThuong &&
            check.chuSo &&
            check.kyTuDacBiet
        );
    };

    const resetForgotFlow = (prefillEmail = "") => {
        setForgotEmail(prefillEmail);
        setOtpSent(false);
        setOtpCode("");
        setOtpVerified(false);
        setForgotPassword("");
        setForgotConfirm("");
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setErrorMsg("");
        setSuccessMsg("");

        if (!loginEmail.trim() || !loginPassword) {
            setErrorMsg("Vui lòng nhập email và mật khẩu.");
            return;
        }

        setSubmitting(true);
        try {
            const res = await fetch(`${apiBase}/NguoiDung/dang-nhap`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: loginEmail.trim(),
                    matKhau: loginPassword,
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || `Đăng nhập thất bại (HTTP ${res.status})`);

            onAuthSuccess?.(data.user);
        } catch (err) {
            setErrorMsg(err.message || "Không thể đăng nhập.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setErrorMsg("");
        setSuccessMsg("");

        if (!hoTen.trim() || !regEmail.trim() || !regPassword) {
            setErrorMsg("Vui lòng nhập đầy đủ họ tên, email và mật khẩu.");
            return;
        }

        if (!isPassValid(regPassword)) {
            setErrorMsg(
                "Mật khẩu cần tối thiểu 6 ký tự, có 1 chữ hoa, 1 chữ thường, 1 số và 1 ký tự đặc biệt."
            );
            return;
        }

        if (regPassword !== regConfirm) {
            setErrorMsg("Mật khẩu xác nhận không khớp.");
            return;
        }

        setSubmitting(true);
        try {
            const res = await fetch(`${apiBase}/NguoiDung/dang-ky`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    hoTen: hoTen.trim(),
                    email: regEmail.trim(),
                    matKhau: regPassword,
                    donViTienTe: "VND",
                    thuNhapMucTieuThang: Number(thuNhapMucTieu) || 0,
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || `Đăng ký thất bại (HTTP ${res.status})`);

            setSuccessMsg("Tạo tài khoản thành công! Đang vào hệ thống...");
            onAuthSuccess?.(data.user);
        } catch (err) {
            setErrorMsg(err.message || "Không thể đăng ký tài khoản.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleSendOtp = async () => {
        setErrorMsg("");
        setSuccessMsg("");

        if (!forgotEmail.trim()) {
            setErrorMsg("Vui lòng nhập email đã đăng ký để nhận mã OTP.");
            return;
        }

        setSubmitting(true);
        try {
            const res = await fetch(`${apiBase}/NguoiDung/gui-otp-quen-mk`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: forgotEmail.trim() }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || `Gửi OTP thất bại (HTTP ${res.status})`);

            setOtpSent(true);
            setOtpVerified(false);
            setOtpCode("");
            setForgotPassword("");
            setForgotConfirm("");
            setSuccessMsg(data.message || "Đã gửi mã OTP tới Gmail của bạn.");
        } catch (err) {
            setErrorMsg(err.message || "Không thể gửi mã OTP.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleVerifyOtp = async () => {
        setErrorMsg("");
        setSuccessMsg("");

        if (!forgotEmail.trim() || !otpCode.trim()) {
            setErrorMsg("Vui lòng nhập mã OTP 6 số đã nhận qua Gmail.");
            return;
        }

        setSubmitting(true);
        try {
            const res = await fetch(`${apiBase}/NguoiDung/xac-thuc-otp-quen-mk`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: forgotEmail.trim(),
                    otp: otpCode.trim(),
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.message || `Xác thực OTP thất bại (HTTP ${res.status})`);

            setOtpVerified(true);
            setSuccessMsg(data.message || "Xác thực OTP thành công! Bạn có thể nhập mật khẩu mới.");
        } catch (err) {
            setOtpVerified(false);
            setErrorMsg(err.message || "Mã OTP không hợp lệ.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleForgotPassword = async (e) => {
        e.preventDefault();
        setErrorMsg("");
        setSuccessMsg("");

        if (!otpVerified) {
            setErrorMsg("Vui lòng xác thực mã OTP trước khi đổi mật khẩu.");
            return;
        }

        if (!forgotPassword) {
            setErrorMsg("Vui lòng nhập mật khẩu mới.");
            return;
        }

        if (!isPassValid(forgotPassword)) {
            setErrorMsg(
                "Mật khẩu mới cần tối thiểu 6 ký tự, có 1 chữ hoa, 1 chữ thường, 1 số và 1 ký tự đặc biệt."
            );
            return;
        }

        if (forgotPassword !== forgotConfirm) {
            setErrorMsg("Mật khẩu xác nhận không khớp.");
            return;
        }

        setSubmitting(true);
        try {
            const emailClean = forgotEmail.trim();
            const res = await fetch(`${apiBase}/NguoiDung/quen-mat-khau`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: emailClean,
                    otp: otpCode.trim(),
                    matKhauMoi: forgotPassword,
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.message || `Đặt lại mật khẩu thất bại (HTTP ${res.status})`);
            }

            setLoginEmail(emailClean);
            setLoginPassword(forgotPassword);
            resetForgotFlow("");
            setMode("login");
            setSuccessMsg(
                data.message || "Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay."
            );
        } catch (err) {
            setErrorMsg(err.message || "Không thể đặt lại mật khẩu.");
        } finally {
            setSubmitting(false);
        }
    };

    const activePassword = mode === "forgot" ? forgotPassword : regPassword;
    const c = kiemTraMatKhau(activePassword);
    const rules = [
        { ok: c.doDai, label: "≥ 6 ký tự" },
        { ok: c.chuHoa, label: "1 chữ hoa" },
        { ok: c.chuThuong, label: "1 chữ thường" },
        { ok: c.chuSo, label: "1 chữ số" },
        { ok: c.kyTuDacBiet, label: "1 ký tự đặc biệt" },
    ];

    return (
        <div
            style={{
                minHeight: "100vh",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 20,
                background:
                    "linear-gradient(135deg, #fce7f3 0%, #fbcfe8 50%, #fdf2f8 100%)",
            }}
        >
            <div
                style={{
                    width: 440,
                    maxWidth: "100%",
                    background: "#ffffff",
                    borderRadius: 20,
                    border: "1px solid #cbd5e1",
                    boxShadow: "0 20px 45px rgba(30, 58, 138, 0.14)",
                    overflow: "hidden",
                }}
            >
                <div
                    style={{
                        padding: "24px 24px 20px",
                        background:
                            "linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 55%, #2563eb 100%)",
                        color: "#ffffff",
                    }}
                >
                    <span
                        style={{
                            display: "inline-block",
                            padding: "4px 10px",
                            borderRadius: 999,
                            background: "rgba(255, 255, 255, 0.2)",
                            color: "#ffffff",
                            fontSize: 11,
                            fontWeight: 700,
                            letterSpacing: 0.4,
                        }}
                    >
                        AI SMART FINANCE DASHBOARD
                    </span>
                    <h1
                        style={{
                            margin: "10px 0 4px",
                            fontSize: 24,
                            fontWeight: 800,
                            color: "#ffffff",
                        }}
                    >
                        Quản Lý Chi Tiêu AI
                    </h1>
                    <p style={{ margin: 0, fontSize: 13.5, color: "#dbeafe" }}>
                        {mode === "login"
                            ? "Đăng nhập để quản lý thu chi, ngân sách & mục tiêu"
                            : mode === "register"
                                ? "Tạo tài khoản cá nhân mới để bắt đầu theo dõi tài chính"
                                : "Xác thực mã OTP qua Gmail trước khi đặt mật khẩu mới"}
                    </p>
                </div>

                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        background: "#f8fafc",
                        borderBottom: "1px solid #e2e8f0",
                    }}
                >
                    <button
                        type="button"
                        onClick={() => {
                            setMode("login");
                            setErrorMsg("");
                            setSuccessMsg("");
                        }}
                        style={{
                            padding: "13px",
                            border: "none",
                            background: mode === "login" ? "#ffffff" : "transparent",
                            color: mode === "login" ? "#1d4ed8" : "#64748b",
                            fontWeight: 800,
                            fontSize: 14,
                            cursor: "pointer",
                            borderBottom:
                                mode === "login" ? "3px solid #2563eb" : "3px solid transparent",
                        }}
                    >
                        Đăng nhập
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setMode("register");
                            setErrorMsg("");
                            setSuccessMsg("");
                        }}
                        style={{
                            padding: "13px",
                            border: "none",
                            background: mode === "register" ? "#ffffff" : "transparent",
                            color: mode === "register" ? "#1d4ed8" : "#64748b",
                            fontWeight: 800,
                            fontSize: 14,
                            cursor: "pointer",
                            borderBottom:
                                mode === "register" ? "3px solid #2563eb" : "3px solid transparent",
                        }}
                    >
                        Tạo tài khoản
                    </button>
                </div>

                <div style={{ padding: 24 }}>
                    {errorMsg && (
                        <div
                            style={{
                                padding: "10px 12px",
                                borderRadius: 10,
                                background: "#fee2e2",
                                color: "#b91c1c",
                                fontSize: 13,
                                fontWeight: 600,
                                marginBottom: 14,
                            }}
                        >
                            {errorMsg}
                        </div>
                    )}

                    {successMsg && (
                        <div
                            style={{
                                padding: "10px 12px",
                                borderRadius: 10,
                                background: "#dcfce7",
                                color: "#15803d",
                                fontSize: 13,
                                fontWeight: 600,
                                marginBottom: 14,
                            }}
                        >
                            {successMsg}
                        </div>
                    )}

                    {mode === "login" && (
                        <form onSubmit={handleLogin} style={{ display: "grid", gap: 14 }}>
                            <div className="input-group">
                                <label>Email</label>
                                <input
                                    type="email"
                                    placeholder="nhapemail@example.com"
                                    value={loginEmail}
                                    onChange={(e) => setLoginEmail(e.target.value)}
                                />
                            </div>

                            <div className="input-group">
                                <label>Mật khẩu</label>
                                <input
                                    type={showPass ? "text" : "password"}
                                    placeholder="Nhập mật khẩu"
                                    value={loginPassword}
                                    onChange={(e) => setLoginPassword(e.target.value)}
                                />
                            </div>

                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    gap: 10,
                                }}
                            >
                                <label
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 6,
                                        fontSize: 12.5,
                                        color: "#475569",
                                        cursor: "pointer",
                                    }}
                                >
                                    <input
                                        type="checkbox"
                                        checked={showPass}
                                        onChange={(e) => setShowPass(e.target.checked)}
                                    />
                                    Hiện mật khẩu
                                </label>

                                <button
                                    type="button"
                                    onClick={() => {
                                        resetForgotFlow(loginEmail);
                                        setErrorMsg("");
                                        setSuccessMsg("");
                                        setMode("forgot");
                                    }}
                                    style={{
                                        border: "none",
                                        background: "transparent",
                                        padding: 0,
                                        fontSize: 12.5,
                                        fontWeight: 700,
                                        color: "#1d4ed8",
                                        cursor: "pointer",
                                    }}
                                >
                                    Quên mật khẩu?
                                </button>
                            </div>

                            <button
                                type="submit"
                                className="btn-save"
                                disabled={submitting}
                                style={{
                                    height: 42,
                                    fontSize: 14,
                                    background:
                                        "linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)",
                                }}
                            >
                                {submitting ? "Đang đăng nhập..." : "Đăng nhập"}
                            </button>
                        </form>
                    )}

                    {mode === "register" && (
                        <form onSubmit={handleRegister} style={{ display: "grid", gap: 12 }}>
                            <div className="input-group">
                                <label>Họ và tên</label>
                                <input
                                    type="text"
                                    placeholder="VD: Nguyễn Văn A"
                                    value={hoTen}
                                    onChange={(e) => setHoTen(e.target.value)}
                                />
                            </div>

                            <div className="input-group">
                                <label>Email</label>
                                <input
                                    type="email"
                                    placeholder="nguyenvana@example.com"
                                    value={regEmail}
                                    onChange={(e) => setRegEmail(e.target.value)}
                                />
                            </div>

                            <div className="input-group">
                                <label>Thu nhập mục tiêu / tháng (VND)</label>
                                <input
                                    type="number"
                                    min="0"
                                    step="500000"
                                    value={thuNhapMucTieu}
                                    onChange={(e) => setThuNhapMucTieu(e.target.value)}
                                />
                            </div>

                            <div className="input-group">
                                <label>Mật khẩu</label>
                                <input
                                    type={showPass ? "text" : "password"}
                                    placeholder="VD: MatKhau@2026"
                                    value={regPassword}
                                    onChange={(e) => setRegPassword(e.target.value)}
                                />
                                <div
                                    style={{
                                        display: "flex",
                                        flexWrap: "wrap",
                                        gap: "4px 10px",
                                        fontSize: 11.5,
                                        marginTop: 5,
                                    }}
                                >
                                    {rules.map((r) => (
                                        <span
                                            key={r.label}
                                            style={{
                                                color: r.ok ? "#15803d" : "#64748b",
                                                fontWeight: r.ok ? 700 : 500,
                                            }}
                                        >
                                            {r.ok ? "✓" : "○"} {r.label}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            <div className="input-group">
                                <label>Xác nhận mật khẩu</label>
                                <input
                                    type={showPass ? "text" : "password"}
                                    placeholder="Nhập lại mật khẩu"
                                    value={regConfirm}
                                    onChange={(e) => setRegConfirm(e.target.value)}
                                />
                            </div>

                            <label
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 6,
                                    fontSize: 12.5,
                                    color: "#475569",
                                    cursor: "pointer",
                                }}
                            >
                                <input
                                    type="checkbox"
                                    checked={showPass}
                                    onChange={(e) => setShowPass(e.target.checked)}
                                />
                                Hiện mật khẩu
                            </label>

                            <button
                                type="submit"
                                className="btn-save"
                                disabled={submitting}
                                style={{
                                    height: 42,
                                    fontSize: 14,
                                    background:
                                        "linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)",
                                }}
                            >
                                {submitting ? "Đang tạo tài khoản..." : "Tạo tài khoản"}
                            </button>
                        </form>
                    )}

                    {mode === "forgot" && (
                        <form onSubmit={handleForgotPassword} style={{ display: "grid", gap: 12 }}>
                            <div className="input-group">
                                <label>Email tài khoản</label>
                                <div style={{ display: "flex", gap: 8 }}>
                                    <input
                                        type="email"
                                        placeholder="nhapemail@example.com"
                                        value={forgotEmail}
                                        disabled={otpVerified}
                                        onChange={(e) => {
                                            setForgotEmail(e.target.value);
                                            setOtpSent(false);
                                            setOtpVerified(false);
                                        }}
                                        style={{ flex: 1 }}
                                    />
                                    <button
                                        type="button"
                                        disabled={submitting || otpVerified}
                                        onClick={handleSendOtp}
                                        style={{
                                            padding: "0 12px",
                                            borderRadius: 10,
                                            border: "none",
                                            background: otpVerified ? "#cbd5e1" : "#1d4ed8",
                                            color: "#ffffff",
                                            fontSize: 12.5,
                                            fontWeight: 700,
                                            cursor: submitting || otpVerified ? "not-allowed" : "pointer",
                                            whiteSpace: "nowrap",
                                        }}
                                    >
                                        {otpSent ? "Gửi lại OTP" : "Gửi mã OTP"}
                                    </button>
                                </div>
                            </div>

                            {otpSent && !otpVerified && (
                                <div className="input-group">
                                    <label>Mã OTP 6 số (kiểm tra Gmail)</label>
                                    <div style={{ display: "flex", gap: 8 }}>
                                        <input
                                            type="text"
                                            maxLength={6}
                                            placeholder="Nhập 6 số OTP"
                                            value={otpCode}
                                            onChange={(e) =>
                                                setOtpCode(e.target.value.replace(/\D/g, ""))
                                            }
                                            style={{ flex: 1, letterSpacing: 3, fontWeight: 700 }}
                                        />
                                        <button
                                            type="button"
                                            disabled={submitting}
                                            onClick={handleVerifyOtp}
                                            style={{
                                                padding: "0 14px",
                                                borderRadius: 10,
                                                border: "none",
                                                background: "#0f766e",
                                                color: "#ffffff",
                                                fontSize: 12.5,
                                                fontWeight: 700,
                                                cursor: submitting ? "not-allowed" : "pointer",
                                                whiteSpace: "nowrap",
                                            }}
                                        >
                                            Xác nhận OTP
                                        </button>
                                    </div>
                                </div>
                            )}

                            {otpVerified && (
                                <>
                                    <div className="input-group">
                                        <label>Mật khẩu mới</label>
                                        <input
                                            type={showPass ? "text" : "password"}
                                            placeholder="VD: MatKhauMoi@2026"
                                            value={forgotPassword}
                                            onChange={(e) => setForgotPassword(e.target.value)}
                                        />
                                        <div
                                            style={{
                                                display: "flex",
                                                flexWrap: "wrap",
                                                gap: "4px 10px",
                                                fontSize: 11.5,
                                                marginTop: 5,
                                            }}
                                        >
                                            {rules.map((r) => (
                                                <span
                                                    key={r.label}
                                                    style={{
                                                        color: r.ok ? "#15803d" : "#64748b",
                                                        fontWeight: r.ok ? 700 : 500,
                                                    }}
                                                >
                                                    {r.ok ? "✓" : "○"} {r.label}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="input-group">
                                        <label>Xác nhận mật khẩu mới</label>
                                        <input
                                            type={showPass ? "text" : "password"}
                                            placeholder="Nhập lại mật khẩu mới"
                                            value={forgotConfirm}
                                            onChange={(e) => setForgotConfirm(e.target.value)}
                                        />
                                    </div>

                                    <label
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 6,
                                            fontSize: 12.5,
                                            color: "#475569",
                                            cursor: "pointer",
                                        }}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={showPass}
                                            onChange={(e) => setShowPass(e.target.checked)}
                                        />
                                        Hiện mật khẩu
                                    </label>

                                    <button
                                        type="submit"
                                        className="btn-save"
                                        disabled={submitting}
                                        style={{
                                            height: 42,
                                            fontSize: 14,
                                            background:
                                                "linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)",
                                        }}
                                    >
                                        {submitting ? "Đang cập nhật..." : "Đặt lại mật khẩu"}
                                    </button>
                                </>
                            )}

                            <button
                                type="button"
                                onClick={() => {
                                    resetForgotFlow("");
                                    setMode("login");
                                    setErrorMsg("");
                                    setSuccessMsg("");
                                }}
                                style={{
                                    border: "none",
                                    background: "transparent",
                                    padding: "4px 0",
                                    fontSize: 13,
                                    fontWeight: 700,
                                    color: "#475569",
                                    cursor: "pointer",
                                }}
                            >
                                ← Quay lại đăng nhập
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}