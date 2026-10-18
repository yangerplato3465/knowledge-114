import { CAST } from './prologue';
import { portraitUrl } from './art';
import { CHAPTER_NOTES, TOPICS, chapterGoal, chapterHint, chapterHits, chapterMissing,
  type ChapterAction, type ChapterState, type TopicId } from './chapter1';
import { StoryDialog } from './StoryDialog';

type Props = { state: ChapterState; send(action: ChapterAction): void };
export function ChapterHotspots({ state, send, focus }: Props & { focus(id: string | null): void }) {
  return <div className="dn-hotspots" aria-label="第一章可以調查的地方">
    {chapterHits(state).map(hit => <button key={hit.id} type="button" className="dn-hotspot"
      aria-label={hit.label} aria-pressed={hit.id.startsWith('model-') ? state.selected === hit.id.slice(6) : undefined}
      onClick={() => send(hit.action)} onFocus={() => focus(hit.id)} onBlur={() => focus(null)}
      style={{ left: `${hit.x / 9.6}%`, top: `${hit.y / 6}%`, width: `${hit.w / 9.6}%`, height: `${hit.h / 6}%` }}>
      {hit.caption ? <span className="dn-hotspot-caption">{hit.label}</span> : <span className="dn-sr-only">{hit.label}</span>}
    </button>)}
  </div>;
}
function PaperIllustration({ kind }: { kind: 'paper' | 'register' | 'order' | 'cabinet' }) {
  if (kind === 'order') return <div className="dn-order-card" role="img" aria-label="圖案順序卡：杯子、帽子、小鴨、盆栽。四個數字空格尚未填寫。">
    <p>共用工具箱 · 圖案順序卡</p><svg viewBox="0 0 400 100" aria-hidden="true">
      <g fill="none" stroke="#6f5538" strokeWidth="4" strokeLinejoin="round">
        <path d="M25 25h40v39q-20 15-40 0z M65 30q27-6 20 20q-4 8-20 6" />
        <path d="M123 56q12-10 10-35q21-15 40 2q-2 26 11 33z M116 58q35 17 76 0" />
        <path d="M222 55q-8-25 15-24q15 1 12 16l13 7-16 7q25 34-11 34q-45 0-28-29z" transform="translate(2 -18)" />
        <path d="M323 49h46l-8 34h-30z M346 49V16 M346 34q-28-3-21-21q22-1 21 21 M347 27q4-24 24-21q4 23-24 21" />
      </g></svg><div className="dn-order-labels">{['杯子', '帽子', '小鴨', '盆栽'].map(label => <span key={label}>{label}<i>□</i></span>)}</div>
  </div>;
  return <svg className="dn-evidence-art" viewBox="0 0 240 210" role="img" aria-label={kind === 'paper' ? '破卡紙上有兩條葉脈線與部分刻度文字，沒有姓名' : kind === 'register' ? '移動單的本次登記欄是空白' : '完整的玻璃和鎖孔，展櫃裡沒有羅盤'}>
    {kind === 'paper' ? <><path d="M48 28L180 18l-8 30 21 12-13 25 17 22-19 16 14 34-23 11-7 27-129-12 13-27-10-33 17-20-10-26 14-22z" fill="#e8d3a5" stroke="#a5804f" strokeWidth="3" />
      <path d="M67 76l66 46-8-59 M101 100l-13 38" fill="none" stroke="#738160" strokeWidth="4" /><text x="67" y="163" fill="#64513c" fontSize="18">…刻度…</text></>
      : kind === 'register' ? <><path d="M38 22h164v174H38z" fill="#eddfb9" stroke="#a5804f" strokeWidth="3" /><text x="67" y="55" fill="#64513c" fontSize="20">展品移動單</text>
        {[77, 108, 139, 170].map(y => <path key={y} d={`M52 ${y}h135`} stroke="#b7a17a" strokeWidth="2" />)}<text x="61" y="99" fill="#64513c" fontSize="14">本次登記：</text></>
        : <><path d="M22 55l26-20h142l28 20v109H22z" fill="#769ba238" stroke="#9a794d" strokeWidth="5" /><path d="M22 62h196M185 62v102M22 164h196v30H22z" fill="none" stroke="#967043" strokeWidth="5" /><circle cx="193" cy="116" r="5" fill="#d9b86f" /></>}
  </svg>;
}
export function ChapterOverlays({ state: s, send }: Props) {
  const close = () => send({ type: 'close' });
  if (s.person) return <StoryDialog title={`問問${CAST[s.person].name}`} onClose={close}>
    <div className="dn-interview"><img src={portraitUrl(s.person)} alt="" />
      <div><p>想問哪件事？已經問過的也能再聽一次。</p><div className="dn-question-list">
        {(Object.keys(TOPICS) as TopicId[]).filter(id => TOPICS[id].person === s.person).map(id => {
          const topic = TOPICS[id], recorded = 'note' in topic && s.notes.includes(topic.note);
          return <button className="dn-next" type="button" key={id} onClick={() => send({ type: 'topic', topic: id })}>
            {topic.label}<span>{recorded ? '已記錄' : ''}</span></button>;
        })}
      </div></div></div>
  </StoryDialog>;
  if (s.help) return <StoryDialog title="露米的小提示" onClose={close}>
    <p className="dn-eyebrow">第 {s.hint + 1} 層提示 · 不扣分，可以慢慢想</p>
    <p className="dn-hint-text" aria-live="polite">{chapterHint(s)}</p><div className="dn-modal-actions">
      {s.hint < 2 && <button type="button" className="dn-next" onClick={() => send({ type: 'more-hint' })}>再給我一點提示</button>}
      {s.hint === 2 && s.room === 'exhibit' && !s.classified && <button type="button" className="dn-next" onClick={() => send({ type: 'assist' })}>請布諾陪我放一件</button>}
      <button type="button" onClick={close}>我再試試看</button></div>
  </StoryDialog>;
  if (!s.detail) return null;
  const kind = s.detail;
  const title = ({ cabinet: '空了的展櫃', paper: '扣鉤上的紙片', register: '展品移動單', order: '圖案順序卡' })[kind];
  return <StoryDialog title={title} onClose={close}><div className="dn-inspection">
    <PaperIllustration kind={kind} /><div>
      {kind === 'cabinet' && <><p>玻璃沒有破，鎖孔和櫃門邊也沒有被撬開的痕跡。</p><p>米洛：「可能有人用鑰匙開過。先問問鑰匙放在哪裡。」</p></>}
      {kind === 'paper' && <><p>扣鉤夾著一小片卡紙，破邊旁有兩條相連的葉脈線，還看得到「……刻度……」。背面沒有字。</p>
        <p>露米：「還不知道是誰的，先留好，看看能不能找到另一片。」</p>
        {!s.notes.includes('paper') ? <button type="button" className="dn-next" onClick={() => send({ type: 'collect-paper' })}>取下紙片，放進筆記</button> : <p role="status">紙片已收進筆記，可以隨時重看。</p>}</>}
      {kind === 'register' && <><p>本次展品移動的欄位是空白的。</p><p>諾爾：「剛才沒有人來問我，也沒有得到我的同意。」</p><p>沒有登記，還不能告訴我們是誰搬的。</p></>}
      {kind === 'order' && <><p>抽屜裡放著布諾準備的工具箱提示卡。模型都已放穩，可以安心把卡拿出來。</p><p>米洛：「帶這張卡去工具室，找找圖案對應的小物。」</p><p role="status">已取得圖案順序卡，可在筆記裡重看。</p></>}
      <button className="dn-next" type="button" onClick={close}>記好了，繼續調查</button>
    </div></div></StoryDialog>;
}
export function ChapterNotebook({ state: s, send, close }: Props & { close(): void }) {
  const missing = chapterMissing(s);
  const tasks = { cabinet: '查看空展櫃', paper: '收好扣鉤上的紙片', register: '核對移動單', keys: '問布諾鑰匙的事',
    cloth: '問布諾藍布的事', witness: '問奧利看見什麼', finn: '問菲恩剛才的事', confession: '問菲恩羅盤的事', order: '取得工具箱提示卡' };
  return <><div className="dn-case-goal"><p className="dn-eyebrow">第一章 · 大廳的兩個圓圈</p><p>{chapterGoal(s)}</p>
    {s.notes.includes('confession') && <p>已知去向：天文館觀星桌。菲恩說鑰匙卡在冰盤邊，還要到現場核對。</p>}</div>
    <h3>第一章的調查紀錄</h3>{s.notes.length === 0 ? <p>從空展櫃開始，也可以先問問大家。</p> : <ol className="dn-notes">{s.notes.map(id => <li key={id}>
      <small>{CHAPTER_NOTES[id].kind}</small><h4>{CHAPTER_NOTES[id].title}</h4><p>{CHAPTER_NOTES[id].text}</p>
    </li>)}</ol>}
    <h3>收好的物品</h3><p>{s.notes.includes('paper') ? '扣鉤上的紙片' : '還沒有取得紙片'} · {s.notes.includes('order') ? '圖案順序卡' : '還沒有取得圖案順序卡'}</p>
    {s.notes.includes('order') && <PaperIllustration kind="order" />}
    <div className="dn-case-goal"><h3>把線索放在一起看</h3>
      <p>{s.notes.includes('confession') ? '菲恩已說明自己搬動羅盤。我們仍要去確認實物，核對他說的經過。'
        : s.notes.includes('keys') && s.notes.includes('cloth') ? '三人都可能取用鑰匙。月牙只能認出那條共用藍布，不能單獨證明誰搬了羅盤。' : '先把現場觀察和大家的說明記下來，再一起核對。'}</p>
      {s.notes.includes('witness') && <p>奧利看見菲恩推車，沒有看見藍布下面的東西。這是一條值得追查的路線。</p>}
      {!s.done && (missing.length ? <p>接著調查：{missing.map(id => tasks[id]).join('、')}。</p>
        : <button className="dn-next" type="button" onClick={() => { close(); send({ type: 'finish' }); }}>整理好了，和大家說說</button>)}
      {s.done && <p>第一章完成。下一章將前往工具室，查看卡上四件小物。工具室目前尚未開放。</p>}
    </div>
    <details className="dn-transcript"><summary>重看第一章的對話</summary><ol>{s.history.map((entry, index) => <li key={index}>{entry.speaker && <strong>{CAST[entry.speaker].name}：</strong>}{entry.text}</li>)}</ol></details>
  </>;
}
