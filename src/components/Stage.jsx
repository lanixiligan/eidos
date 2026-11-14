import { useEffect, useRef, useState } from 'react';
import { AlertIcon, CheckIcon, ImageIcon, PlayIcon, RedoIcon, ResetIcon, UndoIcon } from './icons.jsx';
import { ReferenceLayer } from './ReferenceLayer.jsx';
import { Segmented } from './Segmented.jsx';
import { TransitionPopover } from './TransitionPopover.jsx';

const SIDES = [
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
];

// The message strip over the hand: what the last action did, or how to move
// the view when nothing has happened yet. A new message shows at full
// strength, then settles unless it's a problem; the key restarts that.
function StatusStrip({ status }) {
  const StatusIcon = status.problem ? AlertIcon : CheckIcon;
  return (
    <div className="status-strip" role="status" aria-live="polite">
      {status.text ? (
        <p key={status.id} className={status.problem ? 'status is-problem' : 'status'}>
          <StatusIcon size={14} />
          <span>{status.text}</span>
        </p>
      ) : (
        <p className="status-hint">Drag to turn, middle-drag to move, scroll to zoom</p>
      )}
    </div>
  );
}

// Reference images start half see-through, so the hand shows through them
const START_OPACITY = 0.6;
const START_WIDTH = 260;

// The 3D hand (drawn into #stage by hand.js) with reference images over it,
// the message strip above and the toolbar under it: the pose's undo, redo
// and save, then the view. The images belong to this page only: they are not
// part of the pose and are never stored or uploaded.
export function Stage({ stageRef, status, history, onSave, side, onSideChange, numbers, onNumbersChange, onResetView, onReport, transition }) {
  const transitionBtn = useRef(null);
  const [transitionOpen, setTransitionOpen] = useState(false);

  const layerRef = useRef(null);
  const fileInput = useRef(null);
  const nextId = useRef(1);
  const [references, setReferences] = useState([]);
  const urls = useRef(new Set());

  useEffect(() => {
    const open = urls.current;
    return () => open.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function addReferences(files) {
    const images = files.filter((file) => file.type.startsWith('image/'));
    const layerWidth = layerRef.current.clientWidth;
    const added = images.map((file, i) => {
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      const offset = 16 + ((references.length + i) % 8) * 24; // so a new one doesn't hide the last
      return { id: nextId.current++, name: file.name, url, x: offset, y: offset, width: Math.min(START_WIDTH, layerWidth / 2), opacity: START_OPACITY };
    });
    setReferences((list) => [...list, ...added]);
    const skipped = files.length - images.length;
    if (added.length) onReport(`Added ${added.length} reference image(s). Drag to move, corner to resize.${skipped ? ` Skipped ${skipped} that weren't images.` : ''}`, skipped > 0);
    else onReport("That isn't an image: choose a PNG, JPG or WebP file.", true);
  }

  const changeReference = (id, patch) => setReferences((list) => list.map((item) => (item.id === id ? { ...item, ...patch } : item)));

  function removeReference(id) {
    const gone = references.find((item) => item.id === id);
    URL.revokeObjectURL(gone.url);
    urls.current.delete(gone.url);
    setReferences((list) => list.filter((item) => item.id !== id));
  }

  return (
    <main className="stage-wrap">
      <div className="stage-area">
        <div id="stage" ref={stageRef} />
        <ReferenceLayer layerRef={layerRef} images={references} onChange={changeReference} onRemove={removeReference} />
      </div>

      <StatusStrip status={status} />

      <div className="stage-toolbar" role="toolbar" aria-label="Pose and view">
        <button className="btn btn-icon" type="button" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!history.canUndo} onClick={history.undo}>
          <UndoIcon />
        </button>
        <button className="btn btn-icon" type="button" aria-label="Redo" title="Redo (Ctrl+Shift+Z)" disabled={!history.canRedo} onClick={history.redo}>
          <RedoIcon />
        </button>
        <button className="btn btn-primary save-btn" type="button" title="Save pose in this browser (Ctrl+S)" onClick={onSave}>
          Save
        </button>
        <span className="toolbar-rule" aria-hidden="true" />
        <Segmented label="Hand" options={SIDES} value={side} onChange={onSideChange} />
        <button className="btn" type="button" aria-pressed={numbers} title="Show a number on each fingertip" onClick={() => onNumbersChange(!numbers)}>
          Numbers
        </button>
        <button
          id="transition-btn"
          ref={transitionBtn}
          className="btn"
          type="button"
          popoverTarget="transition-popover"
          aria-expanded={transitionOpen}
          title="Transition settings: play one pose into another"
        >
          <PlayIcon />
          <span className="btn-label">Transition</span>
        </button>
        <button id="reference-btn" className="btn" type="button" title="Add a reference image over the hand" onClick={() => fileInput.current.click()}>
          <ImageIcon />
          <span className="btn-label">Reference</span>
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            addReferences([...e.target.files]);
            e.target.value = ''; // so choosing the same file again works
          }}
        />
        <button className="btn btn-icon" type="button" aria-label="Reset view" title="Reset view" onClick={onResetView}>
          <ResetIcon />
        </button>
      </div>

      <TransitionPopover id="transition-popover" anchorRef={transitionBtn} onOpenChange={setTransitionOpen} {...transition} />
    </main>
  );
}
