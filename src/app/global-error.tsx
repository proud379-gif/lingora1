"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="th">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#faf9f6",
          fontFamily: "system-ui, -apple-system, sans-serif",
          padding: "16px",
        }}
      >
        <div
          style={{
            maxWidth: "420px",
            width: "100%",
            background: "#ffffff",
            border: "2px solid #e5e9f3",
            borderRadius: "20px",
            padding: "28px",
            textAlign: "center",
          }}
        >
          <h1 style={{ fontSize: "18px", margin: "0 0 8px", color: "#182033" }}>
            LINGORA กำลังโหลดใหม่
          </h1>
          <p style={{ fontSize: "13px", margin: "0 0 20px", color: "#6e778c", lineHeight: 1.5 }}>
            ขออภัย เกิดข้อผิดพลาดชั่วคราว กรุณากดปุ่มด้านล่างเพื่อโหลดแอปใหม่อีกครั้ง
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              backgroundColor: "#4263eb",
              color: "#ffffff",
              border: "none",
              borderRadius: "12px",
              padding: "10px 20px",
              fontSize: "14px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            โหลดใหม่อีกครั้ง
          </button>
        </div>
      </body>
    </html>
  );
}
