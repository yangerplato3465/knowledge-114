import { useEffect, useState } from 'react';
import { LoadingStatus } from '../../components/Feedback';
import { SiteHeader } from '../../components/SiteHeader';
import '../../styles/activity-trail.css';

interface DetectiveCaseProps { gameId: 'owl'; caseFile: 'golden-owl' }
const activitiesHref = `${import.meta.env.BASE_URL}pages/activities.html#games`;

export function DetectiveCase({ gameId, caseFile }: DetectiveCaseProps) {
  const [loadError, setLoadError] = useState(false);
  useEffect(() => {
    setLoadError(false);
    let active = true;
    window.DETECTIVE_GAME_ID = gameId;
    const data = document.createElement('script');
    data.src = `${import.meta.env.BASE_URL}assets/js/detective/cases/${caseFile}.js`;
    const engine = document.createElement('script');
    engine.type = 'module';
    engine.src = `${import.meta.env.BASE_URL}assets/js/detective/engine.js`;
    const startEngine = () => { if (active) document.body.append(engine); };
    const fail = () => { if (active) setLoadError(true); };
    data.addEventListener('load', startEngine, { once: true });
    data.addEventListener('error', fail, { once: true });
    engine.addEventListener('error', fail, { once: true });
    document.body.append(data);
    return () => {
      active = false;
      data.removeEventListener('load', startEngine);
      data.removeEventListener('error', fail);
      engine.removeEventListener('error', fail);
      data.remove();
      engine.remove();
    };
  }, [caseFile, gameId]);
  return <><SiteHeader navigation current="activities" />
    <div className="game-shell">
      <div className="game-bar activity-trail">
        <a href={activitiesHref} className="back-link">← 回互動學習</a>
        <h1>偵探事件簿</h1>
        <button type="button" id="detectiveRestart" className="game-restart" hidden>重新開始</button>
      </div>
      <div id="gameContainer">
        <LoadingStatus id="gameLoading" className="game-loading">{loadError ? '案件載入失敗，請重新整理後再試。' : '正在載入案件卷宗…'}</LoadingStatus>
        <div id="detectiveStatus" className="detective-live" role="status" aria-live="polite" />
        <p id="detectiveSaveStatus" className="game-save-status" role="status" hidden />
        <a href={activitiesHref} className="game-canvas-back" aria-label="從遊戲畫面回互動學習">← 回互動學習</a>
      </div>
    </div>
  </>;
}

declare global { interface Window { DETECTIVE_GAME_ID?: string } }
