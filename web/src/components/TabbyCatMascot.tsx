import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n";

interface LookState {
  headX: number;
  headY: number;
  headRot: number;
  faceX: number;
  faceY: number;
  pupilX: number;
  pupilY: number;
}

const ZERO_LOOK: LookState = {
  headX: 0,
  headY: 0,
  headRot: 0,
  faceX: 0,
  faceY: 0,
  pupilX: 0,
  pupilY: 0,
};

export function TabbyCatMascot() {
  const { t } = useI18n();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef<LookState>(ZERO_LOOK);
  const currentRef = useRef<LookState>(ZERO_LOOK);

  const [look, setLook] = useState<LookState>(ZERO_LOOK);
  const [blinking, setBlinking] = useState(false);
  const [petBounce, setPetBounce] = useState(false);
  const [quote, setQuote] = useState<string | null>(null);
  const quoteIndexRef = useRef(0);
  const quoteTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const handlePointerMove = (e: MouseEvent) => {
      const el = wrapperRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      // Anchor near the cat's eyes inside the SVG
      const anchorX = rect.left + rect.width * 0.44;
      const anchorY = rect.top + rect.height * 0.36;

      const dx = e.clientX - anchorX;
      const dy = e.clientY - anchorY;
      const dist = Math.hypot(dx, dy) || 1;

      // Softly saturate response over ~420px distance
      const strength = Math.min(1, dist / 420);
      const nx = (dx / dist) * strength;
      const ny = (dy / dist) * strength;

      targetRef.current = {
        headX: nx * 5.2,
        headY: ny * 3.8,
        headRot: nx * 7.5 + ny * 1.4,
        faceX: nx * 3.8,
        faceY: ny * 2.8,
        pupilX: nx * 4.4,
        pupilY: ny * 2.7,
      };
    };

    const handleMouseLeave = () => {
      targetRef.current = ZERO_LOOK;
    };

    window.addEventListener("mousemove", handlePointerMove, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);

    let rafId = 0;
    const tick = () => {
      const cur = currentRef.current;
      const tgt = targetRef.current;
      const ease = 0.14;

      const next: LookState = {
        headX: cur.headX + (tgt.headX - cur.headX) * ease,
        headY: cur.headY + (tgt.headY - cur.headY) * ease,
        headRot: cur.headRot + (tgt.headRot - cur.headRot) * ease,
        faceX: cur.faceX + (tgt.faceX - cur.faceX) * ease,
        faceY: cur.faceY + (tgt.faceY - cur.faceY) * ease,
        pupilX: cur.pupilX + (tgt.pupilX - cur.pupilX) * ease,
        pupilY: cur.pupilY + (tgt.pupilY - cur.pupilY) * ease,
      };

      const changed =
        Math.abs(next.headX - cur.headX) > 0.015 ||
        Math.abs(next.headY - cur.headY) > 0.015 ||
        Math.abs(next.pupilX - cur.pupilX) > 0.015 ||
        Math.abs(next.pupilY - cur.pupilY) > 0.015;

      currentRef.current = next;
      if (changed) {
        setLook(next);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("mousemove", handlePointerMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Natural periodic blink
  useEffect(() => {
    let timer = 0;
    let openTimer = 0;
    const scheduleBlink = () => {
      const delay = 3200 + Math.random() * 3400;
      timer = window.setTimeout(() => {
        setBlinking(true);
        openTimer = window.setTimeout(() => {
          setBlinking(false);
          scheduleBlink();
        }, 145);
      }, delay);
    };
    scheduleBlink();
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(openTimer);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (quoteTimerRef.current) window.clearTimeout(quoteTimerRef.current);
    };
  }, []);

  function handlePet() {
    setPetBounce(true);
    window.setTimeout(() => setPetBounce(false), 360);

    const quotes = t.catQuotes;
    const nextQuote = quotes[quoteIndexRef.current % quotes.length];
    quoteIndexRef.current += 1;
    setQuote(nextQuote);
    if (quoteTimerRef.current) window.clearTimeout(quoteTimerRef.current);
    quoteTimerRef.current = window.setTimeout(() => setQuote(null), 2400);
  }

  return (
    <div
      ref={wrapperRef}
      className={`cat-mascot ${petBounce ? "cat-bounce" : ""}`}
      onClick={handlePet}
      role="button"
      tabIndex={0}
      aria-label="Interactive Tabby Cat Mascot"
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handlePet();
        }
      }}
    >
      {quote && <div className="cat-bubble">{quote}</div>}

      <svg
        viewBox="0 0 210 190"
        width="136"
        height="123"
        xmlns="http://www.w3.org/2000/svg"
        className="cat-svg"
      >
        <defs>
          <clipPath id="leftEyeClip">
            <path d="M55 71 Q67 74 79 75 Q78 86 67 86 Q56 86 55 71 Z" />
          </clipPath>
          <clipPath id="rightEyeClip">
            <path d="M91 75 Q103 74 115 71 Q114 86 103 86 Q92 86 91 75 Z" />
          </clipPath>
          <filter id="catShadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#0f172a" floodOpacity="0.13" />
          </filter>
        </defs>

        <g filter="url(#catShadow)">
          {/* Ground ellipse shadow */}
          <ellipse cx="96" cy="174" rx="58" ry="8" fill="rgba(15,23,42,0.12)" />

          {/* Wagging Striped Tail */}
          <g className="cat-tail">
            <path
              d="M144 152 C164 154, 179 144, 180 124 C181 112, 173 106, 166 111 C160 116, 164 126, 160 133 C156 140, 148 142, 142 140 Z"
              fill="#FFFFFF"
              stroke="#141416"
              strokeWidth="4.2"
              strokeLinejoin="round"
            />
            {/* Tail black tip & tabby rings */}
            <path
              d="M174 109 C180 112, 181 120, 179 126 C173 124, 167 122, 163 118 C164 112, 169 108, 174 109 Z"
              fill="#141416"
            />
            <path d="M163 130 Q171 131 176 136" stroke="#141416" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            <path d="M155 140 Q162 143 165 148" stroke="#141416" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            <path d="M146 144 Q151 148 152 152" stroke="#141416" strokeWidth="4" strokeLinecap="round" fill="none" />
          </g>

          {/* Sitting Chubby Body */}
          <g className="cat-body">
            {/* Main white torso */}
            <path
              d="M44 114 C40 135, 45 156, 52 167 C54 171, 69 172, 74 167 L78 160 L82 167 C86 172, 102 172, 105 167 L107 161 C116 167, 134 170, 144 162 C154 153, 156 131, 147 113 C139 98, 126 91, 114 91 L62 93 C52 96, 46 104, 44 114 Z"
              fill="#FFFFFF"
              stroke="#141416"
              strokeWidth="4.4"
              strokeLinejoin="round"
            />
            {/* Soft body belly shading */}
            <path
              d="M110 156 C121 153, 132 143, 135 129 C139 144, 137 156, 124 162 C117 164, 112 161, 110 156 Z"
              fill="#E5E7EB"
            />

            {/* Back/flank wavy black tabby stripes (matching Image 2) */}
            <path
              d="M118 103 C126 111, 120 119, 126 127 C131 134, 125 140, 128 146"
              fill="none"
              stroke="#141416"
              strokeWidth="5.2"
              strokeLinecap="round"
            />
            <path
              d="M135 107 C142 115, 136 124, 142 132 C146 138, 141 144, 142 149"
              fill="none"
              stroke="#141416"
              strokeWidth="5.2"
              strokeLinecap="round"
            />
            <path
              d="M72 126 C81 122, 87 128, 95 124 C102 121, 108 125, 113 121"
              fill="none"
              stroke="#141416"
              strokeWidth="4.8"
              strokeLinecap="round"
            />
            <path
              d="M84 139 C92 136, 98 140, 106 136"
              fill="none"
              stroke="#141416"
              strokeWidth="4.4"
              strokeLinecap="round"
            />

            {/* Front leg divider & paw stripes */}
            <path
              d="M77 146 L77 164"
              stroke="#141416"
              strokeWidth="3.8"
              strokeLinecap="round"
            />
            <path d="M51 147 Q60 149 66 146" stroke="#141416" strokeWidth="4.2" strokeLinecap="round" fill="none" />
            <path d="M53 157 Q60 158 65 156" stroke="#141416" strokeWidth="3.8" strokeLinecap="round" fill="none" />
            <path d="M84 153 Q92 155 98 152" stroke="#141416" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M119 156 Q128 154 134 158" stroke="#141416" strokeWidth="4" strokeLinecap="round" fill="none" />

            {/* Cute paw toes */}
            <path d="M60 169 L60 165 M67 169 L67 165" stroke="#141416" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M90 169 L90 165 M97 169 L97 165" stroke="#141416" strokeWidth="2.8" strokeLinecap="round" />
          </g>

          {/* Tracking Head Group */}
          <g
            transform={`translate(${look.headX.toFixed(2)}, ${look.headY.toFixed(2)}) rotate(${look.headRot.toFixed(2)} 85 82)`}
          >
            {/* Left & Right Pointed Ears */}
            <path
              d="M46 66 L41 34 C41 30, 45 28, 49 31 L71 49 Z"
              fill="#FFFFFF"
              stroke="#141416"
              strokeWidth="4.4"
              strokeLinejoin="round"
            />
            <path d="M48 59 L46 39 L63 51 Z" fill="#D5DCE4" />

            <path
              d="M124 66 L129 34 C129 30, 125 28, 121 31 L99 49 Z"
              fill="#FFFFFF"
              stroke="#141416"
              strokeWidth="4.4"
              strokeLinejoin="round"
            />
            <path d="M122 59 L124 39 L107 51 Z" fill="#D5DCE4" />

            {/* Fluffy Round Head */}
            <path
              d="M85 45 C115 45, 134 61, 134 83 C134 103, 114 115, 85 115 C56 115, 36 103, 36 83 C36 61, 55 45, 85 45 Z"
              fill="#FFFFFF"
              stroke="#141416"
              strokeWidth="4.4"
            />

            {/* Subtle chin & cheek contour */}
            <path
              d="M42 93 C53 107, 117 107, 128 93 C122 108, 105 113, 85 113 C65 113, 48 108, 42 93 Z"
              fill="#EEF1F5"
            />

            {/* 3 Classic Forehead Tabby Stripes */}
            <path d="M85 46 L85 60" stroke="#141416" strokeWidth="4.6" strokeLinecap="round" />
            <path d="M74 48 L76 59" stroke="#141416" strokeWidth="4.2" strokeLinecap="round" />
            <path d="M96 48 L94 59" stroke="#141416" strokeWidth="4.2" strokeLinecap="round" />

            {/* Cheek Tabby Stripes */}
            <path d="M39 95 Q50 100 59 99" stroke="#141416" strokeWidth="4.4" strokeLinecap="round" fill="none" />
            <path d="M131 95 Q120 100 111 99" stroke="#141416" strokeWidth="4.4" strokeLinecap="round" fill="none" />

            {/* Face Features (extra subtle parallax depth) */}
            <g transform={`translate(${look.faceX.toFixed(2)}, ${look.faceY.toFixed(2)})`}>
              {/* Left Grumpy Sky-Blue Eye */}
              <g>
                <path
                  d="M55 71 Q67 74 79 75 Q78 86 67 86 Q56 86 55 71 Z"
                  fill={blinking ? "#FFFFFF" : "#6BC5EE"}
                  stroke="#141416"
                  strokeWidth="3.4"
                  strokeLinejoin="round"
                />
                {!blinking && (
                  <g clipPath="url(#leftEyeClip)">
                    <circle
                      cx={67.5 + look.pupilX}
                      cy={79 + look.pupilY}
                      r="4.3"
                      fill="#111317"
                    />
                    <circle
                      cx={66 + look.pupilX * 0.85}
                      cy={77.2 + look.pupilY * 0.85}
                      r="1.45"
                      fill="#FFFFFF"
                    />
                  </g>
                )}
                {/* Slanted grumpy upper eyelid */}
                <path
                  d={blinking ? "M54 79 Q67 83 80 79" : "M53 70 Q67 74 81 75"}
                  stroke="#141416"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>

              {/* Right Grumpy Sky-Blue Eye */}
              <g>
                <path
                  d="M91 75 Q103 74 115 71 Q114 86 103 86 Q92 86 91 75 Z"
                  fill={blinking ? "#FFFFFF" : "#6BC5EE"}
                  stroke="#141416"
                  strokeWidth="3.4"
                  strokeLinejoin="round"
                />
                {!blinking && (
                  <g clipPath="url(#rightEyeClip)">
                    <circle
                      cx={102.5 + look.pupilX}
                      cy={79 + look.pupilY}
                      r="4.3"
                      fill="#111317"
                    />
                    <circle
                      cx={101 + look.pupilX * 0.85}
                      cy={77.2 + look.pupilY * 0.85}
                      r="1.45"
                      fill="#FFFFFF"
                    />
                  </g>
                )}
                {/* Slanted grumpy upper eyelid */}
                <path
                  d={blinking ? "M90 79 Q103 83 116 79" : "M89 75 Q103 74 117 70"}
                  stroke="#141416"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>

              {/* Pink Triangle Nose */}
              <path
                d="M79.5 85.5 C82 83.5, 88 83.5, 90.5 85.5 C91.2 87.5, 87.5 91, 85 91 C82.5 91, 78.8 87.5, 79.5 85.5 Z"
                fill="#F5A3B7"
                stroke="#141416"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />

              {/* Iconic Grumpy Downturned Mouth */}
              <path
                d="M85 91 L85 96.5 M73 103.5 Q85 94 97 103.5"
                stroke="#141416"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />

              {/* Whisker Freckle Dots */}
              <circle cx="71" cy="92" r="1.4" fill="#141416" />
              <circle cx="67" cy="96" r="1.4" fill="#141416" />
              <circle cx="74" cy="96" r="1.4" fill="#141416" />

              <circle cx="99" cy="92" r="1.4" fill="#141416" />
              <circle cx="103" cy="96" r="1.4" fill="#141416" />
              <circle cx="96" cy="96" r="1.4" fill="#141416" />

              {/* Left & Right Whiskers */}
              <path
                d="M52 84 L24 76 M50 90 L21 89 M53 96 L27 101"
                stroke="#141416"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d="M118 84 L146 76 M120 90 L149 89 M117 96 L143 101"
                stroke="#141416"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
