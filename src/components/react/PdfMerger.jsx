import React, { useState, useRef } from 'react';

export default function PdfMerger() {
  const [files, setFiles] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragIndex, setDragIndex] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const fileInputRef = useRef(null);

  const preloadPdfLib = () => {
    import('pdf-lib').catch(() => {});
  };

  const handleFileSelect = (e) => {
    setErrorMessage('');
    setStatusMessage('');
    const selectedFiles = Array.from(e.target.files).filter(f => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
    if (selectedFiles.length > 0) {
      setFiles(prev => [...prev, ...selectedFiles]);
      preloadPdfLib();
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    setErrorMessage('');
    setStatusMessage('');
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFiles = Array.from(e.dataTransfer.files).filter(f => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
      if (droppedFiles.length > 0) {
        setFiles(prev => [...prev, ...droppedFiles]);
        preloadPdfLib();
      } else {
        setErrorMessage('Only PDF files (.pdf) can be merged.');
      }
    }
  };

  const removeFile = (indexToRemove) => {
    setFiles(prev => prev.filter((_, index) => index !== indexToRemove));
    setErrorMessage('');
  };

  const moveFile = (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= files.length || fromIndex === toIndex) return;
    setFiles(prev => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const handleMerge = async () => {
    if (files.length < 2) {
      setErrorMessage('Please upload at least 2 PDF files to merge.');
      return;
    }

    setErrorMessage('');
    setStatusMessage('');
    setIsProcessing(true);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const mergedPdf = await PDFDocument.create();

      for (const file of files) {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await PDFDocument.load(arrayBuffer);
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach((page) => mergedPdf.addPage(page));
      }

      const pdfBytes = await mergedPdf.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = 'merged-solverspro.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatusMessage(`Merged ${files.length} PDF files successfully.`);
    } catch (error) {
      console.error('Error merging PDFs:', error);
      setErrorMessage('Could not merge these PDFs. Make sure all files are valid, unencrypted PDFs (use our Remove PDF Password tool first if locked).');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="w-full">
      {/* Upload Zone */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Drag and drop PDF files here or press Enter to select files"
        className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#ff6b35] ${
          isDragging ? 'border-[#ff6b35] bg-[#ff6b35]/10' : 'border-white/[0.1] bg-[#0d0d14] hover:bg-white/[0.03]'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current && fileInputRef.current.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current && fileInputRef.current.click();
          }
        }}
        onMouseEnter={preloadPdfLib}
      >
        <input
          type="file"
          accept="application/pdf"
          multiple
          className="hidden"
          ref={fileInputRef}
          onChange={handleFileSelect}
        />
        <div className="mx-auto flex justify-center mb-4 text-[#2dd4bf]" aria-hidden="true">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="12" y1="18" x2="12" y2="12"></line>
            <line x1="9" y1="15" x2="15" y2="15"></line>
          </svg>
        </div>
        <h2 className="text-lg font-semibold text-white mb-2">Drag & Drop PDFs Here</h2>
        <p className="text-sm text-zinc-500">or click to select files from your device</p>
      </div>

      {errorMessage && (
        <div role="alert" className="mt-4 p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
          {errorMessage}
        </div>
      )}

      {statusMessage && (
        <div role="status" aria-live="polite" className="mt-4 p-3.5 rounded-lg bg-green-500/10 border border-green-500/30 text-green-300 text-sm">
          {statusMessage}
        </div>
      )}

      {/* File List */}
      {files.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Files to Merge ({files.length})</h3>
            <span className="text-xs text-zinc-500">Drag rows or use arrows to reorder</span>
          </div>
          <ul className="space-y-3 mb-8">
            {files.map((file, index) => (
              <li
                key={`${file.name}-${file.size}-${index}`}
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null && dragIndex !== index) {
                    moveFile(dragIndex, index);
                  }
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                className={`flex items-center justify-between p-4 bg-white/[0.02] border rounded-lg shadow-sm cursor-grab active:cursor-grabbing transition-colors ${
                  dragIndex === index ? 'border-[#ff6b35] opacity-60' : 'border-white/[0.06] hover:border-white/[0.14]'
                }`}
              >
                <div className="flex items-center space-x-3 overflow-hidden">
                  <span className="text-zinc-500 select-none text-xs" aria-hidden="true">⋮⋮</span>
                  <span className="text-zinc-500 font-mono text-sm">{index + 1}.</span>
                  <svg className="w-5 h-5 text-red-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path>
                  </svg>
                  <span className="text-zinc-300 font-medium truncate">{file.name}</span>
                </div>
                <div className="flex items-center gap-1 ml-3 flex-shrink-0">
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); moveFile(index, index - 1); }}
                    disabled={index === 0}
                    className="px-2 py-1 text-xs text-zinc-400 hover:text-white disabled:opacity-30 rounded border border-white/[0.08]"
                    aria-label={`Move ${file.name} up`}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); moveFile(index, index + 1); }}
                    disabled={index === files.length - 1}
                    className="px-2 py-1 text-xs text-zinc-400 hover:text-white disabled:opacity-30 rounded border border-white/[0.08]"
                    aria-label={`Move ${file.name} down`}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); removeFile(index); }}
                    className="ml-2 text-red-400 hover:text-red-300 text-sm font-medium transition-colors p-1.5"
                    aria-label={`Remove ${file.name}`}
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {/* Merge Button */}
          <button
            onClick={handleMerge}
            disabled={isProcessing || files.length < 2}
            className={`w-full py-4 px-6 rounded-lg text-white font-bold text-lg shadow-sm flex justify-center items-center gap-3 transition-colors ${
              isProcessing || files.length < 2 
                ? 'bg-[#9ca3af] cursor-not-allowed' 
                : 'bg-[#ff6b35] hover:bg-[#ff8c5a]'
            }`}
          >
            {isProcessing ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Processing...
              </>
            ) : (
              <>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                </svg>
                Merge PDFs
              </>
            )}
          </button>
          {files.length < 2 && !isProcessing && (
            <p className="text-center text-sm text-zinc-500 mt-3">Please add at least 2 files to merge.</p>
          )}
        </div>
      )}
    </div>
  );
}
