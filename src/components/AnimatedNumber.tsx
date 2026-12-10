import { useEffect, useRef, useState } from 'react';
import { formatMoney } from '../services/api';

interface AnimatedNumberProps {
  value: number | null | undefined;
  currency?: 'EUR' | 'MGA';
  formatter?: (value: number) => string;
}

export function AnimatedNumber({ value, currency, formatter }: AnimatedNumberProps) {
  const [displayed, setDisplayed] = useState(0);
  const current = useRef(0);

  useEffect(() => {
    if (value == null || !Number.isFinite(value)) return;
    const target = value;
    const from = current.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let start: number | undefined;

    const tick = (now: number) => {
      start ??= now;
      const progress = motion.matches || from === target ? 1 : Math.min((now - start) / 900, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = progress === 1 ? target : from + (target - from) * eased;
      current.current = next;
      setDisplayed(next);
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [value]);

  if (value == null || !Number.isFinite(value)) return <span>—</span>;
  const format = (number: number) => formatter ? formatter(number) : currency
    ? formatMoney(number, currency)
    : Math.round(number).toLocaleString('fr-FR');

  return (
    <>
      <span aria-hidden="true">{format(displayed)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  );
}
