// src/lib/biomedical-export-mapping.ts

const dayColumns = ['B', 'D', 'F', 'H', 'J', 'L', 'N', 'P', 'R', 'T', 'V', 'X', 'Z', 'AB', 'AD', 'AF', 'AH', 'AJ', 'AL', 'AN', 'AP', 'AR', 'AT', 'AV', 'AX', 'AZ', 'BB', 'BD', 'BF', 'BH', 'BJ'];

export const tabBiomedicalMapping = {
  header: {
    responsable: 'B4',
    sds: 'U4',
    codInt: 'AI4',
    placas: 'AQ4',
    mes: 'BA4',
    año: 'BH4',
    firma: 'B93',
    observaciones: 'B94',
  },
  days: {
    columns: dayColumns
  },
  equipment: {
    'monitor': {
      details: { 'REGISTRO INVIMA': 'D6', 'MARCA': 'Q6', 'MODELO': 'AE6', 'SERIE': 'AR6', 'N° INVENTARIO': 'BG6' },
      checks: {
        'monitor-cable': { siRow: 9, noRow: 10 },
        'monitor-bat': { siRow: 11, noRow: 12 },
        'monitor-acc': { siRow: 13, noRow: 14 },
        'monitor-func': { siRow: 15, noRow: 16 }
      }
    },
    'succionador': {
      details: { 'REGISTRO INVIMA': 'D18', 'MARCA': 'Q18', 'MODELO': 'AE18', 'SERIE': 'AR18', 'N° INVENTARIO': 'BG18' },
      checks: {
        'succion-enc': { siRow: 21, noRow: 22 },
        'succion-frasco': { siRow: 23, noRow: 24 },
        'succion-func': { siRow: 25, noRow: 26 }
      }
    },
    'dea': {
      details: { 'REGISTRO INVIMA': 'D28', 'MARCA': 'Q28', 'MODELO': 'AE28', 'SERIE': 'AR28', 'N° INVENTARIO': 'BG28' },
      checks: {
        'dea-enc': { siRow: 31, noRow: 32 },
        'dea-bat': { siRow: 33, noRow: 34 },
        'dea-est': { siRow: 35, noRow: 36 }
      }
    },
    'tensio-adulto': {
      details: { 'REGISTRO INVIMA': 'D38', 'MARCA': 'Q38', 'MODELO': 'AE38', 'SERIE': 'AR38', 'N° INVENTARIO': 'BG38' },
      checks: {
        'tensio-adulto-func': { siRow: 41, noRow: 42 },
        'tensio-adulto-insp': { siRow: 43, noRow: 44 }
      }
    },
    'oximetro': {
      details: { 'REGISTRO INVIMA': 'D46', 'MARCA': 'Q46', 'MODELO': 'AE46', 'SERIE': 'AR46', 'N° INVENTARIO': 'BG46' },
      checks: {
        'oximetro-bat': { siRow: 49, noRow: 50 },
        'oximetro-rep': { siRow: 51, noRow: 52 },
        'oximetro-func': { siRow: 53, noRow: 54 }
      }
    },
    'tensio-pedia': {
      details: { 'REGISTRO INVIMA': 'D56', 'MARCA': 'Q56', 'MODELO': 'AE56', 'SERIE': 'AR56', 'N° INVENTARIO': 'BG56' },
      checks: {
        'tensio-pedia-func': { siRow: 59, noRow: 60 },
        'tensio-pedia-insp': { siRow: 61, noRow: 62 }
      }
    },
    'termometro': {
      details: { 'REGISTRO INVIMA': 'D64', 'MARCA': 'Q64', 'MODELO': 'AE64', 'SERIE': 'AR64', 'N° INVENTARIO': 'BG64' },
      checks: {
        'termometro-bat': { siRow: 67, noRow: 68 },
        'termometro-rep': { siRow: 69, noRow: 70 },
        'termometro-est': { siRow: 71, noRow: 72 }
      }
    },
    'linterna': {
      details: { 'REGISTRO INVIMA': 'D74', 'MARCA': 'Q74', 'MODELO': 'AE74', 'SERIE': 'AR74', 'N° INVENTARIO': 'BG74' },
      checks: {
        'linterna-bat': { siRow: 77, noRow: 78 },
        'linterna-rep': { siRow: 79, noRow: 80 },
        'linterna-est': { siRow: 81, noRow: 82 }
      }
    },
    'glucometro': {
      details: { 'REGISTRO INVIMA': 'D84', 'MARCA': 'Q84', 'MODELO': 'AE84', 'SERIE': 'AR84', 'N° INVENTARIO': 'BG84' },
      checks: {
        'gluco-bat': { siRow: 87, noRow: 88 },
        'gluco-rep': { siRow: 89, noRow: 90 },
        'gluco-lanc': { siRow: 91, noRow: 92 }
      }
    }
  }
};


export const tamBiomedicalMapping = {
  header: {
    responsable: 'B4',
    sds: 'U4',
    codInt: 'AI4',
    placas: 'AQ4',
    mes: 'BA4',
    año: 'BH4',
    firma: 'B171',
    observaciones: 'B172',
  },
  days: {
    columns: dayColumns
  },
  equipment: {
    'monitor': {
      details: { 'REGISTRO INVIMA': 'D6', 'MARCA': 'Q6', 'MODELO': 'AE6', 'SERIE': 'AR6', 'N° INVENTARIO': 'BG6' },
      checks: {
        'monitor-cable': { siRow: 9, noRow: 10 },
        'monitor-bat': { siRow: 11, noRow: 12 },
        'monitor-acc': { siRow: 13, noRow: 14 },
        'monitor-func': { siRow: 15, noRow: 16 }
      }
    },
    'succionador': {
      details: { 'REGISTRO INVIMA': 'D18', 'MARCA': 'Q18', 'MODELO': 'AE18', 'SERIE': 'AR18', 'N° INVENTARIO': 'BG18' },
      checks: {
        'succion-enc': { siRow: 21, noRow: 22 },
        'succion-frasco': { siRow: 23, noRow: 24 },
        'succion-func': { siRow: 25, noRow: 26 }
      }
    },
    'dea': {
      details: { 'REGISTRO INVIMA': 'D28', 'MARCA': 'Q28', 'MODELO': 'AE28', 'SERIE': 'AR28', 'N° INVENTARIO': 'BG28' },
      checks: {
        'dea-enc': { siRow: 31, noRow: 32 },
        'dea-bat': { siRow: 33, noRow: 34 },
        'dea-est': { siRow: 35, noRow: 36 }
      }
    },
    'desfibrilador': {
      details: { 'REGISTRO INVIMA': 'D38', 'MARCA': 'Q38', 'MODELO': 'AE38', 'SERIE': 'AR38', 'N° INVENTARIO': 'BG38' },
      checks: {
        'desfib-test': { siRow: 41, noRow: 42 },
        'desfib-palas': { siRow: 43, noRow: 44 },
        'desfib-papel': { siRow: 45, noRow: 46 },
        'desfib-bat': { siRow: 47, noRow: 48 },
      }
    },
    'ventilador': {
      details: { 'REGISTRO INVIMA': 'D50', 'MARCA': 'Q50', 'MODELO': 'AE50', 'SERIE': 'AR50', 'N° INVENTARIO': 'BG50' },
      checks: {
        'vent-asist': { siRow: 53, noRow: 54 },
        'vent-simv': { siRow: 55, noRow: 56 },
        'vent-ctrl': { siRow: 57, noRow: 58 },
        'vent-alarm': { siRow: 59, noRow: 60 },
        'vent-fugas': { siRow: 61, noRow: 62 },
        'vent-bat': { siRow: 63, noRow: 64 },
      }
    },
     'tensio-adulto': {
      details: { 'REGISTRO INVIMA': 'D66', 'MARCA': 'Q66', 'MODELO': 'AE66', 'SERIE': 'AR66', 'N° INVENTARIO': 'BG66' },
      checks: {
        'tensio-adulto-func': { siRow: 69, noRow: 70 },
        'tensio-adulto-insp': { siRow: 71, noRow: 72 }
      }
    },
    'oximetro': {
      details: { 'REGISTRO INVIMA': 'D74', 'MARCA': 'Q74', 'MODELO': 'AE74', 'SERIE': 'AR74', 'N° INVENTARIO': 'BG74' },
      checks: {
        'oximetro-bat': { siRow: 77, noRow: 78 },
        'oximetro-rep': { siRow: 79, noRow: 80 },
        'oximetro-func': { siRow: 81, noRow: 82 }
      }
    },
    'tensio-pedia': {
      details: { 'REGISTRO INVIMA': 'D84', 'MARCA': 'Q84', 'MODELO': 'AE84', 'SERIE': 'AR84', 'N° INVENTARIO': 'BG84' },
      checks: {
        'tensio-pedia-func': { siRow: 87, noRow: 88 },
        'tensio-pedia-insp': { siRow: 89, noRow: 90 }
      }
    },
    'termometro': {
      details: { 'REGISTRO INVIMA': 'D92', 'MARCA': 'Q92', 'MODELO': 'AE92', 'SERIE': 'AR92', 'N° INVENTARIO': 'BG92' },
      checks: {
        'termometro-bat': { siRow: 95, noRow: 96 },
        'termometro-rep': { siRow: 97, noRow: 98 },
        'termometro-est': { siRow: 99, noRow: 100 }
      }
    },
    'linterna': {
      details: { 'REGISTRO INVIMA': 'D102', 'MARCA': 'Q102', 'MODELO': 'AE102', 'SERIE': 'AR102', 'N° INVENTARIO': 'BG102' },
      checks: {
        'linterna-bat': { siRow: 105, noRow: 106 },
        'linterna-rep': { siRow: 107, noRow: 108 },
        'linterna-est': { siRow: 109, noRow: 110 }
      }
    },
    'glucometro': {
      details: { 'REGISTRO INVIMA': 'D112', 'MARCA': 'Q112', 'MODELO': 'AE112', 'SERIE': 'AR112', 'N° INVENTARIO': 'BG112' },
      checks: {
        'gluco-bat': { siRow: 115, noRow: 116 },
        'gluco-rep': { siRow: 117, noRow: 118 },
        'gluco-lanc': { siRow: 119, noRow: 120 }
      }
    },
    'bomba1': {
      details: { 'REGISTRO INVIMA': 'D122', 'MARCA': 'Q122', 'MODELO': 'AE122', 'SERIE': 'AR122', 'N° INVENTARIO': 'BG122' },
      checks: {
        'bomba1-cable': { siRow: 125, noRow: 126 },
        'bomba1-prog': { siRow: 127, noRow: 128 },
        'bomba1-bat': { siRow: 129, noRow: 130 },
      }
    },
    'bomba2': {
      details: { 'REGISTRO INVIMA': 'D132', 'MARCA': 'Q132', 'MODELO': 'AE132', 'SERIE': 'AR132', 'N° INVENTARIO': 'BG132' },
      checks: {
        'bomba2-cable': { siRow: 135, noRow: 136 },
        'bomba2-prog': { siRow: 137, noRow: 138 },
        'bomba2-bat': { siRow: 139, noRow: 140 },
      }
    },
    'capnografo': {
      details: { 'REGISTRO INVIMA': 'D142', 'MARCA': 'Q142', 'MODELO': 'AE142', 'SERIE': 'AR142', 'N° INVENTARIO': 'BG142' },
      checks: {
        'capno-cable': { siRow: 145, noRow: 146 },
        'capno-prog': { siRow: 147, noRow: 148 },
        'capno-bat': { siRow: 149, noRow: 150 },
      }
    },
    'organos': {
      details: { 'REGISTRO INVIMA': 'D152', 'MARCA': 'Q152', 'MODELO': 'AE152', 'SERIE': 'AR152', 'N° INVENTARIO': 'BG152' },
      checks: {
        'org-bat': { siRow: 155, noRow: 156 },
        'org-rep': { siRow: 157, noRow: 158 },
        'org-conos': { siRow: 159, noRow: 160 },
      }
    },
    'laringo': {
      details: { 'REGISTRO INVIMA': 'D162', 'MARCA': 'Q162', 'MODELO': 'AE162', 'SERIE': 'AR162', 'N° INVENTARIO': 'BG162' },
      checks: {
        'laringo-bat': { siRow: 165, noRow: 166 },
        'laringo-rep': { siRow: 167, noRow: 168 },
        'laringo-hojas': { siRow: 169, noRow: 170 },
      }
    },
  }
};
