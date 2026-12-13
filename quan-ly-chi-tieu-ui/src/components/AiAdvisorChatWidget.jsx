import { useEffect, useRef, useState } from "react";

const GOI_Y_CAU_HOI = [
    "Tháng này mình chi tiêu có hợp lý không?",
    "Làm sao để đạt mục tiêu tiết kiệm đúng hạn?",
    "Danh mục nào đang ngốn nhiều tiền nhất?",
    "Gợi ý kế hoạch tiết kiệm tuần tới",
];

function lamSachVanBanChat(text = "") {
    return String(text)
        .replace(/\*\*/g, "")
        .replace(/__/g, "")
        .replace(/`/g, "")
        .replace(/^#{1,6}\s*/gm, "")
        .trim();
}

export default function AiAdvisorChatWidget({ apiBase, maNguoiDung }) {
    const [open, setOpen] = useState(false);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [listening, setListening] = useState(false);
    const [messages, setMessages] = useState([
        {
            role: "assistant",
            content:
                "Xin chào! Mình là Trợ lý Tài chính AI. Mình đã kết nối với dữ liệu thu chi, ngân sách và mục tiêu của bạn. Bạn cần tư vấn gì hôm nay?",
        },
    ]);

    const listEndRef = useRef(null);
    const recognitionRef = useRef(null);

    useEffect(() => {
        if (open) {
            listEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }
    }, [messages, open, loading]);

    const guiCauHoi = async (noiDung) => {
        const text = String(noiDung ?? input).trim();
        if (!text || loading) return;

        const userMsg = { role: "user", content: text };
        const nextHistory = [...messages, userMsg];
        setMessages(nextHistory);
        setInput("");
        setLoading(true);

        try {
            const res = await fetch(`${apiBase}/AiAdvisor/chat`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    maNguoiDung,
                    message: text,
                    history: nextHistory.slice(-6).map((m) => ({
                        role: m.role,
                        content: m.content,
                    })),
                }),
            });

            if (!res.ok) {
                const errText = await res.text();
                throw new Error(errText || `HTTP ${res.status}`);
            }

            const data = await res.json();
            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    content: lamSachVanBanChat(
                        data.reply || "Mình chưa có phản hồi cho câu hỏi này."
                    ),
                },
            ]);
        } catch (err) {
            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    content: `Không kết nối được tới trợ lý tư vấn (${err.message}). Kiểm tra backend tại ${apiBase}.`,
                },
            ]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (typeof window === "undefined") return undefined;
        const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRec) return undefined;

        const recog = new SpeechRec();
        recog.lang = "vi-VN";
        recog.continuous = false;
        recog.interimResults = false;

        recog.onstart = () => setListening(true);
        recog.onend = () => setListening(false);
        recog.onerror = () => setListening(false);
        recog.onresult = (event) => {
            const spoken = event.results?.[0]?.[0]?.transcript?.trim();
            if (!spoken) return;
            setInput(spoken);
            guiCauHoi(spoken);
        };

        recognitionRef.current = recog;
        return () => {
            try {
                recog.abort();
            } catch {
                // ignore
            }
        };
    }, [loading, messages]);

    const batTatGhiAm = () => {
        if (!recognitionRef.current) return;
        if (listening) recognitionRef.current.stop();
        else recognitionRef.current.start();
    };

    return (
        <div
            style={{
                position: "fixed",
                right: 22,
                bottom: 22,
                zIndex: 999,
            }}
        >
            {open ? (
                <div
                    style={{
                        width: 390,
                        maxWidth: "calc(100vw - 32px)",
                        height: 530,
                        background: "#ffffff",
                        borderRadius: 18,
                        boxShadow: "0 18px 45px rgba(15, 23, 42, 0.22)",
                        border: "1px solid #cbd5e1",
                        display: "flex",
                        flexDirection: "column",
                        overflow: "hidden",
                    }}
                >
                    <div
                        style={{
                            padding: "13px 16px",
                            background: "linear-gradient(135deg, #1d4ed8, #4f46e5)",
                            color: "#ffffff",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                        }}
                    >
                        <div>
                            <div style={{ fontWeight: 800, fontSize: 15 }}>🤖 Trợ lý Tài chính AI</div>
                            <div style={{ fontSize: 11.5, opacity: 0.9 }}>
                                Tư vấn trực tiếp từ dữ liệu thu chi & mục tiêu
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            aria-label="Thu gọn chatbot"
                            style={{
                                background: "rgba(255,255,255,0.18)",
                                border: "none",
                                color: "#fff",
                                width: 30,
                                height: 30,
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
                            flex: 1,
                            padding: 12,
                            overflowY: "auto",
                            background: "#f8fafc",
                            display: "flex",
                            flexDirection: "column",
                            gap: 10,
                        }}
                    >
                        {messages.map((m, idx) => {
                            const isUser = m.role === "user";
                            return (
                                <div
                                    key={idx}
                                    style={{
                                        alignSelf: isUser ? "flex-end" : "flex-start",
                                        maxWidth: "88%",
                                        padding: "10px 13px",
                                        borderRadius: isUser ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
                                        background: isUser ? "#1d4ed8" : "#ffffff",
                                        color: isUser ? "#ffffff" : "#0f172a",
                                        border: isUser ? "none" : "1px solid #e2e8f0",
                                        fontSize: 13.5,
                                        lineHeight: 1.5,
                                        whiteSpace: "pre-line",
                                        boxShadow: "0 1px 2px rgba(15,23,42,0.05)",
                                    }}
                                >
                                    {m.content}
                                </div>
                            );
                        })}

                        {loading && (
                            <div
                                style={{
                                    alignSelf: "flex-start",
                                    padding: "8px 12px",
                                    borderRadius: 12,
                                    background: "#eef2ff",
                                    color: "#3730a3",
                                    fontSize: 12.5,
                                    fontWeight: 600,
                                }}
                            >
                                {listening ? "Đang nghe câu hỏi của bạn..." : "Đang phân tích dữ liệu tài chính..."}
                            </div>
                        )}
                        <div ref={listEndRef} />
                    </div>

                    <div
                        style={{
                            padding: "6px 10px",
                            background: "#f1f5f9",
                            borderTop: "1px solid #e2e8f0",
                            display: "flex",
                            gap: 6,
                            overflowX: "auto",
                        }}
                    >
                        {GOI_Y_CAU_HOI.map((q) => (
                            <button
                                key={q}
                                type="button"
                                disabled={loading}
                                onClick={() => guiCauHoi(q)}
                                style={{
                                    whiteSpace: "nowrap",
                                    fontSize: 11.5,
                                    padding: "4px 9px",
                                    borderRadius: 999,
                                    border: "1px solid #cbd5e1",
                                    background: "#ffffff",
                                    color: "#1e293b",
                                    cursor: "pointer",
                                    fontWeight: 600,
                                }}
                            >
                                {q}
                            </button>
                        ))}
                    </div>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            guiCauHoi();
                        }}
                        style={{
                            padding: 10,
                            background: "#ffffff",
                            borderTop: "1px solid #e2e8f0",
                            display: "flex",
                            gap: 6,
                        }}
                    >
                        <input
                            type="text"
                            placeholder={listening ? "Đang nghe..." : "Hỏi về chi tiêu, ngân sách, mục tiêu..."}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            style={{
                                flex: 1,
                                height: 38,
                                padding: "0 12px",
                                borderRadius: 10,
                                border: "1.5px solid #cbd5e1",
                                fontSize: 13,
                            }}
                        />
                        <button
                            type="button"
                            onClick={batTatGhiAm}
                            disabled={loading}
                            title="Hỏi bằng giọng nói"
                            style={{
                                width: 38,
                                height: 38,
                                borderRadius: 10,
                                border: "none",
                                background: listening ? "#dc2626" : "#eef2ff",
                                color: listening ? "#ffffff" : "#3730a3",
                                fontWeight: 700,
                                cursor: "pointer",
                                fontSize: 15,
                            }}
                        >
                            {listening ? "⏹" : "🎤"}
                        </button>
                        <button
                            type="submit"
                            disabled={loading || !input.trim()}
                            style={{
                                height: 38,
                                padding: "0 14px",
                                borderRadius: 10,
                                border: "none",
                                background: "#1d4ed8",
                                color: "#ffffff",
                                fontWeight: 700,
                                cursor: "pointer",
                            }}
                        >
                            Gửi
                        </button>
                    </form>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    style={{
                        height: 52,
                        padding: "0 18px",
                        borderRadius: 999,
                        border: "none",
                        background: "linear-gradient(135deg, #1d4ed8, #4f46e5)",
                        color: "#ffffff",
                        fontWeight: 800,
                        fontSize: 14,
                        boxShadow: "0 12px 28px rgba(29, 78, 216, 0.35)",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                    }}
                >
                    <span>🤖</span>
                    <span>Hỏi AI Tư Vấn</span>
                </button>
            )}
        </div>
    );
}