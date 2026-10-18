import type { Pixi, Sprite, Texture } from '../magic-workshop/scene-types';
import { CAST, type ActorId } from './prologue';
import { CAST_ART } from './art-metadata';

export interface Sheet {
  textures: Record<string, Texture>;
  animations: { play: Texture[] };
  data: { frames: Record<string, { duration: number }>; animations: { play: string[] } };
}
export interface AnimatedActor extends Sprite {
  loop: boolean; playing: boolean; currentFrame: number;
  play(): void; stop(): void; gotoAndPlay(frame: number): void; gotoAndStop(frame: number): void;
  update(ticker: { deltaTime: number; deltaMS: number }): void;
}
export interface DetectivePixi extends Pixi {
  Assets: { load<T>(input: { src: string; data?: Record<string, unknown> }): Promise<T>; unload(url: string): Promise<void> };
  AnimatedSprite: new (options: { textures: { texture: Texture; time: number }[]; autoUpdate: boolean; loop: boolean }) => AnimatedActor;
}
export const museumArtUrl = (file: string) => `${import.meta.env.BASE_URL}assets/images/detective/midnight-museum/${file}`;
export const portraitUrl = (actor: ActorId) => museumArtUrl(`portrait-${actor}.webp`);
export const ART_FILES = ['porch.webp', 'hall.webp', 'hall-after.webp', 'cabinet-front.webp', 'trolley-front.webp',
  'dew-leaf.webp', 'cast-lumi-stowed.webp', 'lumi-dew.json', 'lamp-parts.json', 'props.json',
  ...Object.keys(CAST).map(actor => `portrait-${actor}.webp`)] as const;
interface Lease { refs: number; promise: Promise<unknown>; unloading?: Promise<void> }
const leases = new Map<string, Lease>();
/** StrictMode、重試與過期載入共用資源時，舊場景不能卸載新場景還在用的貼圖。 */
async function acquire(P: DetectivePixi, url: string): Promise<{ promise: Promise<unknown>; release(): void }> {
  let held = leases.get(url);
  if (held?.unloading) { await held.unloading; return acquire(P, url); }
  if (!held) {
    held = { refs: 0, promise: P.Assets.load({ src: url, data: url.endsWith('.json')
      ? { textureOptions: { scaleMode: 'linear' }, cachePrefix: 'midnight-' } : { scaleMode: 'linear' } }) };
    leases.set(url, held);
  }
  held.refs++;
  const lease = held;
  let released = false;
  return { promise: lease.promise, release() {
    if (released) return;
    released = true; lease.refs--;
    void lease.promise.then(() => {
      if (lease.refs === 0 && !lease.unloading && leases.get(url) === lease) {
        lease.unloading = P.Assets.unload(url).catch(() => {}).then(() => { if (leases.get(url) === lease) leases.delete(url); });
      }
    }, () => { if (lease.refs === 0 && leases.get(url) === lease) leases.delete(url); });
  } };
}
export async function loadDetectiveArt(P: DetectivePixi, signal: AbortSignal) {
  signal.throwIfAborted();
  const releases: (() => void)[] = [];
  let disposed = false;
  const release = () => { disposed = true; releases.splice(0).forEach(fn => fn()); };
  signal.addEventListener('abort', release, { once: true });
  const urls: Record<string, string> = Object.fromEntries([
    ...ART_FILES.map(file => [file, museumArtUrl(file)]),
    ...Object.keys(CAST).map(actor => [actor, museumArtUrl(CAST_ART[actor as ActorId].file)]),
  ]);
  try {
    const entries = await Promise.all(Object.entries(urls).map(async ([key, url]) => {
      const held = await acquire(P, url);
      if (disposed) { held.release(); signal.throwIfAborted(); throw new Error('素材已卸載'); }
      releases.push(held.release);
      const value = await held.promise; signal.throwIfAborted();
      return [key, value] as const;
    }));
    signal.throwIfAborted();
    return { values: Object.fromEntries(entries) as Record<string, Texture | Sheet>, destroy() {
      signal.removeEventListener('abort', release); release();
    } };
  } catch (error) { signal.removeEventListener('abort', release); release(); throw error; }
}
export function animationFrames(sheet: Sheet) {
  return sheet.animations.play.map((texture, i) => ({ texture, time: sheet.data.frames[sheet.data.animations.play[i]].duration }));
}
