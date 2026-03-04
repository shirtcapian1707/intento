
export const inventoryData = {
  dispositivos: [
    { 
      id: "disp-1", 
      item: "GUANTES DE MANEJO", 
      lotes: [{lote: "L-123", vencimiento: "2025-12-31", cantidad: 50}], 
      status: "OK",
      fechaRegistro: "2024-01-10",
      marcaDispositivo: "GloveMed",
      serie: "N/A",
      presentacionComercial: "Caja x100",
      registroInvima: "INV-DM-12345",
      claseRiesgo: "Clase I",
      vidaUtil: "5 años",
    },
    { 
      id: "disp-2", 
      item: "JERINGAS 5CC", 
      lotes: [{lote: "L-456", vencimiento: "2026-05-31", cantidad: 100}, {lote: "L-457", vencimiento: "2026-06-30", cantidad: 100}], 
      status: "OK",
      fechaRegistro: "2024-02-15",
      marcaDispositivo: "SyringeCo",
      serie: "N/A",
      presentacionComercial: "Caja x100",
      registroInvima: "INV-DM-67890",
      claseRiesgo: "Clase IIa",
      vidaUtil: "5 años",
    },
    { 
      id: "disp-3", 
      item: "MASCARILLA N95", 
      lotes: [{lote: "L-789", vencimiento: "2024-10-31", cantidad: 5}], 
      status: "FALTANTE",
      fechaRegistro: "2024-03-20",
      marcaDispositivo: "SafeAir",
      serie: "N/A",
      presentacionComercial: "Caja x20",
      registroInvima: "INV-DM-11223",
      claseRiesgo: "Clase I",
      vidaUtil: "3 años",
    },
  ],
  medicamentos: [
    { id: "med-1", item: "ADRENALINA", lotes: [{lote: "M-AD-01", vencimiento: "2025-08-01", cantidad: 10}], status: "OK" },
    { id: "med-2", item: "AGUA DESTILADA", lotes: [{lote: "M-AD-02", vencimiento: "2024-09-15", cantidad: 2}], status: "FALTANTE" },
    { id: "med-3", item: "DIPIRONA", lotes: [{lote: "M-DP-03", vencimiento: "2026-01-01", cantidad: 20}], status: "OK" },
  ],
  varios: [
    { id: "var-1", item: "BOLSA ROJA", lotes: [{lote: "V-BR-01", vencimiento: "N/A", cantidad: 30}], status: "OK" },
    { id: "var-2", item: "GUARDIAN", lotes: [{lote: "V-G-02", vencimiento: "N/A", cantidad: 4}], status: "OK" },
  ],
  reactivos: [
    { id: "rea-1", item: "PRUEBA COVID-19", lotes: [{lote: "R-CV-01", vencimiento: "2025-02-28", cantidad: 15}], status: "OK" },
  ],
};
export type InventoryItem = typeof inventoryData.dispositivos[0];
export type InventoryCategory = keyof typeof inventoryData;


export const users = [
    { name: "Juan Perez", role: "Conductor", status: "Activo", email: "juan.perez@example.com", docType: "C.C.", docNumber: "1029384756", codSds: "SDS-JP-001", codInt: "INT-JP-001" },
    { name: "Maria Rojas", role: "Auxiliar", status: "Activo", email: "maria.rojas@example.com", docType: "C.C.", docNumber: "52839405", codSds: "SDS-MR-002", codInt: "INT-MR-002" },
    { name: "Carlos Diaz", role: "Administrador", status: "Activo", email: "carlos.diaz@example.com", docType: "C.C.", docNumber: "1029382635", codSds: "SDS-CD-003", codInt: "INT-CD-003" },
    { name: "Luisa Gomez", role: "Almacén", status: "Inactivo", email: "luisa.gomez@example.com", docType: "C.E.", docNumber: "987654", codSds: "SDS-LG-004", codInt: "INT-LG-004" },
    { name: "Fernando Solano", role: "Conductor", status: "Activo", email: "fernando.solano@example.com", docType: "C.C.", docNumber: "1029387465", codSds: "SDS-FS-005", codInt: "INT-FS-005" },
];

export const vehicles = [
    { id: "TAB-1", type: "TAB", plate: "SGH-456", personnel: "J. PEREZ, L. GOMEZ", status: "Operativo" },
    { id: "TAM-2", type: "TAM", plate: "DFF-123", personnel: "M. ROJAS, C. DIAZ", status: "Operativo" },
    { id: "TAB-3", type: "TAB", plate: "AAS-789", personnel: "R. QUINTERO, F. SOLANO", status: "En Mantenimiento" },
    { id: "TAB-4", type: "TAB", plate: "JKL-101", personnel: "P. RAMIREZ, A. CASTRO", status: "Operativo" },
    { id: "TAM-5", type: "TAM", plate: "QWE-202", personnel: "S. VEGA, V. LUNA", status: "Fuera de Servicio" },
    { id: "TAB-6", type: "TAB", plate: "ZXC-303", personnel: "N. MORALES, I. PEÑA", status: "Operativo" },
];

export const requests = [
    { id: 'req-1', unit: "TAB-3", item: "MASCARILLA N95", category: "Dispositivo Médico", quantity: 10, date: "2024-05-20", status: "Pendiente", reason: "Consumo", lote: "L-789", invima: "INV-2021-12345", history: "HC-12345"},
    { id: 'req-2', unit: "TAM-2", item: "AGUA DESTILADA", category: "Medicamento", quantity: 5, date: "2024-05-20", status: "Pendiente", reason: "Vencimiento", lote: "M-AD-02", invima: "INV-2022-54321", history: null },
    { id: 'req-3', unit: "TAB-1", item: "JERINGAS 5CC", category: "Dispositivo Médico", quantity: 50, date: "2024-05-19", status: "Listo", reason: "Consumo", lote: "L-456", invima: "INV-2023-67890", history: "HC-67890" },
    { id: 'req-4', unit: "TAB-6", item: "GUANTES DE MANEJO", category: "Dispositivo Médico", quantity: 20, date: "2024-05-18", status: "Entregado", reason: "Consumo", lote: "L-123", invima: "INV-2020-13579", history: "HC-11223" },
    { id: 'req-5', unit: "TAM-2", item: "DIPIRONA", category: "Medicamento", quantity: 5, date: "2024-05-21", status: "Pendiente", reason: "Consumo", lote: "M-DP-03", invima: "INV-2024-24680", history: "HC-33445"},
];
