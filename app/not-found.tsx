// Fallback for paths outside a locale segment (e.g. the admin guard rewrite).
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body style={{ background: "#0E1A14", color: "#F4F1EA", fontFamily: "sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <h1>404</h1>
      </body>
    </html>
  );
}
