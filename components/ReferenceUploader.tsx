import React, { useRef, useState } from 'react';
import { Upload, X, User } from 'lucide-react';
import { ReferenceImage } from '../types';

interface ReferenceUploaderProps {
  images: ReferenceImage[];
  onImagesChange: (images: ReferenceImage[]) => void;
}

export const ReferenceUploader: React.FC<ReferenceUploaderProps> = ({ images, onImagesChange }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(Array.from(e.target.files));
    }
  };

  const processFiles = async (files: File[]) => {
    const remainingSlots = 3 - images.length;
    if (remainingSlots <= 0) return;

    const filesToProcess = files.slice(0, remainingSlots);

    // Create promises for reading files to ensure we have all data before updating state
    // This prevents race conditions where 'images' prop is stale in consecutive callbacks
    const filePromises = filesToProcess.map(file => {
      return new Promise<ReferenceImage>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          resolve({
            id: Date.now().toString() + Math.random(), // Unique ID
            data: reader.result as string
          });
        };
        reader.readAsDataURL(file);
      });
    });

    const newImages = await Promise.all(filePromises);
    onImagesChange([...images, ...newImages]);
  };

  const removeImage = (id: string) => {
    const newImages = images.filter(img => img.id !== id);
    onImagesChange(newImages);
  };

  const clearAll = () => {
    onImagesChange([]);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(Array.from(e.dataTransfer.files));
    }
  };

  return (
    <div className="w-full space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-banana-400 font-display text-lg flex items-center gap-2">
          <User className="w-5 h-5" />
          Reference Face (Max 3)
        </h3>
        {images.length > 0 && (
          <button 
            onClick={clearAll}
            className="text-xs text-gray-400 hover:text-white underline transition-colors"
          >
            Clear References
          </button>
        )}
      </div>

      {/* Grid Area */}
      <div className="grid grid-cols-3 gap-4">
        {images.map((img) => (
          <div key={img.id} className="relative group aspect-[3/4] rounded-xl overflow-hidden border border-gray-700 shadow-lg animate-in fade-in zoom-in duration-300">
            <img src={img.data} alt="Reference" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <button 
                onClick={() => removeImage(img.id)}
                className="p-2 bg-red-500/80 rounded-full text-white hover:bg-red-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {images.length < 3 && (
          <div 
            onClick={() => fileInputRef.current?.click()}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`
              aspect-[3/4] rounded-xl border-2 border-dashed 
              transition-all cursor-pointer flex flex-col items-center justify-center gap-2 group
              ${images.length === 0 ? 'col-span-3 sm:col-span-1' : ''}
              ${isDragging 
                ? 'border-banana-400 bg-banana-500/10 scale-[1.02]' 
                : 'border-gray-700 hover:border-banana-400 hover:bg-gray-800/50'
              }
            `}
          >
            <div className={`
              p-3 rounded-full transition-colors
              ${isDragging ? 'bg-banana-500 text-black' : 'bg-gray-800 group-hover:bg-banana-500/10 text-gray-400 group-hover:text-banana-400'}
            `}>
              <Upload className="w-6 h-6" />
            </div>
            <span className={`
              text-xs font-medium transition-colors
              ${isDragging ? 'text-banana-400' : 'text-gray-500 group-hover:text-gray-300'}
            `}>
              {isDragging ? 'Drop to Upload' : 'Upload / Drop Face'}
            </span>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              multiple 
              onChange={handleFileChange} 
            />
          </div>
        )}
      </div>
      
      {images.length === 0 && (
        <div className="text-xs text-gray-500 text-center py-2">
          Upload clean, well-lit photos of the face.
        </div>
      )}
    </div>
  );
};