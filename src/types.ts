export interface NutritionItem {
  id: string;
  name: string;
  value: string;
  nrv: string;
  isSubItem: boolean;
  isBold?: boolean; // When true: bolded/prominent (core nutrients); when false: regular/normal font
  indentSymbol?: string;
  textColor?: string; // Custom text color for this row
  rowBgColor?: string; // Custom background fill color for this row (XLS style)
}

export type TableTheme = 'standard' | 'minimal' | 'rounded' | 'dark' | 'cream' | 'blue';

export interface TableSettings {
  // Title & Headers
  title: string;
  showTitle: boolean;
  titlePlacement: 'outside' | 'inside'; // 'outside': Title is outside/above table; 'inside': Title is inside top table box row
  col1Header: string;
  col2Header: string;
  col3Header: string;
  footnote: string;
  showFootnote: boolean;
  
  // Dimensions & Layout
  width: number;
  paddingX: number;
  paddingY: number;
  rowHeight: number;
  headerHeight: number;
  titleHeight: number;
  col1Ratio: number; // e.g. 0.44
  col2Ratio: number; // e.g. 0.32
  col3Ratio: number; // e.g. 0.24

  // Typography
  fontFamily: string;
  titleFontSize: number;
  titleBold: boolean;
  headerFontSize: number;
  headerBold: boolean;
  bodyFontSize: number;
  footnoteFontSize: number;
  highlightCoreNutrients?: boolean; // When true: 能量、蛋白质、脂肪、碳水化合物、钠 are bolded per GB 28050
  
  // Colors & Borders
  bgColor: string;
  isTransparentBg: boolean;
  textColor: string;
  headerTextColor?: string; // Custom header text color
  headerBgColor?: string; // Custom header background fill color (XLS style)
  titleTextColor?: string; // Custom title text color
  titleBgColor?: string; // Custom title row background color (when inside)
  borderColor: string;
  dividerColor?: string; // Color for row dividers (can differ from outer border)
  
  // Card & Box Borders
  outerBorderWidth: number;
  cornerRadius: number;
  showOuterBorder: boolean;

  // 1. Table Top Border Line (顶部分割线/顶边线)
  showTopBorder?: boolean;
  topBorderFullWidth?: boolean;
  topBorderWidth?: number;

  // 2. Header Bottom Divider Line (表头下方的分割线)
  showHeaderDivider?: boolean;
  headerDividerFullWidth?: boolean;
  headerDividerWidth?: number;
  headerBorderWidth: number; // legacy compatibility

  // 3. Inner Row Dividers (各项目行间分割线)
  showInnerHorizontalBorders: boolean;
  innerHorizontalBorderFullWidth?: boolean;
  innerBorderWidth: number;

  // 4. Items Bottom Divider (项目列表底部分割线 / 营养素末行底线)
  showItemsBottomBorder?: boolean;
  itemsBottomBorderFullWidth?: boolean;
  itemsBottomBorderWidth?: number;

  // 5. Final Bottom Border (最底部分割线 / 附注下方底线)
  showBottomBorder?: boolean;
  bottomBorderFullWidth?: boolean;
  bottomBorderWidth: number;

  // Vertical Columns Dividers
  showInnerVerticalBorders: boolean;
  
  // Alignment & Format
  titleAlign: 'center' | 'left' | 'right';
  footnoteAlign?: 'left' | 'center' | 'right';
  col1Align: 'left' | 'center' | 'right';
  col2Align: 'right' | 'center' | 'left';
  col3Align: 'right' | 'center' | 'left';
  col1Offset?: number; // 第一列(项目列)边距/偏移 (px)，默认 8px
  col2Offset?: number; // 第二列(含量列)边距/偏移 (px)，默认 6px
  col3Offset?: number; // 第三列(NRV%列)边距/偏移 (px)，默认 8px
  subItemPrefix: string;
  headerWrap?: boolean;
}

export interface PresetTemplate {
  id: string;
  name: string;
  description: string;
  badge?: string;
  settings: Partial<TableSettings>;
  items: NutritionItem[];
}
