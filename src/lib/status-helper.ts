'use client';

import { differenceInMonths, isBefore, parseISO, startOfDay, format } from 'date-fns';

type Lote = {
  expirationDate: string;
  currentQuantity: number;
};


export type VencimientoStatusLabel = 'VIGENTE > 6M' | 'VENCE 1-5M' | 'VENCE < 1 MES' | 'VENCIDO' | 'N/A';
export type BadgeVariant = 'success' | 'warning' | 'orange' | 'destructive' | 'secondary';

export const getVencimientoInfo = (lotes: Lote[]): { variant: BadgeVariant; label: VencimientoStatusLabel, date: string } => {
    const today = startOfDay(new Date());

    const lotesConVencimiento = lotes
        .filter(lote => lote.expirationDate && lote.expirationDate !== 'N/A' && lote.currentQuantity > 0)
        // Ensure date is parsed in local timezone to avoid off-by-one errors
        .map(lote => ({ ...lote, vencimientoDate: new Date(lote.expirationDate + 'T00:00:00') }))
        .sort((a, b) => a.vencimientoDate.getTime() - b.vencimientoDate.getTime());

    if (lotesConVencimiento.length === 0) {
        return { variant: 'secondary', label: 'N/A', date: 'N/A' };
    }

    const nearestVencimientoDate = lotesConVencimiento[0].vencimientoDate;
    const formattedDate = format(nearestVencimientoDate, 'yyyy-MM-dd');

    if (isBefore(nearestVencimientoDate, today)) {
        return { variant: 'destructive', label: 'VENCIDO', date: formattedDate };
    }

    const monthsDiff = differenceInMonths(nearestVencimientoDate, today);
    
    // Verde: >= 6 meses
    if (monthsDiff >= 6) {
        return { variant: 'success', label: 'VIGENTE > 6M', date: formattedDate };
    }
    
    // Amarillo: entre 1 y 5 meses
    if (monthsDiff >= 1 && monthsDiff <= 5) {
        return { variant: 'warning', label: 'VENCE 1-5M', date: formattedDate };
    }

    // Anaranjado: menor a 1 mes (cubre el mes actual)
    return { variant: 'orange', label: 'VENCE < 1 MES', date: formattedDate };
};
