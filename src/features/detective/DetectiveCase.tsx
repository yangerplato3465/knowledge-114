import { useEffect, useState } from 'react';
import { LoadingStatus } from '../../components/Feedback';
import { GameReturnLink } from '../../components/GameReturnLink';
import { Icon } from '../../components/Icon';

interface DetectiveCaseProps { gameId: 'owl'; caseFile: 'golden-owl' }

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
  return <main className="game-shell" aria-label="偵探事件簿">
    <div id="gameContainer">
      <div className="game-canvas-actions">
        <GameReturnLink />
        <button type="button" id="detectiveRestart" className="game-frame-control" aria-label="重新開始" title="重新開始" hidden>
          <Icon name="restart" />
        </button>
      </div>
      <LoadingStatus id="gameLoading" className="game-loading">{loadError ? '案件載入失敗，請重新整理後再試。' : '正在載入案件卷宗…'}</LoadingStatus>
      <div id="detectiveStatus" className="detective-live" role="status" aria-live="polite" />
      <p id="detectiveSaveStatus" className="game-save-status" role="status" hidden />
    </div>
  </main>;
}

declare global { interface Window { DETECTIVE_GAME_ID?: string } }
