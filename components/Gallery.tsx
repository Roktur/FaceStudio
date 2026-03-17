
import React, { useState, useEffect } from 'react';
import { Download, Copy, RefreshCw, Trash2, X, Maximize2, ClipboardCopy } from 'lucide-react';
import { GeneratedImage } from '../types';

interface GalleryProps {
  images: GeneratedImage[];
  onReusePrompt: (prompt: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export const Gallery: React.FC<GalleryProps> = ({ images, onReusePrompt, onDelete, onClearAll }) => {
  const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (selectedImage) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [selectedImage]);

  if (images.length === 0) return null;

  const handleDownload = (url: string, id: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `generation-${id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyPrompt = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const handleCopyImage = async (url: string, id: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      await navigator.clipboard.write([
        new ClipboardItem({
          [blob.type]: blob,
        }),
      ]);
      setCopyFeedback(id);
      setTimeout(() => setCopyFeedback(null), 2000);
    } catch (err) {
      console.error("Failed to copy image to clipboard", err);
      alert("Failed to copy image. Browser may not support this action.");
    }
  };

  // Enable dragging to Desktop/Photoshop/Other Browsers
  const handleDragStart = (e: React.DragEvent, img: GeneratedImage) => {
    // 0. Allow all effects (copy, move, link) to ensure broad compatibility
    e.dataTransfer.effectAllowed = 'all';
    
    // 1. DownloadURL (Chrome/Edge specific for dragging to desktop/folder)
    // Format: mime:filename:url
    const filename = `generation-${img.id}.png`;
    e.dataTransfer.setData('DownloadURL', `image/png:${filename}:${img.url}`);
    
    // 2. Standard URI list (For browser address bars/tabs)
    e.dataTransfer.setData('text/uri-list', img.url);
    
    // 3. REMOVED text/plain to fix Telegram/Messenger issues
    // e.dataTransfer.setData('text/plain', img.url); 

    // 4. HTML Image tag (For rich text editors/Word/Docs)
    // Use proper sizing styles to avoid giant images on drop
    e.dataTransfer.setData('text/html', `<img src="${img.url}" alt="${img.prompt}" style="max-width: 100%; display: block;" />`);
    
    // 5. Visual feedback
    const target = e.target as HTMLImageElement;
    if (target && target.src) {
       // Center the drag image
       e.dataTransfer.setDragImage(target, target.clientWidth / 2, target.clientHeight / 2);
    }
  };

  return (
    <>
      <div className="w-full mt-12 space-y-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-2">
          <h2 className="text-2xl font-display font-bold text-neon-blue">
            Studio Gallery
          </h2>
          <button 
            onClick={onClearAll}
            className="text-xs text-gray-400 hover:text-red-400 underline transition-colors"
          >
            Clear Gallery
          </button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {images.map((img) => (
            <div key={img.id} className="group bg-white/5 border border-white/10 rounded-2xl overflow-hidden flex flex-col transition-transform hover:-translate-y-1 duration-300 hover:shadow-[0_0_20px_rgba(0,240,255,0.15)]">
              {/* Image Container */}
              <div 
                className="relative aspect-square overflow-hidden bg-black/40 cursor-grab active:cursor-grabbing"
                onClick={() => setSelectedImage(img)}
              >
                <img 
                  src={img.url} 
                  alt={img.prompt} 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  loading="lazy"
                  draggable={true}
                  onDragStart={(e) => handleDragStart(e, img)}
                />
                
                {/* Hover Overlay - pointer-events-none allows dragging the image underneath */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-4 pointer-events-none">
                  {/* Buttons Wrapper - Restore pointer events for buttons */}
                  <div className="flex gap-2 pointer-events-auto">
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleCopyImage(img.url, img.id); }}
                      className={`p-2 backdrop-blur-md rounded-lg text-white transition-colors ${copyFeedback === img.id ? 'bg-green-500 hover:bg-green-600' : 'bg-white/10 hover:bg-neon-blue hover:text-black'}`}
                      title="Copy Image to Clipboard (Ctrl+V in Telegram)"
                    >
                      <ClipboardCopy className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleDownload(img.url, img.id); }}
                      className="p-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-neon-pink hover:text-white transition-colors"
                      title="Download"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                     <button 
                      onClick={(e) => { e.stopPropagation(); onDelete(img.id); }}
                      className="p-2 bg-white/10 backdrop-blur-md rounded-lg text-red-400 hover:bg-red-500 hover:text-white transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="p-2 text-white/50">
                    <Maximize2 className="w-5 h-5" />
                  </div>
                </div>
              </div>
              
              {/* Info & Actions */}
              <div className="p-4 flex flex-col flex-grow">
                <p className="text-xs text-gray-400 line-clamp-2 mb-4 font-mono min-h-[2.5em]">
                  {img.prompt}
                </p>
                
                <div className="mt-auto flex items-center gap-2">
                  <button 
                    onClick={() => onReusePrompt(img.prompt)}
                    className="flex-1 flex items-center justify-center gap-2 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-xs font-medium text-gray-300 transition-colors"
                  >
                    <RefreshCw className="w-3 h-3" /> Reuse
                  </button>
                  <button 
                    onClick={() => handleCopyPrompt(img.prompt)}
                    className="flex-1 flex items-center justify-center gap-2 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-xs font-medium text-gray-300 transition-colors"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Fullscreen Modal / Lightbox */}
      {selectedImage && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-md p-4 animate-in fade-in duration-200"
          onClick={() => setSelectedImage(null)}
        >
          <button 
            onClick={() => setSelectedImage(null)}
            className="absolute top-4 right-4 sm:top-8 sm:right-8 text-gray-400 hover:text-neon-pink transition-colors p-2 bg-white/10 rounded-full hover:bg-white/20 z-10"
          >
            <X className="w-8 h-8" />
          </button>

          <div 
            className="relative max-w-7xl w-full h-full flex flex-col items-center justify-center pointer-events-none"
          >
            {/* Draggable Fullscreen Image */}
            <img 
              src={selectedImage.url} 
              alt={selectedImage.prompt} 
              className="max-h-[85vh] w-auto max-w-full object-contain rounded-md shadow-[0_0_50px_rgba(168,85,247,0.3)] pointer-events-auto cursor-grab active:cursor-grabbing"
              onClick={(e) => e.stopPropagation()}
              draggable={true}
              onDragStart={(e) => handleDragStart(e, selectedImage)} 
            />
            
            <div className="mt-6 flex flex-col items-center gap-3 pointer-events-auto animate-in slide-in-from-bottom-4 fade-in duration-300">
               <p className="text-gray-300 font-mono text-sm text-center max-w-2xl line-clamp-2 bg-black/50 px-6 py-2 rounded-full backdrop-blur-sm border border-white/10">
                 {selectedImage.prompt}
               </p>
               <div className="flex gap-3">
                 <button 
                    onClick={(e) => { e.stopPropagation(); handleCopyImage(selectedImage.url, selectedImage.id); }}
                    className={`flex items-center gap-2 px-6 py-2 rounded-full font-bold transition-colors border ${copyFeedback === selectedImage.id ? 'bg-green-500 border-green-500 text-white' : 'bg-white/10 border-white/20 text-white hover:bg-white/20'}`}
                 >
                   <ClipboardCopy className="w-4 h-4" /> {copyFeedback === selectedImage.id ? 'Copied!' : 'Copy Image'}
                 </button>
                 <button 
                   onClick={(e) => { e.stopPropagation(); handleDownload(selectedImage.url, selectedImage.id); }}
                   className="flex items-center gap-2 px-6 py-2 bg-neon-blue rounded-full text-black font-bold hover:bg-neon-blue/80 transition-colors border border-neon-blue shadow-[0_0_15px_rgba(0,240,255,0.4)]"
                 >
                   <Download className="w-4 h-4" /> Download
                 </button>
               </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
