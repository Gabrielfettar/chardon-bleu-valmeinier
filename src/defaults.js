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
    menuFiles: [],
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

  menu: [
    {
      title: 'Spécialités savoyardes',
      titleEn: 'Savoyard specialities',
      note: 'Servies avec salade verte',
      noteEn: 'Served with green salad',
      items: [
        { name: 'Véritable tartiflette', desc: '', price: '' },
        { name: 'Tartiflette royale', desc: '', price: '' },
        { name: 'Croziflette au reblochon', desc: '', price: '' },
        { name: 'Croziflette royale', desc: '', price: '' },
        { name: 'Reblochonnade', desc: '', price: '' },
        { name: 'Diot de Savoie', desc: '', price: '' },
        { name: 'Boîte chaude', desc: '', price: '' },
        { name: 'Poêlée savoyarde', desc: '', price: '' },
      ],
    },
    {
      title: 'Fondues et raclette',
      titleEn: 'Fondue and raclette',
      note: 'Uniquement le soir, à partir de 2 personnes, prix par personne',
      noteEn: 'Evenings only, for 2 or more, price per person',
      items: [
        { name: 'Fondue savoyarde nature', desc: 'Accompagnée de salade verte', price: '' },
        { name: 'Fondue savoyarde aux cèpes', desc: 'Accompagnée de salade verte', price: '' },
        { name: 'Fondue savoyarde aux truffes', desc: 'Accompagnée de salade verte', price: '' },
        { name: 'Raclette traditionnelle', desc: 'Fromage de la Ferme du Mont Thabor', price: '' },
        { name: 'Assiette de charcuterie', desc: 'En supplément', price: '' },
      ],
    },
    {
      title: 'Pizzas',
      titleEn: 'Pizzas',
      note: 'Uniquement le midi',
      noteEn: 'Lunchtime only',
      items: [
        { name: 'Margarita', desc: '', price: '' },
        { name: 'Jambon fromage', desc: '', price: '' },
        { name: 'Reine', desc: '', price: '' },
        { name: '4 fromages', desc: '', price: '' },
        { name: 'Savoyarde', desc: '', price: '' },
        { name: 'Pepperoni', desc: '', price: '' },
        { name: 'Végétarienne', desc: '', price: '' },
        { name: 'Thon', desc: '', price: '' },
      ],
    },
    {
      title: 'Burgers et viandes',
      titleEn: 'Burgers and meat',
      note: 'Viandes servies avec frites et salade',
      noteEn: 'Meat served with fries and salad',
      items: [
        { name: 'Burger végétarien', desc: '', price: '' },
        { name: "P'tit burger", desc: '', price: '' },
        { name: 'Burger savoyard maison', desc: '', price: '' },
        { name: 'Andouillette', desc: '', price: '' },
        { name: 'Tartare de bœuf', desc: '', price: '' },
        { name: 'Entrecôte grillée', desc: '', price: '' },
      ],
    },
    {
      title: 'Salades et snacking',
      titleEn: 'Salads and snacks',
      note: 'Croque et paninis uniquement le midi',
      noteEn: 'Croque and paninis at lunchtime only',
      items: [
        { name: 'Salade gourmande', desc: '', price: '' },
        { name: 'Salade Caesar', desc: '', price: '' },
        { name: 'Lasagnes bolognaises', desc: '', price: '' },
        { name: 'Fish & chips', desc: '', price: '' },
        { name: 'Croque-monsieur', desc: '', price: '' },
        { name: 'Panini savoyard', desc: '', price: '' },
        { name: 'Panini américain', desc: '', price: '' },
        { name: 'Panini hot-dog savoyard', desc: '', price: '' },
      ],
    },
    {
      title: 'Menu enfant',
      titleEn: "Children's menu",
      note: "Jusqu'à 12 ans",
      noteEn: 'Up to 12 years old',
      items: [
        {
          name: 'Menu enfant',
          desc: "Sirop à l'eau, puis steak haché ou nuggets avec frites, petit burger, petite croziflette, petite tartiflette ou petite lasagne, et une boule de glace ou une petite mousse au chocolat",
          price: '14,50 €',
        },
      ],
    },
    {
      title: 'Desserts, crêpes et gaufres',
      titleEn: 'Desserts, crêpes and waffles',
      note: 'Crêpes et gaufres au beurre, glaces artisanales de Savoie',
      noteEn: 'Butter crêpes and waffles, artisan ice cream from Savoie',
      items: [
        { name: 'Mousse au chocolat', desc: '', price: '' },
        { name: 'Fondant au chocolat', desc: '', price: '' },
        { name: 'Tarte aux myrtilles', desc: '', price: '' },
        { name: 'Tarte Tatin', desc: '', price: '' },
        { name: 'Crêpe ou gaufre au sucre', desc: 'Avec chantilly', price: '' },
        { name: 'Crêpe ou gaufre caramel au beurre salé', desc: 'Avec chantilly', price: '' },
        { name: 'Crêpe ou gaufre au chocolat', desc: 'Avec chantilly', price: '' },
        { name: 'Crêpe ou gaufre au Nutella', desc: 'Avec chantilly', price: '' },
        { name: 'Crêpe ou gaufre à la confiture', desc: 'Avec chantilly', price: '' },
        { name: 'Coupe de glace 2 ou 3 boules', desc: '', price: '' },
        { name: 'Dame blanche', desc: '', price: '' },
        { name: 'Colonel savoyard', desc: '', price: '' },
      ],
    },
  ],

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
    { src: '/img/parasol-700.jpg', thumb: '/img/parasol-700.jpg', alt: 'Le parasol de la terrasse, aux couleurs de la Marmotte Affamée' },
    { src: '/img/front-de-neige-700.jpg', thumb: '/img/front-de-neige-700.jpg', alt: 'Les salons de la terrasse, face au front de neige' },
    { src: '/img/terrasse-salons-700.jpg', thumb: '/img/terrasse-salons-700.jpg', alt: "L'arrivée sur la terrasse, entre les chalets" },
    { src: '/img/salle-service-700.jpg', thumb: '/img/salle-service-700.jpg', alt: 'La salle un midi de pleine saison' },
    { src: '/img/terrasse-couverte-700.jpg', thumb: '/img/terrasse-couverte-700.jpg', alt: 'La terrasse couverte et ses chaises rouges' },
    { src: '/img/comptoir-700.jpg', thumb: '/img/comptoir-700.jpg', alt: 'Derrière le comptoir, pendant le service' },
    { src: '/img/entree-terrasse-700.jpg', thumb: '/img/entree-terrasse-700.jpg', alt: "L'entrée de la terrasse vitrée" },
  ],
};
