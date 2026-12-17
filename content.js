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
    { q: '¿Según Jaim, cuáles son los mejores restaurantes kosher de México?', answers: [{ a: 'La 26', n: 40 }, { a: 'Carboncito', n: 30 }, { a: '(por definir)', n: 15 }, { a: '(por definir)', n: 10 }, { a: '(por definir)', n: 5 }] },
    { q: 'Pregunta 2 (por definir)', answers: [{ a: 'Respuesta 1', n: 40 }, { a: 'Respuesta 2', n: 30 }, { a: 'Respuesta 3', n: 20 }, { a: 'Respuesta 4', n: 10 }] },
    { q: 'Pregunta 3 (por definir)', answers: [{ a: 'Respuesta 1', n: 40 }, { a: 'Respuesta 2', n: 30 }, { a: 'Respuesta 3', n: 20 }, { a: 'Respuesta 4', n: 10 }] },
    { q: 'Pregunta 4 (por definir)', answers: [{ a: 'Respuesta 1', n: 40 }, { a: 'Respuesta 2', n: 30 }, { a: 'Respuesta 3', n: 20 }, { a: 'Respuesta 4', n: 10 }] },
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
  ],

  // Ronda 5 · productos absurdos (los 5 primeros se usan; el resto es respaldo)
  r5: [
    { id: 'alexa', name: 'Alexa Grosera', desc: 'La bocina inteligente que te insulta cada vez que le pides algo.', emoji: '🔊' },
    { id: 'gemelos', name: 'Detector de Gemelos', desc: 'La app que por fin te dice si estás hablando con Jaim o con Yehuda.', emoji: '👯' },
    { id: 'treintas', name: 'Crema Anti-Treintas', desc: 'Borra las canas, las ojeras y el dolor de espalda que llegan a los 30.', emoji: '🧴' },
    { id: 'shadjan', name: 'Shadjan Express', desc: 'Te consigue novia en 24 horas o te devolvemos tu dinero.', emoji: '💍' },
    { id: 'tuppers', name: 'GPS de Tuppers', desc: 'Encuentra todos los tuppers que tu mamá prestó y nunca regresaron.', emoji: '🥡' },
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
    { id: 'encestador', name: 'El encestador', desc: 'Encesta 3 pelotas de ping-pong en los vasos. Gana el primero.', secs: 60, emoji: '🏓' },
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
    { name: 'Los Cracks', color: '#ffd83d' }, { name: 'Los Chingones', color: '#7dff5a' },
  ],
  teamNames5: [
    { name: 'Tiburones', color: '#22e6ff' }, { name: 'Lobos de Wall Street', color: '#ffd83d' },
    { name: 'Los Emprendedores', color: '#ff2bd6' }, { name: 'Startup Treintona', color: '#7dff5a' },
    { name: 'Inversionistas Ángel', color: '#ff8a1f' },
  ],
  pairColors: ['#ff2bd6', '#22e6ff', '#ffd83d', '#7dff5a', '#ff8a1f', '#b06bff', '#ff4d6d', '#4d8bff', '#00ffc3', '#ffffff', '#ff9ef0', '#c6ff3d'],
  pairEmojis: ['🦄', '🔥', '🍕', '🐙', '🌵', '🚀', '🎸', '🍉', '👑', '🦖', '🍩', '⚡'],
};
