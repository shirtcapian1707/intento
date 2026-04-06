'use client';

import { useState, useMemo, useEffect } from 'react';
import * as ExcelJS from 'exceljs';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Button } from "@/components/ui/button";
import { PlusCircle, Download, Loader2, Search, Trash2 } from "lucide-react";
import { Input } from '@/components/ui/input';
import { InvimaItemDialog } from '@/components/auxiliary/InvimaItemDialog';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, query, where, getDocs, deleteDoc } from 'firebase/firestore';
import type { SupplyCategory, SupplyItem, InventoryLot, SupplyVariant, Vehicle } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { getVencimientoInfo } from '@/lib/status-helper';
import { tabInvimaList, tamInvimaList, InvimaTab } from '@/lib/invima-master-list';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";


const getFieldsForCategory = (categoryName?: string): ('common' | 'dispositivo' | 'medicamento' | 'reactivo' | 'vario')[] => {
    if (!categoryName) return ['common', 'vario'];
    const normalizedCat = categoryName.toLowerCase();
    if (normalizedCat.includes('dispositivo')) return ['common', 'dispositivo'];
    if (normalizedCat.includes('medicamento')) return ['common', 'medicamento'];
    if (normalizedCat.includes('reactivo')) return ['common', 'reactivo'];
    return ['common', 'vario'];
};

const normalizeString = (name?: string) => {
  if (!name) return '';
  return name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s/g, '');
}


export default function InvimaPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingVariant, setEditingVariant] = useState<SupplyVariant | null>(null);
  const [masterItemContext, setMasterItemContext] = useState<InvimaMasterItem | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('dispositivos');
  const [deleteAlert, setDeleteAlert] = useState<{ isOpen: boolean; variant: SupplyVariant | null }>({ isOpen: false, variant: null });


  const { firestore } = useFirebase();
  const { toast } = useToast();
  const { userProfile } = useAuth();
  
  const { data: vehicles, isLoading: isLoadingVehicles } = useCollection<Vehicle>(
    useMemoFirebase(() => (firestore ? collection(firestore, 'vehicles') : null), [firestore])
  );

  const assignedVehicle = useMemo(() => {
    if (!userProfile?.placa || !vehicles) {
        return { id: '', type: 'TAB', cardIdentifier: '', licensePlate: '' };
    }
    const vehicle = vehicles.find(v => v.licensePlate === userProfile.placa);
    return {
        id: userProfile.placa,
        type: vehicle?.vehicleType || 'TAB',
        cardIdentifier: vehicle?.cardIdentifier || '',
        licensePlate: vehicle?.licensePlate || ''
    };
  }, [userProfile, vehicles]);

  const { data: categories, isLoading: isLoadingCategories } = useCollection<SupplyCategory>(
    useMemoFirebase(() => firestore ? collection(firestore, 'supply_categories') : null, [firestore])
  );

  const itemsQuery = useMemoFirebase(() => {
    if (!firestore || !assignedVehicle.id) return null;
    return query(collection(firestore, 'supply_items'), where('placa', '==', assignedVehicle.id));
  }, [firestore, assignedVehicle.id]);
  const { data: supplyItems, isLoading: isLoadingItems } = useCollection<SupplyItem>(itemsQuery);

  const lotsQuery = useMemoFirebase(() => {
    if (!firestore || !assignedVehicle.id) return null;
    return query(collection(firestore, 'inventory_lots'), where('placa', '==', assignedVehicle.id));
  }, [firestore, assignedVehicle.id]);
  const { data: inventoryLots, isLoading: isLoadingLots } = useCollection<InventoryLot>(lotsQuery);

  const isLoading = isLoadingItems || isLoadingLots || isLoadingCategories || isLoadingVehicles;
  const masterList: InvimaTab[] = assignedVehicle.type === 'TAM' ? tamInvimaList : tabInvimaList;

  const categoryMap = useMemo(() => {
    if (!categories) return new Map<string, string>();
    return new Map(categories.map(c => [c.id, c.name]));
  }, [categories]);

  const enrichedSupplyItems = useMemo(() => {
      if (!supplyItems) return [];
      return supplyItems.map(item => {
        const lots = (inventoryLots || []).filter(l => l.supplyItemId === item.id);
        const categoryName = item.categoryName || categoryMap.get(item.supplyCategoryId);
        const enrichedItem: SupplyVariant = {
          ...item,
          categoryName: categoryName || 'Varios',
          lotes: lots
        };
        return enrichedItem;
      });
  }, [supplyItems, inventoryLots, categoryMap]);

  const handleAddVariantClick = (masterItem: InvimaMasterItem) => {
    setMasterItemContext(masterItem);
    setEditingVariant(null);
    setIsDialogOpen(true);
  };

  const handleEditVariantClick = (variant: SupplyVariant, masterItem: InvimaMasterItem) => {
    setMasterItemContext(masterItem);
    setEditingVariant(variant);
    setIsDialogOpen(true);
  };
  
  const handleDeleteVariant = async () => {
    if (!firestore || !deleteAlert.variant) {
      toast({ variant: 'destructive', title: 'Error', description: 'No se pudo eliminar la variante.' });
      setDeleteAlert({ isOpen: false, variant: null });
      return;
    }

    const variantToDelete = deleteAlert.variant;

    try {
      // 1. Delete all lots associated with the variant
      const lotDeletePromises = variantToDelete.lotes.map(lot =>
        deleteDoc(doc(firestore, 'inventory_lots', lot.id))
      );
      await Promise.all(lotDeletePromises);

      // 2. Delete the supply item (variant) itself
      await deleteDoc(doc(firestore, 'supply_items', variantToDelete.id));

      toast({
        title: "Variante Eliminada",
        description: `La variante "${variantToDelete.marca}" para "${variantToDelete.name}" ha sido eliminada.`,
      });

    } catch (error) {
      console.error("Error deleting variant:", error);
      toast({
        variant: "destructive",
        title: "Error al Eliminar",
        description: "No se pudo eliminar la variante y sus lotes. Revise los permisos de la base de datos.",
      });
    } finally {
      // Close the alert and refresh data
      setDeleteAlert({ isOpen: false, variant: null });
    }
  };

  const handleSaveItem = async (variantData: SupplyVariant) => {
    if (!firestore || !userProfile?.placa || !masterItemContext || !categories) return;

    const categoryNameToFind = masterItemContext.category;
    
    // Flexible category matching
    const findCategory = (name: string) => {
        const normalizedName = normalizeString(name);
        return categories.find(c => normalizeString(c.name) === normalizedName);
    };

    const categoryEntry = findCategory(categoryNameToFind);
    
    const fallbackCategory = findCategory('Varios') || categories[0];
    const supplyCategoryId = categoryEntry ? categoryEntry.id : fallbackCategory.id;
    const supplyCategoryName = categoryEntry ? categoryEntry.name : fallbackCategory.name;

    const { lotes, ...supplyItemDataFromForm } = variantData;

    const dataToSave: SupplyItem = {
      ...supplyItemDataFromForm,
      supplyCategoryId: supplyCategoryId,
      name: masterItemContext.name,
      categoryName: supplyCategoryName,
      placa: userProfile.placa,
    };

    const supplyItemRef = doc(firestore, 'supply_items', dataToSave.id);

    try {
      await setDoc(supplyItemRef, dataToSave, { merge: true });

      const lotPromises = lotes.map(lot => {
        const lotRef = doc(firestore, 'inventory_lots', lot.id);
        return setDoc(lotRef, { ...lot, supplyItemId: dataToSave.id, placa: userProfile.placa }, { merge: true });
      });
      await Promise.all(lotPromises);
      
      const originalLotes = editingVariant?.lotes || [];
      const lotsToDelete = originalLotes.filter(originalLot => !lotes.some(l => l.id === originalLot.id));
      const deletePromises = lotsToDelete.map(lot => deleteDoc(doc(firestore, 'inventory_lots', lot.id)));
      await Promise.all(deletePromises);

      toast({
        title: "Insumo Guardado",
        description: `La variante para "${masterItemContext.name}" ha sido guardada exitosamente.`
      });
      onOpenChange(false);

    } catch (error) {
       console.error("Error saving item:", error);
       toast({ variant: 'destructive', title: 'Error', description: 'No se pudo guardar el insumo.' });
    }
  };


  const onOpenChange = (isOpen: boolean) => {
    setIsDialogOpen(isOpen);
    if (!isOpen) {
      setEditingVariant(null);
      setMasterItemContext(null);
    }
  };
  
  const handleExport = async () => {
    if (!userProfile || !assignedVehicle.id || !enrichedSupplyItems) {
      toast({ variant: "destructive", title: "Error", description: "Datos no disponibles para exportar." });
      return;
    }

    const now = new Date();

    const masterListTab = masterList.find(tab => tab.id === activeTab);
    if (!masterListTab) {
        toast({ variant: 'destructive', title: 'Error', description: 'Categoría de reporte no encontrada.' });
        return;
    }
    
    const categoryNameForFilter = masterListTab.label;
    const templateFileName = {
        dispositivos: 'INVIMA.DISPOSITIVOS.MEDICOS.xlsx',
        medicamentos: 'INVIMA.MEDICAMENTOS.xlsx',
        varios: 'INVIMA.VARIOS.xlsx',
        reactivos: 'INVIMA.REACTIVOS.xlsx',
    }[activeTab];

    if (!templateFileName) return;

    // Create an order map from the master list for sorting
    const orderMap = new Map<string, number>();
    let orderIndex = 0;
    masterListTab.subcategories.forEach(sub => {
        sub.items.forEach(item => {
            orderMap.set(normalizeString(item.name), orderIndex++);
        });
    });

    const itemsToExport = enrichedSupplyItems
      .filter(item => normalizeString(item.categoryName) === normalizeString(categoryNameForFilter))
      .sort((a, b) => {
        const aName = normalizeString(a.name);
        const bName = normalizeString(b.name);
        
        const aOrder = orderMap.get(aName);
        const bOrder = orderMap.get(bName);

        // Both items are in the master list, sort by master list order
        if (aOrder !== undefined && bOrder !== undefined) {
            if (aOrder !== bOrder) {
                return aOrder - bOrder;
            }
            // If same master item, sort by brand (sub-sort for variants)
            return (a.marca || '').localeCompare(b.marca || '');
        }
        
        // One is in master list, one is not. Master list items come first.
        if (aOrder !== undefined) return -1;
        if (bOrder !== undefined) return 1;

        // Neither are in master list (other items). Sort alphabetically by name, then brand.
        if (aName !== bName) {
            return aName.localeCompare(bName);
        }
        return (a.marca || '').localeCompare(b.marca || '');
    });


    if (itemsToExport.length === 0) {
        toast({ variant: 'destructive', title: 'Sin Datos', description: `No hay insumos en la categoría '${categoryNameForFilter}' para exportar.`});
        return;
    }
    
    setIsExporting(true);

    try {
      const response = await fetch(`/templates/${templateFileName}`);
      if (!response.ok) throw new Error(`Plantilla no encontrada: ${templateFileName}`);
      
      const arrayBuffer = await response.arrayBuffer();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.worksheets[0];

      if (!worksheet) throw new Error("Hoja de cálculo no encontrada en la plantilla.");
      
      worksheet.getCell('B7').value = format(now, 'MMMM', { locale: es }).toUpperCase();
      worksheet.getCell('E7').value = now.getFullYear();
      worksheet.getCell('H7').value = assignedVehicle.cardIdentifier;
      worksheet.getCell('K7').value = userProfile?.codSds || '';
      worksheet.getCell('N7').value = assignedVehicle.licensePlate;
      worksheet.getCell('Q7').value = userProfile ? `${userProfile.firstName} ${userProfile.lastName}` : '';
      worksheet.getCell('U7').value = userProfile?.docNumber || '';

      let rowIndex = 0;
      const parseDate = (dateStr?: string) => {
        if (!dateStr || dateStr === 'N/A') return null;
        const date = new Date(dateStr + 'T00:00:00');
        return isNaN(date.getTime()) ? null : date;
      };

      for (const item of itemsToExport) {
        const lotsForItem = [...(item.lotes || [])];
        if (lotsForItem.length === 0) {
           lotsForItem.push({} as InventoryLot);
        }
        
        for(const lote of lotsForItem) {
          if (activeTab === 'dispositivos') {
              const row = 13 + rowIndex * 2;
              worksheet.getCell(`A${row}`).value = parseDate(item.fechaRegistro);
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
          } else if (activeTab === 'medicamentos') {
              const row = 13 + rowIndex * 2;
              worksheet.getCell('R7').value = userProfile ? `${userProfile.firstName} ${userProfile.lastName}` : '';
              worksheet.getCell('W7').value = userProfile?.docNumber || '';

              worksheet.getCell(`A${row}`).value = parseDate(item.fechaRegistro);
              worksheet.getCell(`C${row}`).value = item.name;
              worksheet.getCell(`F${row}`).value = item.principioActivo;
              worksheet.getCell(`I${row}`).value = item.formaFarmaceutica;
              worksheet.getCell(`L${row}`).value = item.concentracion;
              worksheet.getCell(`O${row}`).value = lote.lotNumber || '';
              worksheet.getCell(`Q${row}`).value = parseDate(lote.expirationDate);
              worksheet.getCell(`S${row}`).value = item.unitOfMeasure;
              worksheet.getCell(`T${row}`).value = item.presentacionComercial;
              worksheet.getCell(`V${row}`).value = item.registroInvima;
              worksheet.getCell(`X${row}`).value = lote.currentQuantity !== undefined ? Number(lote.currentQuantity) : null;
          } else if (activeTab === 'varios') {
              const row = 13 + rowIndex * 2;
              worksheet.getCell(`A${row}`).value = parseDate(item.fechaRegistro);
              worksheet.getCell(`C${row}`).value = item.name;
              worksheet.getCell(`I${row}`).value = item.presentacionComercial;
              worksheet.getCell(`L${row}`).value = item.serie;
              worksheet.getCell(`O${row}`).value = item.registroInvima;
              worksheet.getCell(`Q${row}`).value = item.claseRiesgo;
              worksheet.getCell(`S${row}`).value = lote.lotNumber || '';
              worksheet.getCell(`U${row}`).value = lote.currentQuantity !== undefined ? Number(lote.currentQuantity) : null;
              worksheet.getCell(`V${row}`).value = parseDate(lote.expirationDate);
          } else if (activeTab === 'reactivos') {
              const row = 13 + rowIndex * 2;
              worksheet.getCell(`A${row}`).value = parseDate(item.fechaRegistro);
              worksheet.getCell(`B${row}`).value = item.name;
              worksheet.getCell(`C${row}`).value = item.marca;
              worksheet.getCell(`D${row}`).value = item.presentacionComercial;
              worksheet.getCell(`E${row}`).value = item.registroInvima;
              worksheet.getCell(`F${row}`).value = item.claseRiesgo;
              worksheet.getCell(`G${row}`).value = item.vidaUtil;
              worksheet.getCell(`H${row}`).value = lote.lotNumber || '';
              worksheet.getCell(`I${row}`).value = lote.currentQuantity !== undefined ? Number(lote.currentQuantity) : null;
              worksheet.getCell(`J${row}`).value = parseDate(lote.expirationDate);
          }
          rowIndex++;
        }
      }

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${templateFileName.replace('.xlsx', '')}_${assignedVehicle.id}_${now.toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
      toast({ title: "Exportación Exitosa" });

    } catch (error) {
        console.error(`Error exporting ${activeTab}:`, error);
        toast({ variant: "destructive", title: "Error de Exportación", description: (error as Error).message });
    } finally {
        setIsExporting(false);
    }
  };
  
  const renderContent = () => {
    if (isLoading) {
      return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    const currentTab = masterList.find(tab => tab.id === activeTab);
    if (!currentTab) return <p>Categoría no encontrada.</p>;
    
    const dbItemsForCategory = enrichedSupplyItems.filter(item => {
      return normalizeString(item.categoryName) === normalizeString(currentTab.label);
    });

    const masterItemNames = new Set(currentTab.subcategories.flatMap(sub => sub.items.map(item => normalizeString(item.name))));
    
    const otherItemsFromDB = dbItemsForCategory.filter(item => !masterItemNames.has(normalizeString(item.name)));

    const otherItemsByName = otherItemsFromDB.reduce((acc, item) => {
        const name = item.name;
        if (!acc[name]) {
            acc[name] = { master: { name: name, category: item.categoryName as any, fields: getFieldsForCategory(item.categoryName)}, variants: [] };
        }
        acc[name].variants.push(item);
        return acc;
    }, {} as Record<string, {master: InvimaMasterItem, variants: SupplyVariant[]}>);

    let subcategoriesToRender = [...currentTab.subcategories];

    const filteredSubcategories = subcategoriesToRender.map(sub => ({
      ...sub,
      items: sub.items.filter(item => item.name.toLowerCase().includes(searchTerm.toLowerCase()))
    })).filter(sub => sub.items.length > 0);

    const otherItemsFiltered = Object.values(otherItemsByName).filter(group => group.master.name.toLowerCase().includes(searchTerm.toLowerCase()));

    return (
      <Accordion type="multiple" defaultValue={[...filteredSubcategories.map(sub => sub.name), 'otros-insumos-registrados']} className="w-full space-y-4">
        {filteredSubcategories.map((subcategory) => (
          <AccordionItem value={subcategory.name} key={subcategory.name} className="border-b-0">
            <AccordionTrigger className="text-lg font-headline px-4 py-3 bg-muted/50 rounded-md hover:no-underline">
              {subcategory.name}
            </AccordionTrigger>
            <AccordionContent className="pt-4 space-y-4">
              {subcategory.items.map((masterItem) => {
                const variants = enrichedSupplyItems.filter(v => normalizeString(v.name) === normalizeString(masterItem.name));
                return (
                  <Card key={masterItem.name} className="bg-card/50">
                    <CardHeader>
                      <div className="flex justify-between items-center">
                        <CardTitle>{masterItem.name}</CardTitle>
                        <Button size="sm" onClick={() => handleAddVariantClick(masterItem)}>
                           <PlusCircle className="mr-2 h-4 w-4" /> Añadir Variante
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {variants.length > 0 ? variants.map((variant) => {
                        const totalStock = variant.lotes.reduce((sum, l) => sum + l.currentQuantity, 0);
                        const { variant: badgeVariant, label } = getVencimientoInfo(variant.lotes);
                        return (
                          <div key={variant.id} className="border rounded-lg p-3 flex justify-between items-center">
                            <div>
                              <p className="font-semibold">{variant.marca || 'Marca sin especificar'}</p>
                              <p className="text-sm text-muted-foreground">
                                Registro INVIMA: {variant.registroInvima || 'N/A'} | Lotes: {variant.lotes.length}
                              </p>
                            </div>
                            <div className="flex items-center gap-4">
                               <div className="text-right">
                                  <p className="font-bold text-lg">{totalStock}</p>
                                  <Badge variant={badgeVariant}>{label}</Badge>
                               </div>
                               <div className="flex flex-col gap-1">
                                <Button variant="outline" size="sm" onClick={() => handleEditVariantClick(variant, masterItem)}>
                                  Gestionar
                                </Button>
                                <Button variant="destructive" size="sm" onClick={() => setDeleteAlert({ isOpen: true, variant: variant })}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                               </div>
                            </div>
                          </div>
                        );
                      }) : <p className="text-sm text-muted-foreground">No hay variantes registradas para este insumo.</p>}
                    </CardContent>
                  </Card>
                );
              })}
            </AccordionContent>
          </AccordionItem>
        ))}

        {otherItemsFiltered.length > 0 && (
            <AccordionItem value="otros-insumos-registrados" className="border-b-0">
                <AccordionTrigger className="text-lg font-headline px-4 py-3 bg-amber-100 dark:bg-amber-900/50 rounded-md hover:no-underline text-amber-800 dark:text-amber-200">
                    Otros Insumos Registrados
                </AccordionTrigger>
                <AccordionContent className="pt-4 space-y-4">
                    {otherItemsFiltered.map(({ master, variants }) => (
                         <Card key={master.name} className="bg-card/50">
                            <CardHeader>
                                <div className="flex justify-between items-center">
                                    <CardTitle>{master.name}</CardTitle>
                                    <Button size="sm" onClick={() => handleAddVariantClick(master)}>
                                        <PlusCircle className="mr-2 h-4 w-4" /> Añadir Variante
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {variants.map((variant) => {
                                    const totalStock = variant.lotes.reduce((sum, l) => sum + l.currentQuantity, 0);
                                    const { variant: badgeVariant, label } = getVencimientoInfo(variant.lotes);
                                    return (
                                        <div key={variant.id} className="border rounded-lg p-3 flex justify-between items-center">
                                            <div>
                                                <p className="font-semibold">{variant.marca || 'Marca sin especificar'}</p>
                                                <p className="text-sm text-muted-foreground">
                                                Registro INVIMA: {variant.registroInvima || 'N/A'} | Lotes: {variant.lotes.length}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-4">
                                                <div className="text-right">
                                                    <p className="font-bold text-lg">{totalStock}</p>
                                                    <Badge variant={badgeVariant}>{label}</Badge>
                                                </div>
                                                <div className="flex flex-col gap-1">
                                                    <Button variant="outline" size="sm" onClick={() => handleEditVariantClick(variant, master)}>
                                                        Gestionar
                                                    </Button>
                                                     <Button variant="destructive" size="sm" onClick={() => setDeleteAlert({ isOpen: true, variant: variant })}>
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </CardContent>
                        </Card>
                    ))}
                </AccordionContent>
            </AccordionItem>
        )}
      </Accordion>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold font-headline">Gestión de Insumos (INVIMA) - Móvil {userProfile?.placa}</h1>
        <p className="text-muted-foreground">Administre el inventario y controle las fechas de vencimiento.</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Buscar por nombre de insumo..." 
          className="pl-10"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
         <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <TabsList>
                {masterList.map(tab => (
                    <TabsTrigger key={tab.id} value={tab.id}>{tab.label}</TabsTrigger>
                ))}
            </TabsList>
            <div className="flex gap-2 self-end sm:self-center">
              <Button variant="outline" onClick={handleExport} disabled={isLoading || isExporting}>
                {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                Exportar Pestaña
              </Button>
            </div>
        </div>
        <TabsContent value="dispositivos">{renderContent()}</TabsContent>
        <TabsContent value="medicamentos">{renderContent()}</TabsContent>
        <TabsContent value="varios">{renderContent()}</TabsContent>
        <TabsContent value="reactivos">{renderContent()}</TabsContent>
      </Tabs>
      
      <InvimaItemDialog 
        isOpen={isDialogOpen} 
        onOpenChange={onOpenChange} 
        masterItem={masterItemContext}
        variantToEdit={editingVariant}
        onSave={handleSaveItem}
      />

       <AlertDialog open={deleteAlert.isOpen} onOpenChange={(isOpen) => setDeleteAlert({ ...deleteAlert, isOpen })}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>¿Está absolutamente seguro?</AlertDialogTitle>
                <AlertDialogDescription>
                    Esta acción no se puede deshacer. Se eliminará permanentemente la variante
                    <strong className="font-bold"> {deleteAlert.variant?.marca}</strong> para el insumo <strong className="font-bold">{deleteAlert.variant?.name}</strong> y todos sus lotes asociados ({deleteAlert.variant?.lotes?.length || 0} lotes).
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setDeleteAlert({ isOpen: false, variant: null })}>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteVariant} className="bg-destructive hover:bg-destructive/90">Confirmar Eliminación</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
