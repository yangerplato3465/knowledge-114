export interface Activity { path: string; title: string; description: string }
export interface ActivityCategory { id: string; title: string; starName: string; description: string; items: Activity[] }

// 僅活動頁使用；首頁不載入清單或教材／遊戲模組。
export const categories: ActivityCategory[] = [
  { id: 'science', title: '科學小實驗', starName: '觀察座', description: '從生活中的小問題出發，一起觀察、動手找答案。', items: [
    { path: 'water-acid-base', title: '水與酸鹼的微觀奧秘', description: '看看水裡有哪些離子，一起找出酸和鹼的差別。' },
    { path: 'magic-ink', title: '神奇的墨水！原子筆的科學', description: '看看筆尖怎麼寫出字，再試試墨水會怎麼變。' },
  ] },
  { id: 'games', title: '互動學習', starName: '冒險座', description: '讓練習變成一場冒險。', items: [
    { path: 'magic-workshop', title: '魔法工坊', description: '試著倒一倒瓶子，幫森林居民量出剛剛好的魔力液。' },
    { path: 'side-scroller', title: '魔法禁書庫', description: '陪米洛換燈、跳過浮空小徑，找出書裡的出口。' },
  ] },
  { id: 'detective', title: '偵探事件簿', starName: '線索座', description: '和同學一起調查現場、比對線索，找出事情的真相。', items: [
    { path: 'detective-golden-owl', title: '黃金貓頭鷹雕像失竊事件', description: '先跟老師拿驗證碼，再和同學比對線索，找回失蹤的雕像。' },
  ] },
];
