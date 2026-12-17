// Ilustrasi gedung rumah sakit (kartu sambutan & halaman login).
export function SceneRumahSakit({ className = "scene" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 800 300" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
    <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e4f6ea"/><stop offset="1" stopColor="#c6eadb"/></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9fd8e6"/><stop offset="1" stopColor="#5fb3c8"/></linearGradient>
    </defs>
    <rect width="800" height="300" fill="url(#sky)"/>
    <circle cx="420" cy="70" r="30" fill="#ffe08a" opacity=".9"/><circle cx="420" cy="70" r="46" fill="#ffe08a" opacity=".25"/>
    <g fill="#fff" opacity=".9"><ellipse cx="500" cy="48" rx="32" ry="10"/><ellipse cx="522" cy="41" rx="20" ry="11"/><ellipse cx="760" cy="40" rx="26" ry="8"/></g>
    <g fill="#b7dcc6"><rect x="360" y="150" width="40" height="110"/><rect x="395" y="125" width="30" height="135"/><rect x="770" y="140" width="40" height="120"/></g>
    <rect x="440" y="140" width="110" height="122" fill="#f7faf8"/><rect x="440" y="134" width="110" height="8" fill="#135c36"/>
    <rect x="452" y="152" width="18" height="13" rx="2" fill="#fff6cf"/><rect x="478" y="152" width="18" height="13" rx="2" fill="#cfe9f0"/><rect x="504" y="152" width="18" height="13" rx="2" fill="#cfe9f0"/><rect x="530" y="152" width="18" height="13" rx="2" fill="#cfe9f0"/><rect x="452" y="174" width="18" height="13" rx="2" fill="#cfe9f0"/><rect x="478" y="174" width="18" height="13" rx="2" fill="#fff6cf"/><rect x="504" y="174" width="18" height="13" rx="2" fill="#cfe9f0"/><rect x="530" y="174" width="18" height="13" rx="2" fill="#cfe9f0"/><rect x="452" y="196" width="18" height="13" rx="2" fill="#cfe9f0"/><rect x="478" y="196" width="18" height="13" rx="2" fill="#cfe9f0"/><rect x="504" y="196" width="18" height="13" rx="2" fill="#fff6cf"/><rect x="530" y="196" width="18" height="13" rx="2" fill="#cfe9f0"/><rect x="452" y="218" width="18" height="13" rx="2" fill="#cfe9f0"/><rect x="478" y="218" width="18" height="13" rx="2" fill="#cfe9f0"/><rect x="504" y="218" width="18" height="13" rx="2" fill="#cfe9f0"/><rect x="530" y="218" width="18" height="13" rx="2" fill="#fff6cf"/><rect x="452" y="240" width="18" height="13" rx="2" fill="#cfe9f0"/><rect x="478" y="240" width="18" height="13" rx="2" fill="#cfe9f0"/><rect x="504" y="240" width="18" height="13" rx="2" fill="#cfe9f0"/><rect x="530" y="240" width="18" height="13" rx="2" fill="#cfe9f0"/>
    <rect x="660" y="128" width="120" height="134" fill="#f7faf8"/><rect x="660" y="122" width="120" height="8" fill="#135c36"/>
    <rect x="672" y="140" width="20" height="13" rx="2" fill="#fff6cf"/><rect x="700" y="140" width="20" height="13" rx="2" fill="#cfe9f0"/><rect x="728" y="140" width="20" height="13" rx="2" fill="#cfe9f0"/><rect x="756" y="140" width="20" height="13" rx="2" fill="#cfe9f0"/><rect x="672" y="162" width="20" height="13" rx="2" fill="#cfe9f0"/><rect x="700" y="162" width="20" height="13" rx="2" fill="#fff6cf"/><rect x="728" y="162" width="20" height="13" rx="2" fill="#cfe9f0"/><rect x="756" y="162" width="20" height="13" rx="2" fill="#cfe9f0"/><rect x="672" y="184" width="20" height="13" rx="2" fill="#cfe9f0"/><rect x="700" y="184" width="20" height="13" rx="2" fill="#cfe9f0"/><rect x="728" y="184" width="20" height="13" rx="2" fill="#fff6cf"/><rect x="756" y="184" width="20" height="13" rx="2" fill="#cfe9f0"/><rect x="672" y="206" width="20" height="13" rx="2" fill="#cfe9f0"/><rect x="700" y="206" width="20" height="13" rx="2" fill="#cfe9f0"/><rect x="728" y="206" width="20" height="13" rx="2" fill="#cfe9f0"/><rect x="756" y="206" width="20" height="13" rx="2" fill="#fff6cf"/><rect x="672" y="228" width="20" height="13" rx="2" fill="#cfe9f0"/><rect x="700" y="228" width="20" height="13" rx="2" fill="#cfe9f0"/><rect x="728" y="228" width="20" height="13" rx="2" fill="#cfe9f0"/><rect x="756" y="228" width="20" height="13" rx="2" fill="#cfe9f0"/><rect x="672" y="250" width="20" height="13" rx="2" fill="#fff6cf"/><rect x="700" y="250" width="20" height="13" rx="2" fill="#cfe9f0"/><rect x="728" y="250" width="20" height="13" rx="2" fill="#cfe9f0"/><rect x="756" y="250" width="20" height="13" rx="2" fill="#cfe9f0"/>
    <rect x="540" y="70" width="130" height="192" fill="#ffffff"/>
    <rect x="540" y="62" width="130" height="10" fill="#0e4a2b"/>
    <rect x="556" y="98" width="98" height="150" fill="url(#glass)"/>
    <g stroke="#ffffff" strokeWidth="3"><line x1="556" y1="116" x2="654" y2="116"/><line x1="556" y1="134" x2="654" y2="134"/><line x1="556" y1="152" x2="654" y2="152"/><line x1="556" y1="170" x2="654" y2="170"/><line x1="556" y1="188" x2="654" y2="188"/><line x1="556" y1="206" x2="654" y2="206"/><line x1="556" y1="224" x2="654" y2="224"/><line x1="556" y1="242" x2="654" y2="242"/><line x1="580" y1="98" x2="580" y2="248"/><line x1="605" y1="98" x2="605" y2="248"/><line x1="630" y1="98" x2="630" y2="248"/></g>
    <circle cx="605" cy="40" r="22" fill="#fff" stroke="#0e4a2b" strokeWidth="4"/>
    <path d="M598 26h14v7h7v14h-7v7h-14v-7h-7v-14h7z" fill="#e23b3b"/>
    <rect x="560" y="226" width="90" height="10" rx="3" fill="#0e4a2b"/>
    <rect x="574" y="236" width="62" height="26" fill="#7cc3d4"/>
    <line x1="605" y1="236" x2="605" y2="262" stroke="#fff" strokeWidth="2"/>
    <rect x="566" y="236" width="4" height="26" fill="#0e4a2b"/><rect x="640" y="236" width="4" height="26" fill="#0e4a2b"/>
    <rect x="330" y="260" width="470" height="40" fill="#3f9a68"/>
    <rect x="330" y="274" width="470" height="14" fill="#8a9a92"/>
    <g stroke="#fff" strokeWidth="2" strokeDasharray="14 10"><line x1="330" y1="281" x2="800" y2="281"/></g>
    <g transform="translate(470 250)">
    <rect x="0" y="0" width="46" height="24" rx="4" fill="#fff" stroke="#c9d3cd"/>
    <path d="M46 6h12l8 10v8H46z" fill="#fff" stroke="#c9d3cd"/>
    <path d="M50 9h7l5 7H50z" fill="#9fd8e6"/>
    <rect x="0" y="14" width="66" height="3" fill="#e23b3b"/>
    <path d="M18 4h6v4h4v6h-4v4h-6v-4h-4V8h4z" fill="#e23b3b"/>
    <rect x="20" y="-4" width="8" height="4" rx="1" fill="#e23b3b"/>
    <circle cx="13" cy="26" r="5" fill="#1d2b24"/><circle cx="52" cy="26" r="5" fill="#1d2b24"/>
    </g>
    <g><rect x="423" y="232" width="4" height="30" fill="#5a3b1e"/><circle cx="425" cy="226" r="16" fill="#1f9d55"/><circle cx="416" cy="234" r="10" fill="#135c36"/></g>
    <g><rect x="703" y="236" width="4" height="26" fill="#5a3b1e"/><circle cx="705" cy="230" r="13" fill="#1f9d55"/></g>
    <g><rect x="765" y="230" width="4" height="32" fill="#5a3b1e"/><circle cx="767" cy="222" r="18" fill="#135c36"/><circle cx="778" cy="232" r="10" fill="#1f9d55"/></g>
    <g fill="#135c36"><ellipse cx="530" cy="262" rx="14" ry="7"/><ellipse cx="680" cy="262" rx="14" ry="7"/></g>
    </svg>
  );
}
