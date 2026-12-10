export interface Activity {
  path: string;
  title: string;
  description: string;
  cover?: { path: string; layout?: 'full-bleed' | 'corner' };
  keywords?: string;
}
export interface ActivityCategory { id: string; title: string; starName: string; description: string; items: Activity[] }

// 僅活動頁使用；首頁不載入清單或教材／遊戲模組。
export const categories: ActivityCategory[] = [
  { id: 'science', title: '科學小實驗', starName: '觀察座', description: '從生活中的小問題出發，一起觀察、動手找答案。', items: [
    { path: 'water-acid-base', title: '水與酸鹼的微觀奧秘', description: '在模擬實驗裡滴入指示劑，觀察杯裡的顏色。' },
    { path: 'magic-ink', title: '神奇的墨水！原子筆的科學', description: '仔細看筆尖，找出把墨水帶到紙上的小球。', cover: { path: 'magic-ink/cover.webp', layout: 'full-bleed' } },
  ] },
  { id: 'games', title: '互動學習', starName: '冒險座', description: '從魔法練習到偵探推理，一起解開冒險中的挑戰。', items: [
    { path: 'magic-workshop', title: '魔法工坊', description: '把魔力液倒來倒去，你能量出剛好的份量嗎？', cover: { path: 'site/workshop-activity-v1.webp', layout: 'corner' } },
    { path: 'side-scroller', title: '魔法禁書庫', description: '幫米洛切換紅藍燈，跳過浮空的小路。' },
    { path: 'detective-golden-owl', title: '黃金貓頭鷹雕像失竊事件', description: '先向老師拿驗證碼，再和同學比對證詞，找回雕像。', cover: { path: 'detective/golden-owl/golden_owl.webp' }, keywords: '偵探事件簿 線索座 推理' },
  ] },
];
