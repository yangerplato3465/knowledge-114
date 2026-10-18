/** 序幕台詞與流程的唯一執行來源；尚未實作的後續劇本留在設計文件。 */
export type ActorId = 'milo' | 'lumi' | 'noel' | 'bruno' | 'oli' | 'finn';
export interface Line { speaker?: ActorId; text: string }
export const CAST: Record<ActorId, { name: string }> = {
  milo: { name: '米洛' }, lumi: { name: '露米' }, noel: { name: '諾爾' },
  bruno: { name: '布諾' }, oli: { name: '奧利' }, finn: { name: '菲恩' },
};
export const SCRIPTS = {
  welcome: [
    { text: '午夜將近，雨剛停。河畔博物館的窗內透出暖光，諾爾正在門邊等你們。' },
    { speaker: 'noel', text: '你們來了。今晚一起看看展覽嗎？' },
    { speaker: 'milo', text: '好呀！有什麼要幫忙的，都交給我——' },
    { text: '米洛停了一下，看向你。' },
    { speaker: 'milo', text: '還是先問清楚好了。今晚有哪些事要忙？' },
    { speaker: 'noel', text: '清點一下展品，再看看路燈有沒有照好。' },
    { speaker: 'lumi', text: '我來看看，有沒有漏掉什麼！' },
  ],
  preparation: [
    { text: '明早，「照亮回家的路」展覽就要開幕了。大廳裡，大家正忙著做最後的準備。' },
    { speaker: 'bruno', text: '托盤放穩了。搬展品前，記得先墊好布。' },
    { speaker: 'oli', text: '材料都送到了。要拿什麼，跟我說一聲。' },
    { speaker: 'finn', text: '觀察卡準備好了。只開投影機，也一定看得清刻度……' },
    { speaker: 'noel', text: '結果那一欄先空著，等試過再填。' },
    { speaker: 'finn', text: '好，我先不寫結果。' },
  ],
  compass: [
    { speaker: 'milo', text: '這就是星光羅盤啊，刻度旁還有星星花紋。' },
    { speaker: 'lumi', text: '旁邊的托盤，蓋著一條藍布。' },
    { speaker: 'bruno', text: '布角破過，我補的時候縫了個月牙。現在還很結實。' },
  ],
  closing: [
    { text: '閉館鐘響了。諾爾望向門口。' },
    { speaker: 'noel', text: '門口有一層階梯沒照到光，陪我去看看？' },
  ],
  lampResponse: [
    { text: '你把遮光小片往下撥了一格，暖光落在階梯上。露米蹲下來，看見葉尖掛著一顆水珠。' },
    { speaker: 'lumi', text: '這裡也有一顆亮亮的水珠！' },
    { text: '她剛伸出手，又把小罐收回口袋。' },
    { speaker: 'lumi', text: '先把路照亮，等一下再來看你。' },
    { speaker: 'noel', text: '這樣，個子小的朋友也看得清階梯。' },
  ],
  return: [
    { text: '你們和諾爾一起把門廊上的燈都調整好了。過了一會兒，清點鐘響起。' },
    { text: '你們跟著諾爾，準備回到大廳清點展品。' },
  ],
  discovery: [
    { speaker: 'noel', text: '羅盤……怎麼不見了？' },
    { speaker: 'milo', text: '剛剛還在這裡的，是誰把它拿走了？' },
    { speaker: 'noel', text: '可是沒有人登記要搬動它。' },
    { speaker: 'lumi', text: '先找找看。也許還在館裡。' },
    { speaker: 'noel', text: '能幫我找找嗎？我們也得問清楚怎麼回事。' },
  ],
} as const satisfies Record<string, readonly Line[]>;

export type ScriptId = keyof typeof SCRIPTS;
export type Beat = ScriptId | 'explore' | 'lamp' | 'complete';
export type Detail = 'label' | 'compass' | 'cloth';
export type NoteId = 'rule' | 'compass' | 'cloth' | 'lamp' | 'missing';
export type HotspotId = Detail | 'leave' | 'lamp';
export const NOTES: Record<NoteId, { title: string; text: string }> = {
  rule: { title: '搬動展品的規則', text: '標牌寫著：搬動星光羅盤前，須經諾爾同意，並填寫移動單。' },
  compass: { title: '閉館鐘響前的羅盤', text: '我們親眼看見星光羅盤還在展櫃裡，刻度旁有星星花紋。' },
  cloth: { title: '藍布上的月牙', text: '展櫃旁的托盤蓋著藍布。布諾說，布角是他補的，上面縫了個月牙。這只能說明他補過布。' },
  lamp: { title: '一起調整門廊燈', text: '從閉館鐘響後，到清點鐘響起，諾爾一直和我們待在門廊，一起調整路燈。' },
  missing: { title: '羅盤不見了', text: '清點鐘響後，我們回到大廳，發現羅盤不在展櫃裡。諾爾說，沒有人登記要搬動它。' },
};
export const DETAILS: Record<Detail, { title: string; text: string }> = {
  label: { title: '星光羅盤的標牌', text: '星光羅盤：刻度旁有星星花紋的老羅盤。搬動前，須經諾爾同意，並填寫移動單。' },
  compass: { title: '星光羅盤', text: '玻璃裡的老羅盤，刻度旁有星星花紋。它好好地放在展櫃裡。' },
  cloth: { title: '布角的月牙縫線', text: '藍色保護布蓋在托盤上。布角有一個月牙形的補丁，邊緣留著一針一針的縫線。' },
};

export interface PrologueState {
  chapter: ChapterState | null;
  beat: Beat;
  line: number;
  notes: NoteId[];
  detail: Detail | null;
  notebook: boolean;
  dialogueOpen: boolean;
  history: Line[];
}
export type PrologueAction = { type: 'next' } | { type: 'inspect'; target: HotspotId }
  | { type: 'close-detail' } | { type: 'notebook'; open: boolean }
  | { type: 'toggle-dialogue' } | { type: 'restart' } | { type: 'start-chapter' } | { type: 'chapter'; action: ChapterAction };
export const initialPrologue = (): PrologueState => ({ chapter: null, beat: 'welcome', line: 0, notes: [], detail: null,
  notebook: false, dialogueOpen: true, history: [SCRIPTS.welcome[0]] });

export function currentLine(state: PrologueState): Line {
  if (state.chapter) return chapterLine(state.chapter);
  if (state.beat in SCRIPTS) return SCRIPTS[state.beat as ScriptId][state.line];
  if (state.beat === 'lamp') return { text: '低處的燈沒有照到階梯。點一下燈座，把遮光小片往下撥一格。' };
  if (state.beat === 'complete') return { speaker: 'milo', text: '先把看到的事記下來，再一起找羅盤吧。' };
  return { speaker: 'milo', text: !state.notes.includes('rule') ? '先看看展櫃前的標牌，上面寫了什麼？'
    : !state.notes.includes('compass') ? '再點一下羅盤，靠近看看。' : '還可以看看布角的月牙。準備好，就陪諾爾到門廊吧。' };
}

function enter(state: PrologueState, beat: Beat, notes = state.notes): PrologueState {
  const next = { ...state, beat, line: 0, notes, detail: null, dialogueOpen: true };
  return { ...next, history: [...state.history, currentLine(next)] };
}
function addNotes(state: PrologueState, ...notes: NoteId[]): NoteId[] {
  return [...new Set([...state.notes, ...notes])];
}
export function sceneLocation(state: PrologueState): 'porch' | 'hall' {
  return ['welcome', 'lamp', 'lampResponse', 'return'].includes(state.beat) ? 'porch' : 'hall';
}
export function lampIsLit(state: PrologueState) { return ['lampResponse', 'return', 'discovery', 'complete'].includes(state.beat); }
export function compassIsMissing(state: PrologueState) { return state.beat === 'discovery' || state.beat === 'complete'; }
export function availableHotspots(state: PrologueState): HotspotId[] {
  if (state.chapter) return [];
  if (state.detail || state.notebook) return [];
  if (state.beat === 'lamp') return ['lamp'];
  if (state.beat !== 'explore') return [];
  if (!state.notes.includes('rule')) return ['label'];
  if (!state.notes.includes('compass')) return ['label', 'compass'];
  return ['label', 'compass', 'cloth', 'leave'];
}

/** 所有推進都來自玩家操作；沒有計時器、動畫回呼或畫面重繪偷偷推進劇情。 */
export function prologueReducer(state: PrologueState, action: PrologueAction): PrologueState {
  if (action.type === 'restart') return initialPrologue();
  if (action.type === 'start-chapter') return state.beat === 'complete' && !state.chapter
    ? { ...state, chapter: initialChapter(), notebook: false, detail: null, dialogueOpen: true } : state;
  if (action.type === 'chapter') return state.chapter && !state.notebook
    ? { ...state, chapter: chapterReducer(state.chapter, action.action), dialogueOpen: true } : state;
  if (action.type === 'notebook') return { ...state, notebook: action.open, detail: null };
  if (action.type === 'toggle-dialogue') return { ...state, dialogueOpen: !state.dialogueOpen };
  if (action.type === 'close-detail') return { ...state, detail: null };
  if (state.notebook) return state;
  if (action.type === 'inspect') {
    if (!availableHotspots(state).includes(action.target)) return state;
    if (action.target === 'leave') return enter(state, 'closing');
    if (action.target === 'lamp') return enter(state, 'lampResponse');
    if (action.target === 'label') return { ...state, detail: 'label', notes: addNotes(state, 'rule') };
    if (action.target === 'compass' && !state.notes.includes('compass')) {
      return { ...enter(state, 'compass'), detail: 'compass' };
    }
    return { ...state, detail: action.target };
  }
  if (state.detail) return state;
  if (action.type === 'next' && state.beat in SCRIPTS) {
    const lines: readonly Line[] = SCRIPTS[state.beat as ScriptId];
    if (state.line + 1 < lines.length) return { ...state, line: state.line + 1, history: [...state.history, lines[state.line + 1]] };
    switch (state.beat) {
      case 'welcome': return enter(state, 'preparation');
      case 'preparation': return enter(state, 'explore');
      case 'compass': return enter(state, 'explore', addNotes(state, 'compass', 'cloth'));
      case 'closing': return enter(state, 'lamp');
      case 'lampResponse': return enter(state, 'return');
      case 'return': return enter(state, 'discovery', addNotes(state, 'lamp'));
      case 'discovery': return { ...enter(state, 'complete', addNotes(state, 'missing')), notebook: true };
    }
  }
  return state;
}

export function nextLabel(state: PrologueState): string {
  if (state.beat === 'welcome' && state.line === SCRIPTS.welcome.length - 1) return '一起進大廳';
  if (state.beat === 'preparation' && state.line === SCRIPTS.preparation.length - 1) return '看看展品';
  if (state.beat === 'closing' && state.line === SCRIPTS.closing.length - 1) return '到門廊幫忙';
  if (state.beat === 'return' && state.line === SCRIPTS.return.length - 1) return '回到大廳';
  if (state.beat === 'discovery' && state.line === SCRIPTS.discovery.length - 1) return '打開偵探筆記';
  return '繼續';
}
import { chapterLine, chapterReducer, initialChapter, type ChapterAction, type ChapterState } from './chapter1';
