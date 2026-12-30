/* Le Chardon Bleu — textes FR / EN, partagés par le serveur (rendu des pages) et le navigateur. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CB_I18N = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const text = {
    fr: {
      'meta.title': 'Le Chardon Bleu – Restaurant savoyard à Valmeinier 1800',
      'meta.desc': 'Restaurant à Valmeinier 1800, sur le front de neige : cuisine familiale faite maison, fondue, raclette, grande terrasse chauffée. Ouvert {hoursShort}. Tél. {tel}.',
      'og.desc': 'Une faim de marmotte, au pied des pistes de Valmeinier 1800. Réservation par téléphone au {tel}.',
      skip: 'Aller à la carte',
      'nav.house': 'La maison', 'nav.menu': 'La carte', 'nav.photos': 'Photos et vidéos', 'nav.hours': 'Horaires et accès', 'nav.toggle': 'Menu',
      'cta.call': 'Réserver au {tel}', 'cta.menu': 'Voir la carte',
      'hero.kicker': 'Le Chardon Bleu, restaurant savoyard à Valmeinier 1800',
      'hero.title': 'Une faim de marmotte, au pied des pistes.',
      'hero.lead': 'Sur le front de neige, skis aux pieds, avec une grande terrasse chauffée et couverte. Tartiflette, fondue et raclette, pizza le midi, crêpe et gaufre toute la journée.',
      'video.pause': 'Mettre la vidéo en pause', 'video.play': 'Lire la vidéo',
      'video.label': "Le Chardon Bleu en vidéo : l'entrée par la terrasse, l'ouverture des parasols, puis la cuisine, la salle et le front de neige de Valmeinier 1800",
      'house.title': 'Une maison de famille, au pied des pistes.',
      'house.p1': "Guillaume et Séverine ont repris le Chardon Bleu, sur le front de neige de Valmeinier 1800, et lui ont donné un surnom : la Marmotte Affamée. C'est un restaurant familial, où toute l'équipe vous reçoit comme à la maison, dans la bonne humeur.",
      'house.p2': "Ici, la cuisine est familiale et faite maison, de la sauce reblochon du burger savoyard à la mousse au chocolat. On arrive skis aux pieds, on s'installe dans la salle tout en bois ou sur la grande terrasse chauffée et couverte, face aux pistes, et on prend le temps.",
      'house.motto': 'Ici, pas de régime, juste du fromage qui file et du bonheur qui fond.',
      'house.alt1': "La marmotte du Chardon Bleu devant l'enseigne et la carte du restaurant, à Valmeinier 1800",
      'house.alt2': 'Un coin de la salle du restaurant, tout en bois, avec sa banquette',
      'house.alt3': 'Le bar du Chardon Bleu',
      'menu.title': 'La carte', 'menu.lead': "Les recettes de Savoie d'abord, et de quoi contenter toute la tablée.",
      'menu.foot': 'La carte peut évoluer en cours de saison. Liste des allergènes consultable sur demande au bar.', 'menu.real': 'Touchez une page pour la lire en grand.', 'menu.text': 'Lire la carte en texte, avec les prix',
      'menu.file': 'Ouvrir la carte en PDF', 'menu.page': 'La carte du Chardon Bleu, page {n}',
      'photos.title': 'En photos et en vidéos', 'video.visit': 'Visite du restaurant, de la cuisine au front de neige', 'video.terrace': 'La terrasse et ses parasols',
      'hours.title': 'Horaires', 'hours.everyday': 'Ouvert tous les jours, de {a} à {b}', 'hours.week': 'Nos horaires cette semaine', 'hours.closed': 'Fermé',
      'reviews.google': '{r}/5 sur Google, plus de {n} avis', 'reviews.googleShort': '{r}/5 sur Google', 'reviews.trip': '{r}/5 sur Tripadvisor',
      'access.title': 'Nous trouver à Valmeinier 1800',
      'access.p': 'Au cœur de Valmeinier 1800, sur le front de neige : depuis les pistes, on arrive directement sur la grande terrasse chauffée et couverte. Parking à proximité.',
      'access.route': "Ouvrir l'itinéraire", 'access.map': 'Afficher la carte',
      'facts.label': 'Infos pratiques',
      'facts.terrace': 'Grande terrasse chauffée et couverte, 130 places', 'facts.room': 'Salle de 45 couverts', 'facts.dogs': 'Chiens bienvenus', 'facts.sport': 'Matchs retransmis', 'facts.pay': 'Carte bancaire, espèces, Chèques-Vacances, titres-restaurant',
      'book.title': 'Réserver une table',
      'book.p1': "La réservation se fait par téléphone. Le soir, les tables partent vite, surtout pour la fondue et la raclette : un coup de fil, et c'est noté.",
      'book.p2': 'Le midi, pas besoin de réserver : venez comme vous êtes, la grande terrasse chauffée vous attend.',
      'book.call': 'Appeler le restaurant', 'book.open': 'Ouvert {hours}.',
      'faq.title': 'Manger à Valmeinier 1800 : vos questions',
      'foot.legal': 'Mentions légales', 'foot.privacy': 'Confidentialité', 'foot.admin': 'Espace restaurateur', 'dock.call': 'Appeler pour réserver',
      'status.openUntil': "Ouvert jusqu'à {t}", 'status.opensAt': 'Fermé pour le moment, ouvre à {t}', 'status.opensTomorrow': 'Fermé, ouvre demain à {t}', 'status.opensDay': 'Fermé, ouvre {d} à {t}', 'status.closed': 'Fermé en ce moment',
      'closure.one': 'Fermé le {a}', 'closure.range': 'Fermé du {a} au {b}',
      'lb.label': 'Photo agrandie', 'lb.close': 'Fermer', 'lb.prev': 'Photo précédente', 'lb.next': 'Photo suivante',
      'lang.other': 'EN', 'lang.code': 'en', 'lang.switch': 'English version',
      'hours.allWeek': 'tous les jours, de {a} à {b}', 'hours.allWeekShort': '7j/7, {a}-{b}', 'hours.varies': 'selon les horaires affichés sur cette page', 'hours.variesShort': 'toute la semaine',
      'faq.fondueFrom': ', à partir de {p} par personne', 'faq.kidsPrice': ', à {p}',
    },
    en: {
      'meta.title': 'Le Chardon Bleu – Savoyard restaurant in Valmeinier 1800',
      'meta.desc': 'Restaurant on the snow front of Valmeinier 1800: homemade family cooking, fondue, raclette, large heated terrace. Open {hoursShort}. Tel. {telIntl}.',
      'og.desc': 'Hungry as a marmot, at the foot of the slopes of Valmeinier 1800. Book by phone: {telIntl}.',
      skip: 'Skip to the menu',
      'nav.house': 'The house', 'nav.menu': 'Menu', 'nav.photos': 'Photos and videos', 'nav.hours': 'Opening hours', 'nav.toggle': 'Menu',
      'cta.call': 'Book on {telIntl}', 'cta.menu': 'See the menu',
      'hero.kicker': 'Le Chardon Bleu, Savoyard restaurant in Valmeinier 1800',
      'hero.title': 'Hungry as a marmot, at the foot of the slopes.',
      'hero.lead': 'Right on the snow front, ski to the door, with a large heated and covered terrace. Tartiflette, fondue and raclette, pizza at lunchtime, crêpes and waffles all day.',
      'video.pause': 'Pause the video', 'video.play': 'Play the video',
      'video.label': 'Le Chardon Bleu on video: the terrace entrance, the parasols opening, then the kitchen, the dining room and the snow front of Valmeinier 1800',
      'house.title': 'A family place at the foot of the slopes.',
      'house.p1': 'Guillaume and Séverine took over Le Chardon Bleu, on the snow front of Valmeinier 1800, and gave it a nickname: la Marmotte Affamée, the hungry marmot. It is a family-run restaurant where the whole team welcomes you like at home, in good spirits.',
      'house.p2': 'The cooking here is homemade, family style, from the reblochon sauce of the Savoyard burger to the chocolate mousse. Ski up to the door, settle in the timber dining room or on the large heated and covered terrace facing the slopes, and take your time.',
      'house.motto': 'No diets here, just stretchy cheese and melting happiness.',
      'house.alt1': 'The Chardon Bleu marmot in front of the restaurant sign and menu, in Valmeinier 1800',
      'house.alt2': 'A corner of the timber dining room, with its bench seat',
      'house.alt3': 'The bar at Le Chardon Bleu',
      'menu.title': 'The menu', 'menu.lead': 'Savoie recipes first, and something for everyone at the table.',
      'menu.foot': 'The menu may change during the season. Allergen list available on request at the bar.', 'menu.real': 'Tap a page to read it full size.', 'menu.text': 'Read the menu as text, with prices',
      'menu.file': 'Open the menu as a PDF', 'menu.page': 'Le Chardon Bleu menu, page {n}',
      'photos.title': 'In photos and videos', 'video.visit': 'A walk through the restaurant, from the kitchen to the snow front', 'video.terrace': 'The terrace and its parasols',
      'hours.title': 'Opening hours', 'hours.everyday': 'Open every day, from {a} to {b}', 'hours.week': 'Our hours this week', 'hours.closed': 'Closed',
      'reviews.google': '{r}/5 on Google, over {n} reviews', 'reviews.googleShort': '{r}/5 on Google', 'reviews.trip': '{r}/5 on Tripadvisor',
      'access.title': 'Find us in Valmeinier 1800',
      'access.p': 'In the heart of Valmeinier 1800, on the snow front: from the slopes you ski straight to the large heated and covered terrace. Parking nearby.',
      'access.route': 'Get directions', 'access.map': 'Show the map',
      'facts.label': 'Good to know',
      'facts.terrace': 'Large heated and covered terrace, seats 130', 'facts.room': 'Dining room for 45', 'facts.dogs': 'Dogs welcome', 'facts.sport': 'Live sport on screen', 'facts.pay': 'Cards, cash, French holiday and meal vouchers',
      'book.title': 'Book a table',
      'book.p1': 'Bookings are taken by phone. Evenings fill up fast, especially for fondue and raclette: one call and your table is set.',
      'book.p2': 'No need to book at lunchtime: just turn up, the large heated terrace is waiting.',
      'book.call': 'Call the restaurant', 'book.open': 'Open {hours}.',
      'faq.title': 'Eating out in Valmeinier 1800: your questions',
      'foot.legal': 'Legal notice', 'foot.privacy': 'Privacy', 'foot.admin': 'Owner login', 'dock.call': 'Call to book',
      'status.openUntil': 'Open until {t}', 'status.opensAt': 'Closed right now, opens at {t}', 'status.opensTomorrow': 'Closed, opens tomorrow at {t}', 'status.opensDay': 'Closed, opens {d} at {t}', 'status.closed': 'Closed right now',
      'closure.one': 'Closed on {a}', 'closure.range': 'Closed from {a} to {b}',
      'lb.label': 'Enlarged photo', 'lb.close': 'Close', 'lb.prev': 'Previous photo', 'lb.next': 'Next photo',
      'lang.other': 'FR', 'lang.code': 'fr', 'lang.switch': 'Version française',
      'hours.allWeek': 'every day, from {a} to {b}', 'hours.allWeekShort': 'daily, {a}-{b}', 'hours.varies': 'at the times shown on this page', 'hours.variesShort': 'all week',
      'faq.fondueFrom': ', from {p} per person', 'faq.kidsPrice': ', {p}',
    },
  };

  // Questions fréquentes : affichées sur la page et reprises dans les données structurées
  const faq = {
    fr: [
      ['Où manger à Valmeinier 1800 ?', "Le Chardon Bleu by La Marmotte Affamée est un restaurant savoyard familial, sur le front de neige de Valmeinier 1800, au {address}. La cuisine y est familiale et faite maison : on y mange tartiflette, croziflette, fondue, raclette et reblochonnade, mais aussi des burgers, des salades, des pizzas le midi, des crêpes et des gaufres. Le restaurant est ouvert {hours}."],
      ['Faut-il réserver au Chardon Bleu ?', "Le midi, non : on vient comme on est. Le soir, la réservation est conseillée, surtout pour une fondue ou une raclette. Elle se fait uniquement par téléphone, au {tel}."],
      ['Où manger une fondue ou une raclette à Valmeinier 1800 ?', 'Au Chardon Bleu, le soir : fondue savoyarde nature, aux morilles, aux cèpes ou aux truffes{fondueFrom}, raclette traditionnelle au fromage de Valloire et reblochonnade. Ces plats sont servis pour 2 personnes minimum.'],
      ['Quels sont les horaires du restaurant ?', 'Le Chardon Bleu est ouvert {hours}. Les pizzas sont servies le midi ; les fondues, la raclette et la reblochonnade le soir ; les crêpes et les gaufres toute la journée.'],
      ['Peut-on venir skis aux pieds ?', 'Oui. Le restaurant est sur le front de neige de Valmeinier 1800 : depuis les pistes, on arrive directement sur la terrasse. La salle, tout en bois, compte 45 couverts.'],
      ['Y a-t-il une terrasse ?', 'Oui, une grande terrasse chauffée et couverte, face aux pistes de Valmeinier 1800. Elle compte 130 places : on y mange au chaud, même en plein hiver.'],
      ['Y a-t-il des plats végétariens ?', 'Oui : burger végétarien, pizza végétarienne, pizza Margherita, pizza 4 fromages des sommets et fondue savoyarde nature.'],
      ['Y a-t-il un menu enfant ?', "Oui, jusqu'à 11 ans{kidsPrice} : un sirop à l'eau, un steak haché ou des nuggets avec des frites maison, puis une boule de glace ou une petite mousse au chocolat maison."],
      ['Les chiens sont-ils acceptés ?', 'Oui, les chiens sont les bienvenus.'],
      ['Quels moyens de paiement sont acceptés ?', 'Carte bancaire, espèces, Chèques-Vacances et titres-restaurant.'],
    ],
    en: [
      ['Where to eat in Valmeinier 1800?', 'Le Chardon Bleu by La Marmotte Affamée is a family-run Savoyard restaurant on the snow front of Valmeinier 1800, at {address}. The cooking is homemade, family style: tartiflette, croziflette, fondue, raclette and reblochonnade, as well as burgers, salads, lunchtime pizzas, crêpes and waffles. The restaurant is open {hours}.'],
      ['Do I need to book at Le Chardon Bleu?', 'Not at lunchtime: just turn up. In the evening, booking is recommended, especially for fondue or raclette. Bookings are taken by phone only, on {telIntl}.'],
      ['Where can I have fondue or raclette in Valmeinier 1800?', 'At Le Chardon Bleu, in the evening: Savoyard cheese fondue, plain or with morels, ceps or truffle{fondueFrom}, traditional raclette with cheese from Valloire, and reblochonnade. These dishes are served for a minimum of 2 people.'],
      ['What are the opening hours?', 'Le Chardon Bleu is open {hours}. Pizzas are served at lunchtime; fondue, raclette and reblochonnade in the evening; crêpes and waffles all day.'],
      ['Is the restaurant ski-in, ski-out?', 'Yes. It sits on the snow front of Valmeinier 1800: from the slopes you ski straight to the terrace. The timber dining room seats 45.'],
      ['Is there a terrace?', 'Yes, a large heated and covered terrace facing the slopes of Valmeinier 1800. It seats 130, so you can eat outside in the warm even in midwinter.'],
      ['Are there vegetarian dishes?', 'Yes: a vegetarian burger, a vegetarian pizza, the Margherita and four-cheese pizzas, and the plain Savoyard fondue.'],
      ['Is there a children’s menu?', 'Yes, for children up to 11{kidsPrice}: a fruit cordial, a beef patty or nuggets with house fries, then a scoop of ice cream or a small homemade chocolate mousse.'],
      ['Are dogs allowed?', 'Yes, dogs are welcome.'],
      ['Which payment methods are accepted?', 'Bank cards, cash, French holiday vouchers (Chèques-Vacances) and meal vouchers.'],
    ],
  };

  const fmtTime = (lang, s) => {
    const h = Number(s.slice(0, 2)); const m = s.slice(3);
    if (lang === 'fr') return `${h}h${m === '00' ? '' : m}`;
    return `${h % 12 || 12}${m === '00' ? '' : `:${m}`}${h < 12 ? 'am' : 'pm'}`;
  };
  // Apostrophes courbes, et espace insécable avant ? ! : ; en français
  const typo = (lang, s) => (lang === 'fr' ? s.replace(/'/g, '’').replace(/ ([?!:;])/g, '\u00a0$1') : s.replace(/'/g, '’'));
  const t = (lang, key, vars = {}) => typo(lang, text[lang][key] ?? text.fr[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

  return { text, faq, fmtTime, typo, t };
});
