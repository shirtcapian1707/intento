'use client';

import { useState } from "react";
import { InventoryCategory, InventoryItem } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, MinusCircle } from "lucide-react";
import { DailyControlDialog } from "@/components/auxiliary/DailyControlDialog";
import { Badge } from "@/components/ui/badge";
import { useInventory } from "@/contexts/InventoryContext";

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
  
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold font-headline">Control Diario de Insumos</h1>
        <p className="text-muted-foreground">
          Verifique el estado de cada insumo y registre los faltantes. El stock se actualiza en tiempo real.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {allItems.map((item) => {
          const totalStock = item.lotes.reduce((sum, l) => sum + l.cantidad, 0);
          return (
          <Card key={item.id} className={totalStock <= 0 ? 'opacity-50' : ''}>
            <CardHeader>
                <CardTitle className="text-base">{item.item}</CardTitle>
                <Badge variant="outline" className="w-fit normal-case">{categoryLabels[item.category]}</Badge>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                <p>Stock Total: {totalStock}</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={totalStock <= 0}>
                  <Check className="h-4 w-4" />
                  <span className="ml-2">OK</span>
                </Button>
                <Button size="sm" variant="destructive" onClick={() => handleMissingClick(item)} disabled={totalStock <= 0}>
                  <MinusCircle className="h-4 w-4" />
                  <span className="ml-2">Faltante</span>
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
