export function prefersCalm(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface Point { x: number; y: number }

/** Punto de un elemento en la pantalla; `fx` y `fy` van de 0 a 1. */
export function pointOf(element: Element, fx = 0.5, fy = 0.5): Point {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width * fx, y: box.top + box.height * fy };
}

/**
 * Lanza una chispa. Con `lift` sube ese alto y cae en el destino; sin él, se apaga al llegar.
 */
export function flySpark(from: Point, to: Point, duration: number, lift = 0): Promise<void> {
  return new Promise((resolve) => {
    const spark = document.createElement('div');
    spark.className = 'spark';
    spark.setAttribute('aria-hidden', 'true');
    const dot = document.createElement('i');
    spark.append(dot);
    document.body.append(spark);
    spark.animate(
      { translate: [`${from.x}px 0`, `${to.x}px 0`] },
      { duration, easing: 'linear', fill: 'both' },
    );
    const flight = dot.animate(
      {
        translate: [`0 ${from.y}px`, `0 ${Math.min(from.y, to.y) - lift}px`, `0 ${to.y}px`],
        scale: ['1.2', '1', '0.5'],
        opacity: [1, 1, lift ? 1 : 0],
        easing: ['cubic-bezier(.2,.7,.5,1)', 'cubic-bezier(.5,0,.9,.5)', 'linear'],
      },
      { duration, fill: 'both' },
    );
    flight.onfinish = flight.oncancel = () => {
      spark.remove();
      resolve();
    };
  });
}
