// Photo challenges: the theme of the week, the album, and how close a photo comes to a friend's. Each one is a short list
// of things that must be true of the picture, checked on this device. No drawing here, so tests can use it.
import type { Facts, Shot } from './shot.ts';
import type { Hour, Kind, Season } from './weather.ts';
import type { T2 } from '../tales/types.ts';
/** what a picture needs. sight: a sight of the album's own place; near: how close, in metres; sights: how many of any kind; up: metres over the ground */
export type Need = { sight?: number; what?: T2; near?: number; sights?: number; pilot?: true; air?: boolean; up?: number; hour?: Hour[]; kind?: Kind[]; season?: Season[]; look?: string[]; frame?: string };
export type Theme = { id: string; title: T2; tip: T2; need: Need };
export type Page = Theme & { place: string; where: T2 };

export const THEMES: Theme[] = [
  { id: 'gold', title: ['Golden light', 'सुनहरी रोशनी'], tip: ['Any sight, in the morning or the evening. Set the light in the Light tab.', 'कोई भी जगह, सुबह या शाम को। रोशनी “रोशनी” टैब में चुनें।'], need: { hour: ['morning', 'evening'], sights: 1 } },
  { id: 'wing', title: ['Wing in the sky', 'आसमान में पंख'], tip: ['Take a photo of yourself while you are flying.', 'उड़ते हुए अपनी फ़ोटो लें।'], need: { air: true, pilot: true } },
  { id: 'rain', title: ['Rainy day', 'बारिश का दिन'], tip: ['Choose rain or a storm under Weather first. In Ladakh and Spiti it stays dry.', 'पहले मौसम में बारिश या तूफ़ान चुनें। लद्दाख और स्पीति सूखे रहते हैं।'], need: { kind: ['rain', 'storm'], sights: 1 } },
  { id: 'high', title: ['From high up', 'ऊँचाई से'], tip: ['Take it with the camera at least 300 m above the ground.', 'कैमरा ज़मीन से कम से कम 300 मी ऊपर हो।'], need: { up: 300 } },
  { id: 'duo', title: ['Two in one', 'एक में दो'], tip: ['Get two sights into one picture. It is easier from the air.', 'एक ही फ़ोटो में दो जगहें लाएँ। हवा से यह आसान है।'], need: { sights: 2 } },
  { id: 'night', title: ['After dark', 'रात ढले'], tip: ['Any sight at night. Choose Night in the Light tab.', 'रात में कोई भी जगह। “रोशनी” टैब में रात चुनें।'], need: { hour: ['night'], sights: 1 } },
  { id: 'close', title: ['Up close', 'बिल्कुल पास से'], tip: ['Stand within 200 m of a sight.', 'किसी जगह से 200 मी के भीतर खड़े हों।'], need: { sights: 1, near: 200 } },
  { id: 'mist', title: ['In the mist', 'कोहरे में'], tip: ['Choose mist under Weather, then find a sight.', 'मौसम में कोहरा चुनें, फिर कोई जगह ढूँढें।'], need: { kind: ['mist'], sights: 1 } },
  { id: 'past', title: ['Like an old photo', 'पुरानी फ़ोटो जैसी'], tip: ['Any sight, in the Old print or Black and white look.', 'कोई भी जगह, “पुराना” या “श्वेत-श्याम” रंग में।'], need: { look: ['old', 'mono'], sights: 1 } },
  { id: 'winter', title: ['Winter days', 'सर्दी के दिन'], tip: ['Any sight in winter. Choose the season under Weather.', 'सर्दी में कोई भी जगह। ऋतु मौसम में चुनें।'], need: { season: ['winter'], sights: 1 } },
  { id: 'card', title: ['Send a postcard', 'एक पोस्टकार्ड'], tip: ['Any sight, in the Postcard frame.', 'कोई भी जगह, “पोस्टकार्ड” फ़्रेम में।'], need: { frame: 'card', sights: 1 } },
  { id: 'self', title: ['I was here', 'मैं और यह जगह'], tip: ['You and a sight in one picture, on the ground.', 'ज़मीन पर, आप और कोई जगह एक ही फ़ोटो में।'], need: { air: false, pilot: true, sights: 1 } },
];
export const ALBUM: Page[] = [
  { id: 'bir', place: 'bir', where: ['Bir Billing', 'बीड़ बिलिंग'], title: ['Evening over Bir', 'बीड़ की शाम'], tip: ['Fly, and take yourself in the evening light.', 'उड़ें, और शाम की रोशनी में अपनी फ़ोटो लें।'], need: { air: true, pilot: true, hour: ['evening'] } },
  { id: 'taj', place: 'taj-mahal', where: ['Taj Mahal', 'ताजमहल'], title: ['The Taj at first light', 'भोर में ताज'], tip: ['White marble takes the colour of the sky.', 'सफ़ेद संगमरमर आसमान का रंग ले लेता है।'], need: { sight: 0, what: ['Taj Mahal', 'ताजमहल'], hour: ['morning'] } },
  { id: 'hawa', place: 'hawa-mahal', where: ['Jaipur', 'जयपुर'], title: ['The wall of windows', 'झरोखों की दीवार'], tip: ['Go close to the palace of winds and count its windows.', 'हवा महल के पास जाएँ और झरोखे गिनें।'], need: { sight: 0, what: ['Hawa Mahal', 'हवा महल'], near: 160 } },
  { id: 'gate', place: 'gateway-of-india', where: ['Mumbai', 'मुंबई'], title: ['Evening at the Gateway', 'गेटवे की शाम'], tip: ['Stand in front of the arch as the light goes.', 'ढलती रोशनी में मेहराब के सामने खड़े हों।'], need: { sight: 0, what: ['Gateway of India', 'गेटवे ऑफ़ इंडिया'], hour: ['evening'], pilot: true, air: false } },
  { id: 'howrah', place: 'howrah-bridge', where: ['Kolkata', 'कोलकाता'], title: ['The bridge at night', 'रात का पुल'], tip: ['Get all of the bridge in, after dark.', 'रात में पूरा पुल फ़्रेम में लें।'], need: { sight: 0, what: ['Howrah Bridge', 'हावड़ा ब्रिज'], hour: ['night'] } },
  { id: 'fort', place: 'jaisalmer-fort', where: ['Jaisalmer', 'जैसलमेर'], title: ['The golden fort', 'सोनार किला'], tip: ['Its yellow sandstone glows in the evening.', 'इसका पीला बलुआ पत्थर शाम को दमकता है।'], need: { sight: 0, what: ['Jaisalmer Fort', 'जैसलमेर किला'], hour: ['evening'] } },
  { id: 'char', place: 'charminar', where: ['Hyderabad', 'हैदराबाद'], title: ['A card from Charminar', 'चारमीनार से एक कार्ड'], tip: ['Four towers, one postcard.', 'चार मीनारें, एक पोस्टकार्ड।'], need: { sight: 0, what: ['Charminar', 'चारमीनार'], frame: 'card' } },
  { id: 'lake', place: 'pangong-tso', where: ['Ladakh', 'लद्दाख'], title: ['The high lake', 'ऊँची झील'], tip: ['Show Pangong Tso from 200 m up or more.', 'पैंगोंग त्सो को 200 मी या ज़्यादा ऊँचाई से दिखाएँ।'], need: { sight: 0, what: ['Pangong Tso', 'पैंगोंग त्सो'], up: 200 } },
  { id: 'roots', place: 'living-root-bridges', where: ['Meghalaya', 'मेघालय'], title: ['Bridges that grow', 'उगते हुए पुल'], tip: ['Meghalaya is one of the wettest places on Earth, so take it in the rain.', 'मेघालय दुनिया की सबसे ज़्यादा बारिश वाली जगहों में है, तो फ़ोटो बारिश में लें।'], need: { sight: 0, what: ['Living Root Bridges', 'जड़ों के पुल'], kind: ['rain'] } },
  { id: 'unity', place: 'statue-of-unity', where: ['Kevadia', 'केवड़िया'], title: ['Beside a giant', 'विशाल के बगल में'], tip: ['Your wing and the tallest statue in the world.', 'आपका पंख और दुनिया की सबसे ऊँची मूर्ति।'], need: { sight: 0, what: ['Statue of Unity', 'स्टैच्यू ऑफ़ यूनिटी'], air: true, pilot: true } },
  { id: 'salt', place: 'rann-of-kutch', where: ['Kutch', 'कच्छ'], title: ['The white desert', 'सफ़ेद रेगिस्तान'], tip: ['The salt dries white in winter.', 'सर्दी में नमक सूखकर सफ़ेद हो जाता है।'], need: { sight: 0, what: ['Rann of Kutch', 'कच्छ का रण'], season: ['winter'] } },
  { id: 'snow', place: 'gulmarg', where: ['Kashmir', 'कश्मीर'], title: ['Snow falling', 'गिरती बर्फ़'], tip: ['Be in the picture while it snows.', 'बर्फ़ गिरते समय फ़ोटो में रहें।'], need: { kind: ['snow'], pilot: true, sight: 0, what: ['Gulmarg', 'गुलमर्ग'] } },
];
export const PAY = { week: 100, page: 60, star: 30 };

/** weeks begin on Monday, UTC, so everyone has the same theme at the same time */
export const weekOf = (t: number) => Math.floor((t / 864e5 + 3) / 7), daysLeft = (t: number) => Math.ceil((weekOf(t) + 1) * 7 - 3 - t / 864e5);
export const themeOf = (w: number) => THEMES[((w * 5) % THEMES.length + THEMES.length) % THEMES.length];

const LIGHT: Record<Hour, T2> = { morning: ['Morning light', 'सुबह की रोशनी'], day: ['Daylight', 'दिन की रोशनी'], evening: ['Evening light', 'शाम की रोशनी'], night: ['At night', 'रात में'] };
/** the list of what the picture needs, each with whether it is there */
export function checks(n: Need, f: Facts, here: string): [T2, boolean][] {
  const o: [T2, boolean][] = [], far = n.near ?? 1e9;
  if (n.sight !== undefined) o.push([n.what!, f.seen.some(s => s.id === here + ':' + n.sight)]);
  if (n.sights) o.push([n.sights > 1 ? [n.sights + ' sights', n.sights + ' जगहें'] : ['A sight', 'कोई जगह'], f.seen.length >= n.sights]);
  if (n.near) o.push([[`Within ${far} m`, `${far} मी के भीतर`], f.seen.some(s => s.d <= far && (n.sight === undefined || s.id === here + ':' + n.sight))]);
  if (n.pilot) o.push([['You', 'आप'], f.pilot]); if (n.air !== undefined) o.push([n.air ? ['Flying', 'उड़ते हुए'] : ['On the ground', 'ज़मीन पर'], f.air === n.air]);
  if (n.up) o.push([[`${n.up} m up`, `${n.up} मी ऊपर`], f.up >= n.up]);
  if (n.hour) o.push([n.hour.length > 1 ? ['Morning or evening', 'सुबह या शाम'] : LIGHT[n.hour[0]], n.hour.includes(f.hour)]);
  if (n.kind) o.push([n.kind[0] === 'rain' ? ['Rain', 'बारिश'] : n.kind[0] === 'snow' ? ['Snow', 'बर्फ़'] : ['Mist', 'कोहरा'], n.kind.includes(f.kind)]);
  if (n.season) o.push([['Winter', 'सर्दी'], n.season.includes(f.season)]); if (n.look) o.push([['Old print or black and white', 'पुराना या श्वेत-श्याम'], n.look.includes(f.look)]); if (n.frame) o.push([['Postcard frame', 'पोस्टकार्ड फ़्रेम'], f.frame === n.frame]);
  return o;
}
export const fits = (n: Need, f: Facts, here: string) => checks(n, f, here).every(c => c[1]);

/** how far off the camera may be before half the marks are gone. It grows with the distance to what the photo looks at */
export const slack = (s: Shot, view: number) => Math.max(s.air ? 45 : 7, Math.min(s.air ? 160 : 60, view * 0.16));
const near = (e: number, half: number) => 1 / (1 + (e / half) ** 2);
/** 0 to 100: the same spot, the same direction, the same zoom, and a little for the look and the frame. view: metres to what the photo looks at */
export function match(s: Shot, f: Shot | Facts, view: number): number {
  const dot = Math.cos(s.pitch) * Math.cos(f.pitch) * Math.cos(s.yaw - f.yaw) + Math.sin(s.pitch) * Math.sin(f.pitch), off = Math.acos(Math.max(-1, Math.min(1, dot))) * 57.2958;
  const spot = near(Math.hypot(s.x - f.x, s.y - f.y, s.z - f.z), slack(s, view)), way = near(off, s.fov * 0.32), zoom = near(Math.abs(Math.log(s.fov / f.fov)), 0.6);
  return Math.round(100 * spot * way * zoom * (0.88 + (s.look === f.look ? 0.06 : 0) + (s.frame === f.frame ? 0.06 : 0)));
}
export const starsOf = (m: number) => m >= 85 ? 3 : m >= 68 ? 2 : m >= 45 ? 1 : 0;
