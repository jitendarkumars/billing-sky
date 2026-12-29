// Which rides each place offers beside the motorbike, the auto and the jeep. Kept small: the rides themselves load when they are first wanted.
import type { RideId } from './drive.ts';
/** the order matters: friends are told a ride by its place in this list, so new ones go at the end */
export const TOURS = ['ski', 'skate', 'raft', 'heli', 'camel', 'yak', 'speed', 'shikara', 'house', 'train', 'cable', 'balloon', 'safari', 'coaster'] as const;
export type TourId = typeof TOURS[number];
export type AnyRide = RideId | TourId;
export const OFFER: Record<TourId, string[]> = {
  ski: ['gulmarg', 'auli', 'manali'], skate: ['pangong-tso'], raft: ['rishikesh'], heli: ['manali', 'gangtok', 'statue-of-unity'],
  camel: ['jaisalmer-fort', 'rann-of-kutch', 'dholavira-citadel', 'nubra-valley'], yak: ['manali', 'gangtok', 'spiti-valley', 'pangong-tso', 'tso-moriri'],
  speed: ['goa-beaches', 'andaman-islands', 'varkala-cliff', 'gokarna', 'puducherry', 'gateway-of-india'], shikara: ['dal-lake', 'udaipur', 'nainital'], house: ['kerala-backwaters'],
  train: ['bir', 'darjeeling-hills', 'shimla', 'ooty'], cable: ['gulmarg', 'mussoorie', 'gangtok'], balloon: ['hampi', 'lonavala', 'kamshet', 'hawa-mahal'], safari: ['kaziranga', 'ranthambore-fort', 'jim-corbett'], coaster: ['wonderla', 'imagicaa', 'esselworld'],
};
export const offers = (place: string): TourId[] => TOURS.filter(k => OFFER[k].includes(place));
export const isTour = (k: string): k is TourId => (TOURS as readonly string[]).includes(k);
/** the word for a ride's name: Srinagar has shikaras, the other lakes have rowing boats */
export const nameOf = (k: AnyRide, place: string) => (k === 'shikara' && place !== 'dal-lake' ? 'v_boat' : 'v_' + k) as 'v_ski';
export const lineOf = (k: AnyRide, place: string) => (k === 'shikara' && place !== 'dal-lake' ? 'vb_boat' : 'vb_' + k) as 'vb_ski';
