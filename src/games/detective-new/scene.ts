import type { App, Graphic, Node, Sprite, Texture } from '../magic-workshop/scene-types';
import { loadDetectiveArt, animationFrames, type DetectivePixi, type Sheet } from './art';
import { CAST_ART } from './art-metadata';
import { displayResolution, observeSceneSize } from './display';
import { chapterModal } from './chapter1';
import { createChapterStage } from './chapter1-scene';
import { availableHotspots, compassIsMissing, lampIsLit, sceneLocation,
  type ActorId, type HotspotId, type PrologueState } from './prologue';

export interface DetectiveScene {
  setState(state: PrologueState): void;
  setReducedMotion(reduced: boolean): void;
  focusHotspot(target: string | null): void;
  destroy(): void;
}
interface Interactive extends Graphic { eventMode: string; cursor: string; on(event: string, listener: () => void): this }
interface EventRenderer { events: { mapPositionToPoint(point: { x: number; y: number }, x: number, y: number): void } }
export const HOTSPOTS: Record<HotspotId, { x: number; y: number; w: number; h: number; label: string }> = {
  label: { x: 415, y: 270, w: 100, h: 60, label: '查看標牌' },
  compass: { x: 410, y: 185, w: 112, h: 80, label: '放大看羅盤' },
  cloth: { x: 696, y: 208, w: 140, h: 78, label: '查看月牙縫線' },
  leave: { x: 20, y: 158, w: 240, h: 68, label: '陪諾爾到門廊' },
  lamp: { x: 660, y: 133, w: 130, h: 153, label: '調整低處燈座' },
};

/** 延伸新偵探入口的 Pixi 舞臺；劇情狀態只由 reducer 推進。 */
export async function createDetectiveScene(host: HTMLElement, signal: AbortSignal,
  onInspect: (target: HotspotId) => void): Promise<DetectiveScene> {
  const P = await import(/* @vite-ignore */ `${import.meta.env.BASE_URL}assets/vendor/pixi.esm.min.js`) as DetectivePixi;
  signal.throwIfAborted();
  const app: App = new P.Application();
  let initialized = false, destroyed = false;
  let art: Awaited<ReturnType<typeof loadDetectiveArt>> | undefined;
  let removeVisibility = () => {};
  let removeLayout = () => {};
  const owned: Texture[] = [];
  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    signal.removeEventListener('abort', destroy); removeVisibility(); removeLayout();
    if (initialized) { app.stop(); app.destroy({ removeView: true }, { children: true }); initialized = false; }
    owned.splice(0).forEach(texture => texture.destroy(true));
    art?.destroy();
  };
  signal.addEventListener('abort', destroy, { once: true });
  try {
    await app.init({ width: 960, height: 600, background: 0x25213f, antialias: true,
      autoStart: false, sharedTicker: false, preference: 'webgl', resolution: displayResolution(host.clientWidth, window.devicePixelRatio), autoDensity: true });
    initialized = true;
    // abort 可能先於非同步 renderer init 完成，完成後仍須釋放剛建立的 renderer。
    if (destroyed || signal.aborted) {
      app.destroy({ removeView: true }, { children: true }); initialized = false;
      signal.throwIfAborted(); throw new Error('場景已離開');
    }
    art = await loadDetectiveArt(P, signal); signal.throwIfAborted();
    const events = (app.renderer as typeof app.renderer & EventRenderer).events;
    const defaultMap = events.mapPositionToPoint.bind(events);
    events.mapPositionToPoint = (point, clientX, clientY) => {
      if (!window.matchMedia('(max-width: 700px) and (orientation: portrait)').matches) { defaultMap(point, clientX, clientY); return; }
      const bounds = app.canvas.getBoundingClientRect();
      point.x = (clientY - bounds.top) * 960 / app.canvas.clientWidth;
      point.y = (bounds.right - clientX) * 600 / app.canvas.clientHeight;
    };
    const world = new P.Container(); app.stage.addChild(world);
    const porch = new P.Sprite(art.values['porch.webp'] as Texture);
    const hall = new P.Sprite(art.values['hall.webp'] as Texture);
    for (const bg of [porch, hall]) { bg.width = 960; bg.height = 640; bg.y = -40; world.addChild(bg); }
    // 背景→承托陰影→物件→玻璃與櫃框；角色另外以腳底基準登錄。
    const porchProps = new P.Container(), hallProps = new P.Container();
    world.addChild(porchProps); world.addChild(hallProps);
    const canvasTexture = (width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) => {
      const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
      paint(canvas.getContext('2d')!); const texture = P.Texture.from(canvas); owned.push(texture); return texture;
    };
    const contact = canvasTexture(128, 40, ctx => {
      ctx.scale(1, 40 / 128);
      const gradient = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
      gradient.addColorStop(0, '#171324b0'); gradient.addColorStop(0.45, '#17132465'); gradient.addColorStop(1, '#17132400');
      ctx.fillStyle = gradient; ctx.fillRect(0, 0, 128, 128);
    });
    const groundShadow = (parent: Node, x: number, y: number, width: number, height: number) => {
      const sprite = new P.Sprite(contact); sprite.anchor.set(0.5); sprite.position.set(x, y);
      sprite.width = width; sprite.height = height; parent.addChild(sprite); return sprite;
    };
    const shadow = new P.Graphics().poly([445, 299, 684, 301, 683, 336, 446, 337]).fill({ color: 0x171b36, alpha: 0.25 }); porchProps.addChild(shadow);
    const beam = new P.Sprite(canvasTexture(960, 600, ctx => {
      // 柔邊光束終點落在石階上；不以硬邊三角形覆蓋整片地板。
      ctx.filter = 'blur(12px)';
      const gradient = ctx.createLinearGradient(716, 218, 560, 329);
      gradient.addColorStop(0, '#ffdf9d06'); gradient.addColorStop(1, '#ffdf9d38'); ctx.fillStyle = gradient;
      ctx.beginPath(); ctx.moveTo(716, 215); ctx.lineTo(450, 335); ctx.lineTo(684, 334); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffdb9638'; ctx.beginPath(); ctx.ellipse(568, 326, 110, 11, 0, 0, Math.PI * 2); ctx.fill();
    })); porchProps.addChild(beam);
    const props = art.values['props.json'] as Sheet;
    const prop = (index: number, x: number, y: number, width: number, height = width) => {
      const sprite = new P.Sprite(props.animations.play[index]); sprite.anchor.set(0.5);
      sprite.position.set(x, y); sprite.width = width; sprite.height = height; hallProps.addChild(sprite); return sprite;
    };
    const contents = new P.Container(); hallProps.addChild(contents);
    const compassShadow = groundShadow(contents, 466, 261, 76, 7);
    const compass = prop(0, 466, 246, 112, 62); contents.addChild(compass); compass.tint = 0xe9e4d7;
    const glass = new P.Graphics().poly([291, 211, 641, 211, 642, 263, 291, 261]).fill({ color: 0x9fc9d9, alpha: 0.055 });
    glass.poly([420, 212, 432, 212, 467, 261, 455, 261]).fill({ color: 0xd7e4f0, alpha: 0.08 });
    hallProps.addChild(glass);
    const layer = (file: string) => {
      const sprite = new P.Sprite(art!.values[file] as Texture); sprite.width = 960; sprite.height = 640; sprite.y = -40;
      hallProps.addChild(sprite); return sprite;
    };
    layer('cabinet-front.webp');
    const clothShadow = groundShadow(hallProps, 767, 239, 117, 9);
    const cloth = prop(1, 767, 223, 164, 102);
    const trolleyFront = layer('trolley-front.webp');
    // 托盤嵌進推車凹槽，布角則垂在前緣，兩者不能用同一遮擋順序。
    const clothFold = prop(1, 767, 223, 164, 102);
    const foldMask = new P.Graphics().poly([65, 270, 120, 260, 192, 331, 268, 395, 164, 440, 70, 398]
      .map((value, index) => index % 2 === 0 ? 767 + (value - 256) * 164 / 512 : 223 + (value - 256) * 102 / 512)).fill(0xffffff);
    hallProps.addChild(foldMask); clothFold.mask = foldMask;
    const cardShadow = groundShadow(hallProps, 128, 192, 32, 4);
    const card = prop(2, 128, 185, 67, 34); card.rotation = 0.04;
    const leafShadow = groundShadow(porchProps, 465, 416, 40, 6);
    const leaf = new P.Sprite(art.values['dew-leaf.webp'] as Texture); leaf.anchor.set(0.5, 1);
    leaf.position.set(465, 416); leaf.width = 48; leaf.height = 21; porchProps.addChild(leaf);
    const dew = new P.Graphics().moveTo(471, 400).bezierCurveTo(466, 407, 468, 410, 472, 409)
      .bezierCurveTo(475, 407, 471, 400, 471, 400).fill({ color: 0xb9e7e7, alpha: 0.9 });
    dew.circle(470.5, 405.5, 0.9).fill(0xffffff); porchProps.addChild(dew);
    groundShadow(porchProps, 718, 267, 68, 9);
    const lampParts = art.values['lamp-parts.json'] as Sheet;
    const lampBase = new P.Sprite(lampParts.textures.base), lampHood = new P.Sprite(lampParts.textures.hood);
    lampBase.anchor.set(0.5, 456 / 512); lampBase.position.set(718, 267);
    lampHood.anchor.set(0.5, 188 / 512); lampHood.position.set(718, 267 + (188 - 456) * 174 / 512);
    for (const part of [lampBase, lampHood]) { part.width = 174; part.height = 174; porchProps.addChild(part); }
    const people = new P.Container(); world.addChild(people);
    // 全身圖以腳掌與可見身高登錄；高解析原圖不經縮圖再放大。
    const castSprite = (key: keyof typeof CAST_ART, texture: Texture) => {
      const spec = CAST_ART[key], sprite = new P.Sprite(texture);
      sprite.anchor.set(spec.root[0] / spec.size, spec.root[1] / spec.size);
      const size = spec.height * spec.size / (spec.root[1] - spec.top);
      sprite.width = size; sprite.height = size; return sprite;
    };
    const milo = castSprite('milo', art.values.milo as Texture);
    const lumi = new P.AnimatedSprite({ textures: animationFrames(art.values['lumi-dew.json'] as Sheet), autoUpdate: false, loop: false });
    lumi.anchor.set(0.5, 456 / 512); lumi.width = 238; lumi.height = 238;
    const lumiIdle = castSprite('lumi', art.values.lumi as Texture);
    const lumiStowed = castSprite('lumi-stowed', art.values['cast-lumi-stowed.webp'] as Texture);
    const lumiGroup = new P.Container(); lumiGroup.addChild(lumiIdle); lumiGroup.addChild(lumi); lumiGroup.addChild(lumiStowed);
    const showLumi = () => {
      const resting = !lumi.playing && (lumi.currentFrame === 0 || lumi.currentFrame === 11);
      lumiIdle.visible = resting && lumi.currentFrame === 0;
      lumiStowed.visible = resting && lumi.currentFrame === 11;
      lumi.visible = !resting;
    };
    const actors: Partial<Record<ActorId, Node>> = { milo, lumi: lumiGroup };
    for (const id of ['noel', 'bruno', 'oli', 'finn'] as const) {
      actors[id] = castSprite(id, art.values[id] as Texture);
    }
    const restingScale = new Map(Object.values(actors).map(actor => [actor!, { x: actor!.scale.x, y: actor!.scale.y }]));
    const actorShadows = new Map<ActorId, Sprite>();
    for (const id of Object.keys(actors) as ActorId[]) {
      const contactShadow = groundShadow(people, 0, 0, id === 'milo' ? 70 : id === 'oli' ? 47 : 58, 11);
      actorShadows.set(id, contactShadow); people.addChild(actors[id]!);
    }
    let visibleActors: ActorId[] = [], lumiGoal = 0;
    const rings: Partial<Record<HotspotId, Interactive>> = {};
    for (const id of Object.keys(HOTSPOTS) as HotspotId[]) {
      const hit = HOTSPOTS[id], ring = new P.Graphics() as Interactive;
      ring.eventMode = 'static'; ring.cursor = 'pointer';
      ring.on('pointertap', () => { if (state && availableHotspots(state).includes(id)) onInspect(id); });
      world.addChild(ring); rings[id] = ring;
    }
    const chapterStage = createChapterStage(P, world);
    const fade = new P.Graphics().rect(0, 0, 960, 600).fill(0x1c192f); app.stage.addChild(fade); fade.alpha = 0;
    let state: PrologueState | undefined;
    let reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let focus: HotspotId | null = null;
    let elapsed = 0, lightElapsed = 0, transition = 1;
    const lightDuration = 650;
    const poseGoal = (next: PrologueState) => !lampIsLit(next) ? 0 : next.beat === 'lampResponse' && next.line < 2 ? 5 : 11;
    const updateLight = () => {
      const t = Math.min(1, lightElapsed / lightDuration), eased = t * t * (3 - 2 * t);
      lampHood.rotation = -0.14 * eased; beam.alpha = eased;
    };
    const drawRings = () => {
      const active = state ? availableHotspots(state) : [];
      for (const id of Object.keys(HOTSPOTS) as HotspotId[]) {
        const ring = rings[id]!, hit = HOTSPOTS[id]; ring.visible = active.includes(id);
        ring.clear().roundRect(hit.x, hit.y, hit.w, hit.h, 16)
          .fill({ color: 0x253146, alpha: id === 'leave' ? 0.85 : 0.05 })
          .stroke({ color: focus === id ? 0x8ff4dd : 0xffd793, width: focus === id ? 4 : 2, alpha: 0.95 });
      }
    };
    const syncClock = () => {
      if (destroyed) return;
      if (document.hidden || state?.notebook || state?.detail || (state?.chapter && chapterModal(state.chapter)) || reduced) app.stop(); else app.start();
      if (reduced) {
        lumi.gotoAndStop(lumiGoal);
        lightElapsed = state && lampIsLit(state) ? lightDuration : 0; transition = 1; fade.alpha = 0;
        for (const actor of Object.values(actors)) { const base = restingScale.get(actor!)!; actor!.scale.set(base.x, base.y); }
        updateLight();
      }
      showLumi();
      app.render();
    };
    const onVisibility = () => syncClock(); document.addEventListener('visibilitychange', onVisibility);
    removeVisibility = () => document.removeEventListener('visibilitychange', onVisibility);
    app.ticker.maxFPS = 60;
    app.ticker.add(ticker => {
      if (destroyed || !state) return;
      const delta = Math.min(ticker.deltaMS, 80); elapsed += delta;
      lumi.update({ deltaMS: delta, deltaTime: delta / (1000 / 60) });
      if (lumi.currentFrame >= lumiGoal) lumi.gotoAndStop(lumiGoal);
      showLumi();
      if (lampIsLit(state)) lightElapsed = Math.min(lightDuration, lightElapsed + delta);
      updateLight(); transition = Math.min(1, transition + delta / 320); fade.alpha = (1 - transition) * 0.55;
      visibleActors.forEach((id, index) => {
        const actor = actors[id]!, base = restingScale.get(actor)!;
        const breath = Math.sin(elapsed / (780 + index * 47) + index * 1.7) * 0.0025;
        actor.scale.set(base.x, base.y * (1 + breath));
      });
      for (const id of Object.keys(rings) as HotspotId[]) if (rings[id]!.visible) rings[id]!.alpha = focus === id ? 1 : 0.8 + Math.sin(elapsed / 650) * 0.15;
    });
    app.canvas.style.width = '100%'; app.canvas.style.height = '100%'; host.append(app.canvas);
    removeLayout = observeSceneSize(host, resolution => {
      if (destroyed) return;
      app.renderer.resize(960, 600, resolution);
      app.canvas.style.width = '100%'; app.canvas.style.height = '100%'; app.render();
    });
    return {
      setState(next) {
        if (destroyed) return;
        const previous = state; state = next; const outside = sceneLocation(next) === 'porch';
        if (previous && sceneLocation(previous) !== sceneLocation(next)) transition = 0;
        porch.visible = outside; hall.visible = !outside;
        hall.texture = art!.values[compassIsMissing(next) ? 'hall-after.webp' : 'hall.webp'] as Texture;
        porchProps.visible = outside; hallProps.visible = !outside;
        const present = !compassIsMissing(next);
        for (const item of [compass, compassShadow, cloth, clothShadow, clothFold, trolleyFront, card, cardShadow]) item.visible = present;
        leaf.visible = leafShadow.visible = dew.visible = next.beat !== 'welcome';
        shadow.visible = !lampIsLit(next); beam.visible = lampIsLit(next);
        if (lampIsLit(next) && (!previous || !lampIsLit(previous))) lightElapsed = 0;
        else if (!lampIsLit(next)) lightElapsed = 0;
        const goal = poseGoal(next);
        if (goal !== lumiGoal) {
          lumiGoal = goal;
          if (goal === 0 || reduced) lumi.gotoAndStop(goal);
          else if (lumi.currentFrame < goal) lumi.play();
        }
        const positions: [ActorId, number][] = next.chapter?.room === 'exhibit' ? [] : outside ? [['milo', 238], ['lumi', 421], ['noel', 562]]
          : next.beat === 'preparation' || next.chapter ? [['milo', 113], ['bruno', 245], ['lumi', 332], ['noel', 585], ['finn', 730], ['oli', 885]]
          : [['milo', 116], ['lumi', 243], ['noel', compassIsMissing(next) ? 705 : 868]];
        visibleActors = positions.map(([id]) => id);
        for (const id of Object.keys(actors) as ActorId[]) {
          actors[id]!.visible = actorShadows.get(id)!.visible = visibleActors.includes(id);
        }
        for (const [id, x] of positions) {
          actors[id]!.position.set(x, 414); actorShadows.get(id)!.position.set(x, 418);
        }
        chapterStage.update(next.chapter); updateLight(); drawRings(); syncClock();
      },
      setReducedMotion(value) { if (destroyed) return; reduced = value; syncClock(); },
      focusHotspot(target) { if (destroyed) return; focus = target as HotspotId | null; chapterStage.focus(target); drawRings(); app.render(); },
      destroy() { destroy(); },
    };
  } catch (error) {
    destroy();
    if (!signal.aborted) console.error('午夜博物館場景載入失敗', error);
    throw error;
  }
}
