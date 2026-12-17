// Grafik ringan berbasis HTML/SVG (tanpa pustaka).
export function Bars({ rows }: { rows: { x: string; a: number; b: number }[] }) {
  const max = Math.max(0, ...rows.map((r) => r.a));
  const top = Math.max(4, Math.ceil(max / 4) * 4);
  return (
    <div className="bars">
      <div className="ax">
        {[4, 3, 2, 1, 0].map((k) => (
          <div key={k}><span>{(top * k) / 4}</span></div>
        ))}
      </div>
      {rows.map((r) => (
        <div className="col" key={r.x}>
          <div className="pair">
            <div className="b l" style={{ height: `${(r.a / top) * 100}%` }} data-v={`${r.a} terjadwal`} />
            <div className="b d" style={{ height: `${(r.b / top) * 100}%` }} data-v={`${r.b} selesai`} />
          </div>
          <div className="x">{r.x}</div>
        </div>
      ))}
    </div>
  );
}

export function StackBars({ rows }: { rows: { x: string; r: number; t: number; s: number }[] }) {
  const top = Math.max(4, Math.ceil(Math.max(0, ...rows.map((r) => r.r + r.t + r.s)) / 4) * 4);
  return (
    <div className="bars">
      <div className="ax">
        {[4, 3, 2, 1, 0].map((k) => (
          <div key={k}><span>{(top * k) / 4}</span></div>
        ))}
      </div>
      {rows.map((r) => {
        const n = r.r + r.t + r.s;
        return (
          <div className="col" key={r.x} title={`${r.x}: ${r.s} selesai, ${r.t} terlambat, ${r.r} direncanakan`}>
            <div className="pair">
              <div className="stk" style={{ height: `${(n / top) * 100}%` }}>
                {r.s > 0 && <i style={{ flex: r.s, background: "#1f9d55" }} />}
                {r.t > 0 && <i style={{ flex: r.t, background: "#dc2626" }} />}
                {r.r > 0 && <i style={{ flex: r.r, background: "#2563eb" }} />}
              </div>
            </div>
            <div className="x">{r.x}</div>
          </div>
        );
      })}
    </div>
  );
}

export function Pie({ parts, total }: { parts: { c: string; v: number }[]; total: number }) {
  let ang = -Math.PI / 2;
  const R = 96;
  return (
    <svg className="pie" viewBox="-100 -100 200 200" role="img" aria-label={`${total} kegiatan`}>
      {parts.length === 0 && <circle r={R} fill="#dfe8e2" />}
      {parts.length === 1 && <circle r={R} fill={parts[0].c} />}
      {parts.length > 1 &&
        parts.map((p, i) => {
          const a2 = ang + (p.v / total) * Math.PI * 2;
          const d = `M0 0 L${R * Math.cos(ang)} ${R * Math.sin(ang)} A${R} ${R} 0 ${a2 - ang > Math.PI ? 1 : 0} 1 ${R * Math.cos(a2)} ${R * Math.sin(a2)}Z`;
          ang = a2;
          return <path key={i} d={d} fill={p.c} stroke="#fff" strokeWidth="1.5" />;
        })}
      {parts.length > 0 && (
        <>
          <circle r="46" fill="#e3efe7" />
          <text y="-2" textAnchor="middle" fontSize="26" fontWeight="800" fill="#0b3b22">{total}</text>
          <text y="18" textAnchor="middle" fontSize="11" fill="#4b5a50">kegiatan</text>
        </>
      )}
    </svg>
  );
}

export function Ring({ pct, label }: { pct: number; label: string }) {
  const C = 2 * Math.PI * 80;
  return (
    <div className="ring">
      <svg viewBox="0 0 200 200">
        <circle cx="100" cy="100" r="80" fill="none" stroke="#fee2e2" strokeWidth="22" />
        <circle cx="100" cy="100" r="80" fill="none" stroke="#1f9d55" strokeWidth="22" strokeLinecap="round" strokeDasharray={`${(C * pct) / 100} ${C}`} />
      </svg>
      <div><b>{pct}%</b><small>{label}</small></div>
    </div>
  );
}

export function Badge({ cur, prev, netral }: { cur: number; prev: number; netral?: boolean }) {
  if (!prev && !cur) return <span className="pill flat">0%</span>;
  if (!prev) return <span className="pill">Baru</span>;
  const p = ((cur - prev) / prev) * 100;
  if (Math.abs(p) < 0.5) return <span className="pill flat">0%</span>;
  return <span className={`pill ${p < 0 && !netral ? "neg" : ""}`}>{(p > 0 ? "+" : "") + p.toFixed(1).replace(".", ",")}%</span>;
}

export function Stat({ icon, label, val, badge, cmp, dark }: { icon: React.ReactNode; label: string; val: React.ReactNode; badge: React.ReactNode; cmp: string; dark?: boolean }) {
  return (
    <div className={`card stat ${dark ? "dark" : ""}`}>
      {badge}
      <div className="ic">{icon}</div>
      <div className="lbl">{label}</div>
      <div className="val">{val}</div>
      <div className="cmp">{cmp}</div>
    </div>
  );
}
