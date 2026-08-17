/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { NutritionItem, TableSettings } from './types';
import { DEFAULT_NUTRITION_ITEMS, DEFAULT_TABLE_SETTINGS } from './utils/presets';
import { ControlPanel } from './components/ControlPanel';
import { SvgPreview } from './components/SvgPreview';
import { StandaloneExportModal } from './components/StandaloneExportModal';
import { 
  FileText, 
  HelpCircle, 
  Layers, 
  FileCode, 
  CheckCircle2, 
  ExternalLink 
} from 'lucide-react';

export default function App() {
  const [items, setItems] = useState<NutritionItem[]>(DEFAULT_NUTRITION_ITEMS);
  const [settings, setSettings] = useState<TableSettings>(DEFAULT_TABLE_SETTINGS);
  const [showStandaloneModal, setShowStandaloneModal] = useState<boolean>(false);
  const [showHelpModal, setShowHelpModal] = useState<boolean>(false);

  const handleResetToDefault = () => {
    setItems([...DEFAULT_NUTRITION_ITEMS]);
    setSettings({ ...DEFAULT_TABLE_SETTINGS });
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-zinc-100 font-sans text-zinc-900 select-none">
      {/* Top Main Navigation Bar */}
      <header className="h-14 bg-white border-b border-zinc-200 px-5 flex items-center justify-between shrink-0 z-10 shadow-xs">
        {/* Left: Brand & Title */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-sm shadow-xs">
            营
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-zinc-900 text-sm tracking-tight">
                营养成分表 SVG 生成器
              </h1>
              <span className="hidden sm:inline-block px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold rounded">
                GB 28050 国标规范
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 hidden md:block">
              专业食品包装营养标签矢量化设计工具 · 纯文本 &lt;text&gt; 节点 · 支持 Illustrator / Figma 无损二次编辑
            </p>
          </div>
        </div>

        {/* Right: Quick actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHelpModal(true)}
            className="p-1.5 sm:px-2.5 sm:py-1 text-xs text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-md border border-zinc-200 transition-colors flex items-center gap-1"
            title="查看国标说明与快捷键"
          >
            <HelpCircle className="w-3.5 h-3.5 text-zinc-500" />
            <span className="hidden sm:inline">标准规范指南</span>
          </button>

          <button
            onClick={() => setShowStandaloneModal(true)}
            className="px-3 py-1.5 text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200/90 rounded-md border border-zinc-300 flex items-center gap-1.5 transition shadow-2xs"
            title="查看或下载完整的 HTML + Vue 3 单文件交互代码"
          >
            <FileCode className="w-3.5 h-3.5 text-emerald-600" />
            <span>单文件 Vue 3 代码</span>
          </button>
        </div>
      </header>

      {/* Main Workspace (Split Screen Layout) */}
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        {/* Left Side: Control Panel (Responsive fixed width or full on small screens) */}
        <section className="w-full md:w-[460px] lg:w-[490px] h-1/2 md:h-full shrink-0 z-0">
          <ControlPanel
            items={items}
            setItems={setItems}
            settings={settings}
            setSettings={setSettings}
            onResetToDefault={handleResetToDefault}
          />
        </section>

        {/* Right Side: High Quality Live SVG Preview */}
        <section className="flex-1 h-1/2 md:h-full overflow-hidden">
          <SvgPreview
            items={items}
            settings={settings}
            onOpenVue3Export={() => setShowStandaloneModal(true)}
          />
        </section>
      </main>

      {/* Standalone Single-file Vue 3 Modal */}
      <StandaloneExportModal
        isOpen={showStandaloneModal}
        onClose={() => setShowStandaloneModal(false)}
      />

      {/* Standards & Instructions Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden animate-fade-in border border-zinc-200">
            <div className="p-4 border-b border-zinc-200 flex items-center justify-between bg-zinc-50">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600" />
                <h3 className="font-semibold text-zinc-900 text-sm">GB 28050 营养成分表设计与导出指南</h3>
              </div>
              <button
                onClick={() => setShowHelpModal(false)}
                className="p-1 text-zinc-500 hover:text-zinc-800 rounded-md hover:bg-zinc-200"
              >
                ✕
              </button>
            </div>
            <div className="p-5 overflow-auto space-y-4 text-xs text-zinc-600 leading-relaxed">
              <div className="p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-lg space-y-1">
                <h4 className="font-semibold text-emerald-900">✨ 为什么选择此 SVG 生成器？</h4>
                <p className="text-emerald-800">
                  导出的 SVG 文件所有文字均为<strong>原生 &lt;text&gt; 文本标签</strong>（非路径转曲），在 Adobe Illustrator、Figma、CorelDRAW 中打开即可双击修改任意文字、替换字体或微调间距，极大提升包装设计师的工作效率。
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-semibold text-zinc-900 text-sm">1. 强制标示核心营养素（“1+4”）</h4>
                <p>根据《食品安全国家标准 预包装食品营养标签通则》(GB 28050-2011)：</p>
                <ul className="list-disc pl-4 space-y-1 text-zinc-700">
                  <li><strong>能量 (Energy)</strong>：基准值 8400 kJ</li>
                  <li><strong>蛋白质 (Protein)</strong>：基准值 60 g</li>
                  <li><strong>脂肪 (Fat)</strong>：基准值 60 g</li>
                  <li><strong>碳水化合物 (Carbohydrate)</strong>：基准值 300 g</li>
                  <li><strong>钠 (Sodium)</strong>：基准值 2000 mg</li>
                </ul>
              </div>

              <div className="space-y-2">
                <h4 className="font-semibold text-zinc-900 text-sm">2. 子项格式与符号说明</h4>
                <p>
                  当标示饱和脂肪或糖等子项时，常规排版在名称前加破折号“一”或缩进，并在控制面板中勾选“子项”复选框即可。
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-semibold text-zinc-900 text-sm">3. 智能 NRV% 计算</h4>
                <p>
                  点击“智能重算 NRV%”或每行右侧的“计算NRV%”，系统将自动依据国标参考值和输入的数值（如 1602kJ、6.6g 等）自动换算百分比并填入。
                </p>
              </div>
            </div>
            <div className="p-3 bg-zinc-50 border-t border-zinc-200 flex justify-end">
              <button
                onClick={() => setShowHelpModal(false)}
                className="px-4 py-1.5 bg-zinc-900 text-white rounded-md text-xs font-medium hover:bg-zinc-800"
              >
                我知道了
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
