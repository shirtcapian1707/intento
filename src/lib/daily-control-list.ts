// src/lib/daily-control-list.ts

export type MasterControlItem = {
  name: string;
  isMatch: (supplyItemName: string) => boolean;
};

export type MasterControlCategory = {
  name: string;
  items: MasterControlItem[];
};

const normalize = (str: string) => str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9#\s]/g, '').replace(/(\d+)([a-zA-Z%]+)/g, '$1 $2').replace(/([a-zA-Z]+)(\d+)/g, '$1 $2').replace(/\s+/g, ' ').trim();

const createMatcher = (keywords: string[]) => {
  const normalizedKeywords = keywords.map(normalize);
  return (supplyItemName: string) => {
    const normalizedSupplyName = normalize(supplyItemName);
    return normalizedKeywords.every(keyword => normalizedSupplyName.includes(keyword));
  };
};

export const tabDailyControlList: MasterControlCategory[] = [
  {
    name: 'RESPIRATORIO',
    items: [
      { name: 'BVM Adulto', isMatch: createMatcher(['bvm', 'adulto']) },
      { name: 'Canula Nasal Adulto', isMatch: createMatcher(['canula', 'nasal', 'adulto']) },
      { name: 'Máscara de Oxígeno Adulto', isMatch: createMatcher(['mascara', 'oxigeno', 'adulto']) },
      { name: 'Máscara con Reservorio Adulto', isMatch: createMatcher(['mascara', 'reservorio', 'adulto']) },
      { name: 'Equipo Micro-Nebulización Adulto', isMatch: createMatcher(['micro', 'nebulizacion', 'adulto']) },
      { name: 'Equipo Ventury Adulto', isMatch: createMatcher(['ventury', 'adulto']) },
      { name: 'Máscara Laríngea Adulto (varios tamaños)', isMatch: createMatcher(['mascara', 'laringea', 'adulto']) },
      { name: 'BVM Pediátrico', isMatch: createMatcher(['bvm', 'pediatrico']) },
      { name: 'Cánula Nasal Pediátrica', isMatch: createMatcher(['canula', 'nasal', 'pediatrica']) },
      { name: 'Máscara de Oxígeno Pediátrica', isMatch: createMatcher(['mascara', 'oxigeno', 'pediatrica']) },
      { name: 'Máscara con Reservorio Pediátrica', isMatch: createMatcher(['mascara', 'reservorio', 'pediatrica']) },
      { name: 'Equipo Micro-Nebulización Pediátrico', isMatch: createMatcher(['micro', 'nebulizacion', 'pediatrico']) },
      { name: 'Equipo Ventury Pediátrico', isMatch: createMatcher(['ventury', 'pediatrico']) },
      { name: 'Máscara Laríngea Pediátrica (varios tamaños)', isMatch: createMatcher(['mascara', 'laringea', 'pediatrica']) },
      { name: 'Cánulas de Guedel / Mayo (Diferentes Tamaños)', isMatch: createMatcher(['canula', 'guedel']) },
      { name: 'Extencion de oxigeno', isMatch: createMatcher(['extencion', 'oxigeno']) },
    ],
  },
  {
    name: 'OXIGENO',
    items: [
      { name: 'Bala Central De 3M', isMatch: createMatcher(['bala', 'central']) },
      { name: 'Bala Portátil De 1M', isMatch: createMatcher(['bala', 'portatil']) },
      { name: 'Manómetro Central', isMatch: createMatcher(['manometro', 'central']) },
      { name: 'Manómetro Portátil', isMatch: createMatcher(['manometro', 'portatil']) },
      { name: 'Flujómetro', isMatch: createMatcher(['flujometro']) },
      { name: 'Humidificador Simple', isMatch: createMatcher(['humidificador', 'simple']) },
      { name: 'Humidificador Véntury', isMatch: createMatcher(['humidificador', 'ventury']) },
      { name: 'Rácor', isMatch: createMatcher(['racor']) },
    ],
  },
  {
    name: 'CIRCULATORIO',
    items: [
        { name: 'Jelco / Cateter Venoso # 14', isMatch: createMatcher(['jelco', '14']) },
        { name: 'Jelco / Cateter Venoso # 16', isMatch: createMatcher(['jelco', '16']) },
        { name: 'Jelco / Cateter Venoso # 18', isMatch: createMatcher(['jelco', '18']) },
        { name: 'Jelco / Cateter Venoso # 20', isMatch: createMatcher(['jelco', '20']) },
        { name: 'Jelco / Cateter Venoso # 22', isMatch: createMatcher(['jelco', '22']) },
        { name: 'Equipo Pericraneal Diferentes Tamaños', isMatch: createMatcher(['equipo', 'pericraneal']) },
        { name: 'Equipo Venoclisis Macrogoteo', isMatch: createMatcher(['venoclisis', 'macrogoteo']) },
        { name: 'Equipo Venoclisis Microgoteo', isMatch: createMatcher(['venoclisis', 'microgoteo']) },
        { name: 'Torniquete De Hemorragias Grado Militar', isMatch: createMatcher(['torniquete', 'hemorragias']) },
        { name: 'Torniquete simple', isMatch: createMatcher(['torniquete', 'simple']) },
        { name: 'Jeringa Desechable 1 ML', isMatch: createMatcher(['jeringa', '1', 'ml']) },
        { name: 'Jeringa Desechable 3 ML', isMatch: createMatcher(['jeringa', '3', 'ml']) },
        { name: 'Jeringa Desechable 5 ML', isMatch: createMatcher(['jeringa', '5', 'ml']) },
        { name: 'Jeringa Desechable 10 ML', isMatch: createMatcher(['jeringa', '10', 'ml']) },
        { name: 'Jeringa Desechable 20 ML', isMatch: createMatcher(['jeringa', '20', 'ml']) },
        { name: 'Jeringa Desechable 50 ML', isMatch: createMatcher(['jeringa', '50', 'ml']) },
    ],
  },
  {
    name: 'MEDICAMENTOS',
    items: [
        { name: 'Solucion Salina Natural 0,9% x 500 ML', isMatch: createMatcher(['solucion', 'salina']) },
        { name: 'Lactato de Ringer-Soluc.Harttmann x 500ML', isMatch: createMatcher(['lactato', 'ringer', 'hartmann']) },
        { name: 'Dextrosa en Agua Destilada DAD 5%x500 ML', isMatch: createMatcher(['dextrosa', '5', '%']) },
        { name: 'Dextrosa en Agua Destilada DAD10%x500ML', isMatch: createMatcher(['dextrosa', '10', '%']) },
    ]
  },
  {
    name: 'KIT COVID',
    items: [
        { name: 'Kit Bioseguridad y/o Bioprotección (camisa, pantalon, gorro, polainas)', isMatch: createMatcher(['kit', 'bioseguridad']) },
        { name: 'Monogafas', isMatch: createMatcher(['monogafas', 'proteccion']) },
        { name: 'Guantes Estériles', isMatch: createMatcher(['guantes', 'esteriles']) },
        { name: 'Tapabocas N 95', isMatch: createMatcher(['tapabocas', 'n95']) },
    ]
  },
  {
      name: 'OTROS DISPOSITIVOS',
      items: [
        { name: 'Manguera de succion', isMatch: createMatcher(['manguera', 'succion']) },
        { name: 'Sonda de Succión varios tamaños', isMatch: createMatcher(['sonda', 'succion']) },
        { name: 'Algodón (Torundas)', isMatch: createMatcher(['algodon']) },
        { name: 'Gasas Estériles Pre-cortadas', isMatch: createMatcher(['gasas', 'esteriles']) },
        { name: 'Micropore (Rollo)', isMatch: createMatcher(['micropore']) },
        { name: 'Esparadrapo (Rollo)', isMatch: createMatcher(['esparadrapo']) },
        { name: 'Manta Termica', isMatch: createMatcher(['manta', 'termica']) },
        { name: 'Tijeras de trauma', isMatch: createMatcher(['tijeras', 'trauma']) },
        { name: 'Frasco de Alcohol Antiseptico', isMatch: createMatcher(['alcohol', 'antiseptico']) },
        { name: 'Isodine Espuma (Jabon Yodado Desinfectante)', isMatch: createMatcher(['isodine', 'espuma']) },
        { name: 'Isodine Solución (Solución Yodada Desinfectante)', isMatch: createMatcher(['isodine', 'solucion']) },
        { name: 'Gel Antibacterial', isMatch: createMatcher(['gel', 'antibacterial']) },
        { name: 'Jabón Clorexidina Antibacterial 4%', isMatch: createMatcher(['jabon', 'clorexidina']) },
        { name: 'Papel Higiénico (Rollo)', isMatch: createMatcher(['papel', 'higienico']) },
        { name: 'Toallas Sanitarias Paquete x 10 Toallas', isMatch: createMatcher(['toallas', 'sanitarias']) },
        { name: 'Tapabocas de Manejo', isMatch: createMatcher(['tapabocas', 'manejo']) },
        { name: 'Cobija para Paciente', isMatch: createMatcher(['cobija', 'paciente']) },
        { name: 'Sábanas Desechables para Camilla', isMatch: createMatcher(['sabanas', 'desechables']) },
        { name: 'Camilla', isMatch: createMatcher(['camilla']) },
        { name: 'Tabla Espinal Larga Con Araña', isMatch: createMatcher(['tabla', 'espinal', 'larga']) },
        { name: 'Tabla Espinal Corta Con Araña', isMatch: createMatcher(['tabla', 'espinal', 'corta']) },
        { name: 'Guardian Cortopunzantes', isMatch: createMatcher(['guardian', 'cortopunzantes']) },
        { name: 'Caneca Roja (Patógenos)', isMatch: createMatcher(['caneca', 'roja']) },
        { name: 'Caneca Negra (Ordinarios)', isMatch: createMatcher(['caneca', 'negra']) },
        { name: 'Atril', isMatch: createMatcher(['atril']) },
        { name: 'Silla de Ruedas Con 2 Cinturores', isMatch: createMatcher(['silla', 'ruedas']) },
        { name: 'Pato', isMatch: createMatcher(['pato']) },
        { name: 'Piscingo', isMatch: createMatcher(['piscingo']) },
        { name: 'Riñonera', isMatch: createMatcher(['rinonera']) },
      ]
  },
  {
      name: 'TRAUMA',
      items: [
        { name: 'Collar Cervical Adulto', isMatch: createMatcher(['collar', 'cervical', 'adulto']) },
        { name: 'Collar Cervical Pediátrico', isMatch: createMatcher(['collar', 'cervical', 'pediatrico']) },
        { name: 'Collar de Estricación Graduable Adulto', isMatch: createMatcher(['collar', 'estricacion', 'adulto']) },
        { name: 'Collar de Estricación Graduable Pediátrico', isMatch: createMatcher(['collar', 'estricacion', 'pediatrico']) },
        { name: 'Inmovilizadores Cefálicos', isMatch: createMatcher(['inmovilizadores', 'cefalicos']) },
        { name: 'Inmovilizadores Extremidades Cartoplast Adulto', isMatch: createMatcher(['inmovilizadores', 'extremidades', 'adulto']) },
        { name: 'Inmovilizadores Extremidades Cartoplast Pediatrico', isMatch: createMatcher(['inmovilizadores', 'extremidades', 'pediatrico']) },
        { name: 'Venda Elástica (Varios Tamaños)', isMatch: createMatcher(['venda', 'elastica']) },
        { name: 'Venda de Gasa (Varios Tamaños)', isMatch: createMatcher(['venda', 'gasa']) },
        { name: 'Venda de Algodón (Algodón Laminado)', isMatch: createMatcher(['venda', 'algodon']) },
        { name: 'Venda Triangular', isMatch: createMatcher(['venda', 'triangular']) },
        { name: 'Compresa Esteril y/o Tela', isMatch: createMatcher(['compresa', 'esteril']) },
        { name: 'Aposito de Gasa y Vendaje de tela', isMatch: createMatcher(['aposito', 'gasa']) },
      ]
  },
  {
      name: 'ASEO',
      items: [
        { name: 'Detergente y desinfectante (Benziral)', isMatch: createMatcher(['detergente', 'desinfectante']) },
        { name: 'Eucida Advance', isMatch: createMatcher(['eucida', 'advance']) },
        { name: 'Escoba', isMatch: createMatcher(['escoba']) },
        { name: 'Trapero', isMatch: createMatcher(['trapero']) },
        { name: 'Balde', isMatch: createMatcher(['balde']) },
        { name: 'Bolsas Rojas (Patógenos)', isMatch: createMatcher(['bolsas', 'rojas', 'patogenos']) },
        { name: 'Bolsas Negras (Ordinarios)', isMatch: createMatcher(['bolsas', 'negras']) },
        { name: 'Delantal Plástico', isMatch: createMatcher(['delantal', 'plastico']) },
        { name: 'Guantes de Caucho', isMatch: createMatcher(['guantes', 'caucho']) },
      ]
  },
  {
      name: 'EQUIPOS BIOMEDICOS',
      items: [
        { name: 'Monitor de Signos Vitales', isMatch: createMatcher(['monitor', 'signos', 'vitales']) },
        { name: 'Brazalete Adulto Monitor', isMatch: createMatcher(['brazalete', 'adulto', 'monitor']) },
        { name: 'Brazalete Pediatrico Monitor', isMatch: createMatcher(['brazalete', 'pediatrico', 'monitor']) },
        { name: 'Oximetro de Pulso Monitor Adulto', isMatch: createMatcher(['oximetro', 'monitor', 'adulto']) },
        { name: 'Oximetro de Pulso Monitor Pedriatrico', isMatch: createMatcher(['oximetro', 'monitor', 'pediatrico']) },
        { name: 'Oximetro de Pulso Portable', isMatch: createMatcher(['oximetro', 'portable']) },
        { name: 'Tensiómetro Adulto', isMatch: createMatcher(['tensiometro', 'adulto']) },
        { name: 'Tensiómetro Pediátrico', isMatch: createMatcher(['tensiometro', 'pediatrico']) },
        { name: 'Fonendoscopio Adulto', isMatch: createMatcher(['fonendoscopio', 'adulto']) },
        { name: 'Fonendoscopio Pediátrico', isMatch: createMatcher(['fonendoscopio', 'pediatrico']) },
        { name: 'Termómetro Clínico', isMatch: createMatcher(['termometro', 'clinico']) },
        { name: 'Linterna reflejo pupilar', isMatch: createMatcher(['linterna', 'pupilar']) },
        { name: 'Baterias de Respaldo Linterna', isMatch: createMatcher(['baterias', 'respaldo', 'linterna']) },
        { name: 'Aspirador de Secreciones Eléctrico', isMatch: createMatcher(['aspirador', 'secreciones']) },
        { name: 'tiras reactivas toma de Glucometría en sangre', isMatch: createMatcher(['tiras', 'reactivas', 'glucometria']) },
        { name: 'Glucometro con baterias', isMatch: createMatcher(['glucometro']) },
        { name: 'Termohidrometro de Pared', isMatch: createMatcher(['termohidrometro']) },
      ]
  },
  {
    name: 'KIT DE DERRAMES PARA FLUIDOS CORPORALES',
    items: [
        { name: 'Gel solidificante de fluidos', isMatch: createMatcher(['gel', 'solidificante']) },
        { name: 'Escobilla', isMatch: createMatcher(['escobilla']) },
        { name: 'Recogedor', isMatch: createMatcher(['recogedor']) },
        { name: 'Toallas de papel', isMatch: createMatcher(['toallas', 'papel']) },
        { name: 'Bolsas Rojas (Kit Derrames)', isMatch: createMatcher(['bolsas', 'rojas', 'kit', 'derrames']) },
        { name: 'Precillas de Seguridad para sellar bolsas', isMatch: createMatcher(['precillas']) },
        { name: 'Jeringa de 50 ml', isMatch: createMatcher(['jeringa', '50', 'ml']) },
    ]
  },
  {
      name: 'KIT DE ATAQUE POR AGENTES QUIMICOS',
      items: [
          { name: 'Lactatos de Ringer x 500 ml', isMatch: createMatcher(['lactato', 'ringer', 'kit', 'quimico']) },
          { name: 'Botellon de agua potable x 5 Litros', isMatch: createMatcher(['botellon', 'agua']) },
          { name: 'Frasco de Tirillas de reacción de PH', isMatch: createMatcher(['tirillas', 'reaccion', 'ph']) },
          { name: 'Guantes de Nitrilo para manejo de quimicos (Par)', isMatch: createMatcher(['guantes', 'nitrilo']) },
          { name: 'Clorhexidina por 120 ml', isMatch: createMatcher(['clorhexidina']) },
          { name: 'Gorros quirurjicos', isMatch: createMatcher(['gorros', 'quirurgicos']) },
          { name: 'Batas', isMatch: createMatcher(['batas', 'desechables']) },
          { name: 'Papel Craft pliego', isMatch: createMatcher(['papel', 'craft']) },
          { name: 'Rotulos de Marcación', isMatch: createMatcher(['rotulos', 'marcacion']) },
          { name: 'Sobre de papel oficio', isMatch: createMatcher(['sobre', 'oficio']) },
          { name: 'Sobre de papel carta', isMatch: createMatcher(['sobre', 'carta']) },
          { name: 'Bolsa ziploc varios tamaños', isMatch: createMatcher(['bolsa', 'ziploc']) },
          { name: 'Caiman para recoger cabello', isMatch: createMatcher(['caiman', 'cabello']) },
          { name: 'Tijera de papel', isMatch: createMatcher(['tijera', 'papel']) },
          { name: 'Monogafas de protección', isMatch: createMatcher(['monogafas', 'proteccion']) },
          { name: 'Marcador negro permanente', isMatch: createMatcher(['marcador', 'permanente']) },
          { name: 'Bolsas Negra', isMatch: createMatcher(['bolsas', 'negras']) },
      ]
  },
  {
      name: 'KIT ATENCIÓN DE PARTOS',
      items: [
          { name: 'Pinza de Maguil (estéril)', isMatch: createMatcher(['pinza', 'maguil']) },
          { name: 'Pinza Rochester (estéril)', isMatch: createMatcher(['pinza', 'rochester']) },
          { name: 'Clip Umbilical', isMatch: createMatcher(['clip', 'umbilical']) },
          { name: 'Batas desechables', isMatch: createMatcher(['batas', 'desechables', 'parto']) },
          { name: 'Tijeras de material (estéril)', isMatch: createMatcher(['tijeras', 'material']) },
          { name: 'Pañal para bebe etapa 0', isMatch: createMatcher(['pañal', 'bebe']) },
          { name: 'Pañal Adulto', isMatch: createMatcher(['pañal', 'adulto']) },
          { name: 'Par de Guantes Quirurgicos', isMatch: createMatcher(['guantes', 'quirurgicos']) },
          { name: 'Gasas para Parto', isMatch: createMatcher(['gasas', 'parto']) },
          { name: 'Perilla de Succión', isMatch: createMatcher(['perilla', 'succion']) },
      ]
  }
];

// Placeholder for TAM list
export const tamDailyControlList: MasterControlCategory[] = [
    // This should be populated with the list for TAM vehicles
];
