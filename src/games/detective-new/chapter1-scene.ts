import type { Graphic, Node, Pixi } from '../magic-workshop/scene-types';
import { chapterHits, MODELS, MODEL_IDS, ZONES, type ChapterState, type ModelId, type ZoneId } from './chapter1';

/** 展覽模型、雙條件展台和教材抽屜都畫在 Pixi 場景；DOM 只提供同位置操作語意。 */
export function createChapterStage(P: Pixi, parent: Node) {
  const root = new P.Container(); parent.addChild(root);
  let focused: string | null = null, current: ChapterState | null = null;
  const text = (value: string, x: number, y: number, size = 18, color = 0xf7e7c8) => {
    const label = new P.Text({ text: value, style: { fontFamily: 'Microsoft JhengHei, sans-serif', fontSize: size,
      fontWeight: '600', fill: color, align: 'center', lineHeight: size * 1.35 }, ...{ resolution: 2 } });
    label.anchor.set(0.5); label.position.set(x, y); root.addChild(label); return label;
  };
  const graphics = () => { const g = new P.Graphics(); root.addChild(g); return g; };
  const model = (id: ModelId, x: number, y: number, scale = 1) => {
    const group = new P.Container(); group.position.set(x, y); group.scale.set(scale); root.addChild(group);
    const g = new P.Graphics(); group.addChild(g);
    g.ellipse(0, 25, 31, 6).fill({ color: 0x221927, alpha: 0.28 });
    if (id === 'bell') {
      g.circle(0, -27, 7).stroke({ width: 4, color: 0xd2a552 });
      g.moveTo(-20, 11).quadraticCurveTo(-16, 0, -15, -14).quadraticCurveTo(0, -33, 15, -14)
        .quadraticCurveTo(16, 0, 23, 11).fill(0xae7739).stroke({ color: 0x63462e, width: 2 });
      g.ellipse(0, 11, 25, 7).fill(0xe3b967).stroke({ color: 0x63462e, width: 2 });
      g.circle(0, 18, 5).fill(0x6f492d); g.moveTo(-9, -15).lineTo(-12, 3).stroke({ color: 0xf6d489, width: 4 });
    } else if (id === 'car') {
      g.roundRect(-29, -9, 58, 27, 7).fill(0x6f8d95).stroke({ color: 0x354c5d, width: 2 });
      g.poly([-17, -8, -9, -24, 13, -24, 24, -8]).fill(0x9bb5b6).stroke({ color: 0x354c5d, width: 2 });
      g.poly([-10, -11, -5, -20, 10, -20, 16, -11]).fill(0xd9e4d6);
      for (const wheel of [-17, 18]) { g.circle(wheel, 18, 10).fill(0x35414c); g.circle(wheel, 18, 4).fill(0xb5c4c4); }
    } else if (id === 'jar') {
      g.ellipse(23, -3, 12, 18).stroke({ color: 0xa36643, width: 6 });
      g.moveTo(-13, -25).lineTo(13, -25).lineTo(13, -13).bezierCurveTo(39, 7, 24, 26, 0, 27)
        .bezierCurveTo(-26, 26, -32, 7, -13, -13).fill(0xbf8154).stroke({ color: 0x754932, width: 2 });
      g.ellipse(0, -25, 15, 5).fill(0x6d4838).stroke({ color: 0xe0aa71, width: 3 });
      g.moveTo(-21, 7).lineTo(22, 7).moveTo(-18, 15).lineTo(18, 15).stroke({ color: 0xebc291, width: 3 });
    } else {
      g.poly([-34, 7, 33, 7, 18, 25, -21, 25]).fill(0xb96c54).stroke({ color: 0x6e4b48, width: 2 });
      g.moveTo(0, 7).lineTo(0, -32).stroke({ color: 0x655345, width: 3 });
      g.poly([-4, -29, -4, 3, -29, 3]).fill(0xf5e4b8).stroke({ color: 0x957d59, width: 2 });
      g.poly([5, -25, 5, 3, 27, 3]).fill(0xc9d4b2).stroke({ color: 0x657968, width: 2 });
    }
  };
  const paper = (g: Graphic, x: number, y: number, w: number, h: number) => {
    g.roundRect(x + 2, y + 4, w, h, 3).fill({ color: 0x201927, alpha: 0.25 });
    g.poly([x, y, x + w - 5, y + 1, x + w, y + h - 5, x + 7, y + h, x, y + h - 7]).fill(0xf1ddb2).stroke({ color: 0xb18a59, width: 1 });
  };
  const draw = () => {
    for (const child of root.removeChildren()) child.destroy({ children: true });
    if (!current) { root.visible = false; return; } root.visible = true;
    const s = current, g = graphics();
    if (s.room === 'hall') {
      // 紙片貼著展櫃扣鉤；移動單平放左桌；分類展台的雙圈木牌位於右後方。
      if (!s.notes.includes('paper')) {
        paper(g, 646, 275, 13, 19); g.moveTo(650, 278).lineTo(656, 284).lineTo(651, 290).stroke({ color: 0x738763, width: 1 });
      }
      paper(g, 112, 180, 37, 14);
      g.moveTo(118, 184).lineTo(141, 184).moveTo(118, 188).lineTo(138, 188).stroke({ color: 0x9b8267, width: 1 });
      g.roundRect(725, 163, 100, 51, 5).fill(0x694d3b).stroke({ color: 0xd3b16e, width: 2 });
      g.circle(766, 187, 16).stroke({ color: 0xb9d4ce, width: 2 }); g.circle(785, 187, 16).stroke({ color: 0xe1c381, width: 2 });
    } else {
      g.rect(0, 0, 960, 600).fill({ color: 0x1e192d, alpha: 0.68 });
      g.ellipse(480, 446, 370, 24).fill({ color: 0x100f1c, alpha: 0.55 });
      g.poly([140, 435, 161, 435, 148, 464, 130, 464]).fill(0x4d342d);
      g.poly([800, 435, 820, 435, 830, 464, 812, 464]).fill(0x4d342d);
      g.roundRect(98, 114, 764, 334, 18).fill(0x533a30).stroke({ color: 0xb89157, width: 3 });
      g.roundRect(110, 126, 740, 307, 12).fill(0xa58155).stroke({ color: 0xd6b780, width: 2 });
      for (let y = 140; y < 434; y += 39) g.moveTo(114, y).quadraticCurveTo(480, y + 5, 846, y).stroke({ color: 0x6c503c, alpha: 0.2, width: 1 });
      // 兩個條件用邊線、文字及金屬片／年輪圖樣共同表示。
      g.circle(350, 215, 100).fill({ color: 0x7cabb0, alpha: 0.18 }).stroke({ color: 0xc1e2df, width: 3 });
      g.circle(490, 215, 100).fill({ color: 0xf5d38b, alpha: 0.18 }).stroke({ color: 0xffdf9a, width: 3 });
      g.roundRect(215, 131, 196, 40, 7).fill(0x38575b); g.roundRect(438, 131, 240, 40, 7).fill(0x6b4c31);
      g.poly([228, 144, 238, 140, 247, 147, 244, 159, 230, 158]).fill(0xc5d9d6);
      for (const r of [5, 9, 13]) g.circle(456, 151, r).stroke({ color: 0xe8c486, width: 1 });
      text('金屬做的', 320, 151, 20); text('超過一百年', 566, 151, 20);
      for (const [zone, spec] of Object.entries(ZONES)) {
        g.roundRect(spec.x - 56, 190, 112, 110, 12).fill({ color: s.selected ? 0xfaf0cb : 0xeadab3, alpha: s.selected ? 0.18 : 0.07 });
        if (zone === 'neither') g.roundRect(719, 190, 112, 110, 12).stroke({ color: 0xeee0c1, width: 2 });
        text(zone === 'metal' ? '只符合金屬' : zone === 'both' ? '兩個都符合' : zone === 'old' ? '只符合年代' : '兩個都不符合', spec.x, 302, 16, 0x342a28);
        const ids = MODEL_IDS.filter(id => s.placements[id] === zone as ZoneId);
        ids.forEach((id, index) => {
          const x = ids.length === 1 ? spec.x : spec.x + (index % 2 ? 26 : -26);
          const y = ids.length <= 2 ? 239 : 214 + Math.floor(index / 2) * 48;
          model(id, x, y, ids.length > 1 ? 0.55 : 0.82);
        });
      }
      g.roundRect(161, 318, 566, 82, 8).fill(0x795a40).stroke({ color: 0xc9a86d, width: 1 });
      MODEL_IDS.forEach((id, index) => {
        const x = 227 + index * 140, active = s.selected === id;
        g.roundRect(x - 52, 322, 104, 72, 7).fill(active ? 0x6d5940 : 0x826140).stroke({ color: active ? 0xa3f0db : 0xc4a36b, width: active ? 3 : 1 });
        if (!s.placements[id]) model(id, x, 347, 0.6);
        else text('已放入展台', x, 347, 13, 0xeedbb8);
        text(MODELS[id].name, x, 380, 17);
      });
      if (s.classified) {
        g.roundRect(733, 327, 112, 66, 5).fill(0x362a29).stroke({ color: 0xd3b17a, width: 2 });
        paper(g, 745, 334, 87, 48); text('圖案順序卡', 789, 358, 14, 0x53402d);
      }
    }
    for (const hit of chapterHits(s)) {
      if (hit.id.startsWith('model-')) continue;
      const focusedHit = focused === hit.id;
      if (s.room === 'hall' || focusedHit || (hit.id.startsWith('zone-') && s.selected) || hit.id === 'drawer') {
        graphics().roundRect(hit.x, hit.y, hit.w, hit.h, 10).stroke({ color: focusedHit ? 0xa2f4df : 0xf2d397, width: focusedHit ? 4 : 2 });
      }
    }
  };
  return {
    update(state: ChapterState | null) { current = state; draw(); },
    focus(id: string | null) { if (focused !== id) { focused = id; draw(); } },
  };
}
