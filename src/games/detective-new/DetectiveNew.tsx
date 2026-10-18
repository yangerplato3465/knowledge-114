import { useEffect, useReducer, useRef, useState } from 'react';
import { SiteHeader } from '../../components/SiteHeader';
import { ActivityTrail } from '../../components/ActivityTrail';
import { createDetectiveScene, HOTSPOTS, type DetectiveScene } from './scene';
import { museumArtUrl, portraitUrl } from './art';
import { availableHotspots, CAST, currentLine, DETAILS, initialPrologue, nextLabel, NOTES, prologueReducer,
  sceneLocation, type HotspotId } from './prologue';
import { StoryDialog } from './StoryDialog';
import { ChapterOverlays, ChapterNotebook, ChapterHotspots } from './ChapterView';
import { chapterGoal, chapterModal, type ChapterAction } from './chapter1';
import './detective-new.css';


export function DetectiveNew() {
  const host = useRef<HTMLDivElement>(null), scene = useRef<DetectiveScene | null>(null);
  const shell = useRef<HTMLElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const fullIntent = useRef(false), mounted = useRef(false), nativeFull = useRef(false);
  const [state, dispatch] = useReducer(prologueReducer, undefined, initialPrologue);
  const latest = useRef(state); latest.current = state;
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const reducedRef = useRef(reduced); reducedRef.current = reduced;

  useEffect(() => {
    mounted.current = true;
    const target = shell.current;
    const sync = () => {
      const owns = document.fullscreenElement === target;
      if (owns) {
        nativeFull.current = true;
        if (!fullIntent.current) { void document.exitFullscreen?.().catch(() => {}); return; }
        setFullscreen(true);
      } else if (nativeFull.current) {
        nativeFull.current = false; fullIntent.current = false; setFullscreen(false);
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !document.fullscreenElement) {
        fullIntent.current = false; setFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', sync); window.addEventListener('keydown', escape);
    return () => {
      mounted.current = false; fullIntent.current = false;
      document.removeEventListener('fullscreenchange', sync); window.removeEventListener('keydown', escape);
      if (document.fullscreenElement === target) void document.exitFullscreen?.().catch(() => {});
    };
  }, []);
  useEffect(() => {
    if (!fullscreen) return;
    const previous = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [fullscreen]);
  const toggleFullscreen = async () => {
    const target = shell.current!;
    fullIntent.current = !fullIntent.current; setFullscreen(fullIntent.current);
    if (!fullIntent.current) {
      if (document.fullscreenElement === target) await document.exitFullscreen?.().catch(() => {
        if (mounted.current && document.fullscreenElement === target) { fullIntent.current = true; setFullscreen(true); }
      });
      return;
    }
    try {
      await target.requestFullscreen?.();
      // 快速退出或離場時，晚到的原生全螢幕不可重新佔住畫面。
      if ((!mounted.current || !fullIntent.current) && document.fullscreenElement === target) await document.exitFullscreen?.();
    } catch { /* 不支援或被瀏覽器拒絕時，保留可退出的滿版模式。 */ }
  };

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(preference.matches);
    preference.addEventListener('change', change);
    return () => preference.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    const controller = new AbortController(); let active = true;
    setStatus('loading');
    const timeout = window.setTimeout(() => controller.abort(), 40000);
    void createDetectiveScene(host.current!, controller.signal, target => {
      if (active) dispatch({ type: 'inspect', target });
    }).then(created => {
      if (!active || controller.signal.aborted) { created.destroy(); return; }
      window.clearTimeout(timeout); scene.current = created;
      created.setState(latest.current); created.setReducedMotion(reducedRef.current); setStatus('ready');
    }).catch(() => { if (active) setStatus('error'); }).finally(() => window.clearTimeout(timeout));
    return () => {
      active = false; controller.abort(); window.clearTimeout(timeout);
      scene.current?.destroy(); scene.current = null;
    };
  }, [attempt]);
  useEffect(() => { scene.current?.setState(state); }, [state]);
  useEffect(() => { scene.current?.setReducedMotion(reduced); }, [reduced]);

  const chapter = state.chapter;
  const sendChapter = (action: ChapterAction) => dispatch({ type: 'chapter', action });
  const line = currentLine(state), modal = state.notebook || !!state.detail || !!(chapter && chapterModal(chapter));
  const hotspots = availableHotspots(state);
  const inspect = (target: HotspotId) => dispatch({ type: 'inspect', target });
  const scriptBeat = chapter ? !!chapter.talk : !['explore', 'lamp', 'complete'].includes(state.beat);
  const closeNotebook = () => dispatch({ type: 'notebook', open: false });
  const ready = status === 'ready';
  return <><SiteHeader navigation current="activities" />
    <ActivityTrail title="偵探米洛與午夜博物館" category="detective" status="序幕與第一章" />
    <main ref={shell} className={`dn-game${fullscreen ? ' dn-fullscreen' : ''}${chapter ? ' dn-chapter' : ''}${chapter?.room === 'exhibit' ? ' dn-exhibit' : ''}`} aria-label={`偵探米洛與午夜博物館，${chapter ? '第一章' : '序幕'}`}>
      <div className="dn-rotated"><div className="dn-stage">
        <div ref={host} className="dn-pixi-host" aria-hidden="true" />
        <div className="dn-scene-ui" inert={modal || !ready}>
          <header className="dn-scene-heading">
            <div><p className="dn-eyebrow">{chapter ? '第一章 · 大廳的兩個圓圈' : '序幕 · 門廊的小燈'}</p><h1>午夜博物館</h1>
              <p className="dn-location">河畔博物館 · {chapter?.room === 'exhibit' ? '分類展台' : sceneLocation(state) === 'porch' ? '門廊' : '大廳'}</p></div>
            <div className="dn-tools">
              <a href={`${import.meta.env.BASE_URL}pages/activities.html#detective`} aria-label="離開遊戲，回線索座">離開</a>
              <button type="button" aria-pressed={fullscreen} onClick={() => { void toggleFullscreen(); }}>
                {fullscreen ? '退出全螢幕' : '全螢幕'}</button>
              <button type="button" aria-pressed={reduced} onClick={() => setReduced(value => !value)}>
                {reduced ? '動態已減少' : '減少動態'}</button>
              {chapter && <button type="button" onClick={() => sendChapter({ type: 'help' })}>問露米</button>}
              <button className="dn-notebook-button" type="button" onClick={() => dispatch({ type: 'notebook', open: true })}>
                偵探筆記{state.notes.length > 0 && <span className="dn-note-count">{state.notes.length + (chapter?.notes.length ?? 0)}</span>}</button>
            </div>
          </header>
          {ready && <>
            {chapter && !state.notebook && <ChapterHotspots state={chapter} send={sendChapter} focus={id => scene.current?.focusHotspot(id)} />}
            <div className="dn-hotspots" aria-label="場景中可以查看的地方">
              {hotspots.map(id => { const hit = HOTSPOTS[id]; return <button key={id} className={`dn-hotspot dn-hotspot-${id}`} type="button"
                aria-label={hit.label} onClick={() => inspect(id)}
                onFocus={() => scene.current?.focusHotspot(id)} onBlur={() => scene.current?.focusHotspot(null)}
                style={{ left: `${hit.x / 9.6}%`, top: `${hit.y / 6}%`, width: `${hit.w / 9.6}%`, height: `${hit.h / 6}%` }}>
                <span className="dn-hotspot-caption">{hit.label}</span></button>; })}
            </div>
            {state.dialogueOpen ? <section className="dn-dialogue" aria-label="故事對話">
              {line.speaker && <div className="dn-portrait" aria-hidden="true"><img src={portraitUrl(line.speaker)} alt="" /></div>}
              <div className="dn-words"><div className="dn-speaker">{line.speaker ? CAST[line.speaker].name : '這一夜'}
                <button type="button" className="dn-collapse" onClick={() => dispatch({ type: 'toggle-dialogue' })} aria-label="收起對話框">收起 ▾</button></div>
                <p key={chapter ? `${chapter.talk}-${chapter.line}` : `${state.beat}-${state.line}`} aria-live="polite" aria-atomic="true">{line.text}</p>
                <div className="dn-dialogue-footer"><span className="dn-reading-hint">慢慢看，準備好再繼續。</span>
                  {scriptBeat && <button type="button" className="dn-next" onClick={() => chapter ? sendChapter({ type: 'next' }) : dispatch({ type: 'next' })}>{chapter ? '繼續' : nextLabel(state)} <span aria-hidden="true">→</span></button>}
                  {!chapter && state.beat === 'complete' && <button type="button" className="dn-next" onClick={() => dispatch({ type: 'start-chapter' })}>開始第一章 →</button>}
                  {chapter && !chapter.talk && <div className="dn-chapter-actions">
                    {chapter.room === 'exhibit' ? <>
                      <button type="button" onClick={() => sendChapter({ type: 'inspect', target: 'back' })}>回大廳</button>
                      {!chapter.classified && <><button type="button" onClick={() => sendChapter({ type: 'reset' })}>重新擺放</button>
                        <button type="button" className="dn-next" onClick={() => sendChapter({ type: 'check' })}>看看分類</button></>}
                    </> : <button type="button" className="dn-next" onClick={() => dispatch({ type: 'notebook', open: true })}>{chapter.done ? '查看本章紀錄' : '整理調查紀錄'}</button>}
                  </div>}
                  {!chapter && !scriptBeat && state.beat !== 'complete' && <span className="dn-action-hint">點選場景裡有框線的地方</span>}
                </div>
              </div>
            </section> : <button className="dn-expand" type="button" onClick={() => dispatch({ type: 'toggle-dialogue' })}>展開對話 ▴</button>}
            {state.beat === 'complete' && !chapter && <p className="dn-end-tag">序幕完成 · 可以開始第一章</p>}
            {chapter?.done && <p className="dn-end-tag">第一章完成 · 下一站：工具室</p>}
          </>}
        </div>
        {!ready && <div className="dn-loading" role="status"><span className="dn-loading-lantern" aria-hidden="true">✦</span>
          <p>{status === 'loading' ? '正為你點亮博物館的小燈…' : '博物館場景沒有載入成功。再試一次吧。'}</p>
          {status === 'error' && <button type="button" onClick={() => setAttempt(value => value + 1)}>重新載入</button>}
          <a href={`${import.meta.env.BASE_URL}pages/activities.html#detective`}>回線索座</a>
        </div>}
        {ready && chapter && !state.notebook && <ChapterOverlays state={chapter} send={sendChapter} />}
        {ready && state.detail && <StoryDialog title={DETAILS[state.detail].title} onClose={() => dispatch({ type: 'close-detail' })}>
          <div className="dn-inspection">
            <div className={`dn-prop-closeup dn-prop-${state.detail}`} role="img"
              aria-label={state.detail === 'cloth' ? '藍色保護布的布角，有清楚的月牙補丁和縫線' : '舊黃銅羅盤，刻度旁有星星花紋'}
              style={{ backgroundImage: `url("${museumArtUrl('props.webp')}")` }} />
            <div><p>{DETAILS[state.detail].text}</p><button type="button" className="dn-next" onClick={() => dispatch({ type: 'close-detail' })}>
              {state.detail === 'label' ? '記下規則，繼續看看' : '看好了，繼續'}</button></div>
          </div>
        </StoryDialog>}
        {ready && state.notebook && <StoryDialog title="偵探筆記" onClose={closeNotebook}>
          {chapter && <ChapterNotebook state={chapter} send={sendChapter} close={closeNotebook} />}
          {!chapter && state.beat === 'complete' && <div className="dn-case-goal"><p className="dn-eyebrow">接下來要做的事</p>
            <p>找回羅盤、查清經過，把展覽需要的東西都準備好。</p><p>可以問問：布諾、奧利、菲恩。</p>
            <button type="button" className="dn-next" onClick={() => dispatch({ type: 'start-chapter' })}>開始第一章</button></div>}
          <h3>{chapter ? '序幕的觀察紀錄' : '我們看到、聽到的事'}</h3>
          {state.notes.length === 0 ? <p>現在還沒有記下觀察。先陪大家看看展覽吧。</p>
            : <ol className="dn-notes">{state.notes.map(id => <li key={id}><h4>{NOTES[id].title}</h4><p>{NOTES[id].text}</p></li>)}</ol>}
          <details className="dn-transcript"><summary>重看已經說過的對話</summary><ol>{state.history.map((entry, index) => <li key={index}>
            {entry.speaker && <strong>{CAST[entry.speaker].name}：</strong>}{entry.text}</li>)}</ol></details>
          <div className="dn-notebook-footer"><p>{chapter ? chapterGoal(chapter) : '看到的事可以隨時回來重讀。'}</p>
            <button type="button" onClick={() => dispatch({ type: 'restart' })}>{chapter ? '從序幕重新開始' : '重玩序幕'}</button></div>
        </StoryDialog>}
      </div></div>
    </main>
  </>;
}
