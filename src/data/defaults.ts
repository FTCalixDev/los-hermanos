import { AppData } from '../types';

export const DEFAULT_APP_DATA: AppData = {
  config: {
    name: 'Los Hermanos',
    heroTitle: 'Donde el fuego a leña y la mesa familiar se encuentran.',
    heroSubtitle:
      'Brasas de monte encendidas cada jornada, cocina casera abundante y calidez tradicional en San Gregorio de Polanco.',
    whatsapp: '59894764118',
    whatsappDisplay: '094 764 118',
    altPhone: '099 742 329',
    address: 'Gral. José Gervasio Artigas 125',
    city: 'San Gregorio de Polanco, Tacuarembó (CP 45200)',
    lunchHours: '10:30 – 14:30',
    dinnerHours: '19:30 – 00:00',
    googleMapsUrl:
      'https://www.google.com/maps/dir/?api=1&destination=Gral.+Jose+Gervasio+Artigas+125,+San+Gregorio+de+Polanco,+Uruguay',
    googleMapsEmbedUrl:
      'https://www.google.com/maps?q=Gral.+Jose+Gervasio+Artigas+125,+San+Gregorio+de+Polanco,+Tacuarembo,+Uruguay&output=embed',
    googleReviewUrl:
      'https://www.google.com/maps/search/?api=1&query=Restaurante+y+parrillada+Los+Hermanos+San+Gregorio+de+Polanco',
    googleRating: '4.4',
    googleReviewCount: 163,
    instagramHandle: '@loshermanos_.comidas',
    instagramUrl: 'https://www.instagram.com/loshermanos_.comidas/',
  },
  categories: [
    { id: 'cat-brasero', name: 'Brasero y Leña', order: 0 },
    { id: 'cat-minutas', name: 'Minutas y Milanesas', order: 1 },
    { id: 'cat-pastas', name: 'Pastas Caseras', order: 2 },
    { id: 'cat-bebidas', name: 'Bodega y Postres', order: 3 },
  ],
  dishes: [
    {
      id: 'dish-brasero',
      categoryId: 'cat-brasero',
      name: 'Brasero Completo Los Hermanos',
      description:
        'Asado de tira, vacío, pollo a la leña, chorizos, morcilla y chinchulines con guarnición. Comen 2 a 3 personas.',
      price: 1650,
      image: 'sample:brasero_mesa',
      featured: true,
      outOfStock: false,
    },
    {
      id: 'dish-asado-rusa',
      categoryId: 'cat-brasero',
      name: 'Asado de Tira con Ensalada Rusa',
      description:
        'Costillar ancho asado a fuego lento de leña, servido con ensalada rusa casera. Porción abundante.',
      price: 790,
      image: 'sample:asado_tira_rusa',
      featured: true,
      outOfStock: false,
    },
    {
      id: 'dish-pollo-lena',
      categoryId: 'cat-brasero',
      name: 'Pollo a las Brasas de Leña',
      description:
        'Medio pollo dorado a la leña con adobo criollo de la casa y papas fritas o ensalada mixta.',
      price: 640,
      image: 'sample:parrilla_fuego_lena',
      featured: false,
      outOfStock: false,
    },
    {
      id: 'dish-achuras',
      categoryId: 'cat-brasero',
      name: 'Tabla de Achuras y Embutidos',
      description:
        'Chorizo puro cerdo, morcilla dulce o salada y chinchulines bien crocantes al limón.',
      price: 480,
      image: 'sample:parrilla_fuego_lena',
      featured: false,
      outOfStock: false,
    },
    {
      id: 'dish-milanesa',
      categoryId: 'cat-minutas',
      name: 'Milanesa Casera Napolitana',
      description:
        'Carne tierna con salsa casera, jamón, muzzarella gratinada y fritas. De un plato comen dos.',
      price: 760,
      image: 'sample:milanesa_napolitana',
      featured: true,
      outOfStock: false,
    },
    {
      id: 'dish-chivito',
      categoryId: 'cat-minutas',
      name: 'Chivito Uruguayo al Plato',
      description:
        'Lomo a la plancha con panceta, huevo, jamón, muzzarella, ensalada rusa y papas fritas.',
      price: 690,
      image: 'sample:milanesa_napolitana',
      featured: false,
      outOfStock: false,
    },
    {
      id: 'dish-pastas',
      categoryId: 'cat-pastas',
      name: 'Pastas Caseras con Estofado',
      description:
        'Tallarines, ñoquis o ravioles de receta familiar con estofado de carne cocinado a fuego lento.',
      price: 540,
      image: 'sample:bodega_tannat_pastas',
      featured: false,
      outOfStock: false,
    },
    {
      id: 'dish-tannat',
      categoryId: 'cat-bebidas',
      name: 'Don Pascual Tannat de Bodega',
      description:
        'Vino tinto uruguayo seleccionado para maridar con nuestras carnes a la leña y pastas.',
      price: 580,
      image: 'sample:bodega_tannat_pastas',
      featured: false,
      outOfStock: false,
    },
    {
      id: 'dish-flan',
      categoryId: 'cat-bebidas',
      name: 'Flan Casero con Dulce de Leche',
      description:
        'Receta tradicional de la cocina con caramelo suave y abundante dulce de leche uruguayo.',
      price: 240,
      image: 'sample:bodega_tannat_pastas',
      featured: false,
      outOfStock: false,
    },
  ],
  reviews: [
    {
      id: 'rev-1',
      author: 'Cliente verificado',
      origin: 'Guía Local en Google',
      rating: 5,
      quote:
        'Parada obligatoria en San Gregorio. El asado de tira con rusa y la milanesa son tan abundantes que de un plato comen dos. El punto de la parrilla es impecable.',
      ordered: 'Asado de tira con rusa',
    },
    {
      id: 'rev-2',
      author: 'Visitante de Montevideo',
      origin: 'Reseña en Google Maps',
      rating: 5,
      quote:
        'La calidez de la atención y el ambiente familiar te hacen sentir en casa. Comimos un brasero completo en la terraza y la carne se cortaba sola.',
      ordered: 'Brasero completo y Tannat',
    },
    {
      id: 'rev-3',
      author: 'Comensal de Tacuarembó',
      origin: 'Reseña en Google Maps',
      rating: 4.5,
      quote:
        'Auténtica parrillada tradicional. Tanto las carnes a la leña como las pastas caseras mantienen ese sabor casero de antes que ya casi no se encuentra.',
      ordered: 'Pastas caseras y pollo a la leña',
    },
  ],
};
