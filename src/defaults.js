// Contenu de départ du site. Tout se modifie ensuite depuis l'espace admin (/admin).
// Les prix de la carte sont volontairement vides : à saisir dans l'admin.

const allDay = () => ({ closed: false, ranges: [{ from: '09:30', to: '22:30' }] });

module.exports = {
  info: {
    name: 'Le Chardon Bleu',
    byline: 'by La Marmotte Affamée',
    phone: '04 79 59 20 89',
    email: '',
    address1: '65 chemin de Pré Aynard',
    address2: 'Le Balcon des Islettes, front de neige de Valmeinier 1800',
    postal: '73450',
    city: 'Valmeinier',
    lat: 45.174857,
    lng: 6.493897,
    announcement: { active: false, fr: '', en: '' },
    facebook: '',
    instagram: '',
    tripadvisor: '',
    // Avis affichés sur le site : note sur 5 et nombre d'avis arrondi (« plus de 500 avis »)
    reviews: { googleRating: '4,2', googleCount: '500', tripRating: '' },
    // La vraie carte du restaurant (PDF ou photos), envoyée depuis l'admin : { src, label }
    menuFiles: [
      { src: '/img/carte/carte-1.jpg', label: 'La carte : planches, salades, plats chauds, burgers et viandes' },
      { src: '/img/carte/carte-2.jpg', label: 'La carte : spécialités savoyardes, fondues et raclette' },
      { src: '/img/carte/carte-3.jpg', label: 'La carte : pizzas' },
      { src: '/img/carte/carte-4.jpg', label: 'La carte : menu enfant, desserts, crêpes, gaufres et glaces' },
      { src: '/carte-chardon-bleu.pdf', label: 'Ouvrir la carte en PDF' },
    ],
    googleMaps:
      'https://www.google.com/maps/search/?api=1&query=Le%20Chardon%20Bleu%20Valmeinier&query_place_id=ChIJlXLOcgyKiUcR8nncvWKxrYc',
    legal: {
      company: 'VAL GJH - LE CHARDON BLEU',
      form: 'Société par actions simplifiée à associé unique (SASU)',
      capital: '585 000 €',
      siege: '245 rue de Compiègne, 60280 Venette',
      rcs: 'Compiègne 990 493 603',
      siret: '990 493 603 00023',
      tva: 'FR87990493603',
      director: '',
      host: 'Railway Corporation, 548 Market St Suite 68956, San Francisco, California 94104, États-Unis. Téléphone : +1 415 707 7675. E-mail : team@railway.com',
    },
  },

  hours: {
    // 0 = lundi … 6 = dimanche
    week: [allDay(), allDay(), allDay(), allDay(), allDay(), allDay(), allDay()],
    // Fermetures exceptionnelles ou intersaison : { from: 'AAAA-MM-JJ', to: 'AAAA-MM-JJ', label: '' }
    closures: [],
    note: {
      fr: 'Pizzas et snacking le midi, fondues et raclette le soir. Crêpes et gaufres toute la journée.',
      en: 'Pizzas and snacks at lunchtime, fondue and raclette in the evening. Crêpes and waffles all day.',
    },
  },

  booking: {
    enabled: true,
    slots: ['18:30', '19:00', '19:30', '20:00', '20:30', '21:00'],
    maxCoversPerSlot: 20,
    maxCoversPerService: 45,
    maxParty: 10,
    minLeadMinutes: 120,
    maxDaysAhead: 60,
    autoConfirm: false,
    notifyEmail: '',
  },

  menu: require('./menu'),

  gallery: [
    { src: '/img/marmotte-enseigne-1400.jpg', thumb: '/img/marmotte-enseigne-700.jpg', alt: "La marmotte du Chardon Bleu devant l'enseigne et la carte" },
    { src: '/img/tartiflette-1400.jpg', thumb: '/img/tartiflette-700.jpg', alt: 'Gratins savoyards au reblochon, dorés au four' },
    { src: '/img/salle-en-bois-1400.jpg', thumb: '/img/salle-en-bois-700.jpg', alt: 'Un coin de la salle, tout en bois, avec sa banquette' },
    { src: '/img/planche-1400.jpg', thumb: '/img/planche-700.jpg', alt: 'Planche de charcuterie et de fromages de Savoie' },
    { src: '/img/entrecote-1400.jpg', thumb: '/img/entrecote-700.jpg', alt: 'Entrecôte grillée, frites et salade' },
    { src: '/img/gaufres-1400.jpg', thumb: '/img/gaufres-700.jpg', alt: 'Les gaufres maison, servies sur la terrasse' },
    { src: '/img/tartare-1400.jpg', thumb: '/img/tartare-700.jpg', alt: 'Tartare de bœuf, frites et salade' },
    { src: '/img/bar-1400.jpg', thumb: '/img/bar-700.jpg', alt: 'Le bar du Chardon Bleu' },
    { src: '/img/equipe-1400.jpg', thumb: '/img/equipe-700.jpg', alt: "L'équipe au bar, gilets aux couleurs de la maison" },
  ],
};
