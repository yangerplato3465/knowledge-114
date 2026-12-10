import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { gameEntrances } from '../content/gameEntrances';
import '../styles/lobby-games.css';

const base = import.meta.env.BASE_URL;
const art = base + 'assets/images/site/lobby-';
const tolerance = 2;

function stops(rail: HTMLUListElement) {
  const maximum = rail.scrollWidth - rail.clientWidth;
  const left = rail.firstElementChild?.getBoundingClientRect().left ?? 0;
  const scale = rail.getBoundingClientRect().width / rail.offsetWidth || 1;
  return Array.from(rail.children, card => Math.min(maximum, (card.getBoundingClientRect().left - left) / scale));
}

export default function LobbyGames() {
  const title = useRef<HTMLHeadingElement>(null);
  const rail = useRef<HTMLUListElement>(null);
  const drag = useRef<{ pointer: number; startX: number; left: number; zoom: number; moved: boolean } | null>(null);
  const skipClick = useRef(false);
  const [position, setPosition] = useState({ previous: false, next: false });

  function updatePosition() {
    const list = rail.current;
    if (!list) return;
    const previous = list.scrollLeft > tolerance;
    const next = list.scrollLeft + list.clientWidth < list.scrollWidth - tolerance;
    setPosition(current => current.previous === previous && current.next === next ? current : { previous, next });
  }

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    if (!rail.current) return;
    updatePosition();
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(updatePosition);
    observer?.observe(rail.current);
    return () => observer?.disconnect();
  }, []);

  function move(direction: -1 | 1) {
    const list = rail.current;
    if (!list) return;
    const positions = stops(list);
    if (direction < 0) positions.reverse();
    const left = positions.find(stop => direction * (stop - list.scrollLeft) > tolerance);
    if (left !== undefined) list.scrollTo({ left });
  }

  function startDrag(event: PointerEvent<HTMLUListElement>) {
    skipClick.current = false;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const list = event.currentTarget;
    drag.current = {
      pointer: event.pointerId, startX: event.clientX, left: list.scrollLeft,
      zoom: list.getBoundingClientRect().width / list.offsetWidth || 1, moved: false,
    };
  }

  function updateDrag(event: PointerEvent<HTMLUListElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    const delta = event.clientX - state.startX;
    const list = event.currentTarget;
    if (!state.moved && Math.abs(delta) < 7) return;
    if (!state.moved) {
      state.moved = true;
      list.dataset.dragging = '';
      list.setPointerCapture(event.pointerId);
    }
    list.scrollLeft = state.left - delta / state.zoom;
  }

  function endDrag(event: PointerEvent<HTMLUListElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    drag.current = null;
    if (!state.moved) return;
    skipClick.current = true;
    const list = event.currentTarget;
    const position = list.scrollLeft;
    const nearest = stops(list).reduce((best, stop) =>
      Math.abs(stop - position) < Math.abs(best - position) ? stop : best, 0);
    delete list.dataset.dragging;
    list.scrollTo({ left: nearest });
  }

  return <section className="lobby-games" aria-labelledby="games"
    style={{ '--game-button-art': `url("${art}game-button-v1.webp")` } as CSSProperties}>
    <header className="lobby-games-header">
      <a className="lobby-game-button lobby-games-back" href="#main">
        <span className="lobby-game-button-arrow" aria-hidden="true" />返回
      </a>
      <h2 id="games" ref={title} tabIndex={-1}>學習小遊戲</h2>
      <div className="lobby-games-controls">
        <button className="lobby-game-button" type="button" disabled={!position.previous} onClick={() => move(-1)} aria-label="上一張遊戲卡">
          <span className="lobby-game-button-arrow" aria-hidden="true" />
        </button>
        <button className="lobby-game-button" type="button" disabled={!position.next} onClick={() => move(1)} aria-label="下一張遊戲卡">
          <span className="lobby-game-button-arrow" data-right aria-hidden="true" />
        </button>
      </div>
    </header>
    <ul className="lobby-games-list" ref={rail} onScroll={updatePosition}
      onPointerDown={startDrag} onPointerMove={updateDrag} onPointerUp={endDrag}
      onPointerCancel={endDrag} onLostPointerCapture={endDrag}
      onPointerLeave={event => { if (!drag.current?.moved) endDrag(event); }}
      onDragStart={event => event.preventDefault()}
      onClickCapture={event => { if (skipClick.current && event.detail !== 0) event.preventDefault(); }}>
      {gameEntrances.map(({ title, path, lobbyPreview }) => <li key={path}>
        <a className="lobby-game-card" href={base + 'pages/' + path + '.html'}
          style={{ '--game-paper': `url("${art}${path}-paper-v1.webp")` } as CSSProperties}>
          <img src={art + lobbyPreview} alt="" width="432" height="270" decoding="async" draggable={false} />
          <strong>{title}</strong>
        </a>
      </li>)}
    </ul>
  </section>;
}
