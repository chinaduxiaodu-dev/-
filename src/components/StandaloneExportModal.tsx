import React, { useState } from 'react';
import { Copy, Download, FileCode, CheckCircle2, X } from 'lucide-react';

interface StandaloneExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const StandaloneExportModal: React.FC<StandaloneExportModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const standaloneHtmlCode = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>营养成分表 SVG 生成器 - Nutrition Facts Generator</title>
  <!-- Tailwind CSS CDN -->
  <script src="https://cdn.tailwindcss.com"></script>
  <!-- Vue 3 CDN -->
  <script src="https://unpkg.com/vue@3/dist/vue.global.prod.js"></script>
  <!-- Lucide Icons CDN -->
  <script src="https://unpkg.com/lucide@latest"></script>
  <style>
    [v-cloak] { display: none; }
    /* Checkered pattern */
    .bg-checker {
      background-color: #f1f5f9;
      background-image: radial-gradient(#cbd5e1 1px, transparent 1px);
      background-size: 16px 16px;
    }
  </style>
</head>
<body class="bg-zinc-100 text-zinc-900 font-sans antialiased h-screen overflow-hidden flex flex-col">
  <div id="app" v-cloak class="flex flex-col h-full">
    <!-- Navigation Top Bar -->
    <header class="h-14 bg-white border-b border-zinc-200 px-5 flex items-center justify-between shrink-0">
      <div class="flex items-center gap-2.5">
        <div class="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-sm shadow-sm">
          营
        </div>
        <div>
          <h1 class="font-bold text-zinc-900 text-sm tracking-tight">营养成分表 SVG 生成器</h1>
          <p class="text-[11px] text-zinc-500">GB 28050 食品包装矢量标签生成与 Illustrator/Figma 导出</p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button @click="copySvgCode" class="px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-md border border-zinc-300 transition">
          复制代码
        </button>
        <button @click="downloadSvg" class="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md shadow-sm transition">
          下载 SVG 文件
        </button>
      </div>
    </header>

    <!-- Main Workspace: Split Screen Layout -->
    <main class="flex-1 flex overflow-hidden">
      <!-- Left: Control Panel -->
      <aside class="w-full md:w-[480px] bg-white border-r border-zinc-200 flex flex-col h-full shrink-0">
        <!-- Tab Selector -->
        <div class="p-3 border-b border-zinc-200 bg-zinc-50 flex gap-1">
          <button 
            @click="activeTab = 'items'" 
            :class="activeTab === 'items' ? 'bg-white font-bold text-zinc-900 shadow-xs' : 'text-zinc-600'"
            class="flex-1 py-1.5 text-xs rounded-md text-center transition">
            营养项目 ({{ items.length }})
          </button>
          <button 
            @click="activeTab = 'content'" 
            :class="activeTab === 'content' ? 'bg-white font-bold text-zinc-900 shadow-xs' : 'text-zinc-600'"
            class="flex-1 py-1.5 text-xs rounded-md text-center transition">
            文本排版
          </button>
          <button 
            @click="activeTab = 'style'" 
            :class="activeTab === 'style' ? 'bg-white font-bold text-zinc-900 shadow-xs' : 'text-zinc-600'"
            class="flex-1 py-1.5 text-xs rounded-md text-center transition">
            表格样式
          </button>
        </div>

        <!-- Tab 1: Nutrient Items Management -->
        <div v-show="activeTab === 'items'" class="flex-1 overflow-y-auto p-4 space-y-4">
          <div class="flex items-center justify-between">
            <button @click="autoCalculateAllNrv" class="text-xs px-2.5 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md font-medium hover:bg-emerald-100 transition">
              ✨ 智能重算 NRV%
            </button>
            <button @click="addItem" class="text-xs px-3 py-1.5 bg-zinc-900 text-white rounded-md font-medium hover:bg-zinc-800 transition">
              + 增加项目
            </button>
          </div>

          <!-- Quick Presets -->
          <div class="flex flex-wrap gap-1">
            <span class="text-[11px] text-zinc-500 py-0.5">常用：</span>
            <button v-for="q in quickNutrients" :key="q.name" @click="addQuickItem(q)" class="text-[11px] px-2 py-0.5 bg-zinc-100 hover:bg-zinc-200 rounded text-zinc-700">
              + {{ q.name }}
            </button>
          </div>

          <!-- Items List -->
          <div class="space-y-2">
            <div v-for="(item, index) in items" :key="item.id" class="p-2.5 bg-white border border-zinc-200 rounded-lg shadow-xs space-y-2">
              <div class="flex items-center gap-2">
                <label class="flex items-center text-xs text-zinc-500 gap-1 cursor-pointer">
                  <input type="checkbox" v-model="item.isSubItem" class="rounded text-emerald-600">
                  <span class="text-[11px]">子项</span>
                </label>
                <input type="text" v-model="item.name" placeholder="名称" class="flex-1 text-xs px-2 py-1 border border-zinc-300 rounded font-medium">
                <input type="text" v-model="item.value" placeholder="含量" class="w-28 text-xs px-2 py-1 border border-zinc-300 rounded font-mono">
                <input type="text" v-model="item.nrv" placeholder="NRV%" class="w-16 text-xs px-2 py-1 border border-zinc-300 rounded font-mono text-right">
                <button @click="removeItem(index)" class="p-1 text-zinc-400 hover:text-red-600 rounded">
                  ✕
                </button>
              </div>
              <div class="flex items-center justify-between text-[11px] text-zinc-400 pt-1 border-t border-zinc-100">
                <button @click="calcItemNrv(item)" class="text-emerald-600 hover:underline">计算 NRV%</button>
                <div class="flex gap-1">
                  <button :disabled="index === 0" @click="moveItem(index, -1)" class="px-1 disabled:opacity-30">↑</button>
                  <button :disabled="index === items.length - 1" @click="moveItem(index, 1)" class="px-1 disabled:opacity-30">↓</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Tab 2: Content & Headers -->
        <div v-show="activeTab === 'content'" class="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          <div>
            <label class="font-bold text-zinc-800 block mb-1">表头大标题</label>
            <input type="text" v-model="settings.title" class="w-full px-3 py-1.5 border border-zinc-300 rounded">
          </div>
          <div>
            <label class="font-bold text-zinc-800 block mb-1">第一列标题 (项目)</label>
            <input type="text" v-model="settings.col1Header" class="w-full px-3 py-1.5 border border-zinc-300 rounded">
          </div>
          <div>
            <label class="font-bold text-zinc-800 block mb-1">第二列标题 (基准含量)</label>
            <input type="text" v-model="settings.col2Header" class="w-full px-3 py-1.5 border border-zinc-300 rounded">
          </div>
          <div>
            <label class="font-bold text-zinc-800 block mb-1">第三列标题 (NRV%)</label>
            <input type="text" v-model="settings.col3Header" class="w-full px-3 py-1.5 border border-zinc-300 rounded">
          </div>
          <div>
            <label class="font-bold text-zinc-800 block mb-1">底部警示语</label>
            <textarea rows="2" v-model="settings.footnote" class="w-full p-2 border border-zinc-300 rounded"></textarea>
          </div>
        </div>

        <!-- Tab 3: Style Settings -->
        <div v-show="activeTab === 'style'" class="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          <div>
            <label class="font-bold text-zinc-800 block mb-1">卡片宽度 ({{ settings.width }} px)</label>
            <input type="range" min="300" max="540" v-model.number="settings.width" class="w-full">
          </div>
          <div>
            <label class="font-bold text-zinc-800 block mb-1">行高 ({{ settings.rowHeight }} px)</label>
            <input type="range" min="24" max="40" v-model.number="settings.rowHeight" class="w-full">
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="font-bold text-zinc-800 block mb-1">背景色</label>
              <input type="color" v-model="settings.bgColor" class="w-full h-8 rounded border border-zinc-300 cursor-pointer">
            </div>
            <div>
              <label class="font-bold text-zinc-800 block mb-1">文字/线条颜色</label>
              <input type="color" v-model="settings.textColor" class="w-full h-8 rounded border border-zinc-300 cursor-pointer">
            </div>
          </div>
          <div>
            <label class="flex items-center gap-2 font-bold text-zinc-800 cursor-pointer">
              <input type="checkbox" v-model="settings.showOuterBorder" class="rounded">
              <span>显示外边框</span>
            </label>
          </div>
        </div>
      </aside>

      <!-- Right: SVG Live Preview -->
      <section class="flex-1 bg-checker flex flex-col h-full overflow-hidden">
        <div class="p-3 bg-white/80 backdrop-blur border-b border-zinc-200 flex items-center justify-between text-xs">
          <span class="font-mono text-zinc-600">SVG 画布尺寸: {{ settings.width }} × {{ computedTotalHeight }} px</span>
          <span class="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-medium">矢量 &lt;text&gt; 排版</span>
        </div>

        <div class="flex-1 overflow-auto p-8 flex items-center justify-center">
          <div class="shadow-2xl rounded-sm bg-white" v-html="svgOutput"></div>
        </div>
      </section>
    </main>
  </div>

  <script>
    const { createApp, ref, computed } = Vue;

    createApp({
      setup() {
        const activeTab = ref('items');

        const settings = ref({
          title: '营养成分表',
          col1Header: '项目',
          col2Header: '每100克(g)',
          col3Header: '营养素参考值% / NRV%',
          footnote: '儿童青少年应避免过量摄入盐油糖',
          width: 420,
          paddingX: 18,
          paddingY: 16,
          titleHeight: 36,
          headerHeight: 34,
          rowHeight: 30,
          col1Ratio: 0.30,
          col2Ratio: 0.32,
          bgColor: '#FFFFFF',
          textColor: '#000000',
          showOuterBorder: true,
          outerBorderWidth: 1.5,
          headerBorderWidth: 1.2,
          innerBorderWidth: 0.75,
          bottomBorderWidth: 1.5,
          subItemPrefix: '一',
          headerWrap: false
        });

        const items = ref([
          { id: 1, name: '能量', value: '1602千焦(kJ)', nrv: '19%', isSubItem: false },
          { id: 2, name: '蛋白质', value: '6.6克(g)', nrv: '11%', isSubItem: false },
          { id: 3, name: '脂肪', value: '2.6克(g)', nrv: '4%', isSubItem: false },
          { id: 4, name: '饱和脂肪', value: '0.8克(g)', nrv: '4%', isSubItem: true },
          { id: 5, name: '碳水化合物', value: '81.3克(g)', nrv: '27%', isSubItem: false },
          { id: 6, name: '糖', value: '5.3克(g)', nrv: '', isSubItem: true },
          { id: 7, name: '钠', value: '40毫克(mg)', nrv: '2%', isSubItem: false },
        ]);

        const quickNutrients = [
          { name: '反式脂肪(酸)', value: '0克(g)', isSubItem: true, nrv: '' },
          { name: '膳食纤维', value: '4.0克(g)', isSubItem: false, nrv: '16%' },
          { name: '钙', value: '160毫克(mg)', isSubItem: false, nrv: '20%' },
          { name: '维生素C', value: '20.0毫克(mg)', isSubItem: false, nrv: '20%' }
        ];

        const nrvDatabase = {
          '能量': 8400, '蛋白质': 60, '脂肪': 60, '饱和脂肪': 20, 
          '碳水化合物': 300, '糖': 50, '膳食纤维': 25, '钠': 2000, 
          '钙': 800, '铁': 12, '锌': 15, '维生素C': 100
        };

        const computedTotalHeight = computed(() => {
          const fnH = settings.value.footnote ? 28 : 0;
          return settings.value.paddingY * 2 + settings.value.titleHeight + settings.value.headerHeight + items.value.length * settings.value.rowHeight + fnH;
        });

        // Generate SVG string
        const svgOutput = computed(() => {
          const s = settings.value;
          const w = s.width;
          const h = computedTotalHeight.value;
          const cx = s.paddingX;
          const cw = w - s.paddingX * 2;
          const r1 = s.col1Ratio || 0.30;
          const r2 = s.col2Ratio || 0.32;
          const col1W = Math.round(cw * r1);
          const col2W = Math.round(cw * r2);
          const col1X = cx + 2;
          const col2X = cx + col1W + col2W - 6;
          const col3X = cx + cw - 2;

          let y = s.paddingY;
          let lines = [];

          lines.push(\`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 \${w} \${h}" width="\${w}" height="\${h}">\`);
          lines.push(\`<style>
            .nt-text { font-family: system-ui, -apple-system, 'PingFang SC', sans-serif; fill: \${s.textColor}; }
            .nt-title { font-size: 16px; font-weight: bold; }
            .nt-header { font-size: 12.5px; font-weight: bold; }
            .nt-body { font-size: 12.5px; }
            .nt-fn { font-size: 10px; }
            .nt-line { stroke: \${s.textColor}; }
          </style>\`);

          // Background & Border
          lines.push(\`<rect width="\${w}" height="\${h}" fill="\${s.bgColor}" />\`);
          if (s.showOuterBorder) {
            lines.push(\`<rect x="\${s.outerBorderWidth/2}" y="\${s.outerBorderWidth/2}" width="\${w - s.outerBorderWidth}" height="\${h - s.outerBorderWidth}" fill="none" stroke="\${s.textColor}" stroke-width="\${s.outerBorderWidth}" />\`);
          }

          // Title
          if (s.title) {
            lines.push(\`<text class="nt-text nt-title" x="\${cx + cw/2}" y="\${y + s.titleHeight/2}" text-anchor="middle" dominant-baseline="central">\${s.title}</text>\`);
            y += s.titleHeight;
          }

          // Top line
          lines.push(\`<line class="nt-line" x1="\${cx}" y1="\${y}" x2="\${cx + cw}" y2="\${y}" stroke-width="\${s.headerBorderWidth}" />\`);

          // Headers
          const hy = y + s.headerHeight/2;
          lines.push(\`<text class="nt-text nt-header" x="\${col1X}" y="\${hy}" text-anchor="start" dominant-baseline="central">\${s.col1Header}</text>\`);
          lines.push(\`<text class="nt-text nt-header" x="\${col2X}" y="\${hy}" text-anchor="end" dominant-baseline="central">\${s.col2Header}</text>\`);
          lines.push(\`<text class="nt-text nt-header" x="\${col3X}" y="\${hy}" text-anchor="end" dominant-baseline="central">\${s.col3Header}</text>\`);
          y += s.headerHeight;

          // Header bottom line
          lines.push(\`<line class="nt-line" x1="\${cx}" y1="\${y}" x2="\${cx + cw}" y2="\${y}" stroke-width="\${s.headerBorderWidth}" />\`);

          // Rows
          items.value.forEach((item, i) => {
            const ry = y + i * s.rowHeight;
            const rcy = ry + s.rowHeight/2;
            let dName = item.name;
            let ix = col1X;
            if (item.isSubItem) {
              if (!dName.startsWith(s.subItemPrefix)) dName = s.subItemPrefix + dName;
              ix += 8;
            }
            lines.push(\`<text class="nt-text nt-body" x="\${ix}" y="\${rcy}" text-anchor="start" dominant-baseline="central">\${dName}</text>\`);
            lines.push(\`<text class="nt-text nt-body" x="\${col2X}" y="\${rcy}" text-anchor="end" dominant-baseline="central">\${item.value}</text>\`);
            lines.push(\`<text class="nt-text nt-body" x="\${col3X}" y="\${rcy}" text-anchor="end" dominant-baseline="central">\${item.nrv || '-'}</text>\`);
            if (i < items.value.length - 1) {
              lines.push(\`<line class="nt-line" x1="\${cx}" y1="\${ry + s.rowHeight}" x2="\${cx + cw}" y2="\${ry + s.rowHeight}" stroke-width="\${s.innerBorderWidth}" stroke-opacity="0.6" />\`);
            }
          });

          y += items.value.length * s.rowHeight;
          lines.push(\`<line class="nt-line" x1="\${cx}" y1="\${y}" x2="\${cx + cw}" y2="\${y}" stroke-width="\${s.bottomBorderWidth}" />\`);

          // Footnote
          if (s.footnote) {
            let fnX = cx;
            let fnAnchor = 'start';
            if (s.footnoteAlign === 'center') {
              fnX = cx + cw / 2;
              fnAnchor = 'middle';
            } else if (s.footnoteAlign === 'right') {
              fnX = cx + cw;
              fnAnchor = 'end';
            }
            lines.push(\`<text class="nt-text nt-fn" x="\${fnX}" y="\${y + 14}" text-anchor="\${fnAnchor}" dominant-baseline="central">\${s.footnote}</text>\`);
          }

          lines.push('</svg>');
          return lines.join('\\n');
        });

        // Item manipulation
        const addItem = () => {
          items.value.push({ id: Date.now(), name: '新项目', value: '0克(g)', nrv: '', isSubItem: false });
        };

        const addQuickItem = (q) => {
          items.value.push({ id: Date.now(), name: q.name, value: q.value, nrv: q.nrv, isSubItem: q.isSubItem });
        };

        const removeItem = (i) => items.value.splice(i, 1);
        const moveItem = (i, dir) => {
          const temp = items.value[i];
          items.value[i] = items.value[i + dir];
          items.value[i + dir] = temp;
        };

        // NRV Calculation
        const calcItemNrv = (item) => {
          const numMatch = item.value.match(/(\\d+(\\.\\d+)?)/);
          if (!numMatch) return;
          const num = parseFloat(numMatch[1]);
          for (let [k, refVal] of Object.entries(nrvDatabase)) {
            if (item.name.includes(k)) {
              item.nrv = Math.round((num / refVal) * 100) + '%';
              return;
            }
          }
        };

        const autoCalculateAllNrv = () => {
          items.value.forEach(calcItemNrv);
        };

        const copySvgCode = () => {
          navigator.clipboard.writeText(svgOutput.value);
          alert('SVG 源代码已复制到剪贴板！');
        };

        const downloadSvg = () => {
          const blob = new Blob([svgOutput.value], { type: 'image/svg+xml;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'nutrition-facts.svg';
          a.click();
          URL.revokeObjectURL(url);
        };

        return {
          activeTab, settings, items, quickNutrients,
          computedTotalHeight, svgOutput,
          addItem, addQuickItem, removeItem, moveItem,
          calcItemNrv, autoCalculateAllNrv,
          copySvgCode, downloadSvg
        };
      }
    }).mount('#app');
  </script>
</body>
</html>`;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(standaloneHtmlCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadHtml = () => {
    const blob = new Blob([standaloneHtmlCode], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nutrition-facts-svg-generator.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden animate-fade-in border border-zinc-200">
        <div className="p-4 border-b border-zinc-200 flex items-center justify-between bg-zinc-50">
          <div className="flex items-center gap-2">
            <FileCode className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="font-semibold text-zinc-900 text-sm">单文件 HTML / Vue 3 源码</h3>
              <p className="text-[11px] text-zinc-500">零依赖构建，直接保存为 .html 即可双击在浏览器中完整运行</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyCode}
              className="px-3 py-1.5 bg-zinc-900 text-white rounded-md text-xs font-medium hover:bg-zinc-800 flex items-center gap-1.5 shadow-xs transition"
            >
              {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? '已复制！' : '复制代码'}</span>
            </button>
            <button
              onClick={handleDownloadHtml}
              className="px-3 py-1.5 bg-emerald-600 text-white rounded-md text-xs font-medium hover:bg-emerald-700 flex items-center gap-1.5 shadow-xs transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>下载 .html 文件</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-zinc-700 rounded-md hover:bg-zinc-200/80 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 p-4 overflow-auto bg-zinc-950 text-emerald-300 font-mono text-xs leading-relaxed">
          <pre>{standaloneHtmlCode}</pre>
        </div>
      </div>
    </div>
  );
};
