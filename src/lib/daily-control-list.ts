// src/lib/daily-control-list.ts

export type MasterControlItem = {
  name: string;
  isMatch: (supplyItemName: string) => boolean;
};

export type MasterControlCategory = {
  name: string;
  items: MasterControlItem[];
};

const normalize = (str: string) => str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

const createMatcher = (keywords: string[]) => {
  const normalizedKeywords = keywords.map(normalize);
  return (supplyItemName: string) => {
    const normalizedSupplyName = normalize(supplyItemName);
    return normalizedKeywords.some(keyword => normalizedSupplyName.includes(keyword));
  };
};

export const tabDailyControlList: MasterControlCategory[] = [
  {
    name: 'RESPIRATORIO',
    items: [
      { name: 'BVM Adulto', isMatch: name => normalize(name).startsWith('bvm adulto') },
      { name: 'Canula Nasal Adulto', isMatch: name => normalize(name).startsWith('canula nasal adulto') },
      { name: 'Máscara de Oxígeno Adulto', isMatch: name => normalize(name).startsWith('mascara de oxigeno adulto') },
      { name: 'Máscara con Reservorio Adulto', isMatch: name => normalize(name).startsWith('mascara con reservorio adulto') || normalize(name).startsWith('mascara de no rehinalacion con reservorio adulto') },
      { name: 'Equipo Micro-Nebulización Adulto', isMatch: name => normalize(name).startsWith('equipo micro-nebulizacion adulto') },
      { name: 'Equipo Ventury Adulto', isMatch: name => normalize(name).startsWith('equipo ventury adulto') },
      { name: 'Máscara Laríngea Adulto (varios tamaños)', isMatch: name => normalize(name).startsWith('mascara laringea adulto') },
      { name: 'BVM Pediátrico', isMatch: name => normalize(name).startsWith('bvm pediatrico') },
      { name: 'Cánula Nasal Pediátrica', isMatch: name => normalize(name).startsWith('canula nasal pediatrica') },
      { name: 'Máscara de Oxígeno Pediátrica', isMatch: name => normalize(name).startsWith('mascara de oxigeno pediatrica') },
      { name: 'Máscara con Reservorio Pediátrica', isMatch: name => normalize(name).startsWith('mascara con reservorio pediatrica') || normalize(name).startsWith('mascara de no rehinalacion con reservorio pediatrico') },
      { name: 'Equipo Micro-Nebulización Pediátrico', isMatch: name => normalize(name).startsWith('equipo micro-nebulizacion pediatrico') },
      { name: 'Equipo Ventury Pediátrico', isMatch: name => normalize(name).startsWith('equipo ventury pediatrico') },
      { name: 'Máscara Laríngea Pediátrica (varios tamaños)', isMatch: name => normalize(name).startsWith('mascara laringea pediatrica') },
      { name: 'Cánulas de Guedel / Mayo (Diferentes Tamaños)', isMatch: name => normalize(name).startsWith('canulas de guedel') },
      { name: 'Extencion de oxigeno', isMatch: name => normalize(name).startsWith('extencion de oxigeno') },
    ],
  },
  {
    name: 'OXIGENO',
    items: [
      { name: 'Bala Central De 3M', isMatch: name => normalize(name).startsWith('bala central') },
      { name: 'Bala Portátil De 1M', isMatch: name => normalize(name).startsWith('bala portatil') },
      { name: 'Manómetro Central', isMatch: name => normalize(name).startsWith('manometro central') },
      { name: 'Manómetro Portátil', isMatch: name => normalize(name).startsWith('manometro portatil') },
      { name: 'Flujómetro', isMatch: name => normalize(name).startsWith('flujometro') },
      { name: 'Humidificador Simple', isMatch: name => normalize(name).startsWith('humidificador simple') },
      { name: 'Humidificador Véntury', isMatch: name => normalize(name).startsWith('humidificador ventury') },
      { name: 'Rácor', isMatch: name => normalize(name).startsWith('racor') },
    ],
  },
  {
    name: 'CIRCULATORIO',
    items: [
        { name: 'Jelco / Cateter Venoso # 14', isMatch: createMatcher(['jelco # 14', 'cateter venoso # 14']) },
        { name: 'Jelco / Cateter Venoso # 16', isMatch: createMatcher(['jelco # 16', 'cateter venoso # 16']) },
        { name: 'Jelco / Cateter Venoso # 18', isMatch: createMatcher(['jelco # 18', 'cateter venoso # 18']) },
        { name: 'Jelco / Cateter Venoso # 20', isMatch: createMatcher(['jelco # 20', 'cateter venoso # 20']) },
        { name: 'Jelco / Cateter Venoso # 22', isMatch: createMatcher(['jelco # 22', 'cateter venoso # 22']) },
        { name: 'Equipo Pericraneal Diferentes Tamaños', isMatch: name => normalize(name).startsWith('equipo pericraneal') },
        { name: 'Equipo Venoclisis Macrogoteo', isMatch: name => normalize(name).startsWith('equipo venoclisis macrogoteo') },
        { name: 'Equipo Venoclisis Microgoteo', isMatch: name => normalize(name).startsWith('equipo venoclisis microgoteo') },
        { name: 'Torniquete De Hemorragias Grado Militar', isMatch: name => normalize(name).startsWith('torniquete de hemorragias') },
        { name: 'Torniquete simple', isMatch: name => normalize(name).startsWith('torniquete simple') },
        { name: 'Jeringa Desechable 1 ML', isMatch: name => normalize(name).startsWith('jeringa desechable 1 ml') },
        { name: 'Jeringa Desechable 3 ML', isMatch: name => normalize(name).startsWith('jeringa desechable 3 ml') },
        { name: 'Jeringa Desechable 5 ML', isMatch: name => normalize(name).startsWith('jeringa desechable 5 ml') },
        { name: 'Jeringa Desechable 10 ML', isMatch: name => normalize(name).startsWith('jeringa desechable 10 ml') },
        { name: 'Jeringa Desechable 20 ML', isMatch: name => normalize(name).startsWith('jeringa desechable 20 ml') },
        { name: 'Jeringa Desechable 50 ML', isMatch: name => normalize(name).startsWith('jeringa desechable 50 ml') },
    ],
  },
  {
    name: 'MEDICAMENTOS',
    items: [
        { name: 'Solucion Salina Natural 0,9% x 500 ML', isMatch: name => normalize(name).startsWith('solucion salina') },
        { name: 'Lactato de Ringer-Soluc.Harttmann x 500ML', isMatch: name => normalize(name).startsWith('lactato de ringer') },
        { name: 'Dextrosa en Agua Destilada DAD 5%x500 ML', isMatch: name => normalize(name).startsWith('dextrosa en agua destilada dad 5%') },
        { name: 'Dextrosa en Agua Destilada DAD10%x500ML', isMatch: name => normalize(name).startsWith('dextrosa en agua destilada dad10%') },
        { name: 'KIT COVID', isMatch: name => normalize(name).startsWith('kit covid') },
        { name: 'Kit Bioseguridad y/o Bioprotección (camisa, pantalon, gorro, polainas)', isMatch: name => normalize(name).startsWith('kit bioseguridad') },
        { name: 'Monogafas', isMatch: name => normalize(name) === 'monogafas' },
        { name: 'Guantes Estériles', isMatch: name => normalize(name).startsWith('guantes esteriles') },
        { name: 'Tapabocas N 95', isMatch: name => normalize(name) === 'tapabocas n 95' },
    ]
  },
  {
      name: 'OTROS DISPOSITIVOS',
      items: [
        { name: 'Manguera de succion', isMatch: name => normalize(name).startsWith('manguera de succion') },
        { name: 'Sonda de Succión varios tamaños', isMatch: name => normalize(name).startsWith('sonda de succion') },
        { name: 'Algodón (Torundas)', isMatch: name => normalize(name).startsWith('algodon') },
        { name: 'Gasas Esteril Pre-cortada', isMatch: name => normalize(name).startsWith('gasas esteril') },
        { name: 'Micropore (Rollo)', isMatch: name => normalize(name).startsWith('micropore') },
        { name: 'Esparadrapo (Rollo)', isMatch: name => normalize(name).startsWith('esparadrapo') },
        { name: 'Manta Termica', isMatch: name => normalize(name).startsWith('manta termica') },
        { name: 'Tijeras de trauma', isMatch: name => normalize(name).startsWith('tijeras de trauma') },
        { name: 'Frasco de Alcohol Antiseptico', isMatch: name => normalize(name).startsWith('frasco de alcohol') },
        { name: 'Isodine Espuma (Jabon Yodado Desinfectante)', isMatch: name => normalize(name).startsWith('isodine espuma') },
        { name: 'Isodine Solución (Solución Yodada Desinfectante)', isMatch: name => normalize(name).startsWith('isodine solucion') },
        { name: 'Gel Antibacterial', isMatch: name => normalize(name).startsWith('gel antibacterial') },
        { name: 'Jabón Clorexidina Antibacterial 4%', isMatch: name => normalize(name).startsWith('jabon clorexidina') },
        { name: 'Papel Higiénico (Rollo)', isMatch: name => normalize(name).startsWith('papel higienico') },
        { name: 'Toallas Sanitarias Paquete x 10 Toallas', isMatch: name => normalize(name).startsWith('toallas sanitarias') },
        { name: 'Tapabocas de Manejo', isMatch: name => normalize(name).startsWith('tapabocas de manejo') },
        { name: 'Tapabocas Específico N95', isMatch: name => normalize(name).startsWith('tapabocas especifico n95') },
        { name: 'Cobija para Paciente', isMatch: name => normalize(name).startsWith('cobija para paciente') },
        { name: 'Sábanas Desechables para Camilla', isMatch: name => normalize(name).startsWith('sabanas desechables') },
        { name: 'Camilla', isMatch: name => normalize(name) === 'camilla' },
        { name: 'Tabla Espinal Larga Con Araña', isMatch: name => normalize(name).startsWith('tabla espinal larga') },
        { name: 'Tabla Espinal Corta Con Araña', isMatch: name => normalize(name).startsWith('tabla espinal corta') },
        { name: 'Guardian Cortopunzantes', isMatch: name => normalize(name).startsWith('guardian cortopunzantes') },
        { name: 'Caneca Roja (Patógenos)', isMatch: name => normalize(name).startsWith('caneca roja') },
        { name: 'Caneca Negra (Ordinarios)', isMatch: name => normalize(name).startsWith('caneca negra') },
        { name: 'Atril', isMatch: name => normalize(name) === 'atril' },
        { name: 'Silla de Ruedas Con 2 Cinturores', isMatch: name => normalize(name).startsWith('silla de ruedas') },
        { name: 'Pato', isMatch: name => normalize(name) === 'pato' },
        { name: 'Piscingo', isMatch: name => normalize(name) === 'piscingo' },
        { name: 'Riñonera', isMatch: name => normalize(name) === 'rinonera' },
      ]
  },
  {
      name: 'TRAUMA',
      items: [
        { name: 'Collar Cervical Adulto', isMatch: name => normalize(name).startsWith('collar cervical adulto') },
        { name: 'Collar Cervical Pediátrico', isMatch: name => normalize(name).startsWith('collar cervical pediatrico') },
        { name: 'Collar de Estricación Graduable Adulto', isMatch: name => normalize(name).startsWith('collar de estricacion graduable adulto') },
        { name: 'Collar de Estricación Graduable Pediátrico', isMatch: name => normalize(name).startsWith('collar de estricacion graduable pediatrico') },
        { name: 'Inmovilizadores Cefálicos', isMatch: name => normalize(name).startsWith('inmovilizadores cefalicos') },
        { name: 'Inmovilizadores Extremidades Cartoplast Adulto', isMatch: name => normalize(name).startsWith('inmovilizadores extremidades cartoplast adulto') },
        { name: 'Inmovilizadores Extremidades Cartoplast Pediatrico', isMatch: name => normalize(name).startsWith('inmovilizadores extremidades cartoplast pediatrico') },
        { name: 'Venda Elástica (Varios Tamaños)', isMatch: name => normalize(name).startsWith('venda elastica') },
        { name: 'Venda de Gasa (Varios Tamaños)', isMatch: name => normalize(name).startsWith('venda de gasa') },
        { name: 'Venda de Algodón (Algodón Laminado)', isMatch: name => normalize(name).startsWith('venda de algodon') },
        { name: 'Venda Triangular', isMatch: name => normalize(name).startsWith('venda triangular') },
        { name: 'Compresa Esteril y/o Tela', isMatch: name => normalize(name).startsWith('compresa esteril') },
        { name: 'Aposito de Gasa y Vendaje de tela', isMatch: name => normalize(name).startsWith('aposito de gasa') },
      ]
  },
  {
      name: 'ASEO',
      items: [
        { name: 'Detergente y desinfectante (Benziral)', isMatch: name => normalize(name).startsWith('detergente y desinfectante') },
        { name: 'Eucida Advance', isMatch: name => normalize(name).startsWith('eucida advance') },
        { name: 'Escoba', isMatch: name => normalize(name) === 'escoba' },
        { name: 'Trapero', isMatch: name => normalize(name) === 'trapero' },
        { name: 'Balde', isMatch: name => normalize(name) === 'balde' },
        { name: 'Bolsas Rojas (Patógenos)', isMatch: name => normalize(name).startsWith('bolsas rojas') },
        { name: 'Bolsas Negras (Ordinarios)', isMatch: name => normalize(name).startsWith('bolsas negras') },
        { name: 'Delantal Plástico', isMatch: name => normalize(name).startsWith('delantal plastico') },
        { name: 'Guantes de Caucho', isMatch: name => normalize(name) === 'guantes de caucho' },
      ]
  },
  {
      name: 'EQUIPOS BIOMEDICOS',
      items: [
        { name: 'Monitor de Signos Vitales', isMatch: name => normalize(name).startsWith('monitor de signos vitales') },
        { name: 'Oximetro de Pulso Portable', isMatch: name => normalize(name).startsWith('oximetro de pulso portable') },
        { name: 'Tensiómetro Adulto', isMatch: name => normalize(name).startsWith('tensiometro adulto') },
        { name: 'Tensiómetro Pediátrico', isMatch: name => normalize(name).startsWith('tensiometro pediatrico') },
        { name: 'Fonendoscopio Adulto', isMatch: name => normalize(name).startsWith('fonendoscopio adulto') },
        { name: 'Fonendoscopio Pediátrico', isMatch: name => normalize(name).startsWith('fonendoscopio pediatrico') },
        { name: 'Termómetro Clínico', isMatch: name => normalize(name).startsWith('termometro clinico') },
        { name: 'Linterna reflejo pupilar', isMatch: name => normalize(name).startsWith('linterna reflejo pupilar') },
        { name: 'Baterias de Respaldo Linterna', isMatch: name => normalize(name).startsWith('baterias de respaldo linterna') },
        { name: 'Aspirador de Secreciones Eléctrico', isMatch: name => normalize(name).startsWith('aspirador de secreciones') },
        { name: 'tiras reactivas toma de Glucometría en sangre', isMatch: name => normalize(name).startsWith('tiras reactivas') },
        { name: 'Glucometro con baterias', isMatch: name => normalize(name).startsWith('glucometro') },
        { name: 'Termohidrometro de Pared', isMatch: name => normalize(name).startsWith('termohidrometro') },
      ]
  },
  {
      name: 'KIT DE DERRAMES PARA FLUIDOS CORPORALES',
      items: [
        { name: 'Guantes de caucho', isMatch: createMatcher(['guantes de caucho', 'derrames']) },
        { name: 'Gel solidificante de fluidos', isMatch: name => normalize(name).startsWith('gel solidificante') },
        { name: 'Escobilla', isMatch: name => normalize(name).startsWith('escobilla') },
        { name: 'Recogedor', isMatch: name => normalize(name).startsWith('recogedor') },
        { name: 'Toallas de papel', isMatch: createMatcher(['toallas de papel', 'derrames']) },
        { name: 'Bolsas Rojas (Patógenos)', isMatch: createMatcher(['bolsas rojas', 'derrames']) },
        { name: 'Precillas de Seguridad para sellar bolsas', isMatch: name => normalize(name).startsWith('precillas de seguridad') },
        { name: 'monogafas para protección', isMatch: createMatcher(['monogafas para proteccion', 'derrames']) },
        { name: 'Jeringa de 50 ml', isMatch: createMatcher(['jeringa de 50 ml', 'derrames']) },
        { name: 'Tapabocas', isMatch: createMatcher(['tapabocas', 'derrames']) },
      ]
  },
  {
      name: 'KIT DE ATAQUE POR AGENTES QUIMICOS',
      items: [
        { name: 'Lactatos de Ringer x 500 ml', isMatch: name => normalize(name).startsWith('lactatos de ringer') },
        { name: 'Botellon de agua potable x 5 Litros', isMatch: name => normalize(name).startsWith('botellon de agua') },
        { name: 'Frasco de Tirillas de reacción de PH', isMatch: name => normalize(name).startsWith('frasco de tirillas') },
        { name: 'Guantes de Nitrilo para manejo de quimicos (Par)', isMatch: name => normalize(name).startsWith('guantes de nitrilo') },
        { name: 'Clorhexidina por 120 ml', isMatch: name => normalize(name).startsWith('clorhexidina') },
        { name: 'Gorros quirurgicos', isMatch: createMatcher(['gorros quirurgicos', 'agentes quimicos']) },
        { name: 'Batas', isMatch: createMatcher(['batas', 'agentes quimicos']) },
        { name: 'Papel Craft pliego', isMatch: name => normalize(name).startsWith('papel craft') },
        { name: 'Toallas de papel', isMatch: createMatcher(['toallas de papel', 'agentes quimicos']) },
        { name: 'Rotulos de Marcación', isMatch: name => normalize(name).startsWith('rotulos de marcacion') },
        { name: 'Sobre de papel oficio', isMatch: name => normalize(name).startsWith('sobre de papel oficio') },
        { name: 'Sobre de papel carta', isMatch: name => normalize(name).startsWith('sobre de papel carta') },
        { name: 'Bolsa ziploc varios tamaños', isMatch: name => normalize(name).startsWith('bolsa ziploc') },
        { name: 'Caiman para recoger cabello', isMatch: name => normalize(name).startsWith('caiman para recoger cabello') },
        { name: 'Tijera de papel', isMatch: name => normalize(name).startsWith('tijera de papel') },
        { name: 'Monogafas de protección', isMatch: createMatcher(['monogafas de proteccion', 'agentes quimicos']) },
        { name: 'Marcador negro permanente', isMatch: name => normalize(name).startsWith('marcador negro') },
        { name: 'Bolsas Negra', isMatch: createMatcher(['bolsas negra', 'agentes quimicos']) },
      ]
  },
  {
      name: 'KIT ATENCIÓN DE PARTOS',
      items: [
        { name: 'Pinza de Maguil (estéril)', isMatch: name => normalize(name).startsWith('pinza de maguil') },
        { name: 'Pinza Rochester (estéril)', isMatch: name => normalize(name).startsWith('pinza rochester') },
        { name: 'Clip Umbilical', isMatch: name => normalize(name).startsWith('clip umbilical') },
        { name: 'Batas desechables', isMatch: createMatcher(['batas desechables', 'partos']) },
        { name: 'Tijeras de material (estéril)', isMatch: createMatcher(['tijeras de material', 'partos']) },
        { name: 'Pañal para bebe etapa 0', isMatch: name => normalize(name).startsWith('panal para bebe') },
        { name: 'Pañal Adulto', isMatch: name => normalize(name).startsWith('panal adulto') },
        { name: 'Par de Guantes Quirurgicos', isMatch: name => normalize(name).startsWith('par de guantes quirurgicos') },
        { name: 'Gasas Esteril Pre-cortada', isMatch: createMatcher(['gasas esteril', 'partos']) },
        { name: 'Perilla de Succión', isMatch: name => normalize(name).startsWith('perilla de succion') },
      ]
  }
];

// Placeholder for TAM list - will need to be filled out
export const tamDailyControlList: MasterControlCategory[] = [
    // This should be populated with the list for TAM vehicles
];
