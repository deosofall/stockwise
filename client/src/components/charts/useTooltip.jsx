import { useCallback, useRef, useState } from 'react';

/**
 * Small hover/focus tooltip for the hand-built charts.
 *
 * const { containerRef, bind, tooltip } = useTooltip();
 * <div ref={containerRef} className="chart-area">
 *   <div {...bind(<b>Hello</b>)} />
 *   {tooltip}
 * </div>
 */
export default function useTooltip() {
  const containerRef = useRef(null);
  const [tip, setTip] = useState(null);

  const place = useCallback((clientX, clientY, content) => {
    const box = containerRef.current?.getBoundingClientRect();
    if (!box) return;
    setTip({ x: clientX - box.left, y: clientY - box.top, flip: clientX - box.left > box.width * 0.6, content });
  }, []);

  const bind = (content) => ({
    tabIndex: 0,
    onMouseMove: (e) => place(e.clientX, e.clientY, content),
    onMouseLeave: () => setTip(null),
    onFocus: (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      place(r.left + r.width / 2, r.top, content);
    },
    onBlur: () => setTip(null),
  });

  const tooltip = tip && (
    <div
      className={`chart-tooltip ${tip.flip ? 'chart-tooltip-left' : ''}`}
      style={{ left: tip.x, top: tip.y }}
      role="tooltip"
    >
      {tip.content}
    </div>
  );

  return { containerRef, bind, tooltip };
}
