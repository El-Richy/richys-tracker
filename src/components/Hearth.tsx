import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { flySpark, pointOf, prefersCalm } from '../lib/sparks';
import { coalsFor, flameHeight, flamePath, litCoals } from '../utils/hearthShape';

export interface HearthHandle {
  /** Una chispa sale del elemento y, al llegar, la fogata crece. */
  spark: (from: Element) => void;
}

interface HearthProps {
  lit: number;
  total: number;
  ref?: Ref<HearthHandle>;
  className?: string;
  /** Texto bajo el fuego. Recibe los hábitos que ya encendieron: espera a la chispa. */
  children?: (shown: number) => ReactNode;
}

const FLAMES = [
  { width: 1, height: 1, lean: 1, fill: 'rgb(var(--accent-rgb))' },
  { width: 0.68, height: 0.68, lean: 0.7, fill: 'rgb(var(--flame-mid-rgb))' },
  { width: 0.38, height: 0.38, lean: 0.4, fill: 'rgb(var(--flame-core-rgb))' },
];

/** La fogata del día: un resorte la mueve cuando algo cambia y después descansa. */
export function Hearth({ lit, total, ref, className = '', children }: HearthProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const flamesRef = useRef<SVGGElement>(null);
  const [shown, setShown] = useState(lit);
  const latest = useRef({ lit, total });
  latest.current = { lit, total };
  const flying = useRef(0);
  const sim = useRef({ height: flameHeight(lit, total), speed: 0, stir: 0, clock: 0, goal: 0, until: 0, last: 0, frame: 0 });

  const paint = useCallback(() => {
    const { height, stir, clock } = sim.current;
    FLAMES.forEach((flame, i) => {
      const h = Math.max(0, height * flame.height * (1 + Math.sin(clock * 5 + i * 1.9) * 0.035 * stir));
      const lean = Math.sin(clock * 3.4 + i) * height * 0.09 * flame.lean * stir;
      flamesRef.current?.children[i]?.setAttribute('d', flamePath((16 + height * 0.27) * flame.width, h, lean));
    });
  }, []);

  const wake = useCallback((ms: number) => {
    const s = sim.current;
    if (prefersCalm()) {
      s.height = s.goal;
      paint();
      return;
    }
    const step = (time: number) => {
      const dt = Math.min(0.032, (time - s.last) / 1000 || 0.016);
      s.last = time;
      s.speed += ((s.goal - s.height) * 150 - s.speed * 13) * dt;
      s.height += s.speed * dt;
      s.clock += dt;
      s.stir += ((time < s.until ? 1 : 0) - s.stir) * dt * 2.2;
      const resting = time > s.until && s.stir < 0.01 && Math.abs(s.speed) < 0.4 && Math.abs(s.goal - s.height) < 0.3;
      if (resting) {
        s.height = s.goal;
        s.stir = 0;
      }
      paint();
      s.frame = resting ? 0 : requestAnimationFrame(step);
    };
    s.until = performance.now() + ms;
    if (!s.frame) {
      s.last = performance.now();
      s.frame = requestAnimationFrame(step);
    }
  }, [paint]);

  useEffect(() => {
    if (flying.current === 0) setShown(lit);
  }, [lit]);

  useEffect(() => {
    sim.current.goal = flameHeight(shown, total);
    paint();
    wake(4200);
  }, [shown, total, paint, wake]);

  useEffect(() => {
    const s = sim.current;
    return () => {
      cancelAnimationFrame(s.frame);
      s.frame = 0;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    spark(from) {
      const svg = svgRef.current;
      if (!svg || prefersCalm()) return;
      const target = pointOf(svg, 0.5, 0.84);
      flying.current += 1;
      // Con la lista desplazada, la chispa se va por arriba de la pantalla.
      void flySpark(pointOf(from), { x: target.x, y: Math.max(-20, target.y) }, 520, 46).then(() => {
        flying.current -= 1;
        if (!svgRef.current) return;
        const now = latest.current;
        sim.current.speed += 170;
        setShown(now.lit);
        wake(4200);
        if (now.lit < now.total || flying.current > 0) return;
        const heart = pointOf(svgRef.current);
        for (let i = 0; i < 16; i++) {
          window.setTimeout(() => {
            void flySpark(
              { x: heart.x + ((i % 5) - 2) * 12, y: heart.y },
              { x: heart.x + Math.sin(i * 2.4) * 150, y: heart.y - 150 - (i % 4) * 24 },
              1100,
            );
          }, i * 55);
        }
      });
    },
  }), [wake]);

  const coals = useMemo(() => coalsFor(total), [total]);
  const burning = litCoals(shown, total);

  return (
    <div className={`text-center ${className}`}>
      <svg
        ref={svgRef}
        viewBox="0 0 340 222"
        role="img"
        aria-label="Fogata que crece con los hábitos de hoy"
        className="block max-h-[250px] w-full overflow-visible"
      >
        <g ref={flamesRef}>
          {FLAMES.map((flame) => <path key={flame.fill} fill={flame.fill} />)}
        </g>
        {coals.map(({ x, y, rx, ry, tilt }, i) => (
          <g key={i}>
            <ellipse
              cx={x}
              cy={y}
              rx={rx}
              ry={ry}
              transform={`rotate(${tilt} ${x} ${y})`}
              fill={i < burning ? 'rgb(var(--coal-rgb))' : '#2b2019'}
              className="transition-[fill] duration-500"
            />
            <path
              d={`M${x - rx * 0.5} ${y - 2}q${rx * 0.4} 5 ${rx * 0.9} -1`}
              fill="none"
              stroke="#120c08"
              strokeWidth={2.5}
              strokeLinecap="round"
            />
          </g>
        ))}
      </svg>
      {children?.(shown)}
    </div>
  );
}
