// The stations' names, for the settings page and the keys.
export type Station = 'off' | 'akash' | 'raga' | 'monsoon' | 'crew'; type T2 = [string, string];
export const STATIONS: { id: Station; name: T2; tag: T2; host: T2 }[] = [
  { id: 'akash', name: ['Akash FM', 'आकाश एफ़एम'], tag: ['Slow flute for high places', 'ऊँचाई के लिए धीमी बाँसुरी'], host: ['RJ Megha', 'आरजे मेघा'] },
  { id: 'raga', name: ['Raga Radio', 'राग रेडियो'], tag: ['Sitar and tabla for the hour of the day', 'पहर के हिसाब से सितार और तबला'], host: ['Pandit Rao', 'पंडित राव'] },
  { id: 'monsoon', name: ['Monsoon Beats', 'मॉनसून बीट्स'], tag: ['Dhol, bass and a quick tune', 'ढोल, बेस और तेज़ धुन'], host: ['DJ Baarish', 'डीजे बारिश'] },
  { id: 'crew', name: ['Crew channel', 'टोली चैनल'], tag: ['Tara, Dorje and Vikram, no music', 'तारा, दोर्जे और विक्रम, बिना संगीत'], host: ['Your crew', 'आपकी टोली'] }];
