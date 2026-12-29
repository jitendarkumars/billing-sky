// The radio: four stations, all made up on the spot. Text only here, so tests can read every line in both languages.
import { STATIONS, type Station } from './stations.ts';
import type { Hour, Kind, Season } from '../game/weather.ts';
type T2 = [string, string];
export type Show = { station: Station; hour: Hour; kind: Kind; season: Season; place: string; near: string; height: number; fly: boolean };
/** Hindustani ragas each have their hours; in the rains Malhar may be sung at any time */
export const RAGAS: Record<Hour | 'rain', { raag: string; hi: string; why: T2 }> = {
  morning: { raag: 'Bhairav', hi: 'भैरव', why: ['sung at daybreak', 'भोर में गाया जाता है'] }, day: { raag: 'Brindavani Sarang', hi: 'वृंदावनी सारंग', why: ['for the midday heat', 'दोपहर की गर्मी के लिए'] },
  evening: { raag: 'Yaman', hi: 'यमन', why: ['for dusk, when the lamps are lit', 'साँझ के लिए, जब दीये जलते हैं'] }, night: { raag: 'Darbari Kanada', hi: 'दरबारी कान्हड़ा', why: ['for the deep of the night', 'गहरी रात के लिए'] },
  rain: { raag: 'Miyan ki Malhar', hi: 'मियाँ की मल्हार', why: ['a raga of the rains', 'बरसात का राग'] } };
export const ragaOf = (s: { hour: Hour; kind: Kind }) => RAGAS[s.kind === 'rain' || s.kind === 'storm' ? 'rain' : s.hour];
const SKY: Record<Kind, T2> = { clear: ['The sky is clear', 'आसमान साफ़ है'], cloudy: ['There are clouds about', 'बादल छाए हैं'], mist: ['There is mist about, so fly gently', 'धुंध है, इसलिए आराम से उड़ें'], rain: ['It is raining', 'बारिश हो रही है'], snow: ['Snow is falling', 'बर्फ़ गिर रही है'], storm: ['There is a storm about. Stay well away from the tall dark cloud', 'तूफ़ान है। ऊँचे काले बादल से दूर रहें'] };
const HELLO: Record<Hour, T2> = { morning: ['Good morning', 'सुप्रभात'], day: ['Hello', 'नमस्ते'], evening: ['Good evening', 'शुभ संध्या'], night: ['Good night, sky people', 'शुभ रात्रि, आसमान वालो'] };
export const TIPS: T2[] = [
  ['Warm air rises over sunny slopes and dark fields. Look for birds turning.', 'धूप वाली ढलानों और गहरे रंग के खेतों पर गर्म हवा उठती है। चक्कर काटते पक्षियों को देखें।'],
  ['When the beeps get faster, you are climbing. Turn and stay in it.', 'बीप तेज़ हो, तो आप ऊपर जा रहे हैं। वहीं मुड़ें और उसी में रहें।'],
  ['Keep a landing field in reach at all times.', 'उतरने का मैदान हमेशा पहुँच में रखें।'],
  ['Slow down just before you touch the ground, and you land like a feather.', 'ज़मीन छूने से ठीक पहले धीमे हों, तो पंख की तरह उतरेंगे।'],
  ['Storm clouds pull you up. Keep well clear of anything tall and dark.', 'तूफ़ानी बादल ऊपर खींचते हैं। ऊँची, काली चीज़ों से दूर रहें।']];
/** what the presenter says now: who speaks, in both languages. n picks the next kind of line, r is a dice throw from 0 to 1 */
export function line(s: Show, n: number, r: number): { who: T2; say: T2 } {
  const S = STATIONS.find(q => q.id === s.station) ?? STATIONS[0], pick = <T,>(a: T[]) => a[Math.min(a.length - 1, Math.floor(r * a.length))], R = ragaOf(s), near: T2 = s.near ? [`Look out for ${s.near}.`, `${s.near} पर नज़र रखें।`] : [`You are at ${s.place}.`, `आप ${s.place} में हैं।`];
  if (s.station === 'raga') return { who: S.host, say: n % 2 ? [`That was ${R.raag}. ${near[0]}`, `यह था राग ${R.hi}। ${near[1]}`] : [`This is raga ${R.raag}, ${R.why[0]}.`, `यह है राग ${R.hi}, ${R.why[1]}।`] };
  if (s.station === 'monsoon') return { who: S.host, say: pick<T2>([[`Hands up, ${s.place}! Only the dhol tonight. Well, and a wing or two.`.replace(' tonight', s.hour === 'night' || s.hour === 'evening' ? ' tonight' : ' today'), `हाथ ऊपर, ${s.place}! आज बस ढोल बजेगा। और एक-दो पंख।`], ['This one goes out to everybody who landed on their feet.', 'यह धुन उनके लिए जो अपने पैरों पर उतरे।'], [`${SKY[s.kind][0]}. Turn it up!`, `${SKY[s.kind][1]}। आवाज़ बढ़ाइए!`]]) };
  if (s.station === 'crew') { const h = Math.round(s.height / 10) * 10, tara: T2 = ['Tara', 'तारा'], dorje: T2 = ['Dorje', 'दोर्जे'], vikram: T2 = ['Vikram', 'विक्रम'];
    return n % 3 === 0 ? { who: tara, say: pick(TIPS) } : n % 3 === 1 ? { who: dorje, say: s.fly ? [`I see you, about ${h} metres up. The jeep is ready when you are down.`, `दिख रहे हैं आप, क़रीब ${h} मीटर ऊपर। उतरेंगे तो जीप तैयार है।`] : ['The jeep is warm. Say the word and we go up again.', 'जीप गर्म है। बस कहिए, फिर ऊपर चलते हैं।'] } : { who: vikram, say: pick<T2>([['Nice hat. Was it always inside out?', 'टोपी अच्छी है। हमेशा से उल्टी थी क्या?'], ['I could do that with my eyes shut. I would not, but I could.', 'यह मैं आँख बंद करके कर लूँ। करूँगा नहीं, पर कर सकता हूँ।'], ['Save me some chai. And the big samosa.', 'मेरे लिए चाय बचाना। और बड़ा समोसा भी।']]) }; }
  return { who: S.host, say: n % 2 ? pick(TIPS) : [`${HELLO[s.hour][0]} from Akash FM. ${SKY[s.kind][0]}. ${near[0]}`, `${HELLO[s.hour][1]}, आकाश एफ़एम से। ${SKY[s.kind][1]}। ${near[1]}`] };
}
/** which music suits a place, its weather and the hour */
export type Plan = { lead: 'flute' | 'sitar' | 'santoor' | 'beats'; raag: string; bpm: number; tala: '' | 'keherwa' | 'teental'; go?: boolean };
export function planOf(s: { station: Station; hour: Hour; kind: Kind; lat: number; desert: boolean; high: boolean; seed: number; sport: boolean }): Plan {
  const R = ragaOf(s), wet = R === RAGAS.rain; if (s.station === 'akash') return { lead: 'flute', raag: R.raag, bpm: 54, tala: '', go: true }; if (s.station === 'raga') return { lead: 'sitar', raag: R.raag, bpm: 88, tala: 'teental', go: true };
  if (s.station === 'monsoon' || s.sport) return { lead: 'beats', raag: wet ? 'Miyan ki Malhar' : 'Desh', bpm: s.sport ? 104 : 96, tala: '', go: true };
  const night = s.hour === 'night', south = s.lat < 16, raag = wet || night || s.hour === 'morning' || s.hour === 'evening' ? R.raag : south ? 'Hamsadhwani' : s.desert ? 'Maand' : s.high ? 'Bhupali' : 'Desh', lead = night || south ? 'flute' : s.high ? s.seed % 2 ? 'santoor' : 'flute' : s.seed % 3 === 0 ? 'flute' : 'sitar';
  return { lead, raag, bpm: night ? 56 : lead === 'flute' ? 66 : 76, tala: night ? '' : 'keherwa' };
}
