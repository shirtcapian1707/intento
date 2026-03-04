export type ChecklistItem = {
  id: string;
  label: string;
};

export type Equipment = {
  id: string;
  name: string;
  details: string[];
  checks: ChecklistItem[];
};

const commonEquipment: Equipment[] = [
  {
    id: "tensio-adulto",
    name: "TENSIOMETRO Y FONFENDO ADULTO",
    details: ["REGISTRO INVIMA", "MARCA", "MODELO", "SERIE", "N° INVENTARIO"],
    checks: [
      { id: "tensio-adulto-func", label: "PRUEBA DE FUNCIONAMIENTO" },
      { id: "tensio-adulto-insp", label: "INSPECCION DE BRAZALETE, OJIVAS, MANOMETRO, PERILLA Y CAMPANA" },
    ],
  },
  {
    id: "oximetro",
    name: "OXIMETRO DE PULSO",
    details: ["REGISTRO INVIMA", "MARCA", "MODELO", "SERIE", "N° INVENTARIO"],
    checks: [
      { id: "oximetro-bat", label: "BATERIAS INSTALADAS Y ENCENDIDO DEL EQUIPO" },
      { id: "oximetro-rep", label: "BATERIAS DE REPUESTO" },
      { id: "oximetro-func", label: "PRUEBA DE FUNCIONAMIENTO" },
    ],
  },
  {
    id: "tensio-pedia",
    name: "TENSIOMETRO Y FONFENDO PEDIATRICO",
    details: ["REGISTRO INVIMA", "MARCA", "MODELO", "SERIE", "N° INVENTARIO"],
    checks: [
      { id: "tensio-pedia-func", label: "PRUEBA DE FUNCIONAMIENTO" },
      { id: "tensio-pedia-insp", label: "INSPECCION DE BRAZALETE, OJIVAS, MANOMETRO, PERILLA Y CAMPANA" },
    ],
  },
  {
    id: "termometro",
    name: "TERMOMETRO DIGITAL",
    details: ["REGISTRO INVIMA", "MARCA", "MODELO", "SERIE", "N° INVENTARIO"],
    checks: [
      { id: "termometro-bat", label: "Baterías instaladas y prueba de encendido" },
      { id: "termometro-rep", label: "Baterías de repuesto" },
      { id: "termometro-est", label: "Estuche" },
    ],
  },
  {
    id: "linterna",
    name: "LINTERNA PUPILAR",
    details: ["REGISTRO INVIMA", "MARCA", "MODELO", "SERIE", "N° INVENTARIO"],
    checks: [
        { id: "linterna-bat", label: "Baterías instaladas y prueba de encendido" },
        { id: "linterna-rep", label: "Baterías de repuesto" },
        { id: "linterna-est", label: "Estuche" },
    ],
  },
  {
    id: "glucometro",
    name: "GLUCOMETRO",
    details: ["REGISTRO INVIMA", "MARCA", "MODELO", "SERIE", "N° INVENTARIO"],
    checks: [
        { id: "gluco-bat", label: "Baterías instaladas y prueba de encendido" },
        { id: "gluco-rep", label: "Baterías de repuesto" },
        { id: "gluco-lanc", label: "Lancetas y tiras de glucometria y prueba con reactivo" },
    ],
  },
  {
    id: "monitor",
    name: "MONITOR MULTIPARAMETROS (5 PARAMETROS)",
    details: ["REGISTRO INVIMA", "MARCA", "MODELO", "SERIE", "N° INVENTARIO"],
    checks: [
        { id: "monitor-cable", label: "Cable AC Y BATERIA" },
        { id: "monitor-bat", label: "ENCENDIDO CON BATERIA" },
        { id: "monitor-acc", label: "ACCESORIOS EN BUEN ESTADO" },
        { id: "monitor-func", label: "Funcionamiento de equipo con los accesorios" },
    ],
  },
  {
    id: "succionador",
    name: "SUCCIONADOR",
    details: ["REGISTRO INVIMA", "MARCA", "MODELO", "SERIE", "N° INVENTARIO"],
    checks: [
        { id: "succion-enc", label: "Encendido del equipo" },
        { id: "succion-frasco", label: "Frasco maneras y filtros en buen estado" },
        { id: "succion-func", label: "Funcionamiento variando los niveles de succion" },
    ],
  },
  {
    id: "dea",
    name: "DEA-DESFRIBILADOR AUTOMATICO",
    details: ["REGISTRO INVIMA", "MARCA", "MODELO", "SERIE", "N° INVENTARIO"],
    checks: [
        { id: "dea-enc", label: "Encendido del equipo" },
        { id: "dea-bat", label: "Estado de la batería y/o parches" },
        { id: "dea-est", label: "Estuche" },
    ],
  },
];

export const tabChecklist: Equipment[] = [...commonEquipment];

export const tamChecklist: Equipment[] = [
  ...commonEquipment,
  {
    id: "desfibrilador",
    name: "DESFIBRILADOR",
    details: ["REGISTRO INVIMA", "MARCA", "MODELO", "SERIE", "N° INVENTARIO"],
    checks: [
      { id: "desfib-test", label: "TEST DE FUNCIONAMIENTO APROBADO" },
      { id: "desfib-palas", label: "PALAS DE DESFIBRILAR / CABLE ECG Y PADS" },
      { id: "desfib-papel", label: "PAPEL DE DESFIBRILADOR" },
      { id: "desfib-bat", label: "AUTONOMIA DEL EQUIPO CON BATERIA" },
    ],
  },
  {
    id: "ventilador",
    name: "VENTILADOR",
    details: ["REGISTRO INVIMA", "MARCA", "MODELO", "SERIE", "N° INVENTARIO"],
    checks: [
        { id: "vent-asist", label: "FUNCIONAMIENTO EN MODO ASISTIDO" },
        { id: "vent-simv", label: "FUNCIONAMIENTO EN MODO SIMV" },
        { id: "vent-ctrl", label: "FUNCIONAMIENTO EN MODO CONTROLADO" },
        { id: "vent-alarm", label: "FUNCIONAMIENTO DE ALARMAS" },
        { id: "vent-fugas", label: "FUGAS" },
        { id: "vent-bat", label: "FUNCIONAMIENTO DEL EQUIPO CON BATERIA" },
    ],
  },
  {
    id: "bomba1",
    name: "BOMBA DE INFUSION N° 1",
    details: ["REGISTRO INVIMA", "MARCA", "MODELO", "SERIE", "N° INVENTARIO"],
    checks: [
        { id: "bomba1-cable", label: "CABLE DE PODER" },
        { id: "bomba1-prog", label: "PROGRAMACION Y PRUEBA DE FUNCIONAMIENTO" },
        { id: "bomba1-bat", label: "AUTONOMIA DEL EQUIPO CON LA BATERIA" },
    ],
  },
    {
    id: "bomba2",
    name: "BOMBA DE INFUSION N° 2",
    details: ["REGISTRO INVIMA", "MARCA", "MODELO", "SERIE", "N° INVENTARIO"],
    checks: [
        { id: "bomba2-cable", label: "CABLE DE PODER" },
        { id: "bomba2-prog", label: "PROGRAMACION Y PRUEBA DE FUNCIONAMIENTO" },
        { id: "bomba2-bat", label: "AUTONOMIA DEL EQUIPO CON LA BATERIA" },
    ],
  },
    {
    id: "capnografo",
    name: "CAPNOGRAFO (SI APLICA)",
    details: ["REGISTRO INVIMA", "MARCA", "MODELO", "SERIE", "N° INVENTARIO"],
    checks: [
        { id: "capno-cable", label: "CABLE DE PODER" },
        { id: "capno-prog", label: "PROGRAMACION Y PRUEBA DE FUNCIONAMIENTO" },
        { id: "capno-bat", label: "AUTONOMIA DEL EQUIPO CON LA BATERIA" },
    ],
  },
  {
    id: "organos",
    name: "EQUIPO DE ORGANOS",
    details: ["REGISTRO INVIMA", "MARCA", "MODELO", "SERIE", "N° INVENTARIO"],
    checks: [
        { id: "org-bat", label: "BATERIAS INSTALADAS Y PRUEBA DE ENCENDIDO" },
        { id: "org-rep", label: "BATERIAS DE REPUESTO" },
        { id: "org-conos", label: "CONOS PARA OTOSCOPIO" },
    ],
  },
  {
    id: "laringo",
    name: "LARINGOSCOPIO",
    details: ["REGISTRO INVIMA", "MARCA", "MODELO", "SERIE", "N° INVENTARIO"],
    checks: [
        { id: "laringo-bat", label: "BATERIAS INSTALADAS Y ENCENDIDO DEL EQUIPO" },
        { id: "laringo-rep", label: "BATERIAS DE REPUESTO" },
        { id: "laringo-hojas", label: "HOJAS ESTERILES (3 ADULTO Y 3 PEDIATRICAS 2 NEONATALES)" },
    ],
  },
];
