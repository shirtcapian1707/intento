'use client';

import { differenceInMonths, isBefore, parseISO, startOfDay, format } from 'date-fns';

type Lote = { vencimiento: string; cantidad: number };

export type VencimientoStatusLabel = 'VIGENTE' | 'PRÓXIMO A VENCER' | 'VENCER EN < 2 MESES' | 'VENCIDO' | 'N/A';
export type BadgeVariant = 'success' | 'warning' | 'orange' | 'destructive' | 'secondary';

export const getVencimientoInfo = (lotes: Lote[]): { variant: BadgeVariant; label: VencimientoStatusLabel, date: string } => {
    const today = startOfDay(new Date());

    const lotesConVencimiento = lotes
        .filter(lote => lote.vencimiento && lote.vencimiento !== 'N/A' && lote.cantidad > 0)
        .map(lote => ({ ...lote, vencimientoDate: parseISO(lote.vencimiento) }))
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
    
    // Green: >= 6 months
    if (monthsDiff >= 6) {
        return { variant: 'success', label: 'VIGENTE', date: formattedDate };
    }
    // Yellow: 2-5 months
    if (monthsDiff >= 2 && monthsDiff <= 5) {
        return { variant: 'warning', label: 'PRÓXIMO A VENCER', date: formattedDate };
    }
    // Orange: < 2 months
    return { variant: 'orange', label: 'VENCER EN < 2 MESES', date: formattedDate };
};
