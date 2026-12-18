// ---- हिन्दी menus (Settings › Language, beta): the menus' headings, buttons and labels in Hindi. A menu is drawn in
// English and then any text that is exactly one of these phrases (after an emoji or symbol in front) is swapped. Longer
// help text, the briefings and what people say stay in English for now. These translations are a first draft and
// need checking by a native Hindi speaker before they are called finished. DOM-light: i18nText runs in node ----
const HI = {
  "A paraglider's yatra across India": 'पूरे भारत में एक पैराग्लाइडर की यात्रा',
  'India map': 'भारत का नक्शा', 'Continue': 'जारी रखें', 'Pilots of Bharat': 'भारत के पायलट', 'Journal': 'डायरी',
  'Wings & outfits': 'विंग और पोशाक', 'Settings': 'सेटिंग्स', 'Controls': 'नियंत्रण', 'Credits & open data': 'श्रेय और खुला डेटा',
  'Paused': 'रुका हुआ', 'Resume': 'फिर से शुरू करें', 'Map (M)': 'नक्शा (M)', 'Restart (R)': 'दोबारा शुरू करें (R)', 'End flight': 'उड़ान ख़त्म करें',
  'Menu': 'मेन्यू', 'Fly again': 'फिर से उड़ें', 'Done (Esc)': 'हो गया (Esc)', 'Close (Esc)': 'बंद करें (Esc)', 'Close (I)': 'बंद करें (I)',
  'Apps (Esc)': 'ऐप्स (Esc)', 'Apps': 'ऐप्स', 'Back (Esc)': 'वापस (Esc)',
  // settings
  'Graphics': 'ग्राफ़िक्स', 'Text size': 'अक्षरों का आकार', 'Motion': 'हलचल', 'Flashes': 'चमक', 'Computer pilots': 'कंप्यूटर पायलट',
  'Sound': 'आवाज़', 'Music': 'संगीत', 'Nature sounds': 'प्रकृति की आवाज़ें', 'Directional sound': 'दिशा वाली आवाज़', 'Headphones': 'हेडफ़ोन', 'Speakers': 'स्पीकर', 'Vario beeps': 'वैरियो की बीप', 'Cruise': 'क्रूज़', 'Bir sky': 'बीड़ का आसमान', 'Tilt steering': 'झुकाकर मोड़ें', 'Rumble': 'कंपन',
  'Language': 'भाषा', 'Auto': 'ऑटो', 'Smooth': 'सहज', 'Sharp': 'साफ़', 'Battery saver': 'बैटरी बचत', 'Normal': 'सामान्य', 'Large': 'बड़ा', 'Larger': 'और बड़ा',
  'Easy mode': 'आसान मोड', 'Walking view': 'पैदल चलते समय नज़ारा', 'Eye level': 'अपनी आँखों से', 'From behind': 'पीछे से',
  'Full': 'पूरा', 'Reduced': 'कम', 'Soft': 'हल्का', 'On': 'चालू', 'Off': 'बंद', 'Game': 'खेल का', 'Real': 'असली', 'Flipped': 'उल्टा', 'Flying help': 'उड़ान में मदद', 'Strong': 'ज़्यादा', 'Gentle': 'हल्की',
  'App': 'ऐप', 'Install': 'इंस्टॉल करें', 'Save': 'सहेजें', 'Load': 'खोलें', 'Your logbook': 'आपकी लॉगबुक',
  // the phone
  'Yatra feed': 'यात्रा फ़ीड', 'Camera': 'कैमरा', 'Missions': 'मिशन', 'Gear shop': 'सामान की दुकान', 'Radio': 'रेडियो', 'XC League': 'XC लीग', 'Story': 'कहानी',
  'Flights': 'उड़ानें', 'Tandem rides': 'टैंडम उड़ानें', 'Flight school': 'उड़ान स्कूल', 'Weather': 'मौसम', 'Hike & fly': 'पैदल और उड़ान',
  // pilots of Bharat
  'Map': 'नक्शा', 'My yatra': 'मेरी यात्रा', 'Weekly yatra': 'साप्ताहिक यात्रा', 'Fly together': 'साथ उड़ें', 'Make a room': 'कमरा बनाएँ',
  'Join': 'जुड़ें', 'Leave the room': 'कमरा छोड़ें', 'Clubs': 'क्लब', 'Leave': 'छोड़ें', 'Top pilots': 'सबसे आगे के पायलट', 'In the sky now': 'अभी आसमान में',
  'Marigold': 'गेंदा', 'Namaste': 'नमस्ते', 'Visit': 'जाएँ', 'Fly beside': 'साथ में उड़ें',
};
// phrases with a name in them: [English pattern, Hindi with $1 for the name]
const HI_RE = [[/^Back to (.+)$/, '$1 पर वापस'], [/^Fly today's task$/, 'आज का टास्क उड़ें']];
const I18N = { lang: 'en' };
// one piece of text in the menu language: an exact phrase, after any emoji or symbols in front of it; else unchanged
function i18nText(s, lang) {
  if ((lang || I18N.lang) !== 'hi' || !s) return s;
  const m = /^(\s*[^\p{L}\p{N}(]*)(.*?)(\s*[⏎]?\s*)$/u.exec(s); if (!m || !m[2]) return s;
  const t = HI[m[2]]; if (t) return m[1] + t + m[3];
  for (const [re, hi] of HI_RE) if (re.test(m[2])) return m[1] + m[2].replace(re, hi) + m[3];
  return s;
}
// a drawn menu: every text node that is a known phrase
function i18nApply(root) {
  if (I18N.lang !== 'hi' || !root || typeof document === 'undefined') { if (root && root.removeAttribute) root.removeAttribute('lang'); return; }
  root.setAttribute('lang', 'hi');
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { const v = n.nodeValue, t = i18nText(v, 'hi'); if (t !== v) n.nodeValue = t; }
}
function i18nSet(lang) { I18N.lang = lang === 'hi' ? 'hi' : 'en'; }
