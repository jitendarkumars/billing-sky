// Today's flight in words. {a}, {b} and {c} are the marks for one, two and three stars.
import type { Aim } from '../game/today.ts';
import type { T2 } from './types.ts';
export const AIM: Record<Aim, { i: 'flower' | 'thermal' | 'time' | 'target' | 'pin' | 'wing'; t: T2; s: T2; r: T2 }> = {
  flowers: { i: 'flower', t: ['Gather marigolds: {a}, {b} or {c} in one flight', 'एक उड़ान में गेंदे चुनें: {a}, {b} या {c}'], s: ['{n} of {m} marigolds', '{m} में से {n} गेंदे'], r: ['You gathered {n} marigolds.', 'आपने {n} गेंदे चुने।'] },
  gain: { i: 'thermal', t: ['Climb above the launch: {a}, {b} or {c}', 'उड़ान स्थल से ऊपर चढ़ें: {a}, {b} या {c}'], s: ['{n} of {m} climbed', '{m} में से {n} चढ़े'], r: ['You climbed {n}.', 'आप {n} ऊपर चढ़े।'] },
  time: { i: 'time', t: ['Stay in the air: {a}, {b} or {c} minutes', 'हवा में बने रहें: {a}, {b} या {c} मिनट'], s: ['{n} of {m} minutes', '{m} में से {n} मिनट'], r: ['You flew for {n} minutes.', 'आप {n} मिनट उड़े।'] },
  near: { i: 'target', t: ['Land close to the middle of the field: within {a}, {b} or {c}', 'मैदान के बीच के पास उतरें: {a}, {b} या {c} के भीतर'], s: ['', ''], r: ['You landed {n} from the middle.', 'आप बीच से {n} दूर उतरे।'] },
  sights: { i: 'pin', t: ['Fly past sights of the place: {a}, {b} or {c}', 'यहाँ की देखने लायक जगहों के पास से उड़ें: {a}, {b} या {c}'], s: ['Sights: {n} of {m}', 'जगहें: {m} में से {n}'], r: ['You flew past {n}.', 'आप {n} जगहों के पास से उड़े।'] },
  far: { i: 'wing', t: ['Fly far from the launch: {a}, {b} or {c}', 'उड़ान स्थल से दूर जाएँ: {a}, {b} या {c}'], s: ['{n} of {m}', '{m} में से {n}'], r: ['You got {n} away from the launch.', 'आप उड़ान स्थल से {n} दूर पहुँचे।'] },
};
export const W = {
  name: ['Today’s flight', 'आज की उड़ान'], about: ['One small challenge a day, the same for everyone.', 'हर दिन एक छोटी चुनौती, सबके लिए एक जैसी।'], bir: ['Bir', 'बीड़'], start: ['Start', 'शुरू करें'], better: ['Fly it again', 'फिर से उड़ें'], again: ['Try again', 'फिर कोशिश करें'], go: ['Go to {n}', '{n} चलें'], done: ['Done', 'हो गया'],
  same: ['Same place and aim for everyone. A new one each morning.', 'सबके लिए वही जगह, वही लक्ष्य। हर सुबह नई चुनौती।'], streak: ['Days in a row: {n}.', 'लगातार दिन: {n}।'], full: ['Three stars! Now land safely', 'तीन सितारे! अब आराम से उतरें'], good: ['Well flown!', 'बहुत बढ़िया उड़ान!'], notyet: ['Not yet', 'अभी नहीं'],
  sky: ['Today’s real noon sky here: {k}, {t}°C', 'यहाँ आज दोपहर का असली मौसम: {k}, {t}°C'], nosky: ['No weather from the internet, so you get a usual day here', 'इंटरनेट से मौसम नहीं मिला, इसलिए यहाँ का आम दिन है'], from: ['Start asks Open-Meteo for this place’s weather at noon. Only the place is sent, never where you are.', 'शुरू करने पर Open-Meteo से इस जगह का दोपहर का मौसम पूछा जाता है। केवल यह जगह भेजी जाती है, आपकी जगह कभी नहीं।'],
  tell: ['Send it to friends', 'दोस्तों को भेजें'], copied: ['Copied. Paste it to a friend', 'कॉपी हो गया। दोस्त को भेजें'], share: ['Billing Sky, today’s flight at {p}: {s} {g}, {v}. Can you do better?', 'Billing Sky, आज की उड़ान, {p}: {s} {g}, {v}। क्या आप बेहतर कर सकते हैं?'],
} satisfies Record<string, T2>;
