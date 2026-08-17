import { NutritionItem } from '../types';

/**
 * Standard unit options for GB 28050 and international nutrition labels
 */
export const STANDARD_UNIT_OPTIONS = [
  '克(g)',
  '毫克(mg)',
  '千焦(kJ)',
  '微克(μg)',
  'g',
  'mg',
  'kJ',
  'μg',
  '毫升(mL)',
  'mL',
  '千卡(kcal)',
  'kcal',
  '微克RE(μg RE)',
  'IU',
  '无单位',
] as const;

/**
 * Common standard unit by nutrient name
 */
export function getDefaultUnitForNutrient(name: string): string {
  const clean = name.trim().replace(/^[一—\-·\s]+/, '');
  if (clean.includes('能量')) return '千焦(kJ)';
  if (
    clean.includes('钠') ||
    clean.includes('胆固醇') ||
    clean.includes('钙') ||
    clean.includes('铁') ||
    clean.includes('锌') ||
    clean.includes('钾') ||
    clean.includes('镁') ||
    clean.includes('维生素C') ||
    clean.includes('维生素E') ||
    clean.includes('维生素B1') ||
    clean.includes('维生素B2') ||
    clean.includes('维生素B6') ||
    clean.includes('烟酸')
  ) {
    return '毫克(mg)';
  }
  if (
    clean.includes('维生素A') ||
    clean.includes('维生素D') ||
    clean.includes('维生素B12') ||
    clean.includes('叶酸') ||
    clean.includes('生物素') ||
    clean.includes('碘') ||
    clean.includes('硒') ||
    clean.includes('铜')
  ) {
    return '微克(μg)';
  }
  return '克(g)';
}

/**
 * Intelligently splits a value string (e.g. "1602千焦(kJ)", "6.6克(g)", "<0.5g", "320mg")
 * into a numeric value part and a unit part.
 */
export function splitValueAndUnit(
  valueStr: string,
  fallbackNutrientName?: string
): { num: string; unit: string } {
  if (!valueStr || typeof valueStr !== 'string') {
    const defaultUnit = fallbackNutrientName ? getDefaultUnitForNutrient(fallbackNutrientName) : '克(g)';
    return { num: '', unit: defaultUnit };
  }

  const trimmed = valueStr.trim();
  if (!trimmed) {
    const defaultUnit = fallbackNutrientName ? getDefaultUnitForNutrient(fallbackNutrientName) : '克(g)';
    return { num: '', unit: defaultUnit };
  }

  // Regex matches optional comparison operator prefix + decimal number + trailing unit string
  // Examples matched:
  // "1602千焦(kJ)" -> ["1602千焦(kJ)", "1602", "千焦(kJ)"]
  // "< 0.5克(g)"   -> ["< 0.5克(g)", "< 0.5", "克(g)"]
  // "12.5 g"       -> ["12.5 g", "12.5", "g"]
  // "0"            -> ["0", "0", ""]
  const match = trimmed.match(/^([<≤>≥~≈]?\s*\d+(?:\.\d+)?)\s*(.*)$/);

  if (match) {
    const num = match[1].trim();
    let unit = match[2].trim();

    // Standardize unit representation if close
    if (!unit && fallbackNutrientName) {
      unit = getDefaultUnitForNutrient(fallbackNutrientName);
    } else if (unit === 'ug' || unit === '微克(ug)') {
      unit = '微克(μg)';
    }

    return { num, unit };
  }

  // If entirely non-numeric text (e.g. "未检出", "—", "trace")
  return { num: trimmed, unit: '' };
}

/**
 * Combines a numeric part and unit into a standard formatted string
 */
export function combineValueAndUnit(num: string, unit: string): string {
  const cleanNum = (num ?? '').trim();
  const cleanUnit = (unit ?? '').trim();

  if (!cleanNum && !cleanUnit) return '';
  if (!cleanUnit || cleanUnit === '无单位') return cleanNum;
  if (!cleanNum) return cleanUnit;

  // Check if cleanNum already contains the unit to avoid duplication (e.g. "15g" + "g")
  if (cleanNum.endsWith(cleanUnit)) {
    return cleanNum;
  }

  return `${cleanNum}${cleanUnit}`;
}

/**
 * Standardizes units across items to a chosen style
 */
export function batchConvertItemUnits(
  items: NutritionItem[],
  style: 'bilingual' | 'english' | 'chinese'
): NutritionItem[] {
  return items.map((item) => {
    const { num, unit } = splitValueAndUnit(item.value, item.name);
    if (!num || !unit) return item;

    let newUnit = unit;
    if (style === 'bilingual') {
      if (unit === 'g' || unit === '克') newUnit = '克(g)';
      else if (unit === 'mg' || unit === '毫克') newUnit = '毫克(mg)';
      else if (unit === 'kJ' || unit === '千焦') newUnit = '千焦(kJ)';
      else if (unit === 'μg' || unit === 'ug' || unit === '微克') newUnit = '微克(μg)';
      else if (unit === 'mL' || unit === 'ml' || unit === '毫升') newUnit = '毫升(mL)';
      else if (unit === 'kcal' || unit === '千卡') newUnit = '千卡(kcal)';
    } else if (style === 'english') {
      if (unit === '克(g)' || unit === '克') newUnit = 'g';
      else if (unit === '毫克(mg)' || unit === '毫克') newUnit = 'mg';
      else if (unit === '千焦(kJ)' || unit === '千焦') newUnit = 'kJ';
      else if (unit === '微克(μg)' || unit === '微克') newUnit = 'μg';
      else if (unit === '毫升(mL)' || unit === '毫升') newUnit = 'mL';
      else if (unit === '千卡(kcal)' || unit === '千卡') newUnit = 'kcal';
    } else if (style === 'chinese') {
      if (unit === '克(g)' || unit === 'g') newUnit = '克';
      else if (unit === '毫克(mg)' || unit === 'mg') newUnit = '毫克';
      else if (unit === '千焦(kJ)' || unit === 'kJ') newUnit = '千焦';
      else if (unit === '微克(μg)' || unit === 'μg' || unit === 'ug') newUnit = '微克';
      else if (unit === '毫升(mL)' || unit === 'mL' || unit === 'ml') newUnit = '毫升';
      else if (unit === '千卡(kcal)' || unit === 'kcal') newUnit = '千卡';
    }

    return {
      ...item,
      value: combineValueAndUnit(num, newUnit),
    };
  });
}
