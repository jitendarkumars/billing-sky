// What a story is made of. Every text comes as [English, Hindi].
export type T2 = [string, string];
export type Line = [who: string, en: string, hi: string];
export type Kind = 'meet' | 'look' | 'rite' | 'chase' | 'find' | 'ask' | 'choice' | 'tail' | 'air' | 'race' | 'sky' | 'land' | 'lead' | 'shot' | 'gain' | 'dist' | 'drive' | 'game' | 'hark' | 'tune';
/** what there is to hear; hush is the silence itself */
export type Snd = 'water' | 'wave' | 'fall' | 'bell' | 'horn' | 'hush';
/** at: a sight of the place, or a named spot in Bir. say: spoken once the step is done. talk: spoken on the way. from: someone drives you there first */
export type Step = { k: Kind; at?: string; from?: string; goal: T2; who?: string; say?: Line[]; talk?: Line[]; n?: number; what?: 'scrap' | 'key' | 'bottle' | 'basket' | 'gate'; r?: number; h?: number; id?: string; q?: T2; a?: T2[]; why?: T2; then?: Line[][]; rival?: string; smoke?: true; /** hark: what to listen for, recorded for n seconds */ snd?: Snd; /** tune: a names the keys, deg says how high each one is, notes are the rounds */ deg?: number[]; notes?: number[][]; drum?: true };
export type Tale = { id: string; book: number; place: string; where: T2; title: T2; about: T2; page: { t: T2; x: T2 }; points: number; steps: Step[] };
export type Book = { id: string; t: T2; about: T2; end: T2 };
export type Look = { name: T2; coat: number; legs?: number; head: 'cap' | 'turban' | 'scarf' | 'hair' | 'bun' | 'helmet' | 'goat' | 'monkey'; top?: number; hair?: number; robe?: number; beard?: number; glasses?: true; phones?: true; size?: number };
