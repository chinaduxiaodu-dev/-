import React, { useState } from 'react';
import { 
  NutritionItem, 
  TableSettings 
} from '../types';
import { 
  STANDARD_NRV_DATABASE, 
  COMMON_NUTRIENT_PRESETS, 
  PRESET_TEMPLATES,
  isGbCoreNutrient 
} from '../utils/presets';
import { calculateOptimalColumnRatios, isItemBold } from '../utils/svgGenerator';
import { 
  splitValueAndUnit, 
  combineValueAndUnit, 
  STANDARD_UNIT_OPTIONS, 
  batchConvertItemUnits,
  getDefaultUnitForNutrient 
} from '../utils/unitHelper';
import { 
  Plus, 
  Trash2, 
  ArrowUp, 
  ArrowDown, 
  Sparkles, 
  Sliders, 
  Layers, 
  Palette, 
  Info, 
  Check,
  RotateCcw,
  Columns,
  Maximize2,
  Bold,
  Paintbrush,
  Type
} from 'lucide-react';

interface ControlPanelProps {
  items: NutritionItem[];
  setItems: React.Dispatch<React.SetStateAction<NutritionItem[]>>;
  settings: TableSettings;
  setSettings: React.Dispatch<React.SetStateAction<TableSettings>>;
  onResetToDefault: () => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  items,
  setItems,
  settings,
  setSettings,
  onResetToDefault,
}) => {
  const [activeTab, setActiveTab] = useState<'items' | 'content' | 'style'>('items');
  const [copiedNotification, setCopiedNotification] = useState<string | null>(null);

  // Helper to add new item
  const handleAddItem = (presetName?: string, presetValue?: string, isSub?: boolean, defaultNrv?: string, isBold?: boolean) => {
    const isCore = presetName ? isGbCoreNutrient(presetName) && !isSub : false;
    const defaultUnit = presetName ? getDefaultUnitForNutrient(presetName) : '克(g)';
    const newItem: NutritionItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: presetName || '新项目',
      value: presetValue || `0${defaultUnit}`,
      nrv: defaultNrv || '',
      isSubItem: isSub || false,
      isBold: isBold !== undefined ? isBold : isCore,
    };
    setItems((prev) => [...prev, newItem]);
  };

  // Set all item weights according to standard GB 28050 rule
  const handleApplyGbWeightRule = () => {
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        isBold: isGbCoreNutrient(item.name) && !item.isSubItem,
      }))
    );
    showNotification('已按国标GB 28050规范：核心营养素醒目加粗，自选/从属项常规细体');
  };

  // Delete item
  const handleDeleteItem = (id: string) => {
    if (items.length <= 1) {
      showNotification('至少保留一个营养项目');
      return;
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Move item up/down
  const handleMoveItem = (index: number, direction: 'up' | 'down') => {
    const newItems = [...items];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newItems.length) return;
    const temp = newItems[index];
    newItems[index] = newItems[targetIndex];
    newItems[targetIndex] = temp;
    setItems(newItems);
  };

  // Update item field
  const handleUpdateItem = (id: string, field: keyof NutritionItem, value: any) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          return { ...item, [field]: value };
        }
        return item;
      })
    );
  };

  // Auto calculate NRV% for a single item based on its name and value
  const calculateSingleNrv = (name: string, valueStr: string): string => {
    // Extract numbers
    const cleanName = name.replace(/^[一\-\—\s]+/, '').trim();
    const numMatch = valueStr.match(/(\d+(\.\d+)?)/);
    if (!numMatch) return '';
    const num = parseFloat(numMatch[1]);
    if (isNaN(num)) return '';

    // Match in standard DB
    for (const [key, std] of Object.entries(STANDARD_NRV_DATABASE)) {
      if (cleanName.includes(key) || key.includes(cleanName)) {
        // Check energy unit conversion if kcal was entered instead of kJ
        let valInStdUnit = num;
        if (key === '能量' && (valueStr.includes('千卡') || valueStr.toLowerCase().includes('kcal'))) {
          valInStdUnit = num * 4.184; // 1 kcal ~ 4.184 kJ
        }
        const percentage = Math.round((valInStdUnit / std.nrv) * 100);
        return `${percentage}%`;
      }
    }
    return '';
  };

  // Calculate NRV for one specific item
  const handleAutoCalcOne = (id: string) => {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const calcNrv = calculateSingleNrv(item.name, item.value);
    if (calcNrv) {
      handleUpdateItem(id, 'nrv', calcNrv);
      showNotification(`已自动计算 ${item.name} NRV% 为 ${calcNrv}`);
    } else {
      showNotification(`未能在国标数据库中精确匹配「${item.name}」，可手动填入 NRV%`);
    }
  };

  // Auto calculate all items
  const handleAutoCalculateAll = () => {
    let count = 0;
    setItems((prev) =>
      prev.map((item) => {
        const calcNrv = calculateSingleNrv(item.name, item.value);
        if (calcNrv) {
          count++;
          return { ...item, nrv: calcNrv };
        }
        return item;
      })
    );
    showNotification(`已智能计算 ${count} 项的国标 NRV% 参考值`);
  };

  // Apply a template preset
  const handleApplyPreset = (preset: typeof PRESET_TEMPLATES[0]) => {
    setSettings((prev) => ({
      ...prev,
      ...preset.settings,
    }));
    setItems(preset.items.map((i) => ({ ...i, id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 6)}` })));
    showNotification(`已应用模版：「${preset.name}」`);
  };

  // Auto balance column width ratios
  const handleAutoBalanceColumns = () => {
    const optimal = calculateOptimalColumnRatios(items, settings);
    setSettings((prev) => ({
      ...prev,
      col1Ratio: optimal.col1Ratio,
      col2Ratio: optimal.col2Ratio,
      col3Ratio: optimal.col3Ratio,
    }));
    showNotification(`已自动调整最佳列宽比例：${Math.round(optimal.col1Ratio * 100)}% : ${Math.round(optimal.col2Ratio * 100)}% : ${Math.round(optimal.col3Ratio * 100)}%`);
  };

  // Set explicit ratio preset
  const handleSetRatioPreset = (r1: number, r2: number) => {
    const r3 = Math.round((1 - r1 - r2) * 100) / 100;
    setSettings((prev) => ({
      ...prev,
      col1Ratio: r1,
      col2Ratio: r2,
      col3Ratio: r3,
    }));
    showNotification(`已应用列宽比例 ${Math.round(r1 * 100)}% : ${Math.round(r2 * 100)}% : ${Math.round(r3 * 100)}%`);
  };

  const showNotification = (msg: string) => {
    setCopiedNotification(msg);
    setTimeout(() => {
      setCopiedNotification(null);
    }, 2500);
  };

  return (
    <div id="control-panel-container" className="flex flex-col h-full bg-white border-r border-zinc-200">
      {/* Toast Notification */}
      {copiedNotification && (
        <div className="fixed top-4 right-4 z-50 bg-zinc-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2 animate-fade-in">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{copiedNotification}</span>
        </div>
      )}

      {/* Panel Top Header */}
      <div className="p-4 border-b border-zinc-200 bg-zinc-50/70">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-zinc-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
              参数控制面板
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">实时调整内容、营养项目与样式</p>
          </div>
          <button
            onClick={onResetToDefault}
            title="重置为默认值"
            className="p-1.5 text-zinc-500 hover:text-zinc-800 hover:bg-zinc-200/60 rounded-md transition-colors text-xs flex items-center gap-1 border border-zinc-200 bg-white"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重置</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center bg-zinc-200/70 p-1 rounded-lg mt-3.5 text-xs font-medium">
          <button
            id="tab-items-btn"
            onClick={() => setActiveTab('items')}
            className={`flex-1 py-1.5 px-3 rounded-md flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'items'
                ? 'bg-white text-zinc-900 shadow-xs font-semibold'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-emerald-600" />
            <span>项目列表 ({items.length})</span>
          </button>

          <button
            id="tab-content-btn"
            onClick={() => setActiveTab('content')}
            className={`flex-1 py-1.5 px-3 rounded-md flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'content'
                ? 'bg-white text-zinc-900 shadow-xs font-semibold'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 text-blue-600" />
            <span>文本排版</span>
          </button>

          <button
            id="tab-style-btn"
            onClick={() => setActiveTab('style')}
            className={`flex-1 py-1.5 px-3 rounded-md flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'style'
                ? 'bg-white text-zinc-900 shadow-xs font-semibold'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <Palette className="w-3.5 h-3.5 text-purple-600" />
            <span>表格样式</span>
          </button>
        </div>
      </div>

      {/* Tab Contents Area (Scrollable) */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* ==================================================== */}
        {/* TAB 1: 营养素项目清单 (Nutrient Items) */}
        {/* ==================================================== */}
        {activeTab === 'items' && (
          <div className="space-y-4">
            {/* Quick Actions Bar - Perfectly unified height (h-8), rounded corners (rounded-lg) and interactions */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                {/* 1. Calculate NRV% Button */}
                <button
                  id="auto-calc-all-btn"
                  type="button"
                  onClick={handleAutoCalculateAll}
                  className="flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-emerald-700 bg-emerald-50/90 hover:bg-emerald-100/90 active:bg-emerald-200/90 border border-emerald-200 hover:border-emerald-300 rounded-lg transition-all duration-150 active:scale-[0.98] cursor-pointer select-none shadow-2xs"
                  title="根据 GB 28050 中国国标基准值智能计算所有 NRV%"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  <span>计算NRV%</span>
                </button>

                {/* 2. Standardize Weight Button */}
                <button
                  id="apply-gb-weight-btn"
                  type="button"
                  onClick={handleApplyGbWeightRule}
                  className="flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-blue-700 bg-blue-50/90 hover:bg-blue-100/90 active:bg-blue-200/90 border border-blue-200 hover:border-blue-300 rounded-lg transition-all duration-150 active:scale-[0.98] cursor-pointer select-none shadow-2xs"
                  title="按国标规定：核心营养素醒目加粗，自选营养素（膳食纤维/钙/铁等）常规细体"
                >
                  <Bold className="w-3.5 h-3.5 text-blue-600" />
                  <span>规范粗细</span>
                </button>

                {/* 3. Batch Unit Conversion Group */}
                <div className="flex items-center h-8 px-2 text-xs text-zinc-600 bg-zinc-50 border border-zinc-200 hover:border-zinc-300 rounded-lg transition-all duration-150 gap-1.5 select-none shadow-2xs">
                  <span className="font-medium text-zinc-500 pl-1 text-xs">统一单位:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setItems((prev) => batchConvertItemUnits(prev, 'bilingual'));
                      showNotification('已统一为国标双语单位：克(g) / 毫克(mg) / 千焦(kJ)');
                    }}
                    className="h-6 px-2.5 text-xs font-medium rounded-md bg-white hover:bg-zinc-100 active:bg-zinc-200 text-zinc-700 border border-zinc-200 shadow-2xs transition-all duration-150 active:scale-95 cursor-pointer"
                    title="统一为双语国标格式：克(g)、毫克(mg)、千焦(kJ)"
                  >
                    克(g)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setItems((prev) => batchConvertItemUnits(prev, 'english'));
                      showNotification('已统一为英文简写单位：g / mg / kJ');
                    }}
                    className="h-6 px-2.5 text-xs font-medium rounded-md bg-white hover:bg-zinc-100 active:bg-zinc-200 text-zinc-700 border border-zinc-200 shadow-2xs transition-all duration-150 active:scale-95 cursor-pointer"
                    title="统一为英文简写：g、mg、kJ"
                  >
                    g / mg
                  </button>
                </div>
              </div>

              {/* Add Item Button */}
              <button
                id="add-item-btn"
                type="button"
                onClick={() => handleAddItem()}
                className="flex items-center gap-1.5 h-8 px-3.5 text-xs font-medium text-white bg-zinc-900 hover:bg-zinc-800 active:bg-black rounded-lg transition-all duration-150 active:scale-[0.98] shadow-xs cursor-pointer select-none"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>添加项目</span>
              </button>
            </div>

            {/* Quick Add Presets Chips */}
            <div>
              <div className="text-[11px] font-medium text-zinc-500 mb-1.5 flex items-center justify-between">
                <span>快捷添加常见营养素：</span>
                <span className="text-[10px] text-zinc-400">点击即加入表格</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {COMMON_NUTRIENT_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    onClick={() => handleAddItem(preset.name, preset.value, preset.isSubItem, preset.defaultNrv)}
                    className="text-[11px] px-2 py-0.5 bg-zinc-100 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 border border-zinc-200 text-zinc-700 rounded transition-colors"
                  >
                    + {preset.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Nutrient Items Table Header Guide */}
            <div className="grid grid-cols-12 gap-1.5 px-2 py-1 bg-zinc-100/80 rounded text-[11px] font-semibold text-zinc-600">
              <span className="col-span-1 text-center">子项</span>
              <span className="col-span-3">项目名称</span>
              <span className="col-span-3">数值 (含量)</span>
              <span className="col-span-2">单位</span>
              <span className="col-span-2 text-right">NRV%</span>
              <span className="col-span-1 text-center">操作</span>
            </div>

            {/* Items Rows */}
            <div className="space-y-2">
              {items.map((item, index) => {
                const { num: currentNum, unit: currentUnit } = splitValueAndUnit(item.value, item.name);
                const isPredefinedUnit = (STANDARD_UNIT_OPTIONS as readonly string[]).includes(currentUnit);

                return (
                  <div
                    key={item.id}
                    id={`item-row-${index}`}
                    className={`p-2.5 rounded-lg border transition-all ${
                      item.isSubItem
                        ? 'bg-zinc-50/90 border-zinc-200 pl-3.5'
                        : 'bg-white border-zinc-200 hover:border-zinc-300 shadow-xs'
                    }`}
                  >
                    <div className="grid grid-cols-12 gap-1.5 items-center">
                      {/* Sub-item Checkbox */}
                      <div className="col-span-1 flex items-center justify-center" title="勾选设为子项（如饱和脂肪、糖等）">
                        <input
                          type="checkbox"
                          checked={item.isSubItem}
                          onChange={(e) => handleUpdateItem(item.id, 'isSubItem', e.target.checked)}
                          className="w-3.5 h-3.5 text-emerald-600 rounded border-zinc-300 focus:ring-emerald-500 cursor-pointer"
                        />
                      </div>

                      {/* Name input */}
                      <div className="col-span-3">
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => handleUpdateItem(item.id, 'name', e.target.value)}
                          placeholder="如: 能量"
                          className={`w-full text-xs px-2 py-1 rounded border border-zinc-200 focus:outline-none focus:border-zinc-900 bg-white ${
                            item.isSubItem ? 'font-normal text-zinc-700' : 'font-medium text-zinc-900'
                          }`}
                        />
                      </div>

                      {/* Numerical Value input (Maintains Unit Automatically) */}
                      <div className="col-span-3">
                        <input
                          type="text"
                          value={currentNum}
                          onChange={(e) => {
                            const inputVal = e.target.value;
                            // Check if the user entered/pasted a complete string with a unit (e.g., "1800kJ" or "<0.5g")
                            const parsed = splitValueAndUnit(inputVal, item.name);
                            if (parsed.unit && parsed.unit !== currentUnit) {
                              // User typed/pasted a distinct unit in the number box
                              handleUpdateItem(item.id, 'value', combineValueAndUnit(parsed.num, parsed.unit));
                            } else {
                              // User is modifying the number: retain the current unit!
                              handleUpdateItem(item.id, 'value', combineValueAndUnit(inputVal, currentUnit));
                            }
                          }}
                          placeholder="数值 (如: 1602)"
                          className="w-full text-xs px-2 py-1 rounded border border-zinc-200 focus:outline-none focus:border-zinc-900 bg-white font-mono text-zinc-800"
                        />
                      </div>

                      {/* Unit Selector / Input (Preserves Numerical Value) */}
                      <div className="col-span-2">
                        <select
                          value={isPredefinedUnit ? currentUnit : '__custom__'}
                          onChange={(e) => {
                            const selected = e.target.value;
                            if (selected === '__custom__') {
                              const custom = window.prompt('请输入自定义单位 (如: IU, %, mg NE):', currentUnit) || currentUnit;
                              handleUpdateItem(item.id, 'value', combineValueAndUnit(currentNum, custom));
                            } else {
                              handleUpdateItem(item.id, 'value', combineValueAndUnit(currentNum, selected));
                            }
                          }}
                          className="w-full text-[11px] px-1 py-1 rounded border border-zinc-200 focus:outline-none focus:border-zinc-900 bg-white text-zinc-700 cursor-pointer font-sans"
                          title="选择或自定义营养素单位"
                        >
                          {STANDARD_UNIT_OPTIONS.map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                          {!isPredefinedUnit && currentUnit && (
                            <option value="__custom__">自定义: {currentUnit}</option>
                          )}
                          <option value="__custom__">+ 自定义单位...</option>
                        </select>
                      </div>

                      {/* NRV input & Single Calc */}
                      <div className="col-span-2 relative">
                        <input
                          type="text"
                          value={item.nrv}
                          onChange={(e) => handleUpdateItem(item.id, 'nrv', e.target.value)}
                          placeholder="如: 19%"
                          className="w-full text-xs px-2 py-1 rounded border border-zinc-200 focus:outline-none focus:border-zinc-900 bg-white font-mono text-right text-zinc-800"
                        />
                      </div>

                      {/* Actions: delete */}
                      <div className="col-span-1 flex items-center justify-center">
                        <button
                          onClick={() => handleDeleteItem(item.id)}
                          className="p-1 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="删除此项"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                  {/* Secondary control row: bold toggle, auto-calc button, subitem hint, move up/down */}
                  <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-zinc-100 text-[11px] text-zinc-400">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {/* Bold / Regular Font Weight Toggle */}
                      {(() => {
                        const bold = isItemBold(item, settings.highlightCoreNutrients ?? true);
                        return (
                          <button
                            type="button"
                            onClick={() => handleUpdateItem(item.id, 'isBold', !bold)}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-medium flex items-center gap-1 border transition-colors ${
                              bold
                                ? 'bg-zinc-900 text-white border-zinc-900 font-bold shadow-xs'
                                : 'bg-zinc-100 text-zinc-600 border-zinc-200 hover:bg-zinc-200'
                            }`}
                            title={bold ? '当前为加粗（醒目标示），点击切换为常规体' : '当前为常规细体，点击切换为加粗'}
                          >
                            <Bold className="w-2.5 h-2.5" />
                            <span>{bold ? '粗体 (醒目)' : '常规 (细体)'}</span>
                          </button>
                        );
                      })()}

                      {item.isSubItem ? (
                        <span className="text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded text-[10px] font-medium">
                          ↳ 子项 (前缀 {settings.subItemPrefix || '一'})
                        </span>
                      ) : (
                        <span className="text-zinc-500 text-[10px]">主项目</span>
                      )}
                      
                      <button
                        onClick={() => handleAutoCalcOne(item.id)}
                        className="text-[10px] text-emerald-600 hover:text-emerald-700 hover:underline flex items-center gap-0.5 ml-1"
                        title="根据国标自动计算当前项 NRV%"
                      >
                        <Sparkles className="w-2.5 h-2.5" />
                        计算NRV%
                      </button>

                      {/* Row Fill Color (XLS Style) */}
                      <div className="flex items-center gap-1 ml-1 pl-1.5 border-l border-zinc-200" title="设置此行单元格填充背景色 (类似 Excel/XLS)">
                        <Paintbrush className="w-2.5 h-2.5 text-zinc-400" />
                        <span className="text-[10px] text-zinc-500">行背景:</span>
                        <input
                          type="color"
                          value={item.rowBgColor || '#ffffff'}
                          onChange={(e) => handleUpdateItem(item.id, 'rowBgColor', e.target.value)}
                          className="w-4 h-4 rounded border border-zinc-300 cursor-pointer p-0"
                        />
                        {item.rowBgColor && (
                          <button
                            onClick={() => handleUpdateItem(item.id, 'rowBgColor', undefined)}
                            className="text-[9px] text-zinc-400 hover:text-red-500 underline"
                            title="清除填充色"
                          >
                            无
                          </button>
                        )}
                      </div>

                      {/* Row Text Color */}
                      <div className="flex items-center gap-1 ml-1 pl-1.5 border-l border-zinc-200" title="设置此行独立文字颜色">
                        <Type className="w-2.5 h-2.5 text-zinc-400" />
                        <span className="text-[10px] text-zinc-500">字色:</span>
                        <input
                          type="color"
                          value={item.textColor || settings.textColor || '#000000'}
                          onChange={(e) => handleUpdateItem(item.id, 'textColor', e.target.value)}
                          className="w-4 h-4 rounded border border-zinc-300 cursor-pointer p-0"
                        />
                        {item.textColor && (
                          <button
                            onClick={() => handleUpdateItem(item.id, 'textColor', undefined)}
                            className="text-[9px] text-zinc-400 hover:text-red-500 underline"
                            title="恢复默认文字颜色"
                          >
                            默认
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5">
                      <button
                        onClick={() => handleMoveItem(index, 'up')}
                        disabled={index === 0}
                        className="p-1 text-zinc-400 hover:text-zinc-700 disabled:opacity-30 rounded hover:bg-zinc-100"
                        title="上移"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleMoveItem(index, 'down')}
                        disabled={index === items.length - 1}
                        className="p-1 text-zinc-400 hover:text-zinc-700 disabled:opacity-30 rounded hover:bg-zinc-100"
                        title="下移"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            </div>

            {/* GB 28050 Standards Reference Note */}
            <div className="p-3 bg-zinc-50 rounded-lg border border-zinc-200 text-xs text-zinc-600 flex items-start gap-2">
              <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
              <div className="space-y-1.5 text-[11px] leading-relaxed">
                <p className="font-semibold text-zinc-800">国标排版规范 (GB 28050 字体层级)：</p>
                <ul className="list-disc pl-4 space-y-1 text-zinc-600">
                  <li>
                    <strong className="text-zinc-800">加粗醒目</strong>：能量、蛋白质、脂肪、碳水化合物、钠 等“1+4”核心营养素名称及数值需醒目标示。
                  </li>
                  <li>
                    <strong className="text-zinc-800">常规细体</strong>：膳食纤维、钙、铁、锌、维生素等自选营养素与从属子项目保持常规体，形成视觉主次对比。
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* TAB 2: 表头、文本与字体排版 (Headers, Text & Typography) */}
        {/* ==================================================== */}
        {activeTab === 'content' && (
          <div className="space-y-4">
            {/* Presets Grid */}
            <div>
              <label className="text-xs font-semibold text-zinc-800 block mb-2">快速应用风格模版</label>
              <div className="grid grid-cols-2 gap-2">
                {PRESET_TEMPLATES.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => handleApplyPreset(preset)}
                    className="p-2.5 text-left rounded-lg border border-zinc-200 hover:border-zinc-900 bg-zinc-50/50 hover:bg-white transition-all text-xs group"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-zinc-900 group-hover:text-black">{preset.name}</span>
                      {preset.badge && (
                        <span className="text-[10px] bg-zinc-200/80 text-zinc-700 px-1.5 py-0.2 rounded">
                          {preset.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-500 line-clamp-2">{preset.description}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Typography & Fonts Configuration */}
            <div className="p-3 bg-zinc-50/80 rounded-lg border border-zinc-200 space-y-3">
              <label className="text-xs font-semibold text-zinc-800 block">字体与字号设置</label>

              <div>
                <span className="text-[11px] text-zinc-500 block mb-1">字体族 (Font Family)</span>
                <select
                  value={settings.fontFamily}
                  onChange={(e) => setSettings((prev) => ({ ...prev, fontFamily: e.target.value }))}
                  className="w-full text-xs px-2.5 py-1.5 rounded border border-zinc-300 bg-white"
                >
                  <option value="system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', 'SimHei', sans-serif">
                    系统默认黑体 (PingFang / 微软雅黑 / SimHei)
                  </option>
                  <option value="'Helvetica Neue', Helvetica, Arial, 'PingFang SC', sans-serif">
                    Helvetica / Arial (现代无衬线)
                  </option>
                  <option value="'Songti SC', 'SimSun', STSong, serif">
                    宋体 (Songti / SimSun 经典传统)
                  </option>
                  <option value="'Courier New', Courier, monospace">
                    等宽代码字体 (Monospace)
                  </option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-zinc-500 block mb-1">标题字号 (px)</span>
                  <input
                    type="number"
                    min="11"
                    max="24"
                    step="0.5"
                    value={settings.titleFontSize}
                    onChange={(e) => setSettings((prev) => ({ ...prev, titleFontSize: parseFloat(e.target.value) || 16 }))}
                    className="w-full text-xs px-2 py-1 rounded border border-zinc-300 font-mono"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-zinc-500 block mb-1">正文字号 (px)</span>
                  <input
                    type="number"
                    min="9"
                    max="18"
                    step="0.5"
                    value={settings.bodyFontSize}
                    onChange={(e) => setSettings((prev) => ({ ...prev, bodyFontSize: parseFloat(e.target.value) || 12 }))}
                    className="w-full text-xs px-2 py-1 rounded border border-zinc-300 font-mono"
                  />
                </div>
              </div>

              {/* Core nutrients highlight toggle */}
              <div className="pt-2 border-t border-zinc-200 flex items-center justify-between">
                <div>
                  <span className="text-xs font-medium text-zinc-800 block">GB 28050 核心营养素加粗醒目</span>
                  <span className="text-[10px] text-zinc-500 block">自动加粗能量/蛋白质/脂肪/碳水化合物/钠</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.highlightCoreNutrients ?? true}
                  onChange={(e) => setSettings((prev) => ({ ...prev, highlightCoreNutrients: e.target.checked }))}
                  className="w-3.5 h-3.5 text-emerald-600 rounded cursor-pointer"
                />
              </div>
            </div>

            {/* Table Title Settings */}
            <div className="p-3 bg-zinc-50/80 rounded-lg border border-zinc-200 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-800">表头大标题</label>
                <label className="flex items-center gap-1.5 text-xs text-zinc-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.showTitle}
                    onChange={(e) => setSettings((prev) => ({ ...prev, showTitle: e.target.checked }))}
                    className="w-3.5 h-3.5 text-emerald-600 rounded border-zinc-300 focus:ring-emerald-500"
                  />
                  <span>显示标题</span>
                </label>
              </div>

              {settings.showTitle && (
                <div className="grid grid-cols-1 gap-2.5">
                  <input
                    type="text"
                    value={settings.title}
                    onChange={(e) => setSettings((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="如: 营养成分表"
                    className="w-full text-xs px-3 py-1.5 rounded border border-zinc-300 focus:outline-none focus:border-zinc-900 bg-white font-medium"
                  />

                  {/* Title Placement: Outside vs Inside Table Top Row */}
                  <div className="flex items-center justify-between text-xs text-zinc-700 bg-white p-2 rounded border border-zinc-200">
                    <span className="font-medium">标题显示位置：</span>
                    <div className="flex items-center gap-1 bg-zinc-100 p-0.5 rounded border border-zinc-200">
                      <button
                        type="button"
                        onClick={() => setSettings((prev) => ({ ...prev, titlePlacement: 'outside' }))}
                        className={`px-2.5 py-1 rounded text-xs transition ${
                          (settings.titlePlacement || 'outside') === 'outside'
                            ? 'bg-zinc-900 text-white font-semibold shadow-xs'
                            : 'text-zinc-600 hover:text-zinc-900'
                        }`}
                      >
                        表格外部顶部
                      </button>
                      <button
                        type="button"
                        onClick={() => setSettings((prev) => ({ ...prev, titlePlacement: 'inside' }))}
                        className={`px-2.5 py-1 rounded text-xs transition ${
                          settings.titlePlacement === 'inside'
                            ? 'bg-zinc-900 text-white font-semibold shadow-xs'
                            : 'text-zinc-600 hover:text-zinc-900'
                        }`}
                      >
                        表格内部首行
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Column Headers Settings */}
            <div className="p-3 bg-zinc-50/80 rounded-lg border border-zinc-200 space-y-3">
              <label className="text-xs font-semibold text-zinc-800 block">三列表头名称</label>
              
              <div className="space-y-2.5">
                <div>
                  <span className="text-[11px] text-zinc-500 block mb-1">第一列（项目名称列）：</span>
                  <input
                    type="text"
                    value={settings.col1Header}
                    onChange={(e) => setSettings((prev) => ({ ...prev, col1Header: e.target.value }))}
                    className="w-full text-xs px-2.5 py-1.5 rounded border border-zinc-300 focus:outline-none focus:border-zinc-900 bg-white"
                  />
                </div>

                <div>
                  <span className="text-[11px] text-zinc-500 block mb-1">第二列（基准含量列）：</span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={settings.col2Header}
                      onChange={(e) => setSettings((prev) => ({ ...prev, col2Header: e.target.value }))}
                      className="flex-1 text-xs px-2.5 py-1.5 rounded border border-zinc-300 focus:outline-none focus:border-zinc-900 bg-white"
                    />
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          setSettings((prev) => ({ ...prev, col2Header: e.target.value }));
                        }
                      }}
                      className="text-xs px-2 py-1 rounded border border-zinc-300 bg-white text-zinc-700"
                    >
                      <option value="">快速选择</option>
                      <option value="每100克(g)">每100克(g)</option>
                      <option value="每100毫升(mL)">每100毫升(mL)</option>
                      <option value="每100g">每100g</option>
                      <option value="每100mL">每100mL</option>
                      <option value="每份(30g)">每份(30g)</option>
                      <option value="每份(1袋)">每份(1袋)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] text-zinc-500">第三列（NRV% 列）：</span>
                    <label className="flex items-center gap-1 text-[11px] text-zinc-600 cursor-pointer" title="当表头含 / 符号时，折行为上下两行以节省横向空间">
                      <input
                        type="checkbox"
                        checked={!!settings.headerWrap}
                        onChange={(e) => setSettings((prev) => ({ ...prev, headerWrap: e.target.checked }))}
                        className="w-3 h-3 text-emerald-600 rounded"
                      />
                      <span>中英双行折行</span>
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={settings.col3Header}
                      onChange={(e) => setSettings((prev) => ({ ...prev, col3Header: e.target.value }))}
                      className="flex-1 text-xs px-2.5 py-1.5 rounded border border-zinc-300 focus:outline-none focus:border-zinc-900 bg-white"
                    />
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          setSettings((prev) => ({ ...prev, col3Header: e.target.value }));
                          // If changing to a long header, auto balance if column 3 is currently narrow
                          if (e.target.value.includes('营养素参考值%') && (1 - settings.col1Ratio - settings.col2Ratio) < 0.32) {
                            handleAutoBalanceColumns();
                          }
                        }
                      }}
                      className="text-xs px-2 py-1 rounded border border-zinc-300 bg-white text-zinc-700"
                    >
                      <option value="">快速选择</option>
                      <option value="营养素参考值% / NRV%">营养素参考值% / NRV%</option>
                      <option value="营养素参考值%">营养素参考值% (国标常用)</option>
                      <option value="NRV%">NRV% (紧凑款)</option>
                      <option value="NRV %">NRV %</option>
                      <option value="营养素参考值(NRV)%">营养素参考值(NRV)%</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Footnote / Warning Settings */}
            <div className="p-3 bg-zinc-50/80 rounded-lg border border-zinc-200 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-800">底部警示语 / 备注说明</label>
                <label className="flex items-center gap-1.5 text-xs text-zinc-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.showFootnote}
                    onChange={(e) => setSettings((prev) => ({ ...prev, showFootnote: e.target.checked }))}
                    className="w-3.5 h-3.5 text-emerald-600 rounded border-zinc-300 focus:ring-emerald-500"
                  />
                  <span>显示警示语</span>
                </label>
              </div>

              {settings.showFootnote && (
                <div className="space-y-2.5">
                  <textarea
                    rows={2}
                    value={settings.footnote}
                    onChange={(e) => setSettings((prev) => ({ ...prev, footnote: e.target.value }))}
                    placeholder="如: 儿童青少年应避免过量摄入盐油糖"
                    className="w-full text-xs p-2 rounded border border-zinc-300 focus:outline-none focus:border-zinc-900 bg-white"
                  />

                  {/* Footnote Alignment & Font Size */}
                  <div className="flex items-center justify-between text-xs text-zinc-600 bg-white p-2 rounded border border-zinc-200">
                    <div className="flex items-center gap-2">
                      <span>对齐方式：</span>
                      <div className="flex items-center gap-1 bg-zinc-200/70 p-0.5 rounded">
                        {(['center', 'left', 'right'] as const).map((align) => (
                          <button
                            key={align}
                            onClick={() => setSettings((prev) => ({ ...prev, footnoteAlign: align }))}
                            className={`px-2 py-0.5 rounded text-[11px] transition ${
                              (settings.footnoteAlign || 'center') === align
                                ? 'bg-white font-semibold text-zinc-900 shadow-xs'
                                : 'text-zinc-600 hover:text-zinc-900'
                            }`}
                          >
                            {align === 'center' ? '居中 (默认)' : align === 'left' ? '居左' : '居右'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-zinc-500">字号:</span>
                      <input
                        type="number"
                        min="8"
                        max="16"
                        step="0.5"
                        value={settings.footnoteFontSize}
                        onChange={(e) => setSettings((prev) => ({ ...prev, footnoteFontSize: parseFloat(e.target.value) || 10 }))}
                        className="w-14 text-xs px-1.5 py-0.5 rounded border border-zinc-300 text-center font-mono"
                      />
                      <span className="text-[11px] text-zinc-400">px</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    <span className="text-[10px] text-zinc-400">常用语：</span>
                    <button
                      onClick={() => setSettings((prev) => ({ ...prev, footnote: '儿童青少年应避免过量摄入盐油糖' }))}
                      className="text-[10px] text-zinc-600 hover:text-zinc-900 underline"
                    >
                      儿童青少年警示语
                    </button>
                    <button
                      onClick={() => setSettings((prev) => ({ ...prev, footnote: '营养素参考值(NRV)依据GB 28050计算' }))}
                      className="text-[10px] text-zinc-600 hover:text-zinc-900 underline"
                    >
                      NRV依据说明
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Sub-item prefix config */}
            <div className="flex items-center justify-between p-3 bg-zinc-50/80 rounded-lg border border-zinc-200 text-xs">
              <span className="font-semibold text-zinc-800">子项缩进前缀符号</span>
              <div className="flex gap-1">
                {['一', '— ', '- ', '  '].map((sym) => (
                  <button
                    key={sym}
                    onClick={() => setSettings((prev) => ({ ...prev, subItemPrefix: sym }))}
                    className={`px-2.5 py-1 rounded text-xs border ${
                      settings.subItemPrefix === sym
                        ? 'bg-zinc-900 text-white border-zinc-900 font-semibold'
                        : 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-100'
                    }`}
                  >
                    {sym === '  ' ? '空格缩进' : sym}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* TAB 3: 尺寸、色彩与边框排版 (Styling & Formatting) */}
        {/* ==================================================== */}
        {activeTab === 'style' && (
          <div className="space-y-4">
            {/* Color Scheme */}
            <div className="p-3 bg-zinc-50/80 rounded-lg border border-zinc-200 space-y-3">
              <label className="text-xs font-semibold text-zinc-800 block">色彩配置</label>

              <div className="grid grid-cols-2 gap-3">
                {/* Background Color */}
                <div>
                  <span className="text-[11px] text-zinc-500 block mb-1">卡片背景色</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      disabled={settings.isTransparentBg}
                      value={settings.bgColor}
                      onChange={(e) => setSettings((prev) => ({ ...prev, bgColor: e.target.value }))}
                      className="w-8 h-8 rounded border border-zinc-300 cursor-pointer disabled:opacity-40"
                    />
                    <input
                      type="text"
                      disabled={settings.isTransparentBg}
                      value={settings.bgColor}
                      onChange={(e) => setSettings((prev) => ({ ...prev, bgColor: e.target.value }))}
                      className="flex-1 text-xs px-2 py-1 rounded border border-zinc-300 uppercase font-mono disabled:opacity-40"
                    />
                  </div>
                  <label className="flex items-center gap-1.5 text-[11px] text-zinc-600 mt-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.isTransparentBg}
                      onChange={(e) => setSettings((prev) => ({ ...prev, isTransparentBg: e.target.checked }))}
                      className="w-3 h-3 text-emerald-600 rounded"
                    />
                    <span>透明背景 (适合直接贴入包材)</span>
                  </label>
                </div>

                {/* Text Color */}
                <div>
                  <span className="text-[11px] text-zinc-500 block mb-1">通用文字颜色</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={settings.textColor}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          textColor: e.target.value,
                        }))
                      }
                      className="w-8 h-8 rounded border border-zinc-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={settings.textColor}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          textColor: e.target.value,
                        }))
                      }
                      className="flex-1 text-xs px-2 py-1 rounded border border-zinc-300 uppercase font-mono"
                    />
                  </div>
                  <div className="flex gap-1 mt-1.5">
                    {['#000000', '#18181B', '#FFFFFF', '#059669', '#1E3A8A'].map((c) => (
                      <button
                        key={c}
                        onClick={() =>
                          setSettings((prev) => ({
                            ...prev,
                            textColor: c,
                          }))
                        }
                        style={{ backgroundColor: c }}
                        className="w-4 h-4 rounded-full border border-zinc-300 shadow-xs"
                        title={c}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Table Header & Title Custom Background Fills (XLS Style) */}
              <div className="pt-2.5 border-t border-zinc-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-800">表头与标题背景填充</span>
                  <span className="text-[10px] text-zinc-400">支持XLS及醒目报表底色风格</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {/* Header Row Background */}
                  <div className="bg-white p-2 rounded border border-zinc-200 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-zinc-700 font-medium">三列表头行底色</span>
                      {settings.headerBgColor ? (
                        <button
                          type="button"
                          onClick={() => setSettings((prev) => ({ ...prev, headerBgColor: '' }))}
                          className="text-[10px] text-zinc-400 hover:text-red-500 underline"
                        >
                          清除
                        </button>
                      ) : (
                        <span className="text-[10px] text-zinc-400">无底色</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={settings.headerBgColor || '#f4f4f5'}
                        onChange={(e) => setSettings((prev) => ({ ...prev, headerBgColor: e.target.value }))}
                        className="w-6 h-6 rounded border border-zinc-300 cursor-pointer p-0"
                      />
                      <div className="flex gap-1 flex-1">
                        {['#f4f4f5', '#e2e8f0', '#ecfdf5', '#eff6ff', '#fef3c7'].map((bg) => (
                          <button
                            key={bg}
                            type="button"
                            onClick={() => setSettings((prev) => ({ ...prev, headerBgColor: bg }))}
                            style={{ backgroundColor: bg }}
                            className="w-4 h-4 rounded border border-zinc-300 shadow-2xs hover:scale-110 transition"
                            title={`快速底色: ${bg}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Title Row Background (Inside mode) */}
                  <div className="bg-white p-2 rounded border border-zinc-200 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-zinc-700 font-medium">大标题行底色</span>
                      {settings.titleBgColor ? (
                        <button
                          type="button"
                          onClick={() => setSettings((prev) => ({ ...prev, titleBgColor: '' }))}
                          className="text-[10px] text-zinc-400 hover:text-red-500 underline"
                        >
                          清除
                        </button>
                      ) : (
                        <span className="text-[10px] text-zinc-400">无底色</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={settings.titleBgColor || '#f4f4f5'}
                        onChange={(e) => setSettings((prev) => ({ ...prev, titleBgColor: e.target.value }))}
                        className="w-6 h-6 rounded border border-zinc-300 cursor-pointer p-0"
                      />
                      <div className="flex gap-1 flex-1">
                        {['#f4f4f5', '#e2e8f0', '#ecfdf5', '#eff6ff', '#fef3c7'].map((bg) => (
                          <button
                            key={bg}
                            type="button"
                            onClick={() => setSettings((prev) => ({ ...prev, titleBgColor: bg }))}
                            style={{ backgroundColor: bg }}
                            className="w-4 h-4 rounded border border-zinc-300 shadow-2xs hover:scale-110 transition"
                            title={`快速底色: ${bg}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Specific Text Colors for Header & Title */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="flex items-center justify-between text-xs bg-white p-1.5 rounded border border-zinc-200">
                    <span className="text-[11px] text-zinc-600">表头文字颜色:</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={settings.headerTextColor || settings.textColor || '#000000'}
                        onChange={(e) => setSettings((prev) => ({ ...prev, headerTextColor: e.target.value }))}
                        className="w-5 h-5 rounded border border-zinc-300 cursor-pointer p-0"
                      />
                      {settings.headerTextColor && (
                        <button
                          type="button"
                          onClick={() => setSettings((prev) => ({ ...prev, headerTextColor: '' }))}
                          className="text-[10px] text-zinc-400 hover:text-red-500 underline"
                        >
                          重置
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs bg-white p-1.5 rounded border border-zinc-200">
                    <span className="text-[11px] text-zinc-600">大标题字色:</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={settings.titleTextColor || settings.textColor || '#000000'}
                        onChange={(e) => setSettings((prev) => ({ ...prev, titleTextColor: e.target.value }))}
                        className="w-5 h-5 rounded border border-zinc-300 cursor-pointer p-0"
                      />
                      {settings.titleTextColor && (
                        <button
                          type="button"
                          onClick={() => setSettings((prev) => ({ ...prev, titleTextColor: '' }))}
                          className="text-[10px] text-zinc-400 hover:text-red-500 underline"
                        >
                          重置
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Table Borders & Dividers Colors */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-200">
                <div>
                  <span className="text-[11px] text-zinc-500 block mb-1">主表格线颜色 (外框/表头/底线)</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={settings.borderColor}
                      onChange={(e) => setSettings((prev) => ({ ...prev, borderColor: e.target.value }))}
                      className="w-7 h-7 rounded border border-zinc-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={settings.borderColor}
                      onChange={(e) => setSettings((prev) => ({ ...prev, borderColor: e.target.value }))}
                      className="flex-1 text-xs px-2 py-1 rounded border border-zinc-300 uppercase font-mono"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] text-zinc-500">行间分割线颜色</span>
                    {settings.dividerColor && (
                      <button
                        onClick={() => setSettings((prev) => ({ ...prev, dividerColor: '' }))}
                        className="text-[10px] text-zinc-400 hover:text-red-500 underline"
                      >
                        跟随主表格线
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={settings.dividerColor || settings.borderColor || '#000000'}
                      onChange={(e) => setSettings((prev) => ({ ...prev, dividerColor: e.target.value }))}
                      className="w-7 h-7 rounded border border-zinc-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      placeholder="默认同主表格线"
                      value={settings.dividerColor || ''}
                      onChange={(e) => setSettings((prev) => ({ ...prev, dividerColor: e.target.value }))}
                      className="flex-1 text-xs px-2 py-1 rounded border border-zinc-300 uppercase font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Column Widths & Spacing Auto Adjust Section */}
            <div className="p-3 bg-zinc-50/80 rounded-lg border border-zinc-200 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Columns className="w-4 h-4 text-emerald-600" />
                  <label className="text-xs font-semibold text-zinc-800">三列宽度与间距分配</label>
                </div>
                <button
                  onClick={handleAutoBalanceColumns}
                  className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-300 rounded text-xs font-medium hover:bg-emerald-100 flex items-center gap-1 shadow-xs transition"
                  title="根据文本字数自动计算最优三列比例，彻底消除表头和内容重叠"
                >
                  <Sparkles className="w-3 h-3 text-emerald-600" />
                  <span>智能自适应</span>
                </button>
              </div>

              {/* Visual Proportion Bar */}
              <div className="space-y-1.5">
                <div className="h-3.5 w-full bg-zinc-200 rounded-md overflow-hidden flex text-[10px] font-mono font-medium text-white shadow-xs">
                  <div
                    style={{ width: `${Math.round(settings.col1Ratio * 100)}%` }}
                    className="bg-indigo-500 h-full flex items-center justify-center truncate px-1"
                    title={`第一列: ${Math.round(settings.col1Ratio * 100)}%`}
                  >
                    {Math.round(settings.col1Ratio * 100)}%
                  </div>
                  <div
                    style={{ width: `${Math.round(settings.col2Ratio * 100)}%` }}
                    className="bg-sky-500 h-full flex items-center justify-center truncate px-1"
                    title={`第二列: ${Math.round(settings.col2Ratio * 100)}%`}
                  >
                    {Math.round(settings.col2Ratio * 100)}%
                  </div>
                  <div
                    style={{ width: `${Math.round((1 - settings.col1Ratio - settings.col2Ratio) * 100)}%` }}
                    className="bg-emerald-500 h-full flex items-center justify-center truncate px-1"
                    title={`第三列: ${Math.round((1 - settings.col1Ratio - settings.col2Ratio) * 100)}%`}
                  >
                    {Math.round((1 - settings.col1Ratio - settings.col2Ratio) * 100)}%
                  </div>
                </div>
                <div className="flex justify-between text-[10px] text-zinc-500">
                  <span className="text-indigo-600 font-medium">● 第1列 (项目)</span>
                  <span className="text-sky-600 font-medium">● 第2列 (含量)</span>
                  <span className="text-emerald-600 font-medium">● 第3列 (NRV%)</span>
                </div>
              </div>

              {/* Slider for Col 1 & Col 2 */}
              <div className="space-y-2 pt-1">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-zinc-600">第一列占比 (项目):</span>
                    <span className="font-mono text-zinc-900 font-medium">{Math.round(settings.col1Ratio * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="50"
                    step="1"
                    value={Math.round(settings.col1Ratio * 100)}
                    onChange={(e) => {
                      const newCol1 = parseInt(e.target.value, 10) / 100;
                      const maxCol2 = 0.90 - newCol1;
                      const newCol2 = Math.min(settings.col2Ratio, maxCol2);
                      const newCol3 = Math.round((1 - newCol1 - newCol2) * 100) / 100;
                      setSettings((prev) => ({
                        ...prev,
                        col1Ratio: newCol1,
                        col2Ratio: newCol2,
                        col3Ratio: newCol3,
                      }));
                    }}
                    className="w-full h-1.5 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-zinc-600">第二列占比 (含量):</span>
                    <span className="font-mono text-zinc-900 font-medium">{Math.round(settings.col2Ratio * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="50"
                    step="1"
                    value={Math.round(settings.col2Ratio * 100)}
                    onChange={(e) => {
                      const newCol2 = parseInt(e.target.value, 10) / 100;
                      const maxCol1 = 0.90 - newCol2;
                      const newCol1 = Math.min(settings.col1Ratio, maxCol1);
                      const newCol3 = Math.round((1 - newCol1 - newCol2) * 100) / 100;
                      setSettings((prev) => ({
                        ...prev,
                        col1Ratio: newCol1,
                        col2Ratio: newCol2,
                        col3Ratio: newCol3,
                      }));
                    }}
                    className="w-full h-1.5 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-sky-600"
                  />
                </div>
              </div>

              {/* Quick Ratio Presets */}
              <div className="pt-2 border-t border-zinc-200">
                <span className="text-[11px] text-zinc-500 block mb-1.5">常用比例预设：</span>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  <button
                    onClick={() => handleSetRatioPreset(0.30, 0.32)}
                    className={`px-2 py-1 rounded text-left border text-[11px] transition ${
                      Math.round(settings.col1Ratio * 100) === 30 && Math.round(settings.col2Ratio * 100) === 32
                        ? 'bg-zinc-900 text-white font-medium border-zinc-900'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                    }`}
                  >
                    30% : 32% : 38% (防叠推荐)
                  </button>
                  <button
                    onClick={() => handleSetRatioPreset(0.33, 0.33)}
                    className={`px-2 py-1 rounded text-left border text-[11px] transition ${
                      Math.round(settings.col1Ratio * 100) === 33 && Math.round(settings.col2Ratio * 100) === 33
                        ? 'bg-zinc-900 text-white font-medium border-zinc-900'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                    }`}
                  >
                    33% : 33% : 34% (等宽均分)
                  </button>
                  <button
                    onClick={() => handleSetRatioPreset(0.28, 0.36)}
                    className={`px-2 py-1 rounded text-left border text-[11px] transition ${
                      Math.round(settings.col1Ratio * 100) === 28 && Math.round(settings.col2Ratio * 100) === 36
                        ? 'bg-zinc-900 text-white font-medium border-zinc-900'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                    }`}
                  >
                    28% : 36% : 36% (宽含量列)
                  </button>
                  <button
                    onClick={() => handleSetRatioPreset(0.40, 0.30)}
                    className={`px-2 py-1 rounded text-left border text-[11px] transition ${
                      Math.round(settings.col1Ratio * 100) === 40 && Math.round(settings.col2Ratio * 100) === 30
                        ? 'bg-zinc-900 text-white font-medium border-zinc-900'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                    }`}
                  >
                    40% : 30% : 30% (长项目名)
                  </button>
                </div>
              </div>

              {/* Column Text Offsets & Inner Padding Controls */}
              <div className="pt-2.5 border-t border-zinc-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-800">列文字边距微调 (防贴边)</span>
                  <div className="flex gap-1">
                    {[4, 8, 12, 16].map((offsetVal) => (
                      <button
                        key={offsetVal}
                        type="button"
                        onClick={() =>
                          setSettings((prev) => ({
                            ...prev,
                            col1Offset: offsetVal,
                            col3Offset: offsetVal,
                            col2Offset: Math.max(4, offsetVal - 2),
                          }))
                        }
                        className={`px-1.5 py-0.5 rounded text-[10px] border transition ${
                          (settings.col1Offset ?? 8) === offsetVal && (settings.col3Offset ?? 8) === offsetVal
                            ? 'bg-zinc-900 text-white border-zinc-900 font-medium'
                            : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-100'
                        }`}
                      >
                        {offsetVal}px
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {/* Col 1 Left Offset */}
                  <div className="bg-white p-2 rounded border border-zinc-200 space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-zinc-600 font-medium">项目列左边距:</span>
                      <span className="font-mono text-zinc-900 font-semibold">{settings.col1Offset ?? 8} px</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="30"
                      step="1"
                      value={settings.col1Offset ?? 8}
                      onChange={(e) => setSettings((prev) => ({ ...prev, col1Offset: parseInt(e.target.value, 10) || 0 }))}
                      className="w-full h-1.5 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                    />
                  </div>

                  {/* Col 3 Right Offset */}
                  <div className="bg-white p-2 rounded border border-zinc-200 space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-zinc-600 font-medium">NRV%列右边距:</span>
                      <span className="font-mono text-zinc-900 font-semibold">{settings.col3Offset ?? 8} px</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="30"
                      step="1"
                      value={settings.col3Offset ?? 8}
                      onChange={(e) => setSettings((prev) => ({ ...prev, col3Offset: parseInt(e.target.value, 10) || 0 }))}
                      className="w-full h-1.5 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                    />
                  </div>
                </div>

                {/* Column Text Alignment Row */}
                <div className="pt-1 space-y-1.5">
                  <span className="text-[11px] text-zinc-500 block">各列文字对齐方式：</span>
                  <div className="grid grid-cols-3 gap-1.5 text-xs">
                    {/* Col 1 Align */}
                    <div className="bg-white p-1.5 rounded border border-zinc-200 space-y-1">
                      <span className="text-[10px] text-zinc-500 block">项目列</span>
                      <div className="flex gap-0.5 bg-zinc-100 p-0.5 rounded">
                        {(['left', 'center', 'right'] as const).map((a) => (
                          <button
                            key={a}
                            type="button"
                            onClick={() => setSettings((prev) => ({ ...prev, col1Align: a }))}
                            className={`flex-1 py-0.5 text-[10px] rounded transition ${
                              (settings.col1Align || 'left') === a ? 'bg-white font-semibold text-zinc-900 shadow-2xs' : 'text-zinc-500'
                            }`}
                          >
                            {a === 'left' ? '左' : a === 'center' ? '中' : '右'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Col 2 Align */}
                    <div className="bg-white p-1.5 rounded border border-zinc-200 space-y-1">
                      <span className="text-[10px] text-zinc-500 block">含量列</span>
                      <div className="flex gap-0.5 bg-zinc-100 p-0.5 rounded">
                        {(['left', 'center', 'right'] as const).map((a) => (
                          <button
                            key={a}
                            type="button"
                            onClick={() => setSettings((prev) => ({ ...prev, col2Align: a }))}
                            className={`flex-1 py-0.5 text-[10px] rounded transition ${
                              (settings.col2Align || 'right') === a ? 'bg-white font-semibold text-zinc-900 shadow-2xs' : 'text-zinc-500'
                            }`}
                          >
                            {a === 'left' ? '左' : a === 'center' ? '中' : '右'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Col 3 Align */}
                    <div className="bg-white p-1.5 rounded border border-zinc-200 space-y-1">
                      <span className="text-[10px] text-zinc-500 block">NRV%列</span>
                      <div className="flex gap-0.5 bg-zinc-100 p-0.5 rounded">
                        {(['left', 'center', 'right'] as const).map((a) => (
                          <button
                            key={a}
                            type="button"
                            onClick={() => setSettings((prev) => ({ ...prev, col3Align: a }))}
                            className={`flex-1 py-0.5 text-[10px] rounded transition ${
                              (settings.col3Align || 'right') === a ? 'bg-white font-semibold text-zinc-900 shadow-2xs' : 'text-zinc-500'
                            }`}
                          >
                            {a === 'left' ? '左' : a === 'center' ? '中' : '右'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Card & Layout Dimensions */}
            <div className="p-3 bg-zinc-50/80 rounded-lg border border-zinc-200 space-y-3">
              <label className="text-xs font-semibold text-zinc-800 block">尺寸与间距设置</label>

              {/* Table Width */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-600">表格宽度:</span>
                  <span className="font-mono text-zinc-900 font-medium">{settings.width} px</span>
                </div>
                <input
                  type="range"
                  min="280"
                  max="600"
                  step="10"
                  value={settings.width}
                  onChange={(e) => setSettings((prev) => ({ ...prev, width: parseInt(e.target.value, 10) }))}
                  className="w-full h-1.5 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-zinc-900"
                />
              </div>

              {/* Row Height */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-600">行高 (Row Height):</span>
                  <span className="font-mono text-zinc-900 font-medium">{settings.rowHeight} px</span>
                </div>
                <input
                  type="range"
                  min="22"
                  max="44"
                  step="1"
                  value={settings.rowHeight}
                  onChange={(e) => setSettings((prev) => ({ ...prev, rowHeight: parseInt(e.target.value, 10) }))}
                  className="w-full h-1.5 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-zinc-900"
                />
              </div>

              {/* Padding */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-zinc-500 block mb-1">水平内边距 (Padding X)</span>
                  <input
                    type="number"
                    min="4"
                    max="40"
                    value={settings.paddingX}
                    onChange={(e) => setSettings((prev) => ({ ...prev, paddingX: parseInt(e.target.value, 10) || 0 }))}
                    className="w-full text-xs px-2 py-1 rounded border border-zinc-300"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-zinc-500 block mb-1">垂直内边距 (Padding Y)</span>
                  <input
                    type="number"
                    min="4"
                    max="40"
                    value={settings.paddingY}
                    onChange={(e) => setSettings((prev) => ({ ...prev, paddingY: parseInt(e.target.value, 10) || 0 }))}
                    className="w-full text-xs px-2 py-1 rounded border border-zinc-300"
                  />
                </div>
              </div>
            </div>

            {/* Border & Divider Lines Settings */}
            <div className="p-3 bg-zinc-50/80 rounded-lg border border-zinc-200 space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-xs font-semibold text-zinc-800 block">表格分割线与边框控制</label>
                  <span className="text-[10px] text-zinc-400">独立控制顶线、表头线、各项目行线与底线的显示、跨度与粗细</span>
                </div>
                {/* Global Fast Full-Width / Inset Action */}
                <div className="flex items-center gap-1 bg-zinc-200/80 p-0.5 rounded text-[10px]">
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        topBorderFullWidth: false,
                        headerDividerFullWidth: false,
                        innerHorizontalBorderFullWidth: false,
                        itemsBottomBorderFullWidth: false,
                        bottomBorderFullWidth: false,
                      }))
                    }
                    className="px-1.5 py-0.5 rounded bg-white text-zinc-700 hover:bg-zinc-100 shadow-2xs font-medium"
                    title="一键将所有水平线设置为两端留白 (表格内宽)"
                  >
                    全部留白
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        topBorderFullWidth: true,
                        headerDividerFullWidth: true,
                        innerHorizontalBorderFullWidth: true,
                        itemsBottomBorderFullWidth: true,
                        bottomBorderFullWidth: true,
                      }))
                    }
                    className="px-1.5 py-0.5 rounded bg-zinc-900 text-white shadow-2xs font-medium"
                    title="一键将所有水平线顶到左右两端 (满宽)"
                  >
                    全部满宽
                  </button>
                </div>
              </div>

              {/* 1. Top Table Border Line */}
              <div className="bg-white p-2.5 rounded-md border border-zinc-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-zinc-700 inline-block" />
                    <span className="text-xs font-medium text-zinc-800">1. 表格顶部分割线 / 顶边线</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showTopBorder ?? true}
                    onChange={(e) => setSettings((prev) => ({ ...prev, showTopBorder: e.target.checked }))}
                    className="w-3.5 h-3.5 text-emerald-600 rounded cursor-pointer"
                  />
                </div>

                {(settings.showTopBorder ?? true) && (
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-zinc-100 text-xs">
                    <div className="flex items-center gap-1">
                      <span className="text-zinc-500 text-[11px] whitespace-nowrap">横向跨度:</span>
                      <div className="flex items-center gap-0.5 bg-zinc-100 p-0.5 rounded border border-zinc-200 flex-1">
                        <button
                          type="button"
                          onClick={() => setSettings((prev) => ({ ...prev, topBorderFullWidth: false }))}
                          className={`flex-1 py-0.5 rounded text-[10px] text-center transition ${
                            !settings.topBorderFullWidth
                              ? 'bg-zinc-900 text-white font-semibold shadow-xs'
                              : 'text-zinc-600 hover:text-zinc-900'
                          }`}
                        >
                          留白
                        </button>
                        <button
                          type="button"
                          onClick={() => setSettings((prev) => ({ ...prev, topBorderFullWidth: true }))}
                          className={`flex-1 py-0.5 rounded text-[10px] text-center transition ${
                            settings.topBorderFullWidth
                              ? 'bg-zinc-900 text-white font-semibold shadow-xs'
                              : 'text-zinc-600 hover:text-zinc-900'
                          }`}
                        >
                          满宽
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1.5">
                      <span className="text-zinc-500 text-[11px]">粗细:</span>
                      <input
                        type="number"
                        step="0.25"
                        min="0.25"
                        max="5"
                        value={settings.topBorderWidth ?? settings.headerBorderWidth ?? 1.5}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            topBorderWidth: parseFloat(e.target.value) || 1.5,
                            headerBorderWidth: parseFloat(e.target.value) || 1.5,
                          }))
                        }
                        className="w-14 text-xs px-1.5 py-0.5 rounded border border-zinc-300 text-center font-mono"
                      />
                      <span className="text-[11px] text-zinc-400">px</span>
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Header Bottom Divider Line */}
              <div className="bg-white p-2.5 rounded-md border border-zinc-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-zinc-700 inline-block" />
                    <span className="text-xs font-medium text-zinc-800">2. 表头下方分割线</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showHeaderDivider ?? true}
                    onChange={(e) => setSettings((prev) => ({ ...prev, showHeaderDivider: e.target.checked }))}
                    className="w-3.5 h-3.5 text-emerald-600 rounded cursor-pointer"
                  />
                </div>

                {(settings.showHeaderDivider ?? true) && (
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-zinc-100 text-xs">
                    <div className="flex items-center gap-1">
                      <span className="text-zinc-500 text-[11px] whitespace-nowrap">横向跨度:</span>
                      <div className="flex items-center gap-0.5 bg-zinc-100 p-0.5 rounded border border-zinc-200 flex-1">
                        <button
                          type="button"
                          onClick={() => setSettings((prev) => ({ ...prev, headerDividerFullWidth: false }))}
                          className={`flex-1 py-0.5 rounded text-[10px] text-center transition ${
                            !settings.headerDividerFullWidth
                              ? 'bg-zinc-900 text-white font-semibold shadow-xs'
                              : 'text-zinc-600 hover:text-zinc-900'
                          }`}
                        >
                          留白
                        </button>
                        <button
                          type="button"
                          onClick={() => setSettings((prev) => ({ ...prev, headerDividerFullWidth: true }))}
                          className={`flex-1 py-0.5 rounded text-[10px] text-center transition ${
                            settings.headerDividerFullWidth
                              ? 'bg-zinc-900 text-white font-semibold shadow-xs'
                              : 'text-zinc-600 hover:text-zinc-900'
                          }`}
                        >
                          满宽
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1.5">
                      <span className="text-zinc-500 text-[11px]">粗细:</span>
                      <input
                        type="number"
                        step="0.25"
                        min="0.25"
                        max="5"
                        value={settings.headerDividerWidth ?? settings.headerBorderWidth ?? 1.2}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            headerDividerWidth: parseFloat(e.target.value) || 1.2,
                          }))
                        }
                        className="w-14 text-xs px-1.5 py-0.5 rounded border border-zinc-300 text-center font-mono"
                      />
                      <span className="text-[11px] text-zinc-400">px</span>
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Inner Rows Dividers */}
              <div className="bg-white p-2.5 rounded-md border border-zinc-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-zinc-500 inline-block" />
                    <div>
                      <span className="text-xs font-medium text-zinc-800">3. 各项目行间分割线</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showInnerHorizontalBorders ?? true}
                    onChange={(e) => setSettings((prev) => ({ ...prev, showInnerHorizontalBorders: e.target.checked }))}
                    className="w-3.5 h-3.5 text-emerald-600 rounded cursor-pointer"
                  />
                </div>

                {(settings.showInnerHorizontalBorders ?? true) && (
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-zinc-100 text-xs">
                    <div className="flex items-center gap-1">
                      <span className="text-zinc-500 text-[11px] whitespace-nowrap">横向跨度:</span>
                      <div className="flex items-center gap-0.5 bg-zinc-100 p-0.5 rounded border border-zinc-200 flex-1">
                        <button
                          type="button"
                          onClick={() => setSettings((prev) => ({ ...prev, innerHorizontalBorderFullWidth: false }))}
                          className={`flex-1 py-0.5 rounded text-[10px] text-center transition ${
                            !settings.innerHorizontalBorderFullWidth
                              ? 'bg-zinc-900 text-white font-semibold shadow-xs'
                              : 'text-zinc-600 hover:text-zinc-900'
                          }`}
                        >
                          留白
                        </button>
                        <button
                          type="button"
                          onClick={() => setSettings((prev) => ({ ...prev, innerHorizontalBorderFullWidth: true }))}
                          className={`flex-1 py-0.5 rounded text-[10px] text-center transition ${
                            settings.innerHorizontalBorderFullWidth
                              ? 'bg-zinc-900 text-white font-semibold shadow-xs'
                              : 'text-zinc-600 hover:text-zinc-900'
                          }`}
                        >
                          满宽
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1.5">
                      <span className="text-zinc-500 text-[11px]">粗细:</span>
                      <input
                        type="number"
                        step="0.25"
                        min="0.25"
                        max="4"
                        value={settings.innerBorderWidth ?? 0.75}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            innerBorderWidth: parseFloat(e.target.value) || 0.75,
                          }))
                        }
                        className="w-14 text-xs px-1.5 py-0.5 rounded border border-zinc-300 text-center font-mono"
                      />
                      <span className="text-[11px] text-zinc-400">px</span>
                    </div>
                  </div>
                )}
              </div>

              {/* 4. Items Bottom Divider Line */}
              <div className="bg-white p-2.5 rounded-md border border-zinc-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-zinc-700 inline-block" />
                    <div>
                      <span className="text-xs font-medium text-zinc-800">4. 项目列表底部分割线</span>
                      <span className="text-[10px] text-zinc-400 ml-1.5">(营养素末行下方)</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showItemsBottomBorder ?? true}
                    onChange={(e) => setSettings((prev) => ({ ...prev, showItemsBottomBorder: e.target.checked }))}
                    className="w-3.5 h-3.5 text-emerald-600 rounded cursor-pointer"
                  />
                </div>

                {(settings.showItemsBottomBorder ?? true) && (
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-zinc-100 text-xs">
                    <div className="flex items-center gap-1">
                      <span className="text-zinc-500 text-[11px] whitespace-nowrap">横向跨度:</span>
                      <div className="flex items-center gap-0.5 bg-zinc-100 p-0.5 rounded border border-zinc-200 flex-1">
                        <button
                          type="button"
                          onClick={() => setSettings((prev) => ({ ...prev, itemsBottomBorderFullWidth: false }))}
                          className={`flex-1 py-0.5 rounded text-[10px] text-center transition ${
                            !settings.itemsBottomBorderFullWidth
                              ? 'bg-zinc-900 text-white font-semibold shadow-xs'
                              : 'text-zinc-600 hover:text-zinc-900'
                          }`}
                        >
                          留白
                        </button>
                        <button
                          type="button"
                          onClick={() => setSettings((prev) => ({ ...prev, itemsBottomBorderFullWidth: true }))}
                          className={`flex-1 py-0.5 rounded text-[10px] text-center transition ${
                            settings.itemsBottomBorderFullWidth
                              ? 'bg-zinc-900 text-white font-semibold shadow-xs'
                              : 'text-zinc-600 hover:text-zinc-900'
                          }`}
                        >
                          满宽
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1.5">
                      <span className="text-zinc-500 text-[11px]">粗细:</span>
                      <input
                        type="number"
                        step="0.25"
                        min="0.25"
                        max="5"
                        value={settings.itemsBottomBorderWidth ?? settings.bottomBorderWidth ?? 1.2}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            itemsBottomBorderWidth: parseFloat(e.target.value) || 1.2,
                          }))
                        }
                        className="w-14 text-xs px-1.5 py-0.5 rounded border border-zinc-300 text-center font-mono"
                      />
                      <span className="text-[11px] text-zinc-400">px</span>
                    </div>
                  </div>
                )}
              </div>

              {/* 5. Final Bottom Line (Footnote Bottom) */}
              <div className="bg-white p-2.5 rounded-md border border-zinc-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-zinc-700 inline-block" />
                    <div>
                      <span className="text-xs font-medium text-zinc-800">5. 最底部边框线 / 附注底线</span>
                      <span className="text-[10px] text-zinc-400 ml-1.5">(最下方封底线)</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showBottomBorder ?? false}
                    onChange={(e) => setSettings((prev) => ({ ...prev, showBottomBorder: e.target.checked }))}
                    className="w-3.5 h-3.5 text-emerald-600 rounded cursor-pointer"
                  />
                </div>

                {(settings.showBottomBorder ?? false) && (
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-zinc-100 text-xs">
                    <div className="flex items-center gap-1">
                      <span className="text-zinc-500 text-[11px] whitespace-nowrap">横向跨度:</span>
                      <div className="flex items-center gap-0.5 bg-zinc-100 p-0.5 rounded border border-zinc-200 flex-1">
                        <button
                          type="button"
                          onClick={() => setSettings((prev) => ({ ...prev, bottomBorderFullWidth: false }))}
                          className={`flex-1 py-0.5 rounded text-[10px] text-center transition ${
                            !settings.bottomBorderFullWidth
                              ? 'bg-zinc-900 text-white font-semibold shadow-xs'
                              : 'text-zinc-600 hover:text-zinc-900'
                          }`}
                        >
                          留白
                        </button>
                        <button
                          type="button"
                          onClick={() => setSettings((prev) => ({ ...prev, bottomBorderFullWidth: true }))}
                          className={`flex-1 py-0.5 rounded text-[10px] text-center transition ${
                            settings.bottomBorderFullWidth
                              ? 'bg-zinc-900 text-white font-semibold shadow-xs'
                              : 'text-zinc-600 hover:text-zinc-900'
                          }`}
                        >
                          满宽
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1.5">
                      <span className="text-zinc-500 text-[11px]">粗细:</span>
                      <input
                        type="number"
                        step="0.25"
                        min="0.25"
                        max="5"
                        value={settings.bottomBorderWidth ?? 1.5}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            bottomBorderWidth: parseFloat(e.target.value) || 1.5,
                          }))
                        }
                        className="w-14 text-xs px-1.5 py-0.5 rounded border border-zinc-300 text-center font-mono"
                      />
                      <span className="text-[11px] text-zinc-400">px</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Outer Border & Corner Radius */}
              <div className="pt-2 border-t border-zinc-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-700 font-medium">卡片外框边框 (Outer Border)</span>
                  <input
                    type="checkbox"
                    checked={settings.showOuterBorder}
                    onChange={(e) => setSettings((prev) => ({ ...prev, showOuterBorder: e.target.checked }))}
                    className="w-3.5 h-3.5 text-emerald-600 rounded cursor-pointer"
                  />
                </div>

                {settings.showOuterBorder && (
                  <div className="grid grid-cols-2 gap-3 bg-white p-2 rounded border border-zinc-200">
                    <div>
                      <span className="text-[11px] text-zinc-500 block mb-1">外框粗细 (px)</span>
                      <input
                        type="number"
                        step="0.25"
                        min="0.5"
                        max="5"
                        value={settings.outerBorderWidth}
                        onChange={(e) => setSettings((prev) => ({ ...prev, outerBorderWidth: parseFloat(e.target.value) || 1 }))}
                        className="w-full text-xs px-2 py-1 rounded border border-zinc-300 font-mono text-center"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-zinc-500 block mb-1">圆角大小 (Radius)</span>
                      <input
                        type="number"
                        min="0"
                        max="32"
                        value={settings.cornerRadius}
                        onChange={(e) => setSettings((prev) => ({ ...prev, cornerRadius: parseInt(e.target.value, 10) || 0 }))}
                        className="w-full text-xs px-2 py-1 rounded border border-zinc-300 font-mono text-center"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Vertical Column Dividers */}
              <div className="flex items-center justify-between pt-2 border-t border-zinc-200">
                <span className="text-xs text-zinc-700 font-medium">列间垂直分割线</span>
                <input
                  type="checkbox"
                  checked={settings.showInnerVerticalBorders}
                  onChange={(e) => setSettings((prev) => ({ ...prev, showInnerVerticalBorders: e.target.checked }))}
                  className="w-3.5 h-3.5 text-emerald-600 rounded cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
