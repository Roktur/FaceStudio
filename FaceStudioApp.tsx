import React, { useState, useEffect, useRef } from 'react';
import { generateBananaImage } from './services/geminiService';
import { ReferenceImage, GeneratedImage, Preset } from './types';
import { ChevronLeft, MoreVertical, Heart, Bookmark, Copy, Download, RefreshCw, Send, Plus, Mic, Image as ImageIcon, X, Zap, Trash2 } from 'lucide-react';
import { db } from './utils/db';

const ASPECT_RATIOS = [
  { value: '1:1', label: '1:1', desc: 'Square' },
  { value: '9:16', label: '9:16', desc: 'Stories' },
  { value: '16:9', label: '16:9', desc: 'Landscape' },
  { value: '3:4', label: '3:4', desc: 'Portrait' }
];

const IMAGE_SIZES = [
  { value: '512px', label: '512px', desc: 'Fast' },
  { value: '1K', label: '1K', desc: 'Standard' },
  { value: '2K', label: '2K', desc: 'High' },
  { value: '4K', label: '4K', desc: 'Ultra' }
];

const getAspectClass = (ratio?: string) => {
  switch (ratio) {
    case '1:1': return 'aspect-square';
    case '9:16': return 'aspect-[9/16]';
    case '16:9': return 'aspect-video';
    case '3:4': return 'aspect-[3/4]';
    default: return 'aspect-[4/5]';
  }
};

const FaceStudioApp: React.FC = () => {
  // --- State ---
  const [references, setReferences] = useState<ReferenceImage[]>([]);
  const [prompt, setPrompt] = useState('');
  const [history, setHistory] = useState<GeneratedImage[]>([]);
  const [imageCount, setImageCount] = useState<number>(1);
  const [aspectRatio, setAspectRatio] = useState<string>('1:1');
  const [imageSize, setImageSize] = useState<string>('1K');
  const [enlargedImage, setEnlargedImage] = useState<GeneratedImage | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState('gemini-3.1-flash-image-preview');
  const [hasApiKey, setHasApiKey] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // --- Initial Load ---
  useEffect(() => {
    const checkKey = async () => {
      const win = window as any;
      if (win.aistudio && win.aistudio.hasSelectedApiKey) {
        const has = await win.aistudio.hasSelectedApiKey();
        setHasApiKey(has);
      } else {
        setHasApiKey(true);
      }
    };
    checkKey();

    const loadData = async () => {
      try {
        const savedHistory = await db.history.getAll();
        setHistory(savedHistory);
      } catch (e) {
        console.error("Failed to load DB data", e);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEnlargedImage(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // --- Actions ---
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      const newRefsPromises = files.map(file => {
        return new Promise<ReferenceImage>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            resolve({
              id: Date.now().toString() + Math.random(),
              data: reader.result as string
            });
          };
          reader.readAsDataURL(file);
        });
      });

      Promise.all(newRefsPromises).then(newRefs => {
        setReferences(prev => [...prev, ...newRefs].slice(0, 4)); // Max 4 references
      });
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError("Please enter a prompt.");
      return;
    }
    if (references.length === 0) {
      setError("Please upload at least one reference face.");
      return;
    }

    if (selectedModel === 'gemini-3.1-flash-image-preview' && !hasApiKey) {
      const win = window as any;
      if (win.aistudio && win.aistudio.openSelectKey) {
          await win.aistudio.openSelectKey();
          setHasApiKey(true);
      }
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const refsBase64 = references.map(r => r.data);
      
      const requests = Array.from({ length: imageCount }).map(() => 
        generateBananaImage(prompt, refsBase64, selectedModel, aspectRatio, imageSize)
      );

      const results = await Promise.allSettled(requests);
      
      const newImages: GeneratedImage[] = [];
      let failureCount = 0;

      for (const result of results) {
        if (result.status === 'fulfilled') {
          const img: GeneratedImage = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            url: result.value,
            prompt: prompt,
            timestamp: Date.now(),
            aspectRatio: aspectRatio
          };
          newImages.push(img);
          await db.history.add(img);
        } else {
          failureCount++;
          console.error("Generation failed:", result.reason);
        }
      }

      if (newImages.length === 0) {
        throw new Error("All generations failed. Please try again.");
      }

      if (failureCount > 0) {
        setError(`Generated ${newImages.length} images (${failureCount} failed).`);
      }

      setHistory(prev => [...prev, ...newImages]);
      setPrompt('');
    } catch (err: any) {
      setError(err.message || "Generation failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = async () => {
    try {
      await db.history.clear();
      setHistory([]);
      setShowClearConfirm(false);
    } catch (err) {
      console.error("Failed to clear history", err);
    }
  };

  const handleDownload = (url: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `generation-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full h-screen bg-buff-dark flex flex-col font-sans text-white overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-8 py-5 bg-buff-card border-b border-buff-cardlight shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-buff-green flex items-center justify-center text-black">
            <Zap className="w-6 h-6" />
          </div>
          <h1 className="text-3xl font-display tracking-wide uppercase text-buff-green">Face Studio</h1>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar - Controls */}
        <aside className="w-96 flex flex-col bg-buff-card border-r border-buff-cardlight shrink-0 h-full">
          <div className="p-8 space-y-8 flex-1 overflow-y-auto">
            {/* Reference Face */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <label className="text-sm font-bold uppercase tracking-wider text-gray-400">Reference Faces</label>
                <span className="text-xs font-bold text-gray-500">{references.length}/4</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {references.map((ref) => (
                  <div key={ref.id} className="relative aspect-square rounded-2xl overflow-hidden border-2 border-buff-green shadow-lg">
                    <img src={ref.data} alt="Ref" className="w-full h-full object-cover" />
                    <button 
                      onClick={() => setReferences(prev => prev.filter(r => r.id !== ref.id))}
                      className="absolute top-2 right-2 bg-black/60 rounded-full p-1.5 hover:bg-red-500 transition-colors"
                    >
                      <X className="w-3 h-3 text-white" />
                    </button>
                  </div>
                ))}
                {references.length < 4 && (
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-square border-2 border-dashed border-buff-cardlight rounded-2xl text-sm font-bold uppercase tracking-wider text-gray-400 flex flex-col items-center justify-center gap-2 hover:border-buff-green hover:text-buff-green transition-colors bg-buff-dark/50"
                  >
                    <ImageIcon className="w-6 h-6" /> 
                    <span className="text-xs">Add Face</span>
                  </button>
                )}
              </div>
              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" multiple onChange={handleFileChange} />
            </div>

            {/* Image Count */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <label className="text-sm font-bold uppercase tracking-wider text-gray-400">Image Count</label>
                <span className="bg-buff-dark border border-buff-cardlight px-3 py-1 rounded-lg text-sm font-bold text-buff-green">
                  {imageCount}
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="4"
                step="1"
                value={imageCount}
                onChange={(e) => setImageCount(parseInt(e.target.value))}
                className="w-full h-2 bg-buff-dark rounded-lg appearance-none cursor-pointer accent-buff-green"
              />
              <div className="flex justify-between text-xs font-bold text-gray-500 mt-2 px-1">
                <span>1</span>
                <span>2</span>
                <span>3</span>
                <span>4</span>
              </div>
            </div>

            {/* Aspect Ratio Select */}
            <div>
              <label className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-3 block">Aspect Ratio</label>
              <div className="grid grid-cols-2 gap-2">
                {ASPECT_RATIOS.map((ratio) => (
                  <button
                    key={ratio.value}
                    onClick={() => setAspectRatio(ratio.value)}
                    className={`py-2 px-3 rounded-xl border flex items-center justify-between transition-colors ${
                      aspectRatio === ratio.value 
                        ? 'bg-buff-green/10 border-buff-green text-buff-green' 
                        : 'bg-buff-dark border-buff-cardlight text-gray-400 hover:border-buff-green/50 hover:text-gray-300'
                    }`}
                  >
                    <span className="font-bold text-sm">{ratio.label}</span>
                    <span className="text-[10px] uppercase tracking-wider opacity-70">{ratio.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Model Select */}
            <div>
              <label className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-3 block">Model</label>
              <select
                value={selectedModel}
                onChange={(e) => {
                  setSelectedModel(e.target.value);
                  if (e.target.value === 'gemini-2.5-flash-image' && imageSize !== '1K') {
                    setImageSize('1K');
                  }
                }}
                className="w-full bg-buff-dark border border-buff-cardlight rounded-xl p-4 text-sm font-bold text-white outline-none appearance-none focus:border-buff-green transition-colors cursor-pointer"
              >
                <option value="gemini-3.1-flash-image-preview">Nano Banana 2</option>
                <option value="gemini-2.5-flash-image">Nano Banana Pro</option>
              </select>
            </div>

            {/* Quality Select (Only for Nano Banana 2) */}
            {selectedModel === 'gemini-3.1-flash-image-preview' && (
              <div>
                <label className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-3 block flex items-center gap-2">
                  Quality
                  <span className="bg-buff-green/20 text-buff-green text-[10px] px-2 py-0.5 rounded-full">Nano Banana 2</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {IMAGE_SIZES.map((size) => (
                    <button
                      key={size.value}
                      onClick={() => setImageSize(size.value)}
                      className={`py-2 px-3 rounded-xl border flex items-center justify-between transition-colors ${
                        imageSize === size.value 
                          ? 'bg-buff-green/10 border-buff-green text-buff-green' 
                          : 'bg-buff-dark border-buff-cardlight text-gray-400 hover:border-buff-green/50 hover:text-gray-300'
                      }`}
                    >
                      <span className="font-bold text-sm">{size.label}</span>
                      <span className="text-[10px] uppercase tracking-wider opacity-70">{size.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Prompt Input */}
            <div>
              <label className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-3 block">Prompt</label>
              <textarea 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="DESCRIBE YOUR SCENE..." 
                className="w-full h-32 bg-buff-dark border border-buff-cardlight rounded-xl p-4 text-sm font-bold text-white outline-none placeholder-gray-600 uppercase resize-none focus:border-buff-green transition-colors"
              />
            </div>

            {error && (
              <div className="p-4 bg-red-900/20 border border-red-900/50 rounded-xl">
                <p className="text-xs font-bold text-red-400 uppercase tracking-wider">{error}</p>
              </div>
            )}
          </div>

          {/* Generate Button Area */}
          <div className="p-8 border-t border-buff-cardlight bg-buff-card shrink-0">
            <button 
              onClick={handleGenerate}
              disabled={isLoading}
              className="w-full py-4 rounded-xl bg-buff-green flex items-center justify-center gap-3 text-black font-display text-xl uppercase tracking-widest shadow-[0_0_20px_rgba(196,240,105,0.2)] hover:bg-[#a8d64d] hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:hover:scale-100 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <div className="w-6 h-6 border-4 border-black/20 border-t-black rounded-full animate-spin"></div>
                  Generating {imageCount > 1 ? `(${imageCount})` : ''}...
                </>
              ) : (
                <>
                  <Zap className="w-6 h-6" />
                  Generate {imageCount > 1 ? `(${imageCount})` : ''}
                </>
              )}
            </button>
          </div>
        </aside>

        {/* Right Area - Gallery */}
        <main className="flex-1 bg-buff-dark p-8 overflow-y-auto flex flex-col relative">
          {/* Gallery Header */}
          <div className="flex justify-between items-center mb-6 shrink-0">
            <h2 className="text-2xl font-display uppercase tracking-widest text-transparent" style={{ WebkitTextStroke: '1px #C4F069' }}>Gallery</h2>
            {history.length > 0 && (
              <button 
                onClick={() => setShowClearConfirm(true)}
                className="px-4 py-2 rounded-xl bg-buff-green flex items-center justify-center gap-2 text-black font-display text-sm uppercase tracking-widest shadow-[0_0_10px_rgba(196,240,105,0.2)] hover:bg-[#a8d64d] hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                <Trash2 className="w-4 h-4" />
                Clear
              </button>
            )}
          </div>

          {history.length === 0 && !isLoading ? (
            <div className="w-full h-full flex flex-col items-center justify-center text-gray-500 opacity-50 flex-1">
              <ImageIcon className="w-16 h-16 mb-6" />
              <p className="text-xl font-display uppercase tracking-widest">No images generated yet</p>
              <p className="text-sm font-bold uppercase tracking-wider mt-2">Upload a face and enter a prompt</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-12">
              {isLoading && (
                <div className="bg-buff-card border border-buff-cardlight rounded-2xl overflow-hidden shadow-lg flex flex-col animate-pulse">
                  <div className="relative aspect-[4/5] bg-buff-dark flex items-center justify-center">
                    <div className="w-12 h-12 border-4 border-buff-green/30 border-t-buff-green rounded-full animate-spin"></div>
                  </div>
                  <div className="p-5 flex flex-col gap-4">
                    <div className="h-4 bg-buff-cardlight rounded w-3/4"></div>
                    <div className="h-4 bg-buff-cardlight rounded w-1/2"></div>
                    <div className="flex items-center gap-2 mt-2 pt-4 border-t border-buff-cardlight">
                      <div className="h-8 bg-buff-cardlight rounded w-1/3"></div>
                      <div className="h-8 bg-buff-cardlight rounded w-8"></div>
                    </div>
                  </div>
                </div>
              )}

              {/* Reverse history to show newest first */}
              {[...history].reverse().map((item) => (
                <div key={item.id} className="bg-buff-card border border-buff-cardlight rounded-2xl overflow-hidden shadow-lg flex flex-col group">
                  <div className={`relative ${getAspectClass(item.aspectRatio)} overflow-hidden bg-buff-dark`}>
                    <img 
                      src={item.url} 
                      alt={item.prompt} 
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 cursor-pointer" 
                      onClick={() => setEnlargedImage(item)}
                    />
                    
                    {/* Image Overlay Icons */}
                    <div className="absolute top-4 left-4 w-10 h-10 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center border border-white/10 hover:bg-buff-green group/icon transition-colors cursor-pointer">
                      <Heart className="w-5 h-5 text-buff-green group-hover/icon:text-black transition-colors" />
                    </div>
                    <div className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center border border-white/10 hover:bg-buff-green group/icon transition-colors cursor-pointer">
                      <Bookmark className="w-5 h-5 text-white group-hover/icon:text-black transition-colors" />
                    </div>
                  </div>

                  <div className="p-5 flex flex-col flex-1 gap-4">
                    <p className="text-sm font-bold text-gray-300 line-clamp-3 leading-relaxed">{item.prompt}</p>
                    
                    <div className="flex items-center gap-2 mt-auto pt-4 border-t border-buff-cardlight">
                      <button 
                        onClick={() => navigator.clipboard.writeText(item.prompt)}
                        className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-buff-dark border border-buff-cardlight text-xs font-bold uppercase tracking-wider text-gray-400 hover:text-black hover:bg-buff-green transition-colors"
                      >
                        <Copy className="w-4 h-4" /> Copy
                      </button>
                      <button 
                        onClick={() => handleDownload(item.url)}
                        className="w-10 h-10 rounded-xl bg-buff-dark border border-buff-cardlight flex items-center justify-center text-gray-400 hover:text-black hover:bg-buff-green transition-colors"
                        title="Download"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => { setPrompt(item.prompt); }}
                        className="w-10 h-10 rounded-xl bg-buff-dark border border-buff-cardlight flex items-center justify-center text-gray-400 hover:text-black hover:bg-buff-green transition-colors"
                        title="Reuse Prompt"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div ref={messagesEndRef} />
        </main>
      </div>

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-buff-card border border-buff-cardlight p-8 rounded-2xl shadow-2xl max-w-sm w-full text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-red-500/20 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <Trash2 className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-display uppercase tracking-widest text-white mb-2">Clear Gallery?</h3>
            <p className="text-sm font-bold text-gray-400 mb-8">This action cannot be undone. All your generated images will be permanently deleted.</p>
            <div className="flex gap-4">
              <button 
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-3 rounded-xl bg-buff-dark border border-buff-cardlight text-white font-bold uppercase tracking-wider hover:bg-buff-cardlight transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleClearHistory}
                className="flex-1 py-3 rounded-xl bg-red-500 text-white font-bold uppercase tracking-wider hover:bg-red-600 transition-colors shadow-[0_0_15px_rgba(239,68,68,0.3)]"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Image Modal */}
      {enlargedImage && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 sm:p-8 animate-in fade-in duration-200"
          onClick={() => setEnlargedImage(null)}
        >
          <button 
            className="absolute top-6 right-6 w-12 h-12 bg-buff-card border border-buff-cardlight rounded-full flex items-center justify-center text-white hover:bg-red-500 hover:border-red-500 transition-colors z-50 shadow-xl"
            onClick={(e) => { e.stopPropagation(); setEnlargedImage(null); }}
          >
            <X className="w-6 h-6" />
          </button>
          <div 
            className="relative max-w-full max-h-full flex flex-col items-center animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <img 
              src={enlargedImage.url} 
              alt={enlargedImage.prompt} 
              className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl border border-white/10"
            />
            <div className="mt-6 bg-buff-card border border-buff-cardlight px-6 py-4 rounded-xl max-w-2xl text-center shadow-xl">
              <p className="text-sm font-bold text-gray-300 leading-relaxed">{enlargedImage.prompt}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FaceStudioApp;