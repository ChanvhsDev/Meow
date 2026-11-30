export interface HumTopic {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  keyTakeaway: string;
}

export interface HumCard {
  id: string;
  topic: string;
  term: string;
  prompt: string;
  answer: string;
  alt?: string[];
  conceptNote: string;
}

export const HUM_TOPICS: HumTopic[] = [
  {
    id: 'visual-signs',
    title: 'Visual Signs, Symbols & Graphic Systems',
    subtitle: 'Part 1 · Semiotics, Writing & Maps',
    summary:
      'Explores how motifs, symbols, iconograms, pictograms, ideograms, logograms, typograms, phonograms, diagrams, and cartograms communicate meaning visually and linguistically.',
    keyTakeaway:
      'Pictograms resemble objects; Ideograms convey ideas directly; Logograms represent words/phrases; Phonograms & Typograms tie signs to sounds and written alphabets.',
  },
  {
    id: 'philippine-crafts',
    title: 'Philippine Traditional Crafts & Sculpture',
    subtitle: 'Part 2 · Weaving, Pottery, Metalwork & Carving',
    summary:
      'Covers enduring Filipino folk crafts and decorative arts: weaving (pinya cloth, abaca/sinimay), basketry, pottery (palayok, burnay in Ilocos Sur), jewelry-making, and woodcarving/sculpture.',
    keyTakeaway:
      'Local fibers (pineapple leaves, abaca), clay vessels (palayok, burnay), precious-metal jewelry, and woodcarvings of anitos and santos form the backbone of Filipino craft heritage.',
  },
  {
    id: 'filipino-houses',
    title: 'Space, Soul & Traditional Filipino Houses',
    subtitle: 'Part 3 · Indigenous Architecture & Shelter',
    summary:
      'Examines Filipino spatial concepts (Soul, Space, Dayaw/Peace) and regional vernacular houses from Cordillera stilt/pyramid homes to Batanes stone houses and Mindanao water dwellings.',
    keyTakeaway:
      'Traditional homes reflect climate and community: nail-free Ifugao & Bontoc houses, limestone Ivatan homes, octagonal Kalinga Binayon, Maranao Torogan, Yakan Lumah, and water-linked Samal houses.',
  },
  {
    id: 'okir-islamic-art',
    title: 'Okir, Maranao Motifs & Islamic Art',
    subtitle: 'Part 4 · Ornamentation & Sacred Geometry',
    summary:
      'Focuses on okir curvilinear wood/metal patterns, the ornate panolong beam of Torogan houses, Maranao satoran chess, Islamic artistic devotion, and oriental rugs.',
    keyTakeaway:
      'Okir expresses flowing vine-and-flower and geometric artistry across Maranao architecture (panolong on Torogan) and crafts, alongside Islamic traditions and oriental rugs.',
  },
  {
    id: 'improvisation-drama',
    title: 'Improvisation & Dramatic Acting',
    subtitle: 'Part 5 · Structure, Cues & Ensemble Rules',
    summary:
      'Details unscripted theatre structure (Beginning, Conflict, Middle, End), director cues (Curtain, Freeze), acting discipline (Never Showboat, Guidelines, Breaking Character/Laughing), and Contact/Sound/Theater Improvisation.',
    keyTakeaway:
      'Strong improv builds believable needs from Beginning -> Conflict -> Middle -> End, honors Curtain/Freeze cues, stays in character, and collaborates without showboating.',
  },
  {
    id: 'contemporary-movement',
    title: 'Contemporary Art & 5Rhythms Movement',
    subtitle: 'Part 6 · Modern Expression & Body Qualities',
    summary:
      'Defines contemporary art (late 20th–21st century) and the five embodied movement qualities: Flowing, Staccato, Chaos, Lyrical, and Stillness.',
    keyTakeaway:
      'Movement practices span grounded fluidity (Flowing), crisp percussive focus (Staccato), total release (Chaos), soulful repetition (Lyrical), and active presence (Stillness).',
  },
];

export const HUM_CARDS: HumCard[] = [
  // ==================== 1. VISUAL SIGNS & SYMBOLS (18) ====================
  {
    id: 'vs-01',
    topic: 'visual-signs',
    term: 'Motif',
    prompt:
      'A _____ is an image, spoken or written word, sound, act, or another visual or structural device that has symbolic significance.',
    answer: 'Motif',
    conceptNote: 'A recurring element across an artwork or story that carries deeper symbolic meaning.',
  },
  {
    id: 'vs-02',
    topic: 'visual-signs',
    term: 'Symbol',
    prompt:
      '__________ can be used to change the meaning of a word or phrase, they can change the way we view things.',
    answer: 'Symbol',
    alt: ['Symbols'],
    conceptNote: 'Symbols shift literal meaning into broader cultural or emotional interpretation.',
  },
  {
    id: 'vs-03',
    topic: 'visual-signs',
    term: 'Iconograms',
    prompt:
      'Illustrative representation, emphasize the points in common between the signifier and the signified.',
    answer: 'Iconograms',
    alt: ['Iconogram'],
    conceptNote: 'Focuses on visual likeness—how closely the drawn sign resembles what it stands for.',
  },
  {
    id: 'vs-04',
    topic: 'visual-signs',
    term: 'Pictograms',
    prompt:
      'They are iconic signs which represents complex facts, not through words or sounds but through visual carriers of meaning.',
    answer: 'Pictograms',
    alt: ['Pictogram'],
    conceptNote: 'Uses clear picture-like icons (such as public signage) to communicate complex information instantly.',
  },
  {
    id: 'vs-05',
    topic: 'visual-signs',
    term: 'Christian Art',
    prompt: 'Sacred art which uses themes and imagery from Christianity.',
    answer: 'Christian Art',
    conceptNote: 'Religious visual tradition expressing Christian narratives, saints, and sacred symbols.',
  },
  {
    id: 'vs-06',
    topic: 'visual-signs',
    term: 'Cartograms',
    prompt:
      'They are topographical representations with complex functions (statics, etc.) and iconic facts, for example an atlas or the ground plan of a house.',
    answer: 'Cartograms',
    alt: ['Cartogram'],
    conceptNote: 'Map-like or plan-based diagrams combining spatial layout with data or factual details.',
  },
  {
    id: 'vs-07',
    topic: 'visual-signs',
    term: 'Diagrams',
    prompt:
      'They are visual signs which are partly iconic representations, but are more functional carriers that illustrate, for example, a sequence of facts of functions.',
    answer: 'Diagrams',
    alt: ['Diagram'],
    conceptNote: 'Prioritizes explaining how parts relate or happen in sequence rather than realistic drawing.',
  },
  {
    id: 'vs-08',
    topic: 'visual-signs',
    term: 'Ideograms (Symbolic Relation)',
    prompt:
      'Typically, it corresponds to the sign as a symbol which relates to the object or concept referred to, independently of any format identification with it.',
    answer: 'Ideograms',
    alt: ['Ideogram'],
    conceptNote: 'Represents an idea or concept by convention rather than requiring literal resemblance.',
  },
  {
    id: 'vs-09',
    topic: 'visual-signs',
    term: 'Logograms (Non-Phonetic Signs)',
    prompt:
      'They are conceptual representations like writing. They are visual, referential linguistic signs that do not take the phonetic dimension into consideration.',
    answer: 'Logograms',
    alt: ['Logogram'],
    conceptNote: 'Written signs tied directly to linguistic meaning rather than spoken pronunciation.',
  },
  {
    id: 'vs-10',
    topic: 'visual-signs',
    term: 'Typograms (Alphabetical Repertoire)',
    prompt:
      'It is a sign that is also composed of a sign, derived from a written repertoire such us the alphabet.',
    answer: 'Typograms',
    alt: ['Typogram'],
    conceptNote: 'Built from established written characters such as letters of an alphabet.',
  },
  {
    id: 'vs-11',
    topic: 'visual-signs',
    term: 'Typograms (Linguistic Sounds)',
    prompt: 'It is a sign that is used to signify linguistic or other sounds.',
    answer: 'Typograms',
    alt: ['Typogram'],
    conceptNote: 'Connects graphic letter/character signs to linguistic or spoken sounds.',
  },
  {
    id: 'vs-12',
    topic: 'visual-signs',
    term: 'Iconography',
    prompt: 'The term comes from the Greek word Ikon meaning "image."',
    answer: 'Iconography',
    conceptNote: 'The study and interpretation of visual images and symbolic subject matter in art.',
  },
  {
    id: 'vs-13',
    topic: 'visual-signs',
    term: 'Pictogram (Pictorial Ideogram)',
    prompt: 'It is an Ideogram that convey its meaning through its pictorial resemblance.',
    answer: 'Pictogram',
    alt: ['Pictograms'],
    conceptNote: 'Bridges ideograms and pictures by looking physically similar to the object it means.',
  },
  {
    id: 'vs-14',
    topic: 'visual-signs',
    term: 'Cartography',
    prompt:
      'It is the art, science and technology of making maps together with their study as scientific documents and work of art.',
    answer: 'Cartography',
    conceptNote: 'Unites scientific measurement and visual artistry in mapmaking.',
  },
  {
    id: 'vs-15',
    topic: 'visual-signs',
    term: 'Ideograms (Idea Writing)',
    prompt:
      'A system of "idea writing" that does not represent words or sounds in a language.',
    answer: 'Ideograms',
    alt: ['Ideogram'],
    conceptNote: 'Communicates ideas directly without spelling out specific spoken words or sounds.',
  },
  {
    id: 'vs-16',
    topic: 'visual-signs',
    term: 'Logogram (Word/Phrase Sign)',
    prompt: 'A sign or character representing a word or a phrase.',
    answer: 'Logogram',
    alt: ['Logograms'],
    conceptNote: 'Single character standing for a full word or phrase (e.g., "&" or Chinese characters).',
  },
  {
    id: 'vs-17',
    topic: 'visual-signs',
    term: 'Typography',
    prompt: 'The style and appearance of printed matter.',
    answer: 'Typography',
    conceptNote: 'How typefaces, spacing, and layout shape the look and readability of printed text.',
  },
  {
    id: 'vs-18',
    topic: 'visual-signs',
    term: 'Phonogram',
    prompt: 'Each written word represents a sound.',
    answer: 'Phonogram',
    alt: ['Phonograms'],
    conceptNote: 'Sound-based writing sign—unlike logograms or ideograms, it maps directly to speech sounds.',
  },

  // ==================== 2. PHILIPPINE CRAFTS & SCULPTURE (10) ====================
  {
    id: 'pc-01',
    topic: 'philippine-crafts',
    term: 'Weaving',
    prompt: 'One of the most precious traditional livelihoods that are still kept until today.',
    answer: 'Weaving',
    conceptNote: 'Interlacing threads or plant fibers into textiles passed down across Filipino generations.',
  },
  {
    id: 'pc-02',
    topic: 'philippine-crafts',
    term: 'Basketry',
    prompt:
      'Art and craft of making interwoven objects, usually containers, from flexible vegetable fibers, such as twigs, grasses, osiers, bamboo, and rushes, or from plastic or other synthetic materials.',
    answer: 'Basketry',
    conceptNote: 'Woven three-dimensional containers crafted from flexible plant or synthetic fibers.',
  },
  {
    id: 'pc-03',
    topic: 'philippine-crafts',
    term: 'Pottery',
    prompt:
      'One of the oldest and most widespread of the decorative arts, consisting of objects made of clay and hardened with heat.',
    answer: 'Pottery',
    conceptNote: 'Shaping wet clay into functional or decorative vessels and firing them to harden.',
  },
  {
    id: 'pc-04',
    topic: 'philippine-crafts',
    term: 'Jewelry-Making',
    prompt:
      'The production of artistic articles (personal ornaments, everyday articles, religious articles, weapons) primarily from precious metals (gold, silver, and platinum) but also from certain other nonferrous metals, frequently in combination with precious and semiprecious stones, pearls, glass, amber, mother-of-pearl, ivory, and similar materials.',
    answer: 'Jewelry-Making',
    alt: ['Jewelry making'],
    conceptNote: 'Craft combining metals, gems, pearls, and shell inlays into ornaments and ceremonial items.',
  },
  {
    id: 'pc-05',
    topic: 'philippine-crafts',
    term: 'Pinya Cloth',
    prompt:
      'It is a delicate and exquisite hand-woven cloth that is made from the fibers obtained from the leaves of pineapple plants.',
    answer: 'Pinya Cloth',
    alt: ['Pina cloth', 'Piña cloth', 'Pinya'],
    conceptNote: 'Prized sheer Philippine textile hand-woven from pineapple leaf fibers.',
  },
  {
    id: 'pc-06',
    topic: 'philippine-crafts',
    term: 'Abaca Fiber',
    prompt:
      'It is widely grown in certain regions in the country and it is woven mainly to make ‘sinimay’ fabric and abaca rope, as well as specially papers like vacuum bags, currency, and tea bags.',
    answer: 'Abaca Fiber',
    alt: ['Abaca'],
    conceptNote: 'Strong Manila-hemp fiber used for sinimay cloth, ropes, and specialty durable papers.',
  },
  {
    id: 'pc-07',
    topic: 'philippine-crafts',
    term: 'Palayok',
    prompt: 'An example of pottery-making which is used for cooking.',
    answer: 'Palayok',
    conceptNote: 'Traditional Filipino clay cooking pot known for even heat and earthy flavor.',
  },
  {
    id: 'pc-08',
    topic: 'philippine-crafts',
    term: 'Ilocos Sur',
    prompt: 'The ‘burnay’ pottery in __________ is still a lively tradition that continues up to the present.',
    answer: 'Ilocos Sur',
    conceptNote: 'Home of the iconic unglazed stoneware burnay jars (notably in Vigan, Ilocos Sur).',
  },
  {
    id: 'pc-09',
    topic: 'philippine-crafts',
    term: 'Sculpture',
    prompt:
      'It is the most familiar art form among Filipinos. The most popular woodcarvings are those of the anitos (nature gods), santos (saints), and statues of Christ and the Blessed Mother.',
    answer: 'Sculpture',
    conceptNote: 'Spans pre-colonial anito carvings to colonial and modern religious santos.',
  },
  {
    id: 'pc-10',
    topic: 'philippine-crafts',
    term: 'Carving',
    prompt: 'One of the techniques used in sculpture.',
    answer: 'Carving',
    conceptNote: 'Subtractive sculptural technique removing material (such as wood or stone) to reveal form.',
  },

  // ==================== 3. SPACE & FILIPINO HOUSES (15) ====================
  {
    id: 'fh-01',
    topic: 'filipino-houses',
    term: 'Soul',
    prompt:
      'It is the immaterial essence of individual life; a person’s total self;” or even “the cultural consciousness and pride of a person.”',
    answer: 'Soul',
    conceptNote: 'Connects inner identity and cultural pride in Filipino concepts of dwelling and art.',
  },
  {
    id: 'fh-02',
    topic: 'filipino-houses',
    term: 'Space',
    prompt:
      'Refer to “an area; a distance from other people or things that a person needs in order to remain comfortable; an opportunity for privacy or time to oneself.”',
    answer: 'Space',
    conceptNote: 'Defines physical area as well as psychological comfort and personal privacy.',
  },
  {
    id: 'fh-03',
    topic: 'filipino-houses',
    term: 'Peace (Dayaw)',
    prompt: 'DAYAW means "________" in Kanlungan – The Sheltering Filipino Home.',
    answer: 'Peace',
    conceptNote: 'In Kanlungan, Dayaw signifies peace, dignity, and harmony within the Filipino home.',
  },
  {
    id: 'fh-04',
    topic: 'filipino-houses',
    term: 'Stilt Houses',
    prompt: 'They are houses raised on stilts (or piles) over the surface of the soil or a body of water.',
    answer: 'Stilt Houses',
    alt: ['Stilt House'],
    conceptNote: 'Elevated dwellings protecting residents from floods, moisture, and pests while aiding airflow.',
  },
  {
    id: 'fh-05',
    topic: 'filipino-houses',
    term: 'Ifugao House',
    prompt:
      'The native house looks like an elevated pyramid with wooden walls and a ladder. The materials used were made out of timbers tied together without using nails.',
    answer: 'Ifugao House',
    alt: ['Bale', 'Ifugao'],
    conceptNote: 'Famous nail-free Cordillera timber pyramid house entered via a removable ladder.',
  },
  {
    id: 'fh-06',
    topic: 'filipino-houses',
    term: 'Bontoc House',
    prompt: 'A house within a house.',
    answer: 'Bontoc House',
    alt: ['Bontoc'],
    conceptNote: 'Features an enclosed inner wooden sleeping box sheltered inside an outer roof/wall structure.',
  },
  {
    id: 'fh-07',
    topic: 'filipino-houses',
    term: 'Gunug Bong',
    prompt:
      'The principal house of TBoli and the folks of Cotabato are superstitious and arty in breathing, where being ingeniously in high spirits is the secrets of their existence.',
    answer: 'Gunug Bong',
    alt: ['Guno Bong'],
    conceptNote: 'Large communal T’boli house of South Cotabato reflecting artistry and spirit beliefs.',
  },
  {
    id: 'fh-08',
    topic: 'filipino-houses',
    term: 'Bay Sinug',
    prompt: 'Tausug tribe’s traditional house.',
    answer: 'Bay Sinug',
    conceptNote: 'Traditional Sulu Tausug dwelling built with elevated posts and symbolic structural parts.',
  },
  {
    id: 'fh-09',
    topic: 'filipino-houses',
    term: 'Binayon',
    prompt: 'Kalinga house highlighting the octagonal house’s unique and functional features.',
    answer: 'Binayon',
    conceptNote: 'Distinctive octagonal Kalinga home designed for highland weather and family gathering.',
  },
  {
    id: 'fh-10',
    topic: 'filipino-houses',
    term: 'Fayu',
    prompt:
      'The Bontoc bahay kubo uses wood for the posts, girders, joists, and walls, and thatch or bamboo for the roof.',
    answer: 'Fayu',
    conceptNote: 'Traditional Bontoc family house constructed with timber framing and thick thatched roofing.',
  },
  {
    id: 'fh-11',
    topic: 'filipino-houses',
    term: 'Ivatan House',
    prompt:
      'One of the oldest structures in the Batanes islands. The house is made of limestone and coral and its roofing of cogon grass.',
    answer: 'Ivatan House',
    alt: ['Ivatan'],
    conceptNote: 'Typhoon-resilient Batanes stone-and-coral house topped with thick cogon thatch.',
  },
  {
    id: 'fh-12',
    topic: 'filipino-houses',
    term: 'Maranao’s Torogan',
    prompt:
      'It is reserved for the Maranao’s elite. It is typified by the prominent use of the okir, a design motif based on elaborate patterns of vines and flowers.',
    answer: 'Maranao’s Torogan',
    alt: ['Torogan', 'Maranao Torogan', 'Maranaos Torogan'],
    conceptNote: 'Royal ancestral house of Maranao leaders adorned with sweeping carved okir beams.',
  },
  {
    id: 'fh-13',
    topic: 'filipino-houses',
    term: 'Manobo House',
    prompt:
      'Flooring is made of withered bark of the mahogany tree or split bamboo and no decorations at all in the house because they stay outdoors most of the time.',
    answer: 'Manobo House',
    alt: ['Manobo'],
    conceptNote: 'Practical unadorned shelter suited to an outdoor-centered highland/forest lifestyle.',
  },
  {
    id: 'fh-14',
    topic: 'filipino-houses',
    term: 'Lumah',
    prompt:
      'A Traditional Yakan house is called _______. It is a rectangular structure with 50 to 100 square meters area and 2 meters elevated above the ground by timber posts.',
    answer: 'Lumah',
    conceptNote: 'Elevated rectangular Basilan Yakan dwelling with steep pitched roof and timber posts.',
  },
  {
    id: 'fh-15',
    topic: 'filipino-houses',
    term: 'Samal House',
    prompt: 'Houses built over the water are typically connected by catwalks and planks.',
    answer: 'Samal House',
    alt: ['Samal'],
    conceptNote: 'Coastal water village homes linked across the sea by wooden catwalks and bridges.',
  },

  // ==================== 4. OKIR & ISLAMIC ART (5) ====================
  {
    id: 'oi-01',
    topic: 'okir-islamic-art',
    term: 'Okir',
    prompt:
      'It is a design or pattern often or curved in hardwood, brass, silver, and wall painting in curvilinear lines and Arabic geometric figures.',
    answer: 'Okir',
    conceptNote: 'Signature Mindanao curvilinear vine, leaf, and geometric motif carved in wood and metal.',
  },
  {
    id: 'oi-02',
    topic: 'okir-islamic-art',
    term: 'Satoran',
    prompt: 'Maranao adoptation of chess.',
    answer: 'Satoran',
    conceptNote: 'Traditional Maranao board game adaptation of chess often crafted with artistic inlay.',
  },
  {
    id: 'oi-03',
    topic: 'okir-islamic-art',
    term: 'Panolong',
    prompt: 'A house ornament design by Maranao people on Torogan houses.',
    answer: 'Panolong',
    conceptNote: 'Flaring carved wing-like beam protruding from the front/sides of a Torogan.',
  },
  {
    id: 'oi-04',
    topic: 'okir-islamic-art',
    term: 'Islamic Art',
    prompt:
      'Place emphasis on creating an artform that is built on the beauty and respect for the teachings of Islam.',
    answer: 'Islamic Art',
    conceptNote: 'Celebrates geometric harmony, calligraphy, and arabesque patterns honoring Islamic teachings.',
  },
  {
    id: 'oi-05',
    topic: 'okir-islamic-art',
    term: 'Oriental Rugs',
    prompt: 'Islamic carpets are also called ____________.',
    answer: 'Oriental Rugs',
    alt: ['Oriental Rug'],
    conceptNote: 'Hand-knotted or flat-woven carpets renowned for intricate Islamic geometric & floral designs.',
  },

  // ==================== 5. IMPROVISATION & DRAMA (16) ====================
  {
    id: 'id-01',
    topic: 'improvisation-drama',
    term: 'Improvisation',
    prompt: 'A spontaneous style of theatre using unrehearsed and unscripted acting scenes.',
    answer: 'Improvisation',
    alt: ['Improv'],
    conceptNote: 'Live storytelling created in the moment without memorized scripts or pre-written lines.',
  },
  {
    id: 'id-02',
    topic: 'improvisation-drama',
    term: 'Beginning',
    prompt:
      'Introduce us to your characters, establish a setting for the scene and set up the conflict. First few lines should let us know past information that could be crucial to the improv.',
    answer: 'Beginning',
    conceptNote: 'Sets the "who, where, and problem" right away in the opening lines.',
  },
  {
    id: 'id-03',
    topic: 'improvisation-drama',
    term: 'Conflict',
    prompt: 'The problem or obstacles a character must overcome.',
    answer: 'Conflict',
    conceptNote: 'Drives dramatic tension—without an obstacle, the scene loses momentum.',
  },
  {
    id: 'id-04',
    topic: 'improvisation-drama',
    term: 'Middle',
    prompt:
      'Conflict becomes more complicated as each character established what they need. Each character must have their needs established through dialogue. This must be believable.',
    answer: 'Middle',
    conceptNote: 'Escalates stakes as characters reveal and pursue believable motivations.',
  },
  {
    id: 'id-05',
    topic: 'improvisation-drama',
    term: 'End',
    prompt: 'It is where characters solve the problem and conclude the scene.',
    answer: 'End',
    conceptNote: 'Resolves the central conflict to give the improvised scene closure.',
  },
  {
    id: 'id-06',
    topic: 'improvisation-drama',
    term: 'Role Playing (Perspective)',
    prompt:
      'It helps you expand your way of looking at things and strengthens your decision making skills. You do this most often in dramatic improvisation.',
    answer: 'Role Playing',
    alt: ['Role-playing', 'Roleplaying'],
    conceptNote: 'Stepping into another perspective builds empathy and quick creative decision-making.',
  },
  {
    id: 'id-07',
    topic: 'improvisation-drama',
    term: 'Curtain',
    prompt: 'A verbal command for beginning or end of scene.',
    answer: 'Curtain',
    conceptNote: 'Signal cue called out to open or close an improvised scene cleanly.',
  },
  {
    id: 'id-08',
    topic: 'improvisation-drama',
    term: 'Freeze',
    prompt: 'A verbal command given by the director to stop the dialogue and movement in a scene.',
    answer: 'Freeze',
    conceptNote: 'Halts actors mid-pose/line so a director can coach, swap, or reset the scene.',
  },
  {
    id: 'id-09',
    topic: 'improvisation-drama',
    term: 'Never Showboat',
    prompt: 'No over acting here. Be real, be your character.',
    answer: 'Never Showboat',
    conceptNote: 'Truthful grounded acting beats flashy attention-grabbing in ensemble improv.',
  },
  {
    id: 'id-10',
    topic: 'improvisation-drama',
    term: 'Guidelines',
    prompt:
      'These are important as it makes the improv looked rehearsed and planned. Before you begin your scene, get in your huddle with your group and make decisions.',
    answer: 'Guidelines',
    conceptNote: 'Quick group agreements beforehand give spontaneous scenes structure and polish.',
  },
  {
    id: 'id-11',
    topic: 'improvisation-drama',
    term: 'Contact Improvisation',
    prompt:
      "Form of improvised dancing that has been developing internationally since 1972. It involves the exploration of one's body in relationship to others by using the fundamentals of sharing weight, touch, and movement awareness.",
    answer: 'Contact Improvisation',
    conceptNote: 'Partnered dance form built on shared physical weight, touch, and responsive balance.',
  },
  {
    id: 'id-12',
    topic: 'improvisation-drama',
    term: 'Sound Improvisation',
    prompt:
      'The creative activity of immediate musical composition, which combines performance with communication of emotions and instrumental technique as well as spontaneous response to other musicians.',
    answer: 'Sound Improvisation',
    conceptNote: 'Real-time musical creation responding emotionally and technically to fellow performers.',
  },
  {
    id: 'id-13',
    topic: 'improvisation-drama',
    term: 'Theater Improvisation',
    prompt:
      'The playing of dramatic scenes without written dialogue and with minimal or no predetermined dramatic activity.',
    answer: 'Theater Improvisation',
    alt: ['Theatre Improvisation'],
    conceptNote: 'Unscripted live dramatic performance shaped instantaneously by actor choices.',
  },
  {
    id: 'id-14',
    topic: 'improvisation-drama',
    term: 'Breaking Character',
    prompt: 'Occurs when you say or do something that is inconsistent with the role you are creating.',
    answer: 'Breaking Character',
    conceptNote: 'Stepping out of the fictional persona mid-scene, disrupting illusion.',
  },
  {
    id: 'id-15',
    topic: 'improvisation-drama',
    term: 'Laughing',
    prompt: 'It is a common form of breaking character.',
    answer: 'Laughing',
    conceptNote: 'Unintended actor laughter during a serious or absurd moment breaks the role.',
  },
  {
    id: 'id-16',
    topic: 'improvisation-drama',
    term: 'Role Playing (Dramatic Situation)',
    prompt:
      'It is taking on the role of a person other than yourself in an improvisation based on a given dramatic situation.',
    answer: 'Role Playing',
    alt: ['Role-playing', 'Roleplaying'],
    conceptNote: 'Adopting someone else’s identity and reactions within a specific dramatic prompt.',
  },

  // ==================== 6. CONTEMPORARY ART & MOVEMENT (6) ====================
  {
    id: 'cm-01',
    topic: 'contemporary-movement',
    term: 'Contemporary Art',
    prompt: 'The art of today, produced in the second half of the 20th century or in the 21st century.',
    answer: 'Contemporary Art',
    conceptNote: 'Encompasses living and recent art forms from roughly the 1950s to the present.',
  },
  {
    id: 'cm-02',
    topic: 'contemporary-movement',
    term: 'Flowing',
    prompt: 'We physically practice the art of being fluid in our bodies.',
    answer: 'Flowing',
    conceptNote: 'Continuous, grounded, curved movement without abrupt stops.',
  },
  {
    id: 'cm-03',
    topic: 'contemporary-movement',
    term: 'Staccato',
    prompt: 'We physically practice the power of masculine energy.',
    answer: 'Staccato',
    conceptNote: 'Sharp, defined, percussive rhythm expressing clarity and directional energy.',
  },
  {
    id: 'cm-04',
    topic: 'contemporary-movement',
    term: 'Chaos',
    prompt:
      'We physically practice releasing our bodies. We let go of the head, spine, hips, feet, and move faster than we can think.',
    answer: 'Chaos',
    conceptNote: 'Uninhibited full-body release letting spontaneous motion outpace overthinking.',
  },
  {
    id: 'cm-05',
    topic: 'contemporary-movement',
    term: 'Lyrical',
    prompt:
      'We practice how to break out of destructive patterns and surrender to the depths of the fluid, creative repetitions of our soulful selves.',
    answer: 'Lyrical',
    conceptNote: 'Light, expressive, repetitive movement emerging after chaos is released.',
  },
  {
    id: 'cm-06',
    topic: 'contemporary-movement',
    term: 'Stillness',
    prompt: 'Being still and doing nothing are different. Stillness moves, both within and all around us.',
    answer: 'Stillness',
    conceptNote: 'Mindful, breathing quietness—alive with subtle inner movement rather than dead stillness.',
  },
];
