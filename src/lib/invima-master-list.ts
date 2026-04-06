'use client';

export interface InvimaMasterItem {
    name: string;
    category: 'Dispositivos Médicos' | 'Medicamentos' | 'Varios' | 'Reactivos';
    fields: ('common' | 'dispositivo' | 'medicamento' | 'reactivo' | 'vario')[];
}

export interface InvimaSubcategory {
    name: string;
    items: InvimaMasterItem[];
}

export interface InvimaTab {
    id: 'dispositivos' | 'medicamentos' | 'varios' | 'reactivos';
    label: string;
    subcategories: InvimaSubcategory[];
}

const dispositivosMedicosItems: InvimaSubcategory[] = [
    { name: "RESPIRATORIO ADULTO", items: [
        { name: "BVM Adulto", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Canula Nasal Adulto", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Máscara de Oxígeno Adulto", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Máscara con Reservorio Adulto", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Equipo Micro-Nebulización Adulto", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Equipo Ventury Adulto", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Máscara Laríngea adulto (varios tamaños)", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
    ]},
    { name: "RESPIRATORIO PEDIATRICO", items: [
        { name: "BVM Pediátrico", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Cánula Nasal Pediátrica", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Máscara de Oxígeno Pediátrica", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Máscara con Reservorio Pediátrica", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Equipo Micro-Nebulización Pediátrico", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Equipo Ventury Pediátrico", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Máscara Laríngea pediatrica(varios tamaños)", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Cánulas de Guedel # 0", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Cánulas de Guedel # 1", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Cánulas de Guedel # 2", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Cánulas de Guedel # 3", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Cánulas de Guedel # 4", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Cánulas de Guedel # 5", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Extencion de  oxigeno", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
    ]},
    { name: "OXIGENO", items: [
        { name: "Manómetro Central", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Manómetro Portátil", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Flujómetro", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Humidificador Simple", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Humidificador Véntury", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
    ]},
    { name: "CIRCULATORIO", items: [
        { name: "Jelco / Cateter Venoso # 14", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Jelco / Cateter Venoso # 16", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Jelco / Cateter Venoso # 18", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Jelco / Cateter Venoso # 20", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Jelco / Cateter Venoso # 22", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Equipo Pericraneal Diferentes Tamaños", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Equipo Venoclisis Macrogoteo", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Equipo Venoclisis Microgoteo", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Torniquete De Hemorragias Grado Militar", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Torniquete simple", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Jeringa Desechable 1 ML", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Jeringa Desechable 3 ML", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Jeringa Desechable 5 ML", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Jeringa Desechable 10 ML", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Jeringa Desechable 20 ML", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Jeringa Desechable 50 ML", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
    ]},
    { name: "KIT COVID", items: [
        { name: "Kit Bioseguridad y/o Bioprotección (camisa, pantalon, gorro, polainas)", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Monogafas", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Guantes Estériles", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Tapabocas N 95", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
    ]},
    { name: "OTROS DISPOSITIVOS", items: [
        { name: "Manguera de  succion", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Sonda de Succión", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Algodón (Torundas)", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Gasas Estériles Pre-cortadas", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Micropore (Rollo)", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Esparadrapo (Rollo)", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Manta Termica", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Tijeras de trauma", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Isodine Espuma (Jabon Yodado Desinfectante)", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Isodine Solución (Solución Yodada Desinfectante)", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Gel Antibacterial", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Jabón Clorexidina Antibacterial 4%", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Tapabocas de Manejo", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Tapabocas Específico N95", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Camilla", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Tabla Espinal Larga Con Araña", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Tabla Espinal Corta Con Araña", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Guardian Cortopunzantes", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Atril", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Silla de Ruedas Con 2 Cinturores", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Pato", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Piscingo", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Riñonera", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
    ]},
    { name: "TRAUMA", items: [
        { name: "Collar Cervical Adulto", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Collar Cervical Pediátrico", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Collar de Estricación Graduable Adulto", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Collar de Estricación Graduable Pediátrico", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Inmovilizadores Cefálicos", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Inmovilizadores Extremidades Cartoplast Adulto", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Inmovilizadores Extremidades Cartoplast Pediatrico", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Venda Elástica (Varios Tamaños)", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Venda de Gasa (Varios Tamaños)", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Venda de Algodón (Algodón Laminado)", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Venda Triangular", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Compresa Esteril y/o Tela", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Aposito de Gasa", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
    ]},
    { name: "ASEO", items: [
        { name: "Detergente y desinfectante (Benziral)", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Eucida Advance", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
    ]},
    { name: "EQUIPOS BIOMEDICOS", items: [
        { name: "Monitor de Signos Vitales(Brazalete Adulto Monitor, Brazalete Pediatrico Monitor, Oximetro de Pulso Monitor Adulto, Oximetro de Pulso Monitor Pedriatrico)", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Oximetro de Pulso Portable", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Tensiómetro Adulto", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Tensiómetro Pediátrico", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Fonendoscopio Adulto", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Fonendoscopio Pediátrico", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Termómetro Clínico", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Linterna reflejo pupilar", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Aspirador de Secreciones Eléctrico", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Glucometro", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
    ]},
    { name: "KIT DE DERRAMES PARA FLUIDOS CORPORALES", items: [
        { name: "Gel solidificante de fluidos", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Jeringa de 50 ml", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Tapabocas", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
    ]},
    { name: "KIT DE ATAQUE POR AGENTES QUIMICOS", items: [
        { name: "Clorhexidina por 120 ml", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Gorros quirurjicos", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Batas", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
    ]},
    { name: "KIT ATENCIÓN DE PARTOS", items: [
        { name: "Pinza de Maguil (estéril)", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Pinza Rochester (estéril)", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Clip Umbilical", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Batas desechables", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Tijeras de material  (estéril)", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Par de Guantes Quirurgicos", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Gasas para Parto", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
        { name: "Perilla de Succión", category: "Dispositivos Médicos", fields: ['common', 'dispositivo'] },
    ]},
];

const medicamentosItems: InvimaSubcategory[] = [
    { name: "MEDICAMENTOS", items: [
        { name: "Solucion Salina Natural 0,9% x 500 ML", category: "Medicamentos", fields: ['common', 'medicamento'] },
        { name: "Lactato de Ringer (Solución Hartmann)", category: "Medicamentos", fields: ['common', 'medicamento'] },
        { name: "Dextrosa en Agua Destilada DAD 5%x500 ML", category: "Medicamentos", fields: ['common', 'medicamento'] },
        { name: "Dextrosa en Agua Destilada DAD10%x500ML", category: "Medicamentos", fields: ['common', 'medicamento'] },
        { name: "Oxígeno Medicinal", category: "Medicamentos", fields: ['common', 'medicamento'] },
    ]},
    { name: "KIT DE ATAQUE POR AGENTES QUIMICOS", items: [
        { name: "Lactato de Ringer (Kit Químico)", category: "Medicamentos", fields: ['common', 'medicamento'] },
    ]},
    { name: "OTROS DISPOSITIVOS", items: [
        { name: "Frasco de Alcohol Antiseptico", category: "Medicamentos", fields: ['common', 'medicamento'] }
    ]},
];

const variosItems: InvimaSubcategory[] = [
    { name: "OXIGENO", items: [
        { name: "Bala Central De 3M", category: "Varios", fields: ['common', 'vario'] },
        { name: "Bala Portátil De 1M", category: "Varios", fields: ['common', 'vario'] },
        { name: "Rácor", category: "Varios", fields: ['common', 'vario'] },
    ]},
    { name: "OTROS DISPOSITIVOS", items: [
        { name: "Papel Higiénico (Rollo)", category: "Varios", fields: ['common', 'vario'] },
        { name: "Toallas Sanitarias Paquete x 10 Toallas", category: "Varios", fields: ['common', 'vario'] },
        { name: "Cobija para Paciente", category: "Varios", fields: ['common', 'vario'] },
        { name: "Sábanas Desechables para Camilla", category: "Varios", fields: ['common', 'vario'] },
        { name: "Caneca Roja (Patógenos)", category: "Varios", fields: ['common', 'vario'] },
        { name: "Caneca Negra (Ordinarios)", category: "Varios", fields: ['common', 'vario'] },
    ]},
    { name: "ASEO", items: [
        { name: "Escoba", category: "Varios", fields: ['common', 'vario'] },
        { name: "Trapero", category: "Varios", fields: ['common', 'vario'] },
        { name: "Balde", category: "Varios", fields: ['common', 'vario'] },
        { name: "Bolsas Rojas (Patógenos)", category: "Varios", fields: ['common', 'vario'] },
        { name: "Bolsas Negras (Ordinarios)", category: "Varios", fields: ['common', 'vario'] },
        { name: "Delantal Plástico", category: "Varios", fields: ['common', 'vario'] },
        { name: "Guantes de Caucho", category: "Varios", fields: ['common', 'vario'] },
        { name: "Baterias de Respaldo Linterna Pupilar", category: "Varios", fields: ['common', 'vario'] },
        { name: "Termohidrometro de Pared", category: "Varios", fields: ['common', 'vario'] },
    ]},
    { name: "KIT DE DERRAMES PARA FLUIDOS CORPORALES", items: [
        { name: "Guantes de caucho", category: "Varios", fields: ['common', 'vario'] },
        { name: "Escobilla", category: "Varios", fields: ['common', 'vario'] },
        { name: "Recogedor", category: "Varios", fields: ['common', 'vario'] },
        { name: "Toallas de papel", category: "Varios", fields: ['common', 'vario'] },
        { name: "Bolsas Rojas (Patógenos)", category: "Varios", fields: ['common', 'vario'] },
        { name: "Precillas de Seguridad para sellar bolsas", category: "Varios", fields: ['common', 'vario'] },
        { name: "monogafas para protección", category: "Varios", fields: ['common', 'vario'] },
    ]},
    { name: "KIT DE ATAQUE POR AGENTES QUIMICOS", items: [
        { name: "Botellon de agua potable x 5 Litros", category: "Varios", fields: ['common', 'vario'] },
        { name: "Frasco de Tirillas de reacción de PH", category: "Varios", fields: ['common', 'vario'] },
        { name: "Guantes de Nitrilo para manejo de quimicos (Par)", category: "Varios", fields: ['common', 'vario'] },
        { name: "Papel Craft  pliego", category: "Varios", fields: ['common', 'vario'] },
        { name: "Toallas de papel", category: "Varios", fields: ['common', 'vario'] },
        { name: "Rotulos de Marcación", category: "Varios", fields: ['common', 'vario'] },
        { name: "Sobre de papel oficio", category: "Varios", fields: ['common', 'vario'] },
        { name: "Sobre de papel carta", category: "Varios", fields: ['common', 'vario'] },
        { name: "Bolsa ziploc varios tamaños", category: "Varios", fields: ['common', 'vario'] },
        { name: "Caiman para recoger cabello", category: "Varios", fields: ['common', 'vario'] },
        { name: "Tijera de papel", category: "Varios", fields: ['common', 'vario'] },
        { name: "Monogafas de protección", category: "Varios", fields: ['common', 'vario'] },
        { name: "Marcador negro permanente", category: "Varios", fields: ['common', 'vario'] },
        { name: "Bolsas Negra", category: "Varios", fields: ['common', 'vario'] },
    ]},
    { name: "KIT ATENCIÓN DE PARTOS", items: [
        { name: "Pañal para bebe etapa 0", category: "Varios", fields: ['common', 'vario'] },
        { name: "Pañal Adulto", category: "Varios", fields: ['common', 'vario'] },
    ]},
];

const reactivosItems: InvimaSubcategory[] = [
    { name: "REACTIVOS", items: [
        { name: "Tiras reactivas para toma de glucometría en sangre", category: "Reactivos", fields: ['common', 'reactivo'] },
    ]},
];


export const tabInvimaList: InvimaTab[] = [
    { id: 'dispositivos', label: 'Dispositivos Médicos', subcategories: dispositivosMedicosItems },
    { id: 'medicamentos', label: 'Medicamentos', subcategories: medicamentosItems },
    { id: 'varios', label: 'Varios', subcategories: variosItems },
    { id: 'reactivos', label: 'Reactivos', subcategories: reactivosItems },
];

// Placeholder for TAM, can be expanded similarly
export const tamInvimaList: InvimaTab[] = [
    // ... define TAM structure here
];
