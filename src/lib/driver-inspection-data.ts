export type InspectionItem = {
  id: string;
  label: string;
};

export type InspectionSection = {
  title: string;
  items: InspectionItem[];
};

export const inspectionSections: InspectionSection[] = [
  {
    title: 'LUCES',
    items: [
      { id: 'luces_tablero', label: 'LUCES DE TABLERO DE INSTRUMENTOS CABINA CONDUCTOR' },
      { id: 'direccionales_delanteras', label: 'DIRECCIONALES DELANTERAS' },
      { id: 'direccionales_traseras', label: 'DIRECCIONALES TRASERAS' },
      { id: 'luces_estacionarias', label: 'LUCES ESTACIONARIAS DE PARQUEO' },
      { id: 'luces_frontales', label: 'LUCES FRONTALES ALTAS/BAJAS' },
      { id: 'barra_luces_delantera', label: 'BARRA DE LUCES DE EMERGENCIA DELANTERA' },
      { id: 'barra_luces_trasera', label: 'BARRA DE LUCES DE EMERGENCIA TRASERA' },
      { id: 'luces_rojas_laterales_derecha', label: 'LUCES ROJAS LATERALES DERECHA DE EMERGENCIA' },
      { id: 'luces_rojas_laterales_izquierda', label: 'LUCES ROJAS LATERALES IZQUIERDA DE EMERGENCIA' },
      { id: 'luces_blancas_laterales_derecha', label: 'LUCES BLANCAS LATERALES DERECHA DE EMERGENCIA' },
      { id: 'luces_blancas_laterales_izquierda', label: 'LUCES BLANCAS LATERALES IZQUIERDA DE EMERGENCIA' },
      { id: 'luces_reversa', label: 'LUCES DE REVERSA' },
      { id: 'luz_trasera_blanca', label: 'LUZ TRASERA BLANCA (ESPLORADORA)' },
      { id: 'exploradoras_delanteras', label: 'EXPLORADORAS DELANTERAS (SI TIENE)' },
    ],
  },
  {
    title: 'CABINA',
    items: [
      { id: 'aire_acondicionado', label: 'AIRE ACONDICIONADO' },
      { id: 'pito', label: 'PITO' },
      { id: 'alarma_reverso', label: 'ALARMA DE REVERSO' },
      { id: 'cinturon_conductor', label: 'CINTURON DE SEGURIDAD DEL CONDUCTOR' },
      { id: 'cinturon_copiloto', label: 'CINTURON DE SEGURIDAD SILLA COPILOTO' },
      { id: 'encendido_vehiculo', label: 'ENCENDIDO DEL VEHICULO' },
      { id: 'espejo_retrovisor', label: 'ESPEJO RETROVISOR' },
      { id: 'camara_reversa', label: 'CAMARA DE REVERSA (SI TIENE)' },
      { id: 'pedal_freno', label: 'REVICIÓN DEL PEDAL DEL FRENO' },
      { id: 'freno_mano', label: 'REVICIÓN DE FRENO DE MANO' },
      { id: 'estado_plumillas', label: 'ESTADO DE PLUMILLAS' },
      { id: 'puerta_derecha', label: 'ESTADO PUERTA LATERAL DERECHO' },
      { id: 'puerta_izquierda', label: 'ESTADO PUERTA LATERAL IZQUIERDA' },
      { id: 'estado_panoramico', label: 'ESTADO PARONAMICO' },
      { id: 'vidrio_derecho', label: 'ESTADO VIDRIO PUERTA LATERAL DERECHA (INCLUYE EL ESTADO DE LA CREMALLERA MECANICA Y/O ELECTRONICO DE SUBIDA DEL VIDRIO)' },
      { id: 'vidrio_izquierdo', label: 'ESTADO VIDRIO PUERTA LATERAL IZQUIERDA (INCLUYE EL ESTADO DE LA CREMALLERA MECANICA Y/O ELECTRONICO DE SUBIDA DEL VIDRIO)' },
      { id: 'espejo_lateral_derecho', label: 'ESPEJO LATERAL DERECHO' },
      { id: 'espejo_lateral_izquierdo', label: 'ESPEJO LATERAL IZQUIERDO' },
      { id: 'bomper_delantero', label: 'ESTADO BOMPER DELANTERO' },
      { id: 'capot', label: 'ESTADO CAPOT' },
      { id: 'techo_exterior', label: 'ESTADO TECHO CABINA EXTERIOR' },
      { id: 'techo_interior', label: 'ESTADO TECHO CABINAINTERIOR' },
      { id: 'cojineria', label: 'ESTADO COJINERIA SILLAS' },
      { id: 'sirena', label: 'ESTADO DE LA SIRENA (MINIMO TRES TONOS Y PITO DE EMERGENCIA Y PERIFONEOEXTERIOR)' },
      { id: 'radio_comunicacion', label: 'RADIO DE COMUNICACIÓN CON C.R.U.E.' },
      { id: 'radio_musica', label: 'RADIO' },
    ],
  },
  {
    title: 'LIQUIDOS',
    items: [
      { id: 'liquido_embrague', label: 'NIVEL LIQUIDO DE EMBRAGUE' },
      { id: 'liquido_limpiaparabrisas', label: 'NIVEL LIQUIDO LIMPIAPARABRISAS' },
      { id: 'liquido_frenos', label: 'NIVEL LIQUIDO FRENOS' },
      { id: 'liquido_refrigerante', label: 'NIVEL LIQUIDO REFRIGERANTE Y/O AGUA' },
      { id: 'nivel_aceite', label: 'NIVEL DEL ACEITE DEL MOTOR' },
    ],
  },
  {
    title: 'MOTOR',
    items: [
      { id: 'estado_motor', label: 'ESTADO DEL MOTOR' },
      { id: 'estado_correas', label: 'ESTADO DE CORREAS' },
      { id: 'caja_velocidades', label: 'CAJA DE VELOCIDADES' },
      { id: 'alternador', label: 'ALTERNADOR' },
      { id: 'bateria_vehiculo', label: 'BATERIA DEL VEHICULO' },
      { id: 'bateria_habitaculo', label: 'BATERIA HABITACULO' },
    ],
  },
  {
    title: 'LLANTAS',
    items: [
      { id: 'llantas_delanteras', label: 'LLANTAS DELANTERAS' },
      { id: 'llantas_traseras', label: 'LLANTAS TRASERAS' },
      { id: 'repuesto', label: 'REPUESTO (1)' },
    ],
  },
  {
    title: 'EQUIPOS DE PREVENCIÓN Y SEGURIDAD',
    items: [
      { id: 'chalecos', label: 'CHALECOS REFLECTIVOS 2 PARA TAB Y 3 PARA TAM' },
      { id: 'conos_triangulos', label: 'CONOS Y/O TRIANGULOS REFLECTIVOS MINIMO 2' },
      { id: 'cruceta', label: 'CRUCETA Y/O LLAVE DE PERNOS' },
      { id: 'varilla_repuesto', label: 'VARILLA BAJA RESPUESTO' },
      { id: 'linterna_mano', label: 'LINTERNA DE MANO' },
      { id: 'alicate', label: 'ALICATE' },
      { id: 'destornilladores_pala', label: 'JUEGO DEDESTORNILLADORES DE PALA (CANTIDAD 3 DIFERENTES)' },
      { id: 'destornilladores_estrella', label: 'JUEGO DE DESTORNILLADORES DE ESTRELLA (CANTIDAD 3 DIFERENTES)' },
      { id: 'martillo', label: 'MARTILLO' },
      { id: 'llaves_expansiva', label: 'LLAVES DE EXPANSVA' },
      { id: 'llaves_boca_fija', label: 'JUEGO DE LLAVES BOCA FIJAS' },
      { id: 'patecabra', label: 'PALANCA PATECABRA' },
      { id: 'extintor_cabina', label: 'EXTINTOR TIPO ABC 2.26 KG CABINA' },
      { id: 'extintor_habitaculo', label: 'EXTITOR TIPO ABC 2.26 KG HABITACULO' },
      { id: 'gato_hidraulico', label: 'GATO HIDRAULICO' },
      { id: 'tacos', label: 'TACOS DE MADERA Y/O PLASTICOS CANTIDAD MINIMA 2' },
      { id: 'cables_iniciacion', label: 'JUEGO DE CABLES DE INICIACION ELECTRICA PARA BATERIA' },
      { id: 'cuerda_traccion', label: 'UNA CUERDA CON GANCHOS PARA TRACCION ( MINIMO 3O METROS)' },
      { id: 'extension_electrica', label: 'CABLE EXTENSIÓN CON MINIMO 30 METROS ADAPTADOS PARA ALIMENTACION ELECTRICA MACHO-MACHO' },
      { id: 'lampara_busca', label: 'LAMPARA BUSCA DIRECCIONES' },
      { id: 'guantes_carnaza', label: 'GUANTES DE CARNAZA' },
      { id: 'zisaya', label: 'ZISAYA (PINZA CORTA TODO)' },
      { id: 'cinta_aislante', label: 'ROLLO DE CINTA AISLANTE' },
      { id: 'llave_expansiva_2', label: 'LLAVE EXPANSIVA' },
      { id: 'caja_fusibles', label: 'CAJA DE FUSIBLES ( SURTIDOS)' },
    ],
  },
];
