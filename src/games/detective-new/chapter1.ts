import type { ActorId, Line } from './prologue';

export const MODELS = {
  bell: { name: '舊銅鈴', material: '金屬', years: '兩百年前製作', metal: true, old: true },
  car: { name: '小鐵車', material: '金屬', years: '三年前製作', metal: true, old: false },
  jar: { name: '陶土水罐', material: '陶土', years: '五百年前製作', metal: false, old: true },
  boat: { name: '塑膠小船', material: '塑膠', years: '一年前製作', metal: false, old: false },
} as const;
export type ModelId = keyof typeof MODELS;
export const MODEL_IDS = Object.keys(MODELS) as ModelId[];
export const ZONES = {
  metal: { label: '只符合金屬條件', x: 285 }, both: { label: '兩個條件都符合', x: 420 },
  old: { label: '只符合年代條件', x: 555 }, neither: { label: '兩個條件都不符合', x: 775 },
} as const;
export type ZoneId = keyof typeof ZONES;
export function modelZone(id: ModelId): ZoneId {
  const model = MODELS[id]; return model.metal ? model.old ? 'both' : 'metal' : model.old ? 'old' : 'neither';
}
export const CHAPTER_NOTES = {
  cabinet: { kind: '我們看見', title: '展櫃的樣子', text: '玻璃完整，鎖孔和櫃門邊沒有被撬開的痕跡。這不能單獨證明是誰開過櫃門。' },
  paper: { kind: '我們取得', title: '扣鉤上的紙片', text: '扣鉤夾著一小片破卡紙，上面有兩條相連的葉脈線和「……刻度……」。背面空白，還不知道完整內容和作者。' },
  register: { kind: '我們看見、聽見', title: '沒有新的移動登記', text: '移動單沒有這次搬動的紀錄。諾爾也說沒有人先來詢問，他沒有同意任何人搬動羅盤。' },
  keys: { kind: '布諾說', title: '三人都拿得到鑰匙', text: '展櫃鑰匙放在共用工具箱裡。布諾、奧利和菲恩都知道密碼；知道密碼，只表示有機會取用鑰匙。' },
  cloth: { kind: '布諾說', title: '藍布是館內共用品', text: '布諾只幫忙補過月牙布角，藍布屬於博物館。工作夥伴都能借用，不能只憑補丁判斷誰搬了羅盤。' },
  witness: { kind: '奧利說', title: '推車往科學展間走', text: '清點鐘前，奧利看到菲恩推著小車往科學展間走。托盤蓋著有月牙縫線的藍布；奧利沒有掀布，不知道裡面放什麼。' },
  finn: { kind: '菲恩說', title: '菲恩當時的工作', text: '菲恩說他在調整展間燈光、整理觀察卡。他一時不知怎麼說羅盤的事；猶豫的樣子不能當作搬動展品的證據。' },
  confession: { kind: '菲恩親口說', title: '菲恩說明搬動經過', text: '菲恩承認沒先問諾爾就搬走羅盤，放在天文館的觀星桌上。他說天文館鑰匙掉在冰盤邊、卡住了。接下來要找到實物，核對位置與經過。' },
  order: { kind: '我們取得', title: '圖案順序卡', text: '布諾放在教材抽屜裡的工具箱提示卡，順序是：杯子 → 帽子 → 小鴨 → 盆栽。卡上沒有數字，要到工具室查看對應的小物。' },
} as const;
export type ChapterNoteId = keyof typeof CHAPTER_NOTES;
export type Person = 'bruno' | 'oli' | 'finn' | 'noel';
export const TOPICS = {
  keys: { person: 'bruno', label: '展櫃鑰匙放在哪裡？', note: 'keys', lines: [
    { speaker: 'bruno', text: '在共用工具箱裡。我、奧利和菲恩都知道密碼。' },
    { speaker: 'milo', text: '所以，你們三個都拿得到鑰匙。' },
    { speaker: 'bruno', text: '對。不能只看鑰匙放在誰那裡，還得找找其他線索。' },
    { speaker: 'bruno', text: '密碼提示卡放在分類展台的教材抽屜裡。想試試看嗎？需要幫忙就叫我。' },
  ] },
  cloth: { person: 'bruno', label: '那條藍布是你的嗎？', note: 'cloth', lines: [
    { speaker: 'bruno', text: '是館裡的，我只是幫忙補過布角。大家搬模型時都能借用。' },
    { speaker: 'lumi', text: '月牙是你縫的，不代表剛才是你在用。' },
    { speaker: 'bruno', text: '對，搭檔。要搬展品，還是得先問諾爾。' },
  ] },
  witness: { person: 'oli', label: '清點鐘前，你看見什麼？', note: 'witness', lines: [
    { speaker: 'oli', text: '我經過展櫃旁的走廊，看見菲恩推著小車，往科學展間走。' },
    { speaker: 'oli', text: '托盤上蓋著藍布，布角有月牙形的縫線。' },
    { speaker: 'milo', text: '你看見布下面的東西了嗎？' },
    { speaker: 'oli', text: '沒有，我沒掀開布。我只看見推車和藍布。' },
    { speaker: 'milo', text: '先記下你看見的經過。裡面裝什麼，我們再查。' },
  ] },
  supplies: { person: 'oli', label: '可以看看用品桌嗎？', lines: [
    { speaker: 'oli', text: '可以。這裡放的是館裡共用的材料，要借什麼，先跟我說。' },
    { speaker: 'oli', text: '信件留在郵袋裡，不用翻找。和這次調查有關的事，我會直接告訴你。' },
  ] },
  finn: { person: 'finn', label: '剛才在做什麼？', note: 'finn', lines: [
    { speaker: 'finn', text: '我在調整展間的燈光，也在整理觀察卡。' },
    { speaker: 'milo', text: '你有看見羅盤嗎？' },
    { speaker: 'finn', text: '羅盤的事……我還不知道該怎麼說。想問什麼，都可以問我。' },
    { speaker: 'lumi', text: '有些話很難開口。我們可以把問題問清楚。' },
  ] },
  confession: { person: 'finn', label: '羅盤是你搬走的嗎？', note: 'confession', lines: [
    { speaker: 'finn', text: '是我。我把它放在天文館的觀星桌上。' },
    { speaker: 'finn', text: '我沒有先問諾爾，也沒填移動單。對不起。' },
    { speaker: 'milo', text: '謝謝你說出來。我們先去把羅盤找回來。' },
    { speaker: 'finn', text: '我帶路。天文館的鑰匙剛才掉在冰盤邊，卡住了。' },
    { speaker: 'noel', text: '先看看羅盤有沒有受損，再把經過說清楚。' },
  ] },
  permission: { person: 'noel', label: '有人來問過要搬羅盤嗎？', lines: [
    { speaker: 'noel', text: '沒有。剛才沒有人來問我，我也沒有同意任何人搬動羅盤。' },
    { speaker: 'milo', text: '我們再看看移動單，把登記和你的說明分別記下來。' },
  ] },
} as const satisfies Record<string, { person: Person; label: string; note?: ChapterNoteId; lines: readonly Line[] }>;
export type TopicId = keyof typeof TOPICS;
export const INTRO: readonly Line[] = [
  { speaker: 'noel', text: '大家都回來了。想問剛才的事，就叫我們。' },
  { speaker: 'milo', text: '先看看展櫃，再問問大家。看到的、聽到的，都分開記。' },
  { speaker: 'lumi', text: '卡住的時候可以問我。我們一起找下一步！' },
];
const ENDING: readonly Line[] = [
  { speaker: 'milo', text: '紙片和提示卡都收好了。展櫃沒有損壞，鑰匙也不只一個人拿得到。' },
  { speaker: 'noel', text: '謝謝你們仔細問清楚。接下來去工具室，找開箱用的四件小物。' },
  { speaker: 'lumi', text: '杯子、帽子、小鴨、盆栽。我把順序記好了！' },
];
export interface ChapterState {
  room: 'hall' | 'exhibit'; notes: ChapterNoteId[];
  detail: 'cabinet' | 'paper' | 'register' | 'order' | null; person: Person | null;
  talk: TopicId | 'intro' | 'ending' | null; line: number; history: Line[];
  selected: ModelId | null; placements: Partial<Record<ModelId, ZoneId>>;
  classified: boolean; done: boolean; help: boolean; hint: number; message: Line;
}
export type ChapterAction = { type: 'inspect'; target: 'cabinet' | 'paper' | 'register' | 'exhibit' | 'back' | 'drawer' | 'summary' }
  | { type: 'person'; person: Person } | { type: 'topic'; topic: TopicId }
  | { type: 'next' } | { type: 'close' } | { type: 'collect-paper' }
  | { type: 'select'; model: ModelId } | { type: 'place'; zone: ZoneId }
  | { type: 'check' } | { type: 'reset' } | { type: 'help' } | { type: 'more-hint' } | { type: 'assist' }
  | { type: 'finish' };
export const initialChapter = (): ChapterState => ({ room: 'hall', notes: [], detail: null, person: null,
  talk: 'intro', line: 0, history: [INTRO[0]], selected: null, placements: {}, classified: false,
  done: false, help: false, hint: 0, message: { speaker: 'milo', text: '看看展櫃，也問問大家剛才的事。' } });
export const chapterModal = (s: ChapterState) => !!(s.detail || s.person || s.help);
function talkLines(s: ChapterState, topic: NonNullable<ChapterState['talk']>): readonly Line[] {
  if (topic === 'intro') return INTRO;
  if (topic === 'ending') return s.notes.includes('confession') ? [
    { speaker: 'milo', text: '菲恩說羅盤在天文館。我們收好紙片和提示卡，準備去找鑰匙，再核對實物。' }, ...ENDING.slice(1),
  ] : ENDING;
  if (topic === 'finn' && s.notes.includes('confession')) return [
    { speaker: 'finn', text: '我剛才在調整燈光、整理觀察卡，後來搬了羅盤。我會陪你們去核對。' },
    { speaker: 'milo', text: '好，已經說清楚的事就不用重猜。我們把紀錄留好。' },
  ];
  return TOPICS[topic].lines;
}
export function chapterLine(s: ChapterState): Line {
  if (s.talk) return talkLines(s, s.talk)[s.line];
  return s.message;
}
const add = (s: ChapterState, note: ChapterNoteId) => [...new Set([...s.notes, note])];
const say = (s: ChapterState, text: string, speaker: ActorId = 'milo'): ChapterState => ({ ...s, message: { speaker, text } });
const REQUIRED: ChapterNoteId[] = ['cabinet', 'paper', 'register', 'keys', 'cloth', 'witness', 'finn', 'order'];
export function chapterMissing(s: ChapterState) {
  // 坦承已說明當時行動，不強迫再問一遍含糊的初答。
  return REQUIRED.filter(id => !s.notes.includes(id) && !(id === 'finn' && s.notes.includes('confession')));
}
export function chapterGoal(s: ChapterState) {
  if (s.done) return '第一章完成。下一站：工具室。';
  if (s.notes.includes('confession')) return '菲恩已說明位置；整理現場紀錄，準備去工具室取鑰匙。';
  return '查看現場、詢問大家，找到共用工具箱的提示卡。';
}
export function chapterHint(s: ChapterState): string {
  if (s.room === 'exhibit' && !s.classified) return [
    '看看兩塊牌子，再點模型讀標籤。要看材質，也要看有多少年歷史。',
    '兩個條件都符合，放在重疊處；只符合一個，放在那一邊；都不符合，放在圈外。',
    '銅鈴是金屬，也超過一百年，要放在重疊處。想一起試試，可以請布諾陪你放一件。',
  ][s.hint];
  if (s.room === 'exhibit') return s.notes.includes('order') ? '提示卡已放進筆記。可以回大廳，繼續問問大家。' : '教材抽屜打開了，點一下抽屜，拿出圖案順序卡。';
  const missing = chapterMissing(s);
  if (!missing.length) return '資料收齊了。打開偵探筆記，整理這一章的發現。';
  const next = missing[0];
  const hints: Record<ChapterNoteId, readonly string[]> = {
    cabinet: ['先看看空了的展櫃。', '除了裡面少了什麼，也看看玻璃和櫃門。', '點「查看空展櫃」，讀一讀玻璃和鎖孔的觀察。'],
    paper: ['展櫃上還有個小地方可以看。', '櫃門右邊的扣鉤，好像夾著什麼。', '點「查看扣鉤」，看過紙片後選「取下紙片」。'],
    register: ['搬展品前，原本要做什麼？', '左邊桌上有移動單，也可以再問問諾爾。', '點「查看移動單」，核對這次有沒有登記。'],
    keys: ['可以問問布諾展櫃的事。', '櫃門用什麼打開？鑰匙放在哪裡？', '問布諾「展櫃鑰匙放在哪裡」。'],
    cloth: ['月牙縫線還不能告訴我們是誰搬的。', '布諾補過布，但布是誰的呢？', '問布諾「那條藍布是你的嗎」。'],
    witness: ['問問奧利剛才看見什麼。', '要分清他看見的東西，和他沒看見的東西。', '問奧利「清點鐘前，你看見什麼」。'],
    finn: ['菲恩也在館裡，可以直接問他。', '問他剛才在忙什麼，也可以直接問羅盤的事。', '問菲恩「剛才在做什麼」或「羅盤是你搬走的嗎」。'],
    order: ['工具箱的提示卡還沒拿到。', '布諾把它放在分類展台的教材抽屜裡。', '點「看看分類展台」。讀模型標籤，分類後查看抽屜；需要時可以請布諾陪做。'],
    confession: ['', '', ''],
  }; return hints[next][s.hint];
}
export function chapterReducer(s: ChapterState, a: ChapterAction): ChapterState {
  if (a.type === 'close') return { ...s, detail: null, person: null, help: false };
  if (a.type === 'help') return { ...s, help: true, hint: 0, detail: null, person: null };
  if (a.type === 'more-hint') return s.help ? { ...s, hint: Math.min(2, s.hint + 1) } : s;
  if (a.type === 'assist') {
    if (!s.help || s.hint < 2 || s.room !== 'exhibit' || s.classified) return s;
    const id = MODEL_IDS.find(id => s.placements[id] !== modelZone(id));
    return id ? say({ ...s, help: false, selected: id, placements: { ...s.placements, [id]: modelZone(id) } },
      `${MODELS[id].name}：${MODELS[id].material}，${MODELS[id].years}。一起放在${({ metal: '金屬圈', both: '重疊處', old: '百年圈', neither: '圈外' })[modelZone(id)]}。`, 'bruno')
      : say({ ...s, help: false }, '都放好了。點「看看分類」，一起核對。', 'bruno');
  }
  if (chapterModal(s)) {
    if (a.type === 'topic' && s.person && TOPICS[a.topic].person === s.person) {
      const lines = talkLines(s, a.topic);
      return { ...s, person: null, talk: a.topic, line: 0, history: [...s.history, lines[0]] };
    }
    if (a.type === 'collect-paper' && s.detail === 'paper') return { ...s, notes: add(s, 'paper') };
    return s;
  }
  if (s.talk) {
    if (a.type !== 'next') return s;
    const lines = talkLines(s, s.talk);
    if (s.line + 1 < lines.length) return { ...s, line: s.line + 1, history: [...s.history, lines[s.line + 1]] };
    const topic = s.talk !== 'intro' && s.talk !== 'ending' ? TOPICS[s.talk] : null;
    const note = s.talk === 'finn' && s.notes.includes('confession') ? null : topic && 'note' in topic ? topic.note : null;
    const next = { ...s, talk: null, line: 0, notes: note ? add(s, note) : s.notes, done: s.done || s.talk === 'ending' };
    return say(next, next.done ? '第一章的紀錄整理好了。下一章，我們一起去工具室。'
      : s.talk === 'confession' ? '菲恩說羅盤在天文館。我們先準備好鑰匙，再去查看實物。' : '可以再看看現場，或問問其他人。');
  }
  if (a.type === 'inspect') {
    if (a.target === 'summary') return s;
    if (a.target === 'back') return say({ ...s, room: 'hall', selected: null }, '回到大廳了。剛才的發現都在筆記裡。');
    if (a.target === 'exhibit') return say({ ...s, room: 'exhibit' }, s.classified ? '模型都分好了。可以查看教材抽屜。' : '這些是互動模型，標籤寫的是原件資料。先點模型，再選放置區。');
    if (a.target === 'drawer') return s.room === 'exhibit' && s.classified ? { ...s, detail: 'order', notes: add(s, 'order') } : s;
    if (s.room !== 'hall') return s;
    return { ...s, detail: a.target, notes: a.target === 'paper' ? s.notes : add(s, a.target) };
  }
  if (a.type === 'person') return s.room === 'hall' ? { ...s, person: a.person } : s;
  if (a.type === 'select') return s.room === 'exhibit' ? say({ ...s, selected: a.model },
    `${MODELS[a.model].name}原件：${MODELS[a.model].material}，${MODELS[a.model].years}。${s.classified ? '模型已分好。' : '要放哪裡？'}`) : s;
  if (a.type === 'place') return s.room === 'exhibit' && s.selected && !s.classified
    ? say({ ...s, placements: { ...s.placements, [s.selected]: a.zone }, selected: null }, '放好了。還能換位置，最後再點「看看分類」。') : s;
  if (a.type === 'reset') return s.room === 'exhibit' && !s.classified ? say({ ...s, placements: {}, selected: null }, '模型都放回原位了，再試一次吧。') : s;
  if (a.type === 'check' && s.room === 'exhibit' && !s.classified) {
    if (MODEL_IDS.some(id => !s.placements[id])) return say(s, '還有模型沒放好。先讀標籤，再點要放的位置。');
    if (MODEL_IDS.some(id => s.placements[id] !== modelZone(id))) return say(s, '展台還沒平衡。再看看每件模型的材質和年代，位置可以重放。');
    return say({ ...s, classified: true, selected: null }, '分類完成！銅鈴符合兩個條件。點抽屜拿提示卡吧。', 'lumi');
  }
  if (a.type === 'finish' && !s.done && chapterMissing(s).length === 0) return { ...s, room: 'hall', talk: 'ending', line: 0, history: [...s.history, talkLines(s, 'ending')[0]] };
  return s;
}

export interface ChapterHit { id: string; label: string; x: number; y: number; w: number; h: number; action: ChapterAction; caption?: boolean }
export function chapterHits(s: ChapterState): ChapterHit[] {
  if (chapterModal(s) || s.talk) return [];
  if (s.room === 'hall') return [
    { id: 'cabinet', label: '查看空展櫃', x: 385, y: 207, w: 123, h: 65, action: { type: 'inspect', target: 'cabinet' }, caption: true },
    { id: 'paper', label: '查看扣鉤', x: 615, y: 259, w: 96, h: 66, action: { type: 'inspect', target: 'paper' }, caption: true },
    { id: 'register', label: '查看移動單', x: 68, y: 146, w: 120, h: 64, action: { type: 'inspect', target: 'register' }, caption: true },
    { id: 'exhibit', label: '看看分類展台', x: 695, y: 154, w: 164, h: 70, action: { type: 'inspect', target: 'exhibit' }, caption: true },
    ...(['bruno', 'oli', 'finn', 'noel'] as Person[]).map((person, index) => ({
      id: person, label: `問問${({ bruno: '布諾', oli: '奧利', finn: '菲恩', noel: '諾爾' })[person]}`,
      x: [187, 831, 677, 532][index], y: 352, w: 106, h: 66, action: { type: 'person', person } as ChapterAction, caption: true,
    })),
  ];
  return [
    ...Object.entries(ZONES).map(([zone, spec]) => ({ id: `zone-${zone}`, label: `放到${spec.label}的區域`, x: spec.x - 56, y: 190, w: 112, h: 110,
      action: { type: 'place', zone: zone as ZoneId } as ChapterAction })),
    ...MODEL_IDS.map((model, index) => ({ id: `model-${model}`, label: `查看${MODELS[model].name}的標籤`, x: 175 + index * 140, y: 322, w: 104, h: 72,
      action: { type: 'select', model } as ChapterAction })),
    ...(s.classified ? [{ id: 'drawer', label: '查看教材抽屜', x: 733, y: 327, w: 112, h: 66,
      action: { type: 'inspect', target: 'drawer' } as ChapterAction }] : []),
  ];
}
