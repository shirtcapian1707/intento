'use client';

import { useState, useMemo, useEffect } from 'react';
import * as ExcelJS from 'exceljs';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlusCircle, Download, Loader2, Search, GripVertical } from "lucide-react";
import { Input } from '@/components/ui/input';
import { InvimaItemDialog, Category } from '@/components/auxiliary/InvimaItemDialog';
import { useToast } from '@/hooks/use-toast';
import { getVencimientoInfo } from '@/lib/status-helper';
import { useAuth } from '@/contexts/AuthContext';
import { useFirebase, useCollection, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { collection, doc, setDoc, serverTimestamp, Timestamp, getDoc, query, where } from 'firebase/firestore';
import type { SupplyCategory, SupplyItem, InventoryLot, CombinedInventoryItem } from '@/lib/types';
import { Badge } from '@/components/ui/badge';

const tabsConfig = [
  { value: "dispositivos", label: "Dispositivos Médicos", categoryName: "Dispositivos Medicos" },
  { value: "medicamentos", label: "Medicamentos", categoryName: "Medicamentos" },
  { value: "varios", label: "Varios", categoryName: "Varios" },
  { value: "reactivos", label: "Reactivos", categoryName: "Reactivos" },
];

const SortableTableRow = ({ item, category, handleEditClick }: { item: CombinedInventoryItem, category: Category, handleEditClick: (item: CombinedInventoryItem, category: Category) => void }) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: item.id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  const totalStock = item.lotes.reduce((sum, l) => sum + l.currentQuantity, 0);
  const { variant, label, date } = getVencimientoInfo(item.lotes);

  return (
    <TableRow ref={setNodeRef} style={style}>
      <TableCell {...attributes} {...listeners} className="cursor-grab">
        <GripVertical />
      </TableCell>
      <TableCell className="font-medium">{item.name}</TableCell>
      <TableCell>{item.lotes.map(l => l.lotNumber).join(', ')}</TableCell>
      <TableCell>{date}</TableCell>
      <TableCell>{totalStock}</TableCell>
      <TableCell>
        <Badge variant={totalStock <= 0 ? 'destructive' : variant}>
          {totalStock <= 0 ? 'FALTANTE' : label}
        </Badge>
      </TableCell>
      <TableCell className="text-right">
        <Button variant="ghost" size="sm" onClick={() => handleEditClick(item, category)}>Editar</Button>
      </TableCell>
    </TableRow>
  );
};


export default function InvimaPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentCategory, setCurrentCategory] = useState<Category | null>(null);
  const [editingItem, setEditingItem] = useState<CombinedInventoryItem | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<Category>('dispositivos');

  const { firestore } = useFirebase();
  const { toast } = useToast();
  const { userProfile } = useAuth();
  
  // Local state to manage re-ordering
  const [inventoryByCategory, setInventoryByCategory] = useState<{ [key: string]: CombinedInventoryItem[] }>({
    dispositivos: [], medicamentos: [], varios: [], reactivos: []
  });
  
  // Fetch data from Firestore
  const categoriesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'supply_categories') : null, [firestore]);
  const { data: categories, isLoading: isLoadingCategories } = useCollection<SupplyCategory>(categoriesQuery);

  const itemsQuery = useMemoFirebase(() => {
    if (!firestore || !userProfile?.placa) return null;
    return query(collection(firestore, 'supply_items'), where('placa', '==', userProfile.placa));
  }, [firestore, userProfile?.placa]);
  const { data: supplyItems, isLoading: isLoadingItems } = useCollection<SupplyItem>(itemsQuery);

  const lotsQuery = useMemoFirebase(() => {
    if (!firestore || !userProfile?.placa) return null;
    return query(collection(firestore, 'inventory_lots'), where('placa', '==', userProfile.placa));
  }, [firestore, userProfile?.placa]);
  const { data: inventoryLots, isLoading: isLoadingLots } = useCollection<InventoryLot>(lotsQuery);

  const isLoading = isLoadingCategories || isLoadingItems || isLoadingLots;

  // Combine and group data, then set it to state
  useEffect(() => {
    if (isLoading || !categories || !supplyItems || !inventoryLots) {
      return;
    }
    
    const categoryMap = new Map(categories.map(c => [c.id, c.name]));
    
    const combinedItems = supplyItems.map(item => ({
      ...item,
      lotes: inventoryLots.filter(lot => lot.supplyItemId === item.id),
      category: categoryMap.get(item.supplyCategoryId) || 'Desconocido'
    }));

    const grouped: { [key: string]: CombinedInventoryItem[] } = {
        dispositivos: [], medicamentos: [], varios: [], reactivos: []
    };

    for (const item of combinedItems) {
      const tabKey = tabsConfig.find(t => t.categoryName === item.category)?.value;
      if (tabKey) {
        grouped[tabKey].push(item);
      }
    }

    // Sort each category by position
    for (const key in grouped) {
      grouped[key].sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity));
    }
    
    setInventoryByCategory(grouped);
  }, [isLoading, categories, supplyItems, inventoryLots]);

  // Filtered inventory based on search term and local state
  const filteredInventory = useMemo(() => {
    if (!searchTerm.trim()) {
      return inventoryByCategory;
    }

    const lowercasedTerm = searchTerm.toLowerCase();
    const filtered: { [key: string]: CombinedInventoryItem[] } = {
      dispositivos: [], medicamentos: [], varios: [], reactivos: []
    };

    for (const category in inventoryByCategory) {
      if (Object.prototype.hasOwnProperty.call(inventoryByCategory, category)) {
        filtered[category as keyof typeof filtered] = inventoryByCategory[category as keyof typeof inventoryByCategory].filter(item => {
          const nameMatch = item.name.toLowerCase().includes(lowercasedTerm);
          const loteMatch = item.lotes.some(lote => lote.lotNumber.toLowerCase().includes(lowercasedTerm));
          const invimaMatch = item.registroInvima?.toLowerCase().includes(lowercasedTerm) || false;
          const marcaMatch = item.marca?.toLowerCase().includes(lowercasedTerm) || false;
          const serieMatch = item.serie?.toLowerCase().includes(lowercasedTerm) || false;
          const principioActivoMatch = item.principioActivo?.toLowerCase().includes(lowercasedTerm) || false;

          return nameMatch || loteMatch || invimaMatch || marcaMatch || serieMatch || principioActivoMatch;
        });
      }
    }
    return filtered;
  }, [inventoryByCategory, searchTerm]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }
    
    const items = inventoryByCategory[activeTab];
    if (!items) return;

    const oldIndex = items.findIndex(item => item.id === active.id);
    const newIndex = items.findIndex(item => item.id === over.id);

    const newItems = arrayMove(items, oldIndex, newIndex);

    setInventoryByCategory(prev => ({
      ...prev,
      [activeTab]: newItems,
    }));

    newItems.forEach((item, index) => {
      if (item.position !== index) {
        if (!firestore) return;
        const itemRef = doc(firestore, 'supply_items', item.id);
        updateDocumentNonBlocking(itemRef, { position: index });
      }
    });
    toast({ title: 'Orden guardado', description: 'El nuevo orden de los insumos ha sido guardado.' });
  };


  const handleAddClick = (category: Category) => {
    setCurrentCategory(category);
    setEditingItem(null);
    setIsDialogOpen(true);
  };

  const handleEditClick = (item: CombinedInventoryItem, category: Category) => {
    setCurrentCategory(category);
    
    const lotData = item.lotes[0] || { lotNumber: '', currentQuantity: 0, expirationDate: '' };
    
    const flatItem = {
      ...item,
      ...lotData,
      id: item.id,
      item: item.name,
      lote: lotData.lotNumber,
      cantidad: lotData.currentQuantity,
      vencimiento: lotData.expirationDate,
    };
    
    setEditingItem(flatItem as any);
    setIsDialogOpen(true);
  };


  const handleSaveItem = async (itemData: any, category: Category, isEditing: boolean) => {
    if (!firestore || !categories || !userProfile?.placa) {
        toast({ variant: 'destructive', title: 'Error', description: 'La base de datos no está disponible o no tiene un vehículo asignado.' });
        return;
    }

    const categoryInfo = tabsConfig.find(t => t.value === category);
    if (!categoryInfo) {
        toast({ variant: 'destructive', title: 'Error de Configuración', description: `La configuración para la pestaña "${category}" no fue encontrada.` });
        return;
    }

    let categoryId = categories.find(c => c.name === categoryInfo.categoryName)?.id;

    if (!categoryId) {
        try {
            const newCatId = categoryInfo.categoryName.toLowerCase().replace(/\s/g, '_').replace(/[^\w-]/g, '');
            const categoryRef = doc(firestore, 'supply_categories', newCatId);
            
            const freshSnap = await getDoc(categoryRef);
            if (freshSnap.exists()) {
                categoryId = freshSnap.id;
            } else {
                const newCategoryData: Pick<SupplyCategory, 'id' | 'name' | 'description'> = {
                    id: newCatId,
                    name: categoryInfo.categoryName,
                    description: `Categoría para ${categoryInfo.categoryName}. Creada automáticamente.`
                };
                await setDoc(categoryRef, newCategoryData);
                categoryId = newCatId;
            }
        } catch (error) {
            console.error("Error creating category:", error);
            toast({ variant: 'destructive', title: 'Error de Permisos', description: 'No se pudo crear la categoría necesaria. Pida a un administrador que la cree.' });
            return;
        }
    }

    if (!categoryId) {
      toast({ variant: 'destructive', title: 'Error Crítico', description: 'No se pudo obtener o crear el ID de la categoría.' });
      return;
    }

    try {
        const supplyItemId = isEditing ? itemData.id : doc(collection(firestore, 'supply_items')).id;
        
        const lotId = isEditing && itemData.lotes?.length > 0
            ? itemData.lotes[0].id
            : doc(collection(firestore, 'inventory_lots')).id;

        const { lote, cantidad, vencimiento, lotes, category: itemCategory, ...supplyItemData } = itemData;
        const supplyItemRef = doc(firestore, 'supply_items', supplyItemId);
        
        const currentItems = inventoryByCategory[category] || [];
        const newPosition = isEditing ? itemData.position : currentItems.length;

        const supplyItemPayload: Omit<SupplyItem, 'createdAt' | 'updatedAt'> & { createdAt?: any, updatedAt?: any } = {
            ...supplyItemData,
            id: supplyItemId,
            name: itemData.item,
            supplyCategoryId: categoryId,
            unitOfMeasure: itemData.unitOfMeasure || 'units',
            placa: userProfile.placa,
            position: newPosition,
        };
        
        if (isEditing) {
            supplyItemPayload.updatedAt = serverTimestamp();
        } else {
            supplyItemPayload.createdAt = serverTimestamp();
            supplyItemPayload.updatedAt = serverTimestamp();
        }

        const inventoryLotRef = doc(firestore, 'inventory_lots', lotId);
        const inventoryLotPayload: Omit<InventoryLot, 'createdAt' | 'updatedAt'> & { createdAt?: any, updatedAt?: any } = {
            id: lotId,
            supplyItemId: supplyItemId,
            lotNumber: itemData.lote,
            expirationDate: itemData.vencimiento || 'N/A',
            status: 'In Stock',
            initialQuantity: (isEditing ? (itemData.lotes[0]?.initialQuantity ?? Number(itemData.cantidad)) : (Number(itemData.cantidad))) || 0,
            currentQuantity: Number(itemData.cantidad) || 0,
            placa: userProfile.placa,
        };
        if (isEditing) {
            inventoryLotPayload.updatedAt = serverTimestamp();
        } else {
            inventoryLotPayload.createdAt = serverTimestamp();
            inventoryLotPayload.updatedAt = serverTimestamp();
        }

        await setDoc(supplyItemRef, supplyItemPayload, { merge: true });
        await setDoc(inventoryLotRef, inventoryLotPayload, { merge: true });

        toast({
            title: `Insumo ${isEditing ? 'actualizado' : 'agregado'}`,
            description: `El stock de "${itemData.item}" ha sido guardado.`,
        });
    } catch (error) {
        console.error("Error saving item:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'No se pudo guardar el insumo.' });
    }
  };
  
  const assignedVehicle = useMemo(() => ({
      id: userProfile?.placa || '',
      type: userProfile?.placa?.startsWith('TAM') ? 'TAM' : 'TAB'
  }), [userProfile]);

  const handleExport = async (category: Category) => {
    if (!userProfile || !assignedVehicle.id) {
      toast({ variant: "destructive", title: "Error", description: "No se pueden cargar los datos del usuario o del vehículo." });
      return;
    }

    let templateName: string = '';
    let itemsToExport: CombinedInventoryItem[] = [];
    
    switch(category) {
        case 'dispositivos':
            templateName = 'INVIMA.DISPOSITIVOS.MEDICOS.xlsx';
            itemsToExport = inventoryByCategory.dispositivos;
            break;
        case 'medicamentos':
            templateName = 'INVIMA.MEDICAMENTOS.xlsx';
            itemsToExport = inventoryByCategory.medicamentos;
            break;
        case 'varios':
            templateName = 'INVIMA.VARIOS.xlsx';
            itemsToExport = inventoryByCategory.varios;
            break;
        case 'reactivos':
            templateName = 'INVIMA.REACTIVOS.xlsx';
            itemsToExport = inventoryByCategory.reactivos;
            break;
    }
    
    if (!templateName) return;

    if (!itemsToExport || itemsToExport.length === 0) {
        toast({ variant: 'destructive', title: 'Sin Datos', description: 'No hay insumos en esta categoría para exportar.'});
        return;
    }
    
    setIsExporting(true);

    try {
      const response = await fetch(`/templates/${templateName}`);
      if (!response.ok) throw new Error(`Plantilla no encontrada: ${templateName}`);
      
      const arrayBuffer = await response.arrayBuffer();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.worksheets[0];

      if (!worksheet) throw new Error("Hoja de cálculo no encontrada en la plantilla.");

      const parseDate = (dateStr: string) => {
        if (!dateStr || dateStr === 'N/A') return null;
        const date = new Date(dateStr + 'T00:00:00');
        return isNaN(date.getTime()) ? null : date;
      };

      worksheet.getCell('B7').value = format(new Date(), 'MMMM', { locale: es }).toUpperCase();
      worksheet.getCell('E7').value = new Date().getFullYear();
      worksheet.getCell('H7').value = assignedVehicle.id;
      worksheet.getCell('K7').value = userProfile.codSds;
      worksheet.getCell('N7').value = assignedVehicle.id;
      worksheet.getCell('Q7').value = `${userProfile.firstName} ${userProfile.lastName}`;
      worksheet.getCell('U7').value = userProfile.docNumber;

      if (category === 'dispositivos') {
        itemsToExport.forEach((item, index) => {
            const row = 13 + (index * 2);
            const lote = item.lotes[0] || {};
            
            worksheet.getCell(`A${row}`).value = parseDate(item.fechaRegistro || '');
            worksheet.getCell(`C${row}`).value = item.name;
            worksheet.getCell(`F${row}`).value = item.marca;
            worksheet.getCell(`I${row}`).value = item.serie;
            worksheet.getCell(`L${row}`).value = item.presentacionComercial;
            worksheet.getCell(`O${row}`).value = item.registroInvima;
            worksheet.getCell(`Q${row}`).value = item.claseRiesgo;
            worksheet.getCell(`R${row}`).value = item.vidaUtil;
            worksheet.getCell(`S${row}`).value = lote.lotNumber || '';
            worksheet.getCell(`U${row}`).value = lote.currentQuantity !== undefined ? Number(lote.currentQuantity) : null;
            worksheet.getCell(`V${row}`).value = parseDate(lote.expirationDate);
        });
      } else if (category === 'medicamentos') {
        itemsToExport.forEach((item, index) => {
            const row = 13 + index;
            const lote = item.lotes[0] || {};

            worksheet.getCell(`A${row}`).value = parseDate(item.fechaRegistro || '');
            worksheet.getCell(`B${row}`).value = item.name;
            worksheet.getCell(`C${row}`).value = item.principioActivo;
            worksheet.getCell(`D${row}`).value = item.formaFarmaceutica;
            worksheet.getCell(`E${row}`).value = item.concentracion;
            worksheet.getCell(`F${row}`).value = item.presentacionComercial;
            worksheet.getCell(`G${row}`).value = item.registroInvima;
            worksheet.getCell(`H${row}`).value = lote.lotNumber || '';
            worksheet.getCell(`I${row}`).value = parseDate(lote.expirationDate);
            worksheet.getCell(`J${row}`).value = lote.currentQuantity !== undefined ? Number(lote.currentQuantity) : null;
        });
      } else if (category === 'varios') {
        itemsToExport.forEach((item, index) => {
            const row = 13 + index;
            const lote = item.lotes[0] || {};
            
            worksheet.getCell(`A${row}`).value = parseDate(item.fechaRegistro || '');
            worksheet.getCell(`B${row}`).value = item.name;
            worksheet.getCell(`C${row}`).value = item.presentacionComercial;
            worksheet.getCell(`D${row}`).value = item.serie;
            worksheet.getCell(`E${row}`).value = item.registroInvima;
            worksheet.getCell(`F${row}`).value = item.claseRiesgo;
            worksheet.getCell(`G${row}`).value = lote.lotNumber || '';
            worksheet.getCell(`H${row}`).value = lote.currentQuantity !== undefined ? Number(lote.currentQuantity) : null;
            worksheet.getCell(`I${row}`).value = parseDate(lote.expirationDate);
        });
      } else if (category === 'reactivos') {
        itemsToExport.forEach((item, index) => {
            const row = 13 + index;
            const lote = item.lotes[0] || {};
            
            worksheet.getCell(`A${row}`).value = parseDate(item.fechaRegistro || '');
            worksheet.getCell(`B${row}`).value = item.name;
            worksheet.getCell(`C${row}`).value = item.marca;
            worksheet.getCell(`D${row}`).value = item.presentacionComercial;
            worksheet.getCell(`E${row}`).value = item.registroInvima;
            worksheet.getCell(`F${row}`).value = item.claseRiesgo;
            worksheet.getCell(`G${row}`).value = item.vidaUtil;
            worksheet.getCell(`H${row}`).value = lote.lotNumber || '';
            worksheet.getCell(`I${row}`).value = lote.currentQuantity !== undefined ? Number(lote.currentQuantity) : null;
            worksheet.getCell(`J${row}`).value = parseDate(lote.expirationDate);
        });
      }

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${templateName.replace('.xlsx', '')}_${assignedVehicle.id}_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();

      toast({
        title: "Exportación Exitosa",
        description: `El archivo ${templateName} ha sido generado.`,
      });

    } catch (error) {
        console.error(`Error exporting ${category}:`, error);
        toast({
            variant: "destructive",
            title: "Error de Exportación",
            description: `No se pudo generar el archivo Excel. ${error instanceof Error ? error.message : 'Verifique la consola.'}`,
        });
    } finally {
        setIsExporting(false);
    }
  };


  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold font-headline">Gestión de Insumos (INVIMA)</h1>
        <p className="text-muted-foreground">Administre el inventario y controle las fechas de vencimiento.</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Buscar por nombre, lote, registro invima, marca..." 
          className="pl-10"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <Tabs defaultValue="dispositivos" onValueChange={(value) => setActiveTab(value as Category)}>
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
          {tabsConfig.map(tab => (
            <TabsTrigger key={tab.value} value={tab.value}>{tab.label}</TabsTrigger>
          ))}
        </TabsList>
        {tabsConfig.map(tab => (
          <TabsContent key={tab.value} value={tab.value}>
            <div className="flex justify-end mb-4 gap-2">
                <Button variant="outline" onClick={() => handleExport(tab.value as Category)} disabled={isLoading || isExporting}>
                  {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                  Exportar
                </Button>
              <Button onClick={() => handleAddClick(tab.value as Category)} disabled={isLoading}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Agregar Insumo
              </Button>
            </div>
            <DndContext sensors={sensors} collisionDetector={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={filteredInventory[tab.value as keyof typeof filteredInventory]?.map(i => i.id) || []} strategy={verticalListSortingStrategy}>
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12"></TableHead>
                        <TableHead>Ítem</TableHead>
                        <TableHead>Lotes</TableHead>
                        <TableHead>Vencimiento Próximo</TableHead>
                        <TableHead>Cantidad Total</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead className="text-right">Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoading ? (
                        <TableRow>
                            <TableCell colSpan={7} className="h-24 text-center">
                              <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                            </TableCell>
                          </TableRow>
                      ) : filteredInventory[tab.value as keyof typeof filteredInventory]?.length > 0 ? (
                        filteredInventory[tab.value as keyof typeof filteredInventory].map((supply) => (
                          <SortableTableRow key={supply.id} item={supply} category={tab.value as Category} handleEditClick={handleEditClick} />
                        ))
                      ) : (
                        <TableRow>
                            <TableCell colSpan={7} className="h-24 text-center">
                              No hay insumos que coincidan con la búsqueda.
                            </TableCell>
                          </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </SortableContext>
            </DndContext>
          </TabsContent>
        ))}
      </Tabs>
      <InvimaItemDialog 
        isOpen={isDialogOpen} 
        onOpenChange={(isOpen) => {
          setIsDialogOpen(isOpen);
          if (!isOpen) {
            setEditingItem(null);
          }
        }} 
        category={currentCategory} 
        itemToEdit={editingItem}
        onSave={handleSaveItem}
      />
    </div>
  );
}
