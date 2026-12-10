import { useEffect, useRef, useState } from 'react';
import type { AnimationItem } from 'lottie-web';

export function ProcessLottie() {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let disposed = false;
    let started = false;
    let animation: AnimationItem | undefined;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const showStill = () => {
      if (!animation) return;
      animation.goToAndStop(Math.max(0, animation.totalFrames - 1), true);
    };
    const onMotionChange = () => {
      if (motion.matches) showStill();
      else animation?.play();
    };
    const load = async () => {
      if (started || disposed) return;
      started = true;
      try {
        const { default: lottie } = await import('lottie-web');
        if (disposed) return;
        animation = lottie.loadAnimation({
          container: element,
          renderer: 'svg',
          loop: true,
          autoplay: false,
          path: import.meta.env.BASE_URL + 'Frame%201.json',
          rendererSettings: { preserveAspectRatio: 'xMidYMid meet' },
        });
        animation.addEventListener('DOMLoaded', () => {
          if (disposed) return;
          if (motion.matches) showStill();
          else animation?.play();
        });
        animation.addEventListener('data_failed', () => {
          if (!disposed) setFailed(true);
        });
        animation.addEventListener('error', () => {
          if (!disposed) setFailed(true);
        });
      } catch {
        if (!disposed) setFailed(true);
      }
    };
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer?.disconnect();
        void load();
      }
    }, { threshold: 0.15 });
    if (observer) observer.observe(element);
    else void load();
    motion.addEventListener('change', onMotionChange);
    return () => {
      disposed = true;
      observer?.disconnect();
      motion.removeEventListener('change', onMotionChange);
      animation?.destroy();
    };
  }, []);

  if (failed) return null;
  return (
    <div className="awlp-process-lottie" role="img" aria-label="Illustration AutoWorker : publications Meta, échanges avec les clients et suivi des paiements.">
      <div className="awlp-process-lottie-stage" ref={container} aria-hidden="true" />
    </div>
  );
}
