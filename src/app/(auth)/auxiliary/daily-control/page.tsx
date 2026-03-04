'use client';

import { useState } from "react";
import { InventoryCategory, InventoryItem } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, MinusCircle } from "lucide-react";
import { DailyControlDialog } from "@/components/auxiliary/DailyControlDialog";
import { Badge } from "@/components/ui/badge";
import { useInventory } from "@/contexts/InventoryContext";
import { getVencimientoInfo, BadgeVariant } from "@/lib/status-helper";
import { cn } from "@/lib/utils";

export default function DailyControlPage() {
  const { inventory, updateItemQuantity } = useInventory();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);

  const handleMissingClick = (item: InventoryItem) => {
    setSelectedItem(item);
    setIsDialogOpen(true);
  };

  const allItems: (InventoryItem & { category: InventoryCategory })[] = Object.entries(inventory)
    .flatMap(([category, items]) => 
      items.map(item => ({ ...item, category: category as InventoryCategory }))
    );

  const categoryLabels: Record<InventoryCategory, string> = {
    dispositivos: "Dispositivo Médico",
    medicamentos: "Medicamento",
    varios: "Vario",
    reactivos: "Reactivo"
  };

  const variantMap: Record<BadgeVariant, string> = {
    destructive: 'border-destructive',
    orange: 'border-chart-5',
    warning: 'border-chart-4',
    success: 'border-chart-2',
    secondary: 'border-border',
  };
  
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold font-headline">Control Diario de Insumos</h1>
        <p className="text-muted-foreground">
          Verifique el estado de cada insumo, su vencimiento, y registre los faltantes.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {allItems.map((item) => {
          const totalStock = item.lotes.reduce((sum, l) => sum + l.cantidad, 0);
          const { variant, label } = getVencimientoInfo(item.lotes);
          
          return (
          <Card key={item.id} className={cn(
              'flex flex-col',
              totalStock <= 0 ? 'opacity-50' : 'border-l-4',
              totalStock > 0 && variantMap[variant]
          )}>
            <CardHeader>
                <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col">
                        <CardTitle className="text-base">{item.item}</CardTitle>
                        <p className="text-xs text-muted-foreground normal-case pt-1">{categoryLabels[item.category]}</p>
                    </div>
                    <Badge variant={totalStock <= 0 ? 'outline' : variant} className="shrink-0">
                        {totalStock <= 0 ? 'FALTANTE' : label}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between mt-auto">
              <div className="text-sm text-muted-foreground">
                <p>Stock Total: {totalStock}</p>
              </div>
              <div className="flex gap-2">
                 <Button size="icon" variant="outline" disabled={totalStock <= 0} className="h-9 w-9">
                  <Check className="h-4 w-4" />
                  <span className="sr-only">OK</span>
                </Button>
                <Button size="icon" variant="destructive" onClick={() => handleMissingClick(item)} disabled={totalStock <= 0} className="h-9 w-9">
                  <MinusCircle className="h-4 w-4" />
                  <span className="sr-only">Faltante</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        )})}
      </div>

      <DailyControlDialog 
        isOpen={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        item={selectedItem}
        onConfirm={updateItemQuantity}
      />
    </div>
  );
}
