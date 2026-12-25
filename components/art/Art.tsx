/**
 * The drawings. One hand: round pen strokes, ink for what was heard, red for what is in doubt.
 * They take their colours from the page, so they work on the dark home page and the light ones.
 */
const pen = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Lines of writing on a page, as bars. A row lists word widths, and a negative width is the word in doubt. */
function Writing({ x, y, rows, gap = 17, height = 7 }: { x: number; y: number; rows: number[][]; gap?: number; height?: number }) {
  return rows.map((row, r) => {
    let at = x;
    return row.map((w, i) => {
      const left = at, wide = Math.abs(w);
      at += wide + 7;
      return <rect key={`${r}-${i}`} x={left} y={y + r * gap - (w < 0 ? 1.5 : 0)} width={wide} height={w < 0 ? height + 3 : height} rx={(w < 0 ? height + 3 : height) / 2} className={w < 0 ? "fill-correction" : "fill-ink/25"} />;
    });
  });
}

/** Sound as upright strokes. It breathes, unless the visitor asked for stillness. */
function Sound({ x, y, sizes, step = 11, className = "stroke-ink/70" }: { x: number; y: number; sizes: number[]; step?: number; className?: string }) {
  return (
    <g {...pen} strokeWidth={4.5} className={className}>
      {sizes.map((s, i) => <path key={i} d={`M${x + i * step} ${y - s}V${y + s}`} className="beat" style={{ animationDelay: `${(i % 7) * -0.31}s` }} />)}
    </g>
  );
}

const PAGE = "fill-sheet stroke-ink";

/** A page of transcript with headphones on: one model, listening by itself. */
function Listener({ x, y, tilt, rows }: { x: number; y: number; tilt: number; rows: number[][] }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt} 80 105)`}>
      <rect x={0} y={0} width={160} height={208} rx={14} strokeWidth={3.5} className={PAGE} />
      <Writing x={22} y={64} rows={rows} />
      <path d="M-7 56V22C-7 -60 167 -60 167 22V56" {...pen} strokeWidth={9} className="stroke-ink" />
      <rect x={-20} y={40} width={27} height={54} rx={12} strokeWidth={3.5} className="fill-correction stroke-ink" />
      <rect x={153} y={40} width={27} height={54} rx={12} strokeWidth={3.5} className="fill-correction stroke-ink" />
    </g>
  );
}

const SAME = [[40, 28, 34], [24, 52, 22], [58, 40]], LAST = [[36, 20, 44], [70, 26], [30, 44]];

/** Two transcripts of one sound. They match, except for one word. */
export function Listeners({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 640 300" aria-hidden className={className}>
      <Sound x={12} y={160} sizes={[6, 14, 30, 48, 26, 40, 18]} />
      <Listener x={118} y={52} tilt={-4} rows={[...SAME, [34, -46, 24], ...LAST]} />
      <Sound x={306} y={160} sizes={[16, 38, 24]} />
      <Listener x={362} y={52} tilt={4} rows={[...SAME, [34, -22, 48], ...LAST]} />
      <Sound x={566} y={160} sizes={[18, 40, 26, 48, 30, 14, 6]} />
    </svg>
  );
}

/** Two clean pages laid side by side, and the one word that needs an ear, ringed by hand on both. */
export function TwoPages({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 230" aria-hidden className={className}>
      <g transform="rotate(-5 140 130)">
        <rect x={34} y={22} width={206} height={220} rx={14} strokeWidth={3} className={PAGE} />
        <Writing x={58} y={50} rows={[[60, 38, 44], [34, 70, 30], [52, -56, 32], [80, 36, 22], [44, 62], [70, 24, 40]]} gap={27} height={9} />
      </g>
      <g transform="rotate(4 380 130)">
        <rect x={282} y={22} width={206} height={220} rx={14} strokeWidth={3} className={PAGE} />
        <Writing x={306} y={50} rows={[[60, 38, 44], [34, 70, 30], [52, -34, 54], [80, 36, 22], [44, 62], [70, 24, 40]]} gap={27} height={9} />
      </g>
      <g {...pen} strokeWidth={3.5} className="stroke-correction">
        <path pathLength={1} className="draw" d="M186 92C162 80 110 88 104 108C98 130 168 134 192 118C208 106 196 94 172 88" />
        <path pathLength={1} className="draw" d="M202 104C250 70 300 74 350 100" />
        <path pathLength={1} className="draw" d="M414 96C396 84 356 90 352 108C348 128 404 132 418 116C426 104 416 94 398 90" />
      </g>
    </svg>
  );
}

/** A laptop doing its own listening, with its cable out of the wall. */
export function Unplugged({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 560 270" aria-hidden className={className}>
      <rect x={64} y={14} width={300} height={190} rx={16} strokeWidth={3.5} className={PAGE} />
      <path d="M36 222H392L376 246H52Z" strokeWidth={3.5} strokeLinejoin="round" className={PAGE} />
      <path d="M188 222H240" {...pen} strokeWidth={3.5} className="stroke-ink" />
      <Sound x={98} y={108} sizes={[5, 12, 26, 44, 30, 52, 38, 20, 46, 28, 12]} />
      <path d="M222 112C262 112 296 100 310 74C322 50 300 36 288 46C270 62 292 128 336 158" {...pen} strokeWidth={7} pathLength={1} className="draw stroke-correction" />
      <path d="M392 236C432 240 446 218 428 200C408 180 440 158 462 176" {...pen} strokeWidth={4} className="stroke-ink" />
      <g transform="translate(462 176) rotate(-32)">
        <rect x={0} y={-13} width={30} height={26} rx={7} strokeWidth={3.5} className="fill-correction stroke-ink" />
        <path d="M32 -6H42M32 6H42" {...pen} strokeWidth={4} className="stroke-ink" />
      </g>
      <g transform="translate(516 92)">
        <rect x={-24} y={-26} width={48} height={52} rx={11} strokeWidth={3.5} className={PAGE} />
        <path d="M-7 -6V6M7 -6V6" {...pen} strokeWidth={5} className="stroke-ink" />
      </g>
      <path d="M488 134L482 126M502 140L501 130M476 148L466 144" {...pen} strokeWidth={3.5} className="stroke-ink/50" />
    </svg>
  );
}

/** An open microphone, nobody near it, and a sentence all the same. */
export function EmptyMic({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 260" aria-hidden className={className}>
      <path d="M18 246H214" {...pen} strokeWidth={4} className="stroke-ink" />
      <path d="M116 246V196" {...pen} strokeWidth={5} className="stroke-ink" />
      <path d="M62 112V126C62 204 170 204 170 126V112" {...pen} strokeWidth={5} className="stroke-ink" />
      <rect x={82} y={34} width={68} height={128} rx={34} strokeWidth={3.5} className={PAGE} />
      <path d="M100 74H132M100 94H132M100 114H132" {...pen} strokeWidth={4} className="stroke-ink/40" />
      <path d="M196 34H380C392 34 400 42 400 54V116C400 128 392 136 380 136H240L206 164V136H196C184 136 178 128 178 116V54C178 42 184 34 196 34Z" strokeWidth={3.5} strokeLinejoin="round" className={PAGE} />
      <Writing x={204} y={60} rows={[[52, 34, 60], [70, 28, 38]]} gap={26} height={10} />
      <path d="M196 80C240 64 330 96 372 74C388 64 376 48 364 56C350 68 366 112 392 124" {...pen} strokeWidth={5} pathLength={1} className="draw stroke-correction" />
    </svg>
  );
}

/** Every error in the test, counted by hand in fives. Ink was flagged. Red got past both models. */
export function Tally({ caught, missed, perRow = 7, className = "", label }: { caught: number; missed: number; perRow?: number; className?: string; label: string }) {
  const total = caught + missed, groups = Math.ceil(total / 5), rows = Math.ceil(groups / perRow), W = 66, H = 62;
  const paths = { caught: "", missed: "" };
  for (let i = 0; i < total; i++) {
    const group = Math.floor(i / 5), n = i % 5, x = (group % perRow) * W + 6, y = Math.floor(group / perRow) * H + 6, lean = ((i * 7) % 5) - 2;
    paths[i < caught ? "caught" : "missed"] += n < 4 ? `M${x + n * 12 + lean * 0.5} ${y + 1}L${x + n * 12 - lean * 0.4} ${y + 42}` : `M${x - 7} ${y + 34}L${x + 44} ${y + 8 + lean}`;
  }
  return (
    <svg viewBox={`0 0 ${perRow * W - 8} ${rows * H - 8}`} role="img" aria-label={label} className={className}>
      <path d={paths.caught} {...pen} strokeWidth={5} className="stroke-ink" />
      <path d={paths.missed} {...pen} strokeWidth={5} className="stroke-correction" />
    </svg>
  );
}

/** The sign, written large: a flat line, some sound, and the loop that takes a word out. */
export function Signature({ className = "" }: { className?: string }) {
  const beats = [10, 24, 16, 44, 70, 38, 92, 58, 110, 74, 40, 88, 52, 26, 60, 34];
  return (
    <svg viewBox="0 0 760 300" aria-hidden className={className}>
      <Sound x={16} y={150} sizes={beats} step={22} className="stroke-ink [&_path]:[stroke-width:9]" />
      <path d="M382 158C470 158 548 132 596 74C640 20 624 -44 574 -30C520 -14 520 78 550 158C574 224 610 276 690 286" transform="translate(0 6)" {...pen} strokeWidth={13} pathLength={1} className="draw stroke-correction" />
    </svg>
  );
}

/** The link to a session is its key, so here is a key cut from sound. */
export function KeyOfSound({ className = "" }: { className?: string }) {
  const teeth = [26, 44, 18, 58, 34, 70, 48, 24, 62, 38, 54, 20];
  return (
    <svg viewBox="0 0 560 250" aria-hidden className={className}>
      <path d="M196 118H536" {...pen} strokeWidth={15} className="stroke-ink" />
      <path d="M194 120C194 172 154 206 108 204C58 202 24 166 26 116C28 66 66 34 114 36C160 38 194 70 194 120Z" {...pen} strokeWidth={15} pathLength={1} className="draw stroke-correction" />
      <path d="M134 118C134 134 122 144 108 143C94 142 86 132 86 118C87 104 98 95 111 96C125 97 134 106 134 118Z" {...pen} strokeWidth={6} className="stroke-correction" />
      <g {...pen} strokeWidth={13} className="stroke-ink">{teeth.map((t, i) => <path key={i} d={`M${262 + i * 24} 122V${122 + t}`} />)}</g>
    </svg>
  );
}

/** The tape with a piece missing, for pages that aren't there. */
export function Gap({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 640 160" aria-hidden className={className}>
      <Sound x={14} y={80} sizes={[8, 20, 42, 60, 34, 52, 26, 44, 66, 40, 18, 30, 12]} step={15} />
      <path d="M222 80H420" {...pen} strokeWidth={4} strokeDasharray="1 13" className="stroke-ink/50" />
      <path d="M286 104L320 48L354 104" {...pen} strokeWidth={7} pathLength={1} className="draw stroke-correction" />
      <Sound x={446} y={80} sizes={[12, 30, 18, 40, 66, 44, 26, 52, 34, 60, 42, 20, 8]} step={15} />
    </svg>
  );
}
