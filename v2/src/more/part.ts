// What every adventure is to the game: a page in the list, and perhaps something going on in the world.
import type { Stage } from '../tell.ts';
import type { T2 } from '../tales/types.ts';
import type { Landing } from '../game/flight.ts';
import type { Now, Season, Kind, Hour, Spot } from '../game/weather.ts';
import type { PilotView } from '../world/pilot.ts';
import { icon } from '../ui/icons.ts';
import { getLang, num } from '../ui/text.ts';
import { esc } from '../ui/atlas.ts';
import { TOWNS } from '../tales/towns.ts';

export type Icon = keyof typeof icon;
export type Lent = { season?: Season; kind?: Kind; hour?: Hour } | null;
/** what only the running game can do for an adventure */
export type Hooks = {
  halt(): void; lend(s: Lent): void; now(): Now; spot: Spot; free(): boolean; view: PilotView; air: import('three/webgpu').Group; wing(): void; share(text: string, url: string): Promise<'shared' | 'copied' | 'no'>; snap(): void; touch: boolean; calm(): boolean;
  /** keeps trees and grass off these spots, under a name; null lets them grow back */ bare(id: string, l: { x: number; z: number; r: number }[] | null): void;
  /** open country here, far enough from any place of worship for games */ open: boolean;
  /** runs something here, or after the journey to the place where it belongs */
  go(place: string, what: string): boolean; page(id: string): void; close(): void; resume(): void; stop(): void; only(p: Part): void; /** starts the diary's recording for a flight that begins in the air */ record(): void;
};
type Vec = { set(x: number, y: number, z: number): unknown };
export interface Part {
  readonly id: string; readonly icon: Icon; readonly name: T2; readonly about: T2; on?: boolean;
  badge?(): string; html(arg: string): string; title?(arg: string): string; act?(v: string): void; run?(what: string): void; shown?(e: HTMLElement, arg: string): void; hidden?(): void;
  update?(time: number, dt: number): void; fresh?(): void; left?(): void; launched?(): void; /** true: this adventure shows its own result */ landed?(l: Landing): boolean; crashed?(): void; stop?(): void; press?(): boolean; /** the big button while this goes on, or while you stand near something of it */ readonly tool?: { t: string; i: Icon } | null; /** a place to stand still: the controls go to `pad` */ readonly still?: boolean; /** seen through your own eyes, with nothing in the way */ readonly eyes?: boolean; /** the adventure moves the glider itself */ readonly drives?: boolean; /** how wide the view is, in degrees */ readonly lens?: number; pad?(dt: number, i: { steer: number; go: number; brake: number }): void; drag?(x: number, y: number): void; shot?(eye: Vec, aim: Vec): boolean; readonly target?: { x: number; y: number; z: number } | null;
}
export const tx = (t: T2) => t[getLang() === 'hi' ? 1 : 0], put = (t: T2, o: Record<string, string | number>) => tx(t).replace(/\{(\w+)\}/g, (_, k) => String(o[k] ?? '')), stars = (n: number) => `<span class="stars" role="img" aria-label="${n}/3">${[0, 1, 2].map(i => `<i class="${i < n ? 'y' : ''}">${icon.star}</i>`).join('')}</span>`;
export const btn = (v: string, text: string, cls = '', ic = '', dis = false) => `<button class="btn ${cls}" data-do="more" data-v="${v}"${dis ? ' disabled' : ''}>${ic}<span>${text}</span></button>`;
export const row = (o: { cls?: string; ic: string; t: string; s: string; end?: string }) => `<li class="${o.cls ?? ''}"><i>${o.ic}</i><div><b>${o.t}</b><small>${o.s}</small></div>${o.end ? `<div class="end">${o.end}</div>` : ''}</li>`;
/** a place's name, in Hindi too when we know it */
export const town = (d: Stage, id: string) => { const q = TOWNS[id]; return q ? tx(q) : d.ui.names.get(id) ?? id.replace(/-/g, ' ').replace(/\b[a-z]/g, c => c.toUpperCase()); };
export const dot = () => getLang() === 'hi' ? '।' : '.';
export const metres = (d: number) => { const hi = getLang() === 'hi'; return d < 950 ? Math.round(d / 10) * 10 + (hi ? ' मीटर' : ' m') : (d / 1000).toFixed(1) + (hi ? ' किमी' : ' km'); }, clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export { esc, icon, num, getLang };
export type D = Stage;
