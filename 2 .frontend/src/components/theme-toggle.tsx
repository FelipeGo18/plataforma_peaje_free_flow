import { useTheme } from '@/providers/theme-provider'

/* ─────────────────────────────────────────────────────────────────────────
   Scoped keyframes — Tailwind no tiene equivalente para estas animaciones
   ───────────────────────────────────────────────────────────────────────── */
const STYLES = `
  .tt-slider {
    position: absolute;
    cursor: pointer;
    inset: 0;
    background-color: #A8A29E;       /* stone-400 — día, gris cálido en lugar de azul */
    transition: background-color 0.4s;
    border-radius: 34px;
    overflow: hidden;
    z-index: 0;
  }

  .tt-slider.is-dark {
    background-color: #171717;       /* --background dark — se funde con el sidebar */
  }

  /* ── Sun/Moon knob ── */
  .tt-sun-moon {
    position: absolute;
    height: 26px;
    width: 26px;
    left: 4px;
    bottom: 4px;
    background-color: #C4855A;       /* terracota arena — armoniza con stone-400 */
    border-radius: 50%;
    transition: transform 0.4s, background-color 0.4s;
    z-index: 1;
  }

  .tt-slider.is-dark .tt-sun-moon {
    transform: translateX(26px);
    background-color: #E5E5E5;       /* --foreground dark — luna gris claro */
    animation: tt-rotate-center 0.6s ease-in-out both;
  }

  @keyframes tt-rotate-center {
    0%   { transform: translateX(26px) rotate(0deg);   }
    100% { transform: translateX(26px) rotate(360deg); }
  }

  /* ── Moon craters ── */
  .tt-moon-dot {
    position: absolute;
    fill: #A3A3A3;                   /* --muted-foreground dark */
    opacity: 0;
    transition: opacity 0.4s;
  }
  .tt-slider.is-dark .tt-moon-dot { opacity: 1; }

  #tt-md1 { left: 10px; top: 3px;  width: 6px;  height: 6px;  z-index: 4; }
  #tt-md2 { left: 2px;  top: 10px; width: 10px; height: 10px; z-index: 4; }
  #tt-md3 { left: 16px; top: 18px; width: 3px;  height: 3px;  z-index: 4; }

  /* ── Light rays (behind knob) ── */
  .tt-light-ray { position: absolute; fill: #E8C4A0; z-index: -1; } /* arena suave */
  #tt-lr1 { left: -8px;  top: -8px;  width: 43px; height: 43px; opacity: 0.20; }
  #tt-lr2 { left: -50%;  top: -50%;  width: 55px; height: 55px; opacity: 0.12; }
  #tt-lr3 { left: -18px; top: -18px; width: 60px; height: 60px; opacity: 0.07; }

  /* ── Clouds ── */
  .tt-cloud-dark, .tt-cloud-light {
    position: absolute;
    animation: tt-cloud-move 6s infinite;
  }
  .tt-cloud-dark  { fill: #D6D3D1; animation-delay: 1s; } /* stone-300 */
  .tt-cloud-light { fill: #F5F5F4; }                       /* --background light */

  #tt-c1 { left: 30px; top: 15px; width: 40px; }
  #tt-c2 { left: 44px; top: 10px; width: 20px; }
  #tt-c3 { left: 18px; top: 24px; width: 30px; }
  #tt-c4 { left: 36px; top: 18px; width: 40px; }
  #tt-c5 { left: 48px; top: 14px; width: 20px; }
  #tt-c6 { left: 22px; top: 26px; width: 30px; }

  @keyframes tt-cloud-move {
    0%   { transform: translateX(0px);  }
    40%  { transform: translateX(4px);  }
    80%  { transform: translateX(-4px); }
    100% { transform: translateX(0px);  }
  }

  /* ── Stars ── */
  .tt-stars {
    transform: translateY(-32px);
    opacity: 0;
    transition: transform 0.4s, opacity 0.4s;
  }
  .tt-slider.is-dark .tt-stars {
    transform: translateY(0);
    opacity: 1;
  }

  .tt-star {
    fill: #EA580C;                   /* --primary dark — estrellas naranjas */
    position: absolute;
    transition: 0.4s;
    animation: tt-star-twinkle 2s infinite;
  }
  #tt-s1 { width: 20px; top: 2px;  left: 3px;  animation-delay: 0.3s; }
  #tt-s2 { width: 6px;  top: 16px; left: 3px;  }
  #tt-s3 { width: 12px; top: 20px; left: 10px; animation-delay: 0.6s; }
  #tt-s4 { width: 18px; top: 0px;  left: 18px; animation-delay: 1.3s; }

  @keyframes tt-star-twinkle {
    0%   { transform: scale(1);   }
    40%  { transform: scale(1.2); }
    80%  { transform: scale(0.8); }
    100% { transform: scale(1);   }
  }
`

const STAR_PATH =
  'M 0 10 C 10 10,10 10 ,0 10 C 10 10 , 10 10 , 10 20 C 10 10 , 10 10 , 20 10 C 10 10 , 10 10 , 10 0 C 10 10,10 10 ,0 10 Z'

const CIRCLE = <circle cx="50" cy="50" r="50" />

/* ─────────────────────────────────────────────────────────────────────────
   Component
   ───────────────────────────────────────────────────────────────────────── */
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <>
      <style>{STYLES}</style>

      {/* Tailwind for outer label layout */}
      <label
        className="relative inline-block w-[60px] h-[34px] cursor-pointer"
        aria-label={`Cambiar a tema ${isDark ? 'claro' : 'oscuro'}`}
      >
        {/* Hidden checkbox — accesibilidad */}
        <input
          type="checkbox"
          checked={isDark}
          onChange={toggleTheme}
          className="sr-only"
        />

        {/* Slider track */}
        <div className={`tt-slider${isDark ? ' is-dark' : ''}`}>

          {/* Sun / Moon knob */}
          <div className="tt-sun-moon">
            {/* Moon craters */}
            <svg id="tt-md1" className="tt-moon-dot" viewBox="0 0 100 100">{CIRCLE}</svg>
            <svg id="tt-md2" className="tt-moon-dot" viewBox="0 0 100 100">{CIRCLE}</svg>
            <svg id="tt-md3" className="tt-moon-dot" viewBox="0 0 100 100">{CIRCLE}</svg>

            {/* Light rays */}
            <svg id="tt-lr1" className="tt-light-ray" viewBox="0 0 100 100">{CIRCLE}</svg>
            <svg id="tt-lr2" className="tt-light-ray" viewBox="0 0 100 100">{CIRCLE}</svg>
            <svg id="tt-lr3" className="tt-light-ray" viewBox="0 0 100 100">{CIRCLE}</svg>

            {/* Clouds dark */}
            <svg id="tt-c1" className="tt-cloud-dark"  viewBox="0 0 100 100">{CIRCLE}</svg>
            <svg id="tt-c2" className="tt-cloud-dark"  viewBox="0 0 100 100">{CIRCLE}</svg>
            <svg id="tt-c3" className="tt-cloud-dark"  viewBox="0 0 100 100">{CIRCLE}</svg>
            {/* Clouds light */}
            <svg id="tt-c4" className="tt-cloud-light" viewBox="0 0 100 100">{CIRCLE}</svg>
            <svg id="tt-c5" className="tt-cloud-light" viewBox="0 0 100 100">{CIRCLE}</svg>
            <svg id="tt-c6" className="tt-cloud-light" viewBox="0 0 100 100">{CIRCLE}</svg>
          </div>

          {/* Stars (visible in dark mode) */}
          <div className="tt-stars">
            <svg id="tt-s1" className="tt-star" viewBox="0 0 20 20"><path d={STAR_PATH} /></svg>
            <svg id="tt-s2" className="tt-star" viewBox="0 0 20 20"><path d={STAR_PATH} /></svg>
            <svg id="tt-s3" className="tt-star" viewBox="0 0 20 20"><path d={STAR_PATH} /></svg>
            <svg id="tt-s4" className="tt-star" viewBox="0 0 20 20"><path d={STAR_PATH} /></svg>
          </div>
        </div>
      </label>
    </>
  )
}
