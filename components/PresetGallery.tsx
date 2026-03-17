
import React, { useRef, useState } from 'react';
import { Plus, Trash2, Image as ImageIcon, Upload, Save, FolderInput } from 'lucide-react';
import { Preset } from '../types';

interface PresetGalleryProps {
  presets: Preset[];
  onSelect: (imageData: string) => void;
  onAdd: (files: File[]) => void;
  onDelete: (id: string) => void;
  onRestore: (presets: Preset[]) => void;
  isFull: boolean;
}

const MAX_PRESETS = 100;

export const PresetGallery: React.FC<PresetGalleryProps> = ({ 
    presets, 
    onSelect, 
    onAdd, 
    onDelete,
    onRestore,
    isFull 
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onAdd(Array.from(e.target.files));
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleExport = () => {
      if (presets.length === 0) return;
      const blob = new Blob([JSON.stringify(presets)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `nano-banana-presets-${new Date().toISOString().slice(0,10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
  };

  const handleImportClick = () => {
    importInputRef.current?.click();
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const importedData = JSON.parse(ev.target?.result as string);
        if (!Array.isArray(importedData)) throw new Error("Invalid format");
        const validPresets: Preset[] = importedData.filter((p: any) => p.id && p.data && p.timestamp);
        onRestore(validPresets);
      } catch (err) {
        console.error("Import failed", err);
        alert("Failed to import. Invalid JSON file.");
      }
    };
    reader.readAsText(file);
    if (importInputRef.current) importInputRef.current.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (presets.length < MAX_PRESETS) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onAdd(Array.from(e.dataTransfer.files));
    }
  };

  return (
    <div 
      className={`h-full flex flex-col space-y-4 relative transition-colors duration-200 rounded-xl ${isDragging ? 'bg-neon-pink/10 ring-2 ring-neon-pink ring-inset' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
       <div className="flex items-center justify-between border-b border-white/10 pb-2 px-1">
          <h2 className="text-lg font-display font-bold text-neon-pink flex items-center gap-2">
            <ImageIcon className="w-5 h-5" />
            My Presets
          </h2>
          <span className={`text-xs px-2 py-1 rounded-full ${presets.length >= MAX_PRESETS ? 'bg-red-900/50 text-red-200' : 'bg-black/50 text-gray-400'}`}>
            {presets.length}/{MAX_PRESETS}
          </span>
        </div>

      {isDragging && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-dark-900/90 backdrop-blur-sm rounded-[32px] border-2 border-dashed border-neon-pink pointer-events-none">
          <div className="flex flex-col items-center text-neon-pink animate-bounce">
            <Upload className="w-10 h-10 mb-2" />
            <span className="font-bold">Drop or Paste (Ctrl+V)</span>
          </div>
        </div>
      )}

      {/* Grid */}
      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar pl-1">
        <div className="grid grid-cols-3 gap-2 pb-4">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={presets.length >= MAX_PRESETS}
            className={`
              aspect-square rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center gap-1 group
              ${presets.length >= MAX_PRESETS 
                ? 'border-white/10 opacity-50 cursor-not-allowed' 
                : 'border-white/20 hover:border-neon-pink hover:bg-white/5 cursor-pointer'
              }
            `}
          >
            <div className={`
              p-1.5 rounded-full transition-colors
              ${presets.length >= MAX_PRESETS ? 'bg-white/5 text-gray-600' : 'bg-white/10 group-hover:bg-neon-pink text-gray-400 group-hover:text-white'}
            `}>
              <Plus className="w-4 h-4" />
            </div>
            <span className="text-[10px] text-gray-500 group-hover:text-gray-300">
              Add
            </span>
          </button>
          <input type="file" ref={fileInputRef} className="hidden" accept="image/*" multiple onChange={handleFileChange} />

          {presets.map((preset) => (
            <div
              key={preset.id}
              onClick={() => !isFull && onSelect(preset.data)}
              className={`
                group relative aspect-square rounded-2xl overflow-hidden border border-white/10 
                transition-all duration-200
                ${isFull 
                  ? 'opacity-50 cursor-not-allowed grayscale-[0.5]' 
                  : 'hover:border-neon-pink hover:shadow-[0_0_15px_rgba(236,72,153,0.4)] cursor-pointer active:scale-95'
                }
              `}
            >
              <img src={preset.data} alt="Preset" className="w-full h-full object-cover" loading="lazy" />
              
              <button
                onClick={(e) => { e.stopPropagation(); onDelete(preset.id); }}
                className="absolute top-1 right-1 p-1 bg-black/60 text-white hover:bg-red-500 hover:text-white rounded-full opacity-0 group-hover:opacity-100 transition-all duration-200 z-10 transform hover:scale-110"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>
      
      <div className="border-t border-white/10 pt-3 flex gap-2">
         <button 
           onClick={handleExport}
           className="flex-1 flex items-center justify-center gap-2 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-medium text-gray-300 transition-colors"
         >
           <Save className="w-3 h-3" /> Backup
         </button>
         
         <button 
           onClick={handleImportClick}
           className="flex-1 flex items-center justify-center gap-2 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-medium text-gray-300 transition-colors"
         >
           <FolderInput className="w-3 h-3" /> Restore
         </button>
         <input type="file" ref={importInputRef} className="hidden" accept=".json" onChange={handleImportFile} />
      </div>
    </div>
  );
};
