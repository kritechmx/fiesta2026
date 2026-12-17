// Contenido por defecto del juego. Todo se puede editar desde el admin (pestaña Contenido).
module.exports = {
  // Ronda 1 · se llena con las anécdotas del registro (admin → Contenido → Generar)
  r1: [],

  // Ronda 2 · guía de conversación
  guide: [
    '¿Cómo te llamas?', '¿Dónde naciste y dónde creciste?', '¿Cómo fue tu infancia?',
    '¿En qué escuela estudiaste o cómo empezaste a trabajar?', '¿Cómo llegaste a trabajar aquí?',
    '¿A qué te dedicas hoy?', '¿Qué te gusta hacer en tu tiempo libre?', '¿Cuáles son tus hobbies o pasiones?',
    '¿Qué experiencia ha marcado tu vida?', '¿De qué te sientes orgulloso?', '¿Cuáles son tus sueños o metas?',
    '¿Qué dato curioso tuyo te gustaría compartir?'
  ],

  // Ronda 3 · tableros (se generan con la encuesta; 3 juegos + 1 de respaldo)
  r3: [
    { q: '¿Según Jaim, cuáles son los mejores restaurantes kosher de México?', answers: [{ a: 'La 26', n: 40 }, { a: 'Carboncito', n: 25 }, { a: 'Heritage', n: 15 }, { a: 'Shuki', n: 12 }, { a: 'Moshe Cube', n: 8 }] },
    { q: 'Cosas que no pueden faltar en un kolel', answers: [{ a: 'Guemarot', n: 30 }, { a: 'Stender', n: 20 }, { a: 'Rabinos', n: 15 }, { a: 'Abrejim', n: 12 }, { a: 'Sombreros', n: 10 }, { a: 'Café', n: 8 }, { a: 'Sidurim', n: 5 }] },
    { q: 'Señales de que ya cumpliste 30', answers: [{ a: 'Te duele la espalda', n: 30 }, { a: 'Te duermes antes de las 11', n: 20 }, { a: 'Haces ruido al pararte', n: 15 }, { a: 'Prefieres quedarte en casa', n: 15 }, { a: 'Te emociona un electrodoméstico', n: 12 }, { a: 'La desvelada te dura 3 días', n: 8 }] },
    { q: 'Cosas que no pueden faltar en la mesa de Shabat', answers: [{ a: 'Jalá', n: 30 }, { a: 'Vino del kidush', n: 20 }, { a: 'Hamín / dafina', n: 15 }, { a: 'Kipe', n: 12 }, { a: 'Ensaladitas', n: 10 }, { a: 'Arroz', n: 8 }, { a: 'Postre', n: 5 }] },
  ],
  prizes: [],
  intro: false,

  // Ronda 4 · productos (precio en MXN)
  r4: [
    { id: 'huevos', name: 'Cartón de 30 huevos blancos', desc: 'Marca San Juan', price: 88, emoji: '🥚' },
    { id: 'birkin', name: 'Bolsa Hermès Birkin 30', desc: 'Naranja · precio de reventa', price: 420000, emoji: '👜' },
    { id: 'arroz', name: 'Bolsa de arroz blanco 1 kg', desc: 'Verde Valle súper extra', price: 37, emoji: '🍚' },
    { id: 'iphone', name: 'iPhone 18 Pro Max', desc: 'Burgundy · 256 GB · precio oficial Apple México', price: 31999, emoji: '📱' },
    { id: 'rolex', name: 'Rolex Submariner', desc: 'Bisel negro · acero · precio oficial', price: 230000, emoji: '⌚' },
    { id: 'af1', name: 'Tenis Nike Air Force 1', desc: 'Blancos, los de toda la vida', price: 2599, emoji: '👟' },
    { id: 'dobel', name: 'Tequila Maestro Dobel Diamante', desc: 'Botella de 750 ml', price: 725, emoji: '🥃' },
    { id: 'lavadora', name: 'Lavadora Whirlpool 22 kg', desc: 'Carga superior · tapa metálica', price: 10099, emoji: '🫧' },
    { id: 'la26', name: 'Cena para dos en La 26', desc: 'Taquería de autor · con bebidas', price: 2200, emoji: '🌮' },
    { id: 'avion', name: 'Boleto redondo CDMX – Tel Aviv', desc: 'Clase turista · con 1 escala', price: 21500, emoji: '✈️' },
    { id: 'jala', name: 'Jalá grande de shabat', desc: 'De panadería kosher', price: 120, emoji: '🍞' },
    { id: 'bluelabel', name: 'Johnnie Walker Blue Label', desc: 'Botella de 750 ml', price: 7599, emoji: '🥃' },
    { id: 'pastrami', name: 'Pastrami Kurson', desc: 'Paquete rebanado', price: 164, emoji: '🥩' },
    { id: 'ps5', name: 'PlayStation 5 Pro', desc: '2 TB · precio oficial en México', price: 19299, emoji: '🎮' },
    { id: 'pastel', name: 'Pastel de cumpleaños Ajla', desc: 'De chocolate', price: 600, emoji: '🎂' },
    { id: 'lego', name: 'LEGO Millennium Falcon', desc: 'Ultimate Collector Series · 7,541 piezas', price: 19999, emoji: '🚀' },
  ],

  // Ronda 5 · productos absurdos (los 5 primeros se usan; el resto es respaldo)
  r5: [
    { id: 'alexa', name: 'Alexa Grosera', desc: 'La bocina inteligente que te insulta cada vez que le pides algo.', emoji: '🔊' },
    { id: 'gemelos', name: 'Detector de Gemelos', desc: 'La app que por fin te dice si estás hablando con Jaim o con Yehuda.', emoji: '👯' },
    { id: 'treintas', name: 'Crema Anti-Treintas', desc: 'Borra las canas, las ojeras y el dolor de espalda que llegan a los 30.', emoji: '🧴' },
    { id: 'shadjan', name: 'Shadjan Express', desc: 'Te consigue novia en 24 horas o te devolvemos tu dinero.', emoji: '💍' },
    { id: 'seguro', name: 'Seguro Anti-Oso', desc: 'Te protege de tus malas decisiones de fiesta.', emoji: '🛡️' },
    { id: 'chanclas', name: 'Chanclas Bluetooth', desc: 'Camina con tu música… literalmente.', emoji: '🩴' },
  ],
  roles: [
    { id: 'presentador', name: 'El presentador', task: 'Presenta el producto y su nombre comercial.' },
    { id: 'inventor', name: 'El inventor', task: 'Explica cómo funciona y sus beneficios.' },
    { id: 'demostrador', name: 'El demostrador', task: 'Hace la demostración en vivo.' },
    { id: 'cliente', name: 'El cliente satisfecho', task: 'Da un testimonio exageradísimo.' },
    { id: 'cerrador', name: 'El cerrador', task: 'Dice el precio, la promoción y el eslogan.' },
    { id: 'antes', name: 'El del "antes"', task: 'Actúa el problema exagerado ANTES de tener el producto ("¿Te ha pasado que…?").' },
    { id: 'jingle', name: 'El del jingle', task: 'Inventa y canta (o rapea) el jingle del producto. Todo el equipo hace los coros.' },
    { id: 'modelo', name: 'El modelo / edecán', task: 'Presume el producto con poses de infomercial mientras los demás hablan.' },
    { id: 'efectos', name: 'Efectos especiales', task: 'Hace los sonidos con la boca: explosiones, brillos, "¡wow!", lo que pida la demo.' },
    { id: 'operadora', name: 'La operadora', task: 'Cierra gritando "¡Llame ya! ¡Las líneas están abiertas!" con el teléfono imaginario.' },
    { id: 'abuelita', name: 'El testimonio sorpresa', task: 'Segundo testimonio: "Yo era escéptico… hasta que lo probé".' },
  ],

  // Ronda 6 · duelos (4 + respaldo)
  r6: [
    { id: 'torre', name: 'Torre de vasos', desc: '30 segundos para armar la torre más alta que se quede parada.', secs: 30, emoji: '🥤' },
    { id: 'galleta', name: 'La galleta en la cara', desc: 'Galleta en la frente: llévala a la boca sin usar las manos. Gana el primero.', secs: 60, emoji: '🍪' },
    { id: 'marcas', name: 'Marcas de coches', desc: 'Digan marcas por turnos. Pierde quien repita o tarde más de 3 segundos.', secs: 0, emoji: '🚗' },
    { id: 'aviones', name: 'Aviones de papel', desc: '30 segundos para armar el avión. Gana el que vuele más lejos.', secs: 30, emoji: '✈️' },
    { id: 'cuchara', name: 'Carrera de cuchara', desc: 'Pelota de ping-pong en una cuchara en la boca, ida y vuelta. Si se cae, regresas.', secs: 60, emoji: '🥄' },
    { id: 'ppt', name: 'Piedra, papel o tijera', desc: 'Eliminatoria rápida a uno. El último en pie gana.', secs: 0, emoji: '✊' },
  ],

  // Ruleta de retos (la ruleta tiene 9 gajos)
  retos: [
    'Bailen la Macarena al frente',
    'El trenecito por todo el salón',
    'Baile sin música: 20 segundos con toda la actitud, en silencio',
    'El gol del Mundial: celebren como si México ganara la Copa',
    'Karaoke colectivo: canten juntos un coro',
    'La ola humana, perfectamente coordinada',
    'Inventen una porra para el corporativo',
    'Representen Titanic para que el público la adivine',
    'Pasarela: desfilen como modelos de pasarela',
  ],
  // Texto corto que aparece en cada gajo de la ruleta (mismo orden que "retos")
  retosCorto: ['Macarena', 'Trenecito', 'Baile mudo', 'Gol de México', 'Karaoke', 'La ola', 'Porra', 'Titanic', 'Pasarela'],

  awards: [
    { id: 'humo', name: 'Mejor vendedor de humo', emoji: '💨' },
    { id: 'alma', name: 'El alma de la fiesta', emoji: '🙌' },
    { id: 'drama', name: 'El más dramático', emoji: '🎭' },
    { id: 'chisme', name: 'Mejor anécdota de la noche', emoji: '👀' },
  ],

  teamNames3: [
    { name: 'Los Tequileros', color: '#ff2bd6' }, { name: 'Las Leyendas', color: '#22e6ff' },
    { name: 'Los Cracks', color: '#ffd83d' }, { name: 'Los Fregones', color: '#7dff5a' },
  ],
  teamNames5: [
    { name: 'Tiburones', color: '#22e6ff' }, { name: 'Lobos de Wall Street', color: '#ffd83d' },
    { name: 'Los Emprendedores', color: '#ff2bd6' }, { name: 'Startup Treintona', color: '#7dff5a' },
    { name: 'Inversionistas Ángel', color: '#ff8a1f' },
  ],
  pairColors: ['#ff2bd6', '#22e6ff', '#ffd83d', '#7dff5a', '#ff8a1f', '#b06bff', '#ff4d6d', '#4d8bff', '#00ffc3', '#ffffff', '#ff9ef0', '#c6ff3d'],
  pairEmojis: ['🦄', '🔥', '🍕', '🐙', '🌵', '🚀', '🎸', '🍉', '👑', '🦖', '🍩', '⚡'],
};
