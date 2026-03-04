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
    responsable: 'B4', sds: 'U4', codInt: 'AI4', placas: 'AQ4', mes: 'BA4', año: 'BH4',
    firma: 'B174', observaciones: 'B175'
  },
  days: {
    columns: dayColumns
  },
  equipment: {
    'monitor': {
      details: { 'REGISTRO INVIMA': 'D6', 'MARCA': 'Q6', 'MODELO': 'AE6', 'SERIE': 'AR6', 'N° INVENTARIO': 'BG6' },
      checks: {
        'monitor-cable': { siRow: 9, noRow: 10 }, 'monitor-bat': { siRow: 11, noRow: 12 }, 'monitor-acc': { siRow: 13, noRow: 14 }, 'monitor-func': { siRow: 15, noRow: 16 }
      }
    },
    'succionador': {
      details: { 'REGISTRO INVIMA': 'D18', 'MARCA': 'Q18', 'MODELO': 'AE18', 'SERIE': 'AR18', 'N° INVENTARIO': 'BG18' },
      checks: {
        'succion-enc': { siRow: 21, noRow: 22 }, 'succion-frasco': { siRow: 23, noRow: 24 }, 'succion-func': { siRow: 25, noRow: 26 }
      }
    },
    'dea': {
      details: { 'REGISTRO INVIMA': 'D28', 'MARCA': 'Q28', 'MODELO': 'AE28', 'SERIE': 'AR28', 'N° INVENTARIO': 'BG28' },
      checks: {
        'dea-enc': { siRow: 31, noRow: 32 }, 'dea-bat': { siRow: 33, noRow: 34 }, 'dea-est': { siRow: 35, noRow: 36 }
      }
    },
    'tensio-adulto': {
      details: { 'REGISTRO INVIMA': 'D38', 'MARCA': 'Q38', 'MODELO': 'AE38', 'SERIE': 'AR38', 'N° INVENTARIO': 'BG38' },
      checks: {
        'tensio-adulto-func': { siRow: 41, noRow: 42 }, 'tensio-adulto-insp': { siRow: 43, noRow: 44 }
      }
    },
    'oximetro': {
      details: { 'REGISTRO INVIMA': 'D46', 'MARCA': 'Q46', 'MODELO': 'AE46', 'SERIE': 'AR46', 'N° INVENTARIO': 'BG46' },
      checks: {
        'oximetro-bat': { siRow: 49, noRow: 50 }, 'oximetro-rep': { siRow: 51, noRow: 52 }, 'oximetro-func': { siRow: 53, noRow: 54 }
      }
    },
    'tensio-pedia': {
      details: { 'REGISTRO INVIMA': 'D56', 'MARCA': 'Q56', 'MODELO': 'AE56', 'SERIE': 'AR56', 'N° INVENTARIO': 'BG56' },
      checks: {
        'tensio-pedia-func': { siRow: 59, noRow: 60 }, 'tensio-pedia-insp': { siRow: 61, noRow: 62 }
      }
    },
    'termometro': {
      details: { 'REGISTRO INVIMA': 'D64', 'MARCA': 'Q64', 'MODELO': 'AE64', 'SERIE': 'AR64', 'N° INVENTARIO': 'BG64' },
      checks: {
        'termometro-bat': { siRow: 67, noRow: 68 }, 'termometro-rep': { siRow: 69, noRow: 70 }, 'termometro-est': { siRow: 71, noRow: 72 }
      }
    },
    'linterna': {
      details: { 'REGISTRO INVIMA': 'D74', 'MARCA': 'Q74', 'MODELO': 'AE74', 'SERIE': 'AR74', 'N° INVENTARIO': 'BG74' },
      checks: {
        'linterna-bat': { siRow: 77, noRow: 78 }, 'linterna-rep': { siRow: 79, noRow: 80 }, 'linterna-est': { siRow: 81, noRow: 82 }
      }
    },
    'glucometro': {
      details: { 'REGISTRO INVIMA': 'D84', 'MARCA': 'Q84', 'MODELO': 'AE84', 'SERIE': 'AR84', 'N° INVENTARIO': 'BG84' },
      checks: {
        'gluco-bat': { siRow: 87, noRow: 88 }, 'gluco-rep': { siRow: 89, noRow: 90 }, 'gluco-lanc': { siRow: 91, noRow: 92 }
      }
    },
    'desfibrilador': {
      details: { 'REGISTRO INVIMA': 'D96', 'MARCA': 'Q96', 'MODELO': 'AE96', 'SERIE': 'AR96', 'N° INVENTARIO': 'BG96' },
      checks: {
        'desfib-test': { siRow: 99, noRow: 100 },
        'desfib-palas': { siRow: 101, noRow: 102 },
        'desfib-papel': { siRow: 103, noRow: 104 },
        'desfib-bat': { siRow: 105, noRow: 106 },
      }
    },
    'ventilador': {
      details: { 'REGISTRO INVIMA': 'D108', 'MARCA': 'Q108', 'MODELO': 'AE108', 'SERIE': 'AR108', 'N° INVENTARIO': 'BG108' },
      checks: {
        'vent-asist': { siRow: 111, noRow: 112 },
        'vent-simv': { siRow: 113, noRow: 114 },
        'vent-ctrl': { siRow: 115, noRow: 116 },
        'vent-alarm': { siRow: 117, noRow: 118 },
        'vent-fugas': { siRow: 119, noRow: 120 },
        'vent-bat': { siRow: 121, noRow: 122 },
      }
    },
    'bomba1': {
      details: { 'REGISTRO INVIMA': 'D124', 'MARCA': 'Q124', 'MODELO': 'AE124', 'SERIE': 'AR124', 'N° INVENTARIO': 'BG124' },
      checks: {
        'bomba1-cable': { siRow: 127, noRow: 128 },
        'bomba1-prog': { siRow: 129, noRow: 130 },
        'bomba1-bat': { siRow: 131, noRow: 132 },
      }
    },
    'bomba2': {
      details: { 'REGISTRO INVIMA': 'D134', 'MARCA': 'Q134', 'MODELO': 'AE134', 'SERIE': 'AR134', 'N° INVENTARIO': 'BG134' },
      checks: {
        'bomba2-cable': { siRow: 137, noRow: 138 },
        'bomba2-prog': { siRow: 139, noRow: 140 },
        'bomba2-bat': { siRow: 141, noRow: 142 },
      }
    },
    'capnografo': {
      details: { 'REGISTRO INVIMA': 'D144', 'MARCA': 'Q144', 'MODELO': 'AE144', 'SERIE': 'AR144', 'N° INVENTARIO': 'BG144' },
      checks: {
        'capno-cable': { siRow: 147, noRow: 148 },
        'capno-prog': { siRow: 149, noRow: 150 },
        'capno-bat': { siRow: 151, noRow: 152 },
      }
    },
    'organos': {
      details: { 'REGISTRO INVIMA': 'D154', 'MARCA': 'Q154', 'MODELO': 'AE154', 'SERIE': 'AR154', 'N° INVENTARIO': 'BG154' },
      checks: {
        'org-bat': { siRow: 157, noRow: 158 },
        'org-rep': { siRow: 159, noRow: 160 },
        'org-conos': { siRow: 161, noRow: 162 },
      }
    },
    'laringo': {
      details: { 'REGISTRO INVIMA': 'D164', 'MARCA': 'Q164', 'MODELO': 'AE164', 'SERIE': 'AR164', 'N° INVENTARIO': 'BG164' },
      checks: {
        'laringo-bat': { siRow: 167, noRow: 168 },
        'laringo-rep': { siRow: 169, noRow: 170 },
        'laringo-hojas': { siRow: 171, noRow: 172 },
      }
    },
  }
};
