import React, { useState, useRef, useEffect } from 'react';
import { X, Upload, Zap, ArrowRight, Download, AlertCircle } from 'lucide-react';
import { upscaleBananaImage } from '../services/geminiService';

interface UpscaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialImage?: string | null; // Base64
}

export const UpscaleModal: React.FC<UpscaleModalProps> = ({ isOpen, onClose, initialImage }) => {
  const [inputImage, setInputImage] = useState<string | null>(null);
  const [outputImage, setOutputImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      if (initialImage) {
        setInputImage(initialImage);
        setOutputImage(null);
        setError(null);
      }
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen, initialImage]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setInputImage(reader.result as string);
      setOutputImage(null);
      setError(null);
    };
    reader.readAsDataURL(file);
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
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleUpscale = async () => {
    if (!inputImage) return;
    
    setIsProcessing(true);
    setError(null);
    
    try {
      const result = await upscaleBananaImage(inputImage);
      setOutputImage(result);
    } catch (err: any) {
      setError(err.message || "Upscaling failed.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!outputImage) return;
    const link = document.createElement('a');
    link.href = outputImage;
    link.download = `nano-banana-upscaled-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl bg-dark-900 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-800 bg-dark-800/50">
          <h2 className="text-2xl font-display font-bold text-white flex items-center gap-2">
            <Zap className="w-6 h-6 text-banana-400 fill-current" />
            Upscale Studio <span className="text-xs bg-banana-500 text-black px-2 py-0.5 rounded-md font-mono">x2</span>
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 bg-gradient-to-b from-dark-900 to-black">
          
          {/* Input Area */}
          {!inputImage && (
            <div 
              onClick={() => fileInputRef.current?.click()}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`
                w-full h-64 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all
                ${isDragging ? 'border-banana-400 bg-banana-500/10' : 'border-gray-700 hover:border-gray-500 hover:bg-gray-800/30'}
              `}
            >
              <Upload className={`w-12 h-12 mb-4 ${isDragging ? 'text-banana-400' : 'text-gray-500'}`} />
              <p className="text-gray-300 font-medium">Click to upload or drag image here</p>
              <p className="text-sm text-gray-500 mt-2">Supports PNG, JPG, WEBP</p>
              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
            </div>
          )}

          {/* Processing Area */}
          {inputImage && (
            <div className="flex flex-col lg:flex-row gap-6 items-center justify-center h-full">
              
              {/* Original */}
              <div className="flex-1 w-full flex flex-col gap-3">
                <div className="flex justify-between items-center">
                    <span className="text-sm font-mono text-gray-400">Original</span>
                    <button onClick={() => { setInputImage(null); setOutputImage(null); }} className="text-xs text-red-400 hover:underline">Change</button>
                </div>
                <div className="relative aspect-square rounded-xl overflow-hidden border border-gray-700 bg-black/50">
                  <img src={inputImage} alt="Original" className="w-full h-full object-contain" />
                </div>
              </div>

              {/* Action / Arrow */}
              <div className="flex flex-col items-center gap-4 z-10">
                {!outputImage && (
                    <button
                    onClick={handleUpscale}
                    disabled={isProcessing}
                    className={`
                        group relative px-6 py-6 rounded-full flex items-center justify-center transition-all
                        ${isProcessing ? 'bg-gray-800 cursor-wait' : 'bg-banana-500 hover:bg-banana-400 hover:scale-110 hover:shadow-[0_0_30px_rgba(234,179,8,0.3)]'}
                    `}
                    >
                    {isProcessing ? (
                        <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                        <ArrowRight className="w-8 h-8 text-black" />
                    )}
                    </button>
                )}
              </div>

              {/* Result */}
              <div className="flex-1 w-full flex flex-col gap-3">
                <span className="text-sm font-mono text-banana-400">Upscaled x2 Result</span>
                <div className={`relative aspect-square rounded-xl overflow-hidden border border-gray-700 bg-black/50 flex items-center justify-center ${!outputImage ? 'border-dashed' : ''}`}>
                  {outputImage ? (
                    <img src={outputImage} alt="Upscaled" className="w-full h-full object-contain animate-in zoom-in duration-500" />
                  ) : (
                    <div className="text-center p-8 opacity-30">
                        <Zap className="w-12 h-12 mx-auto mb-2" />
                        <p className="text-sm">Waiting for upscale...</p>
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}

          {error && (
             <div className="mt-6 bg-red-900/20 border border-red-800 text-red-400 p-4 rounded-xl text-center flex items-center justify-center gap-2">
                <AlertCircle className="w-5 h-5" />
                {error}
             </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-gray-800 bg-dark-800/50 flex justify-end gap-4">
          <button onClick={onClose} className="px-6 py-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
            Close
          </button>
          {outputImage && (
            <button 
                onClick={handleDownload}
                className="px-6 py-2 rounded-lg bg-banana-500 text-black font-bold hover:bg-banana-400 transition-colors flex items-center gap-2"
            >
                <Download className="w-4 h-4" /> Download Upscaled
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
