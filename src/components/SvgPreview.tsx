import React, { useState, useMemo } from 'react';
import { NutritionItem, TableSettings } from '../types';
import { 
  generateNutritionSvg, 
  downloadSvgFile, 
  downloadPngFromSvg,
  calculateGeometry 
} from '../utils/svgGenerator';
import { 
  Download, 
  Copy, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  Code, 
  FileCode, 
  Image as ImageIcon,
  Check,
  CheckCircle2,
  Sparkles,
  Layers
} from 'lucide-react';

interface SvgPreviewProps {
  items: NutritionItem[];
  settings: TableSettings;
  onOpenVue3Export: () => void;
}

export const SvgPreview: React.FC<SvgPreviewProps> = ({
  items,
  settings,
  onOpenVue3Export,
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [bgMode, setBgMode] = useState<'checker' | 'white' | 'gray' | 'dark'>('checker');
  const [showSourceModal, setShowSourceModal] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isExportingPng, setIsExportingPng] = useState<boolean>(false);

  // Generate SVG string reactively
  const svgContent = useMemo(() => {
    return generateNutritionSvg(items, settings);
  }, [items, settings]);

  const geo = useMemo(() => {
    return calculateGeometry(items, settings);
  }, [items, settings]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  // Download SVG
  const handleDownloadSvg = () => {
    const filename = `${settings.title || 'nutrition-facts'}-${geo.totalWidth}x${Math.round(geo.totalHeight)}.svg`;
    downloadSvgFile(svgContent, filename);
    showToast('SVG 矢量文件已成功下载！可直接导入 Illustrator/Figma');
  };

  // Download PNG (300 DPI high resolution)
  const handleDownloadPng = async () => {
    try {
      setIsExportingPng(true);
      const filename = `${settings.title || 'nutrition-facts'}-${geo.totalWidth}x${Math.round(geo.totalHeight)}@3x.png`;
      await downloadPngFromSvg(svgContent, geo.totalWidth, geo.totalHeight, 3, filename);
      showToast('高清 PNG 图片已导出！');
    } catch (err) {
      console.error(err);
      showToast('PNG 导出失败，请重试');
    } finally {
      setIsExportingPng(false);
    }
  };

  // Copy SVG to clipboard
  const handleCopySvg = async () => {
    try {
      await navigator.clipboard.writeText(svgContent);
      showToast('SVG 代码已复制到剪贴板！');
    } catch (err) {
      showToast('复制失败，请手动复制代码');
    }
  };

  // Zoom handlers
  const handleZoomIn = () => setZoom((z) => Math.min(z + 0.15, 2.5));
  const handleZoomOut = () => setZoom((z) => Math.max(z - 0.15, 0.4));
  const handleResetZoom = () => setZoom(1);

  return (
    <div id="svg-preview-container" className="flex flex-col h-full bg-zinc-100 overflow-hidden">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 bg-zinc-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Toolbar */}
      <div className="p-3.5 bg-white border-b border-zinc-200 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        {/* Left: Info badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-zinc-100 rounded-md text-xs text-zinc-700 font-mono">
            <span className="font-semibold text-zinc-900">尺寸:</span>
            <span>{geo.totalWidth} × {Math.round(geo.totalHeight)} px</span>
          </div>

          <div className="hidden sm:flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200/60 rounded-md text-[11px] font-medium">
            <Sparkles className="w-3 h-3 text-emerald-600" />
            <span>纯矢量 &lt;text&gt; (AI/Figma 可二次编辑)</span>
          </div>
        </div>

        {/* Center: Zoom & Canvas background selector */}
        <div className="flex items-center gap-1.5 bg-zinc-100 p-1 rounded-lg text-xs">
          <button
            onClick={handleZoomOut}
            className="p-1 text-zinc-600 hover:text-zinc-900 hover:bg-white rounded transition-colors"
            title="缩小 (Zoom Out)"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          
          <button
            onClick={handleResetZoom}
            className="px-2 py-0.5 text-[11px] font-mono text-zinc-700 hover:bg-white rounded font-medium"
            title="重置缩放 (100%)"
          >
            {Math.round(zoom * 100)}%
          </button>

          <button
            onClick={handleZoomIn}
            className="p-1 text-zinc-600 hover:text-zinc-900 hover:bg-white rounded transition-colors"
            title="放大 (Zoom In)"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <div className="w-[1px] h-3.5 bg-zinc-300 mx-1" />

          {/* Background switcher */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setBgMode('checker')}
              className={`px-1.5 py-0.5 text-[10px] rounded ${
                bgMode === 'checker' ? 'bg-white shadow-xs font-semibold text-zinc-900' : 'text-zinc-500'
              }`}
              title="透明网格底"
            >
              透明格
            </button>
            <button
              onClick={() => setBgMode('white')}
              className={`px-1.5 py-0.5 text-[10px] rounded ${
                bgMode === 'white' ? 'bg-white shadow-xs font-semibold text-zinc-900' : 'text-zinc-500'
              }`}
              title="纯白底"
            >
              白底
            </button>
            <button
              onClick={() => setBgMode('dark')}
              className={`px-1.5 py-0.5 text-[10px] rounded ${
                bgMode === 'dark' ? 'bg-white shadow-xs font-semibold text-zinc-900' : 'text-zinc-500'
              }`}
              title="暗黑底"
            >
              深色底
            </button>
          </div>
        </div>

        {/* Right: Export action buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleCopySvg}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-md transition-colors border border-zinc-200"
            title="复制 SVG XML 代码"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>复制 SVG</span>
          </button>

          <button
            onClick={handleDownloadPng}
            disabled={isExportingPng}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-md transition-colors border border-zinc-200 disabled:opacity-50"
            title="导出为 300 DPI 超高清 PNG"
          >
            <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
            <span>{isExportingPng ? '生成中...' : '导出 PNG'}</span>
          </button>

          <button
            id="download-svg-btn"
            onClick={handleDownloadSvg}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 rounded-md transition-all shadow-sm"
            title="下载 .svg 矢量文件"
          >
            <Download className="w-3.5 h-3.5" />
            <span>下载 SVG 文件</span>
          </button>

          <button
            onClick={onOpenVue3Export}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 bg-zinc-50 hover:bg-zinc-100 rounded-md transition-colors border border-zinc-200"
            title="查看或导出单文件 HTML / Vue 3 代码"
          >
            <FileCode className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden md:inline">单文件 Vue 3 代码</span>
          </button>
        </div>
      </div>

      {/* SVG Canvas Area */}
      <div 
        id="svg-canvas-viewport"
        className={`flex-1 overflow-auto p-6 flex items-center justify-center relative select-none ${
          bgMode === 'checker'
            ? 'bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:16px_16px] bg-slate-200/50'
            : bgMode === 'white'
            ? 'bg-white'
            : bgMode === 'gray'
            ? 'bg-zinc-200'
            : 'bg-zinc-900'
        }`}
      >
        <div 
          className="transition-transform duration-100 ease-out origin-center flex items-center justify-center p-4"
          style={{ transform: `scale(${zoom})` }}
        >
          {/* Rendered live SVG container */}
          <div 
            id="rendered-svg-wrapper"
            className="shadow-2xl rounded-sm transition-all bg-transparent"
            dangerouslySetInnerHTML={{ __html: svgContent }}
          />
        </div>
      </div>

      {/* Footer Status Bar */}
      <div className="px-4 py-2 bg-white border-t border-zinc-200 flex items-center justify-between text-xs text-zinc-500">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            实时渲染引擎就绪
          </span>
          <span className="text-zinc-300">|</span>
          <span>{items.length} 个营养指标</span>
          <span className="text-zinc-300">|</span>
          <span>符合 GB 28050 规范</span>
        </div>

        <button
          onClick={() => setShowSourceModal(true)}
          className="text-zinc-600 hover:text-zinc-900 hover:underline flex items-center gap-1 text-[11px]"
        >
          <Code className="w-3 h-3" />
          <span>查看 SVG 源码</span>
        </button>
      </div>

      {/* SVG Raw Code Modal */}
      {showSourceModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden animate-fade-in border border-zinc-200">
            <div className="p-4 border-b border-zinc-200 flex items-center justify-between bg-zinc-50">
              <div className="flex items-center gap-2">
                <Code className="w-4 h-4 text-emerald-600" />
                <h3 className="font-semibold text-zinc-900 text-sm">SVG 矢量源代码</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopySvg}
                  className="px-3 py-1 bg-zinc-900 text-white rounded-md text-xs font-medium hover:bg-zinc-800 flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" />
                  <span>复制代码</span>
                </button>
                <button
                  onClick={() => setShowSourceModal(false)}
                  className="p-1 text-zinc-500 hover:text-zinc-800 rounded-md hover:bg-zinc-200"
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="flex-1 p-4 overflow-auto bg-zinc-950 text-emerald-400 font-mono text-xs leading-relaxed">
              <pre>{svgContent}</pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
