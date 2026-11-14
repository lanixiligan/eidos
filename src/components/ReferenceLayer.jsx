import { useRef } from 'react';
import { CloseIcon } from './icons.jsx';

// How much of an image must stay inside the stage, so it can't be lost
const KEEP_IN_VIEW = 48;
const MIN_WIDTH = 60;
const MAX_TRANSPARENCY = 90;
const NUDGE = 8;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// One reference image: drag it to move it, drag the corner to resize it, and
// set how see-through it is. Hover or focus it for its controls. The arrow
// keys nudge a focused image (Shift for bigger steps) and Delete removes it.
function ReferenceImage({ image, layerRef, onChange, onRemove }) {
  const drag = useRef(null);

  const move = (item, x, y) => {
    const layer = layerRef.current;
    onChange(image.id, {
      x: clamp(x, KEEP_IN_VIEW - item.offsetWidth, layer.clientWidth - KEEP_IN_VIEW),
      y: clamp(y, KEEP_IN_VIEW - item.offsetHeight, layer.clientHeight - KEEP_IN_VIEW),
    });
  };

  const onPointerDown = (e) => {
    if (e.button !== 0 || e.target.closest('.ref-bar')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { pointer: e.pointerId, fromX: e.clientX, fromY: e.clientY, x: image.x, y: image.y };
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (d?.pointer === e.pointerId) move(e.currentTarget, d.x + e.clientX - d.fromX, d.y + e.clientY - d.fromY);
  };
  const endDrag = () => {
    drag.current = null;
  };

  // The corner handle has its own drag, so the image doesn't start moving
  const resize = useRef(null);
  const onResizeDown = (e) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    resize.current = { pointer: e.pointerId, fromX: e.clientX, width: image.width };
  };
  const onResizeMove = (e) => {
    const r = resize.current;
    if (r?.pointer === e.pointerId) onChange(image.id, { width: Math.max(MIN_WIDTH, r.width + e.clientX - r.fromX) });
  };
  const endResize = () => {
    resize.current = null;
  };

  const onKeyDown = (e) => {
    if (e.target !== e.currentTarget) return; // the slider keeps its own keys
    const step = e.shiftKey ? NUDGE * 4 : NUDGE;
    const nudge = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (nudge) {
      e.preventDefault(); // so ← and → don't also step through the board
      move(e.currentTarget, image.x + nudge[0], image.y + nudge[1]);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      onRemove(image.id);
    }
  };

  const transparency = Math.round((1 - image.opacity) * 100);
  const sliderId = `ref-transparency-${image.id}`;

  return (
    <div
      className="ref"
      tabIndex={0}
      role="group"
      aria-label={`Reference image ${image.name}`}
      style={{ left: image.x, top: image.y, width: image.width }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
    >
      <img src={image.url} alt="" draggable={false} style={{ opacity: image.opacity }} />
      <div className="ref-bar">
        <label className="ref-label" htmlFor={sliderId}>
          Transparency
        </label>
        <input
          id={sliderId}
          className="joint-range"
          type="range"
          min={0}
          max={MAX_TRANSPARENCY}
          step={5}
          value={transparency}
          style={{ '--fill': `${(transparency / MAX_TRANSPARENCY) * 100}%` }}
          onChange={(e) => onChange(image.id, { opacity: 1 - e.target.valueAsNumber / 100 })}
        />
        <output className="ref-value" htmlFor={sliderId}>
          {transparency}%
        </output>
        <button className="btn btn-icon" type="button" aria-label={`Remove ${image.name}`} title="Remove image" onClick={() => onRemove(image.id)}>
          <CloseIcon />
        </button>
      </div>
      <span
        className="ref-resize"
        aria-hidden="true"
        onPointerDown={onResizeDown}
        onPointerMove={onResizeMove}
        onPointerUp={endResize}
        onPointerCancel={endResize}
      />
    </div>
  );
}

// Reference images laid over the 3D hand. The layer itself lets clicks
// through to the hand; only the images catch them.
export function ReferenceLayer({ layerRef, images, onChange, onRemove }) {
  return (
    <div className="reference-layer" ref={layerRef}>
      {images.map((image) => (
        <ReferenceImage key={image.id} image={image} layerRef={layerRef} onChange={onChange} onRemove={onRemove} />
      ))}
    </div>
  );
}
