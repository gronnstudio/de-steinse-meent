import { useEffect, useRef, useState } from "react";

// Trek naar beneden om te vernieuwen, overgenomen van gronn.studio. Alleen als de site
// als app vanaf het beginscherm draait: daar ontbreekt de browserbalk en dus het
// gewone vernieuwgebaar. In een gewone browsertab rendert dit niets.
const DREMPEL = 70, MAX = 110, WEERSTAND = 0.45;

export default function Vernieuw() {
  const [app, zetApp] = useState(false);
  const [trek, zetTrek] = useState(0);
  const [fase, zetFase] = useState("rust"); // rust | trekken | bezig
  const start = useRef(null), vast = useRef(false), nu = useRef(0);
  const stil = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    const mq = matchMedia("(display-mode: standalone)");
    const lees = () => zetApp(mq.matches || navigator.standalone === true);
    lees(); mq.addEventListener("change", lees);
    return () => mq.removeEventListener("change", lees);
  }, []);

  useEffect(() => {
    if (!app) return;
    const begin = (e) => {
      if (e.touches.length !== 1 || scrollY > 0 || nu.current > 0 ||
          document.documentElement.style.overflow === "hidden" ||
          e.target.closest?.("input, select, textarea, .gb-paneel")) return;
      start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; vast.current = false;
    };
    const beweeg = (e) => {
      if (!start.current) return;
      const dx = e.touches[0].clientX - start.current.x, dy = e.touches[0].clientY - start.current.y;
      if (!vast.current) {
        if (dy < 0 || Math.abs(dx) > 16 || scrollY > 0) { start.current = null; return; }
        if (dy > 12 && dy > Math.abs(dx) * 1.5) vast.current = true; else return;
      }
      e.preventDefault();
      const n = Math.max(0, Math.min(MAX, dy * WEERSTAND));
      nu.current = n; zetTrek(n); zetFase("trekken");
    };
    const eind = () => {
      if (!start.current) return;
      start.current = null; vast.current = false;
      if (nu.current >= DREMPEL) { zetFase("bezig"); zetTrek(DREMPEL); location.reload(); }
      else { nu.current = 0; zetTrek(0); zetFase("rust"); }
    };
    document.addEventListener("touchstart", begin, { passive: true });
    document.addEventListener("touchmove", beweeg, { passive: false });
    document.addEventListener("touchend", eind);
    document.addEventListener("touchcancel", eind);
    return () => {
      document.removeEventListener("touchstart", begin);
      document.removeEventListener("touchmove", beweeg);
      document.removeEventListener("touchend", eind);
      document.removeEventListener("touchcancel", eind);
    };
  }, [app]);

  if (!app) return null;
  const voortgang = Math.min(1, trek / DREMPEL), klaar = voortgang >= 1;
  return (
    <div className="vernieuw" aria-hidden="true" style={{
      transform: `translateY(${trek - 72}px)`,
      opacity: fase === "rust" ? 0 : Math.min(1, voortgang * 1.6),
      transition: fase === "trekken" || stil ? "none" : "transform .3s cubic-bezier(.22,1,.36,1), opacity .3s",
    }}>
      <div className="vernieuw-bol">
        {fase === "bezig" ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className={stil ? "" : "draai"}>
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" opacity=".25" />
            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 14 14" fill="none" style={{ transform: `rotate(${klaar ? 180 : voortgang * 180}deg)`, transition: stil ? "none" : "transform .2s" }}>
            <path d="M7 2v10M7 12l4.5-4.5M7 12 2.5 7.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>
      <p className="mono">{fase === "bezig" ? "Vernieuwen" : klaar ? "Loslaten om te vernieuwen" : "Trek om te vernieuwen"}</p>
    </div>
  );
}
