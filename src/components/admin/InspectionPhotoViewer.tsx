'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { CameraOff } from 'lucide-react';

interface InspectionPhotoViewerProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  imageUrls: (string | null)[];
  vehicleIdentifier: string;
}

export function InspectionPhotoViewer({
  isOpen,
  onOpenChange,
  imageUrls,
  vehicleIdentifier,
}: InspectionPhotoViewerProps) {
  const validImages = imageUrls.filter((url): url is string => url !== null && url !== '');

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Evidencia Fotográfica - {vehicleIdentifier}</DialogTitle>
          <DialogDescription>
            Fotos subidas durante la inspección preoperacional.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          {validImages.length > 0 ? (
            <Carousel
              opts={{
                align: 'start',
              }}
              className="w-full"
            >
              <CarouselContent>
                {validImages.map((url, index) => (
                  <CarouselItem key={index} className="md:basis-1/2 lg:basis-1/3">
                    <div className="p-1">
                      <Card>
                        <CardContent className="flex aspect-square items-center justify-center p-0 relative">
                           <Image
                              src={url}
                              alt={`Evidencia ${index + 1}`}
                              fill
                              className="object-cover rounded-lg"
                              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                            />
                        </CardContent>
                      </Card>
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselPrevious />
              <CarouselNext />
            </Carousel>
          ) : (
            <div className="flex flex-col items-center justify-center h-40 rounded-md border border-dashed text-muted-foreground">
                <CameraOff className="h-10 w-10" />
                <p className="mt-4">No se encontraron imágenes para esta inspección.</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
