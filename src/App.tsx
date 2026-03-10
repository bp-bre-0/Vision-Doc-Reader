import React, { useState, useRef } from 'react';
import { Upload, FileText, Image as ImageIcon, Loader2, X, Send, Sparkles } from 'lucide-react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { motion, AnimatePresence } from 'motion/react';
import { analyzeFile } from './services/gemini';
import { cn } from './lib/utils';

interface FileInfo {
  name: string;
  type: string;
  size: string;
  data: string;
}

export default function App() {
  const [file, setFile] = useState<FileInfo | null>(null);
  const [analysis, setAnalysis] = useState<string>('');
  const [customPrompt, setCustomPrompt] = useState<string>('Extraia as informações deste documento e organize-as em uma tabela estruturada com colunas claras para cada dado identificado.');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      processFile(selectedFile);
    }
  };

  const processFile = (selectedFile: File) => {
    if (!selectedFile.type.startsWith('image/') && selectedFile.type !== 'application/pdf') {
      setError('Por favor, envie apenas imagens ou arquivos PDF.');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    const reader = new FileReader();

    reader.onprogress = (e) => {
      if (e.lengthComputable) {
        const progress = Math.round((e.loaded / e.total) * 100);
        setUploadProgress(progress);
      }
    };

    reader.onload = (e) => {
      const base64Data = e.target?.result as string;
      setFile({
        name: selectedFile.name,
        type: selectedFile.type,
        size: formatFileSize(selectedFile.size),
        data: base64Data,
      });
      setError(null);
      setAnalysis('');
      setIsUploading(false);
    };

    reader.onerror = () => {
      setError('Erro ao ler o arquivo.');
      setIsUploading(false);
    };

    reader.readAsDataURL(selectedFile);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      processFile(droppedFile);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const startAnalysis = async () => {
    if (!file) return;

    setIsAnalyzing(true);
    setError(null);
    try {
      const result = await analyzeFile(file.data, file.type, customPrompt);
      setAnalysis(result || 'Nenhuma informação encontrada.');
    } catch (err: any) {
      console.error(err);
      setError('Ocorreu um erro ao analisar o arquivo. Verifique sua chave de API.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const clearFile = () => {
    setFile(null);
    setAnalysis('');
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-[#1a1a1a] font-sans selection:bg-emerald-100">
      <header className="max-w-4xl mx-auto pt-12 pb-8 px-6">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 mb-2"
        >
          <div className="bg-emerald-600 p-2 rounded-xl text-white">
            <Sparkles size={24} />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Vision & Doc Reader</h1>
        </motion.div>
        <p className="text-stone-500 text-lg">
          Analise imagens e PDFs instantaneamente com inteligência artificial.
        </p>
      </header>

      <main className="max-w-4xl mx-auto px-6 pb-24">
        <div className="grid gap-8">
          {/* Upload Section */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden"
          >
            {!file ? (
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={() => !isUploading && fileInputRef.current?.click()}
                className={cn(
                  "p-12 border-4 border-dashed border-stone-100 m-4 rounded-2xl flex flex-col items-center justify-center transition-all group relative overflow-hidden",
                  !isUploading ? "cursor-pointer hover:border-emerald-200 hover:bg-emerald-50/30" : "cursor-default"
                )}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*,application/pdf"
                  className="hidden"
                />
                
                {isUploading ? (
                  <div className="flex flex-col items-center w-full max-w-xs">
                    <Loader2 size={32} className="animate-spin text-emerald-600 mb-4" />
                    <p className="text-stone-600 font-medium mb-2">Carregando arquivo... {uploadProgress}%</p>
                    <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${uploadProgress}%` }}
                        className="h-full bg-emerald-600"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="bg-stone-100 p-4 rounded-full mb-4 group-hover:bg-emerald-100 group-hover:text-emerald-600 transition-colors">
                      <Upload size={32} />
                    </div>
                    <h3 className="text-xl font-semibold mb-1">Clique ou arraste um arquivo</h3>
                    <p className="text-stone-400">Suporta Imagens (PNG, JPG) e PDF</p>
                  </>
                )}
              </div>
            ) : (
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className="bg-emerald-50 p-3 rounded-2xl text-emerald-600">
                      {file.type === 'application/pdf' ? <FileText size={28} /> : <ImageIcon size={28} />}
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg leading-tight truncate max-w-[200px] sm:max-w-md">
                        {file.name}
                      </h3>
                      <p className="text-stone-400 text-sm">{file.size}</p>
                    </div>
                  </div>
                  <button
                    onClick={clearFile}
                    className="p-2 hover:bg-stone-100 rounded-full text-stone-400 hover:text-stone-600 transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-6">
                  {file.type.startsWith('image/') && (
                    <div className="sm:w-1/3">
                      <img
                        src={file.data}
                        alt="Preview"
                        className="w-full h-48 object-cover rounded-2xl border border-stone-200"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}
                  <div className={cn("flex flex-col justify-center", file.type.startsWith('image/') ? "sm:w-2/3" : "w-full")}>
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-stone-700 mb-1">
                        O que você deseja extrair ou analisar?
                      </label>
                      <textarea
                        value={customPrompt}
                        onChange={(e) => setCustomPrompt(e.target.value)}
                        placeholder="Ex: Extraia os dados em uma tabela com as colunas X, Y e Z..."
                        className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all resize-none h-24"
                      />
                    </div>
                    <button
                      onClick={startAnalysis}
                      disabled={isAnalyzing}
                      className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-stone-300 text-white font-semibold py-4 px-8 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-200 disabled:shadow-none"
                    >
                      {isAnalyzing ? (
                        <>
                          <Loader2 size={20} className="animate-spin" />
                          Analisando...
                        </>
                      ) : (
                        <>
                          <Send size={20} />
                          Analisar Arquivo
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>

          {/* Error Message */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-2xl text-center font-medium"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Results Section */}
          <AnimatePresence>
            {(analysis || isAnalyzing) && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden"
              >
                <div className="border-b border-stone-100 p-6 flex items-center justify-between bg-stone-50/50">
                  <h2 className="font-bold text-lg flex items-center gap-2">
                    <Sparkles size={18} className="text-emerald-600" />
                    Resultado da Análise
                  </h2>
                </div>
                <div className="p-8">
                  {isAnalyzing ? (
                    <div className="flex flex-col items-center justify-center py-12">
                      <div className="relative mb-8">
                        <motion.div 
                          animate={{ 
                            scale: [1, 1.2, 1],
                            opacity: [0.5, 1, 0.5]
                          }}
                          transition={{ 
                            duration: 2,
                            repeat: Infinity,
                            ease: "easeInOut"
                          }}
                          className="absolute inset-0 bg-emerald-200 blur-2xl rounded-full"
                        />
                        <div className="relative bg-white p-6 rounded-3xl shadow-xl border border-emerald-100">
                          <Loader2 size={48} className="animate-spin text-emerald-600" />
                        </div>
                      </div>
                      
                      <div className="w-full max-w-md space-y-4">
                        <div className="flex justify-between text-sm font-medium text-stone-500 mb-1">
                          <span>Analisando conteúdo...</span>
                          <span className="text-emerald-600">IA Ativa</span>
                        </div>
                        <div className="h-1.5 w-full bg-stone-100 rounded-full overflow-hidden relative">
                          <motion.div 
                            initial={{ x: "-100%" }}
                            animate={{ x: "100%" }}
                            transition={{ 
                              duration: 1.5,
                              repeat: Infinity,
                              ease: "linear"
                            }}
                            className="absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-500 to-transparent"
                          />
                        </div>
                        <p className="text-center text-stone-400 text-sm italic">
                          "O Gemini está lendo seu arquivo para extrair as melhores informações."
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="prose prose-stone max-w-none prose-headings:font-bold prose-p:leading-relaxed prose-emerald overflow-x-auto">
                      <Markdown remarkPlugins={[remarkGfm]}>{analysis}</Markdown>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      <footer className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-stone-100 py-4 px-6 text-center text-stone-400 text-sm">
        Desenvolvido com Google Gemini AI
      </footer>
    </div>
  );
}
