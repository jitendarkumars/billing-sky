// Where each art comes from. Sources are in the README.
import type { ArtId } from '../world/art.ts';
import type { T2 } from './types.ts';
export const ART: Record<ArtId, { n: T2; from: T2; about: T2 }> = {
  madhubani: { n: ['Madhubani', 'मधुबनी'], from: ['Mithila, Bihar.', 'मिथिला, बिहार।'], about: ['Women painted it on the mud walls and floors of their homes, for weddings and prayers. Fish, birds, the sun and plants fill every space. It moved to paper in the 1960s.', 'महिलाएँ इसे शादी और पूजा के लिए घर की मिट्टी की दीवारों और फ़र्श पर बनाती थीं। मछली, पक्षी, सूरज और पौधे हर जगह भर देते हैं। 1960 के दशक में यह काग़ज़ पर आई।'] },
  warli: { n: ['Warli', 'वारली'], from: ['Palghar and nearby, Maharashtra.', 'पालघर और आसपास, महाराष्ट्र।'], about: ['White rice paste on an earthen wall, made from circles, triangles and squares. The ring of dancers moves round a tarpa player.', 'मिट्टी की दीवार पर चावल का सफ़ेद घोल, और केवल गोले, तिकोन और चौकोर। नाचने वालों का घेरा तारपा बजाने वाले के चारों ओर घूमता है।'] },
  kutch: { n: ['Kutch embroidery', 'कच्छ की कढ़ाई'], from: ['Kutch, Gujarat.', 'कच्छ, गुजरात।'], about: ['Many communities of Kutch have their own stitches. Small mirrors, called abhla, are sewn into bright thread.', 'कच्छ के कई समुदायों के अपने-अपने टाँके हैं। चमकीले धागों में छोटे शीशे सिले जाते हैं, जिन्हें आभला कहते हैं।'] },
  gond: { n: ['Gond', 'गोंड'], from: ['Madhya Pradesh.', 'मध्य प्रदेश।'], about: ['Animals and trees filled with fine dots and dashes. Pardhan Gonds were once the singers and storykeepers of their people.', 'जानवर और पेड़, जो बारीक बिंदुओं और रेखाओं से भरे होते हैं। परधान गोंड कभी अपने लोगों के गायक और कथा सुनाने वाले थे।'] },
  phulkari: { n: ['Phulkari', 'फुलकारी'], from: ['Punjab.', 'पंजाब।'], about: ['The name means flower work. Bright thread on handmade red cotton, worn at weddings, births and other big days.', 'नाम का मतलब है फूलों का काम। हाथ से बने लाल सूती कपड़े पर चमकीले धागे, जो शादी, जन्म और बड़े दिनों पर पहने जाते हैं।'] },
};
export const W = {
  name: ['Design your wing', 'अपना पंख सजाएँ'], about: ['Paint your glider in the art of Mithila, Warli, Kutch and more.', 'अपने ग्लाइडर पर मधुबनी, वारली, कच्छ और दूसरी कलाएँ सजाएँ।'], wear: ['Paint my wing', 'मेरा पंख रंगें'], plain: ['Back to a plain wing', 'सादा पंख लगाएँ'], fly: ['Fly with it', 'इसके साथ उड़ें'], colours: ['Colours', 'रंग'], only: ['Drawn for this game in the manner of each art. Friends see your plain wing colours for now.', 'हर कला की शैली में इस खेल के लिए बनाया गया। दोस्तों को अभी आपका सादा पंख ही दिखता है।'],
} satisfies Record<string, T2>;
