// Fixed project colours: muted and slightly cool so they sit calmly with the slate and teal theme
// on light and dark. Bright green and amber stay reserved for running and breaks.
export const PALETTE = [
  { name: 'Brick', color: '#B85C6A' },
  { name: 'Copper', color: '#B8734F' },
  { name: 'Ochre', color: '#A98A45' },
  { name: 'Olive', color: '#7E8F4E' },
  { name: 'Pine', color: '#3F8A6E' },
  { name: 'Teal', color: '#2F8A87' },
  { name: 'Steel', color: '#4F86B0' },
  { name: 'Cobalt', color: '#4A6BB8' },
  { name: 'Violet', color: '#7461B5' },
  { name: 'Plum', color: '#965A9E' },
  { name: 'Berry', color: '#B0587F' },
  { name: 'Slate', color: '#64748B' },
] as const

export const DEFAULT_COLOR = '#4F86B0'

/** The previous, brighter palette, mapped to its muted counterpart (same position). */
export const OLD_PALETTE: Record<string, string> = {
  '#E5484D': '#B85C6A',
  '#F76B15': '#B8734F',
  '#E8A400': '#A98A45',
  '#7CB518': '#7E8F4E',
  '#30A46C': '#3F8A6E',
  '#12A594': '#2F8A87',
  '#0091E6': '#4F86B0',
  '#3E63DD': '#4A6BB8',
  '#8E4EC6': '#7461B5',
  '#D6409F': '#B0587F',
  '#A07553': '#B8734F',
  '#697386': '#64748B',
}

/** A project's colour in the current palette: old palette colours become their muted match. */
export function currentColor(color: string): string {
  return OLD_PALETTE[color.toUpperCase()] ?? color
}

/** Pick the first palette colour not used yet, so new projects look distinct. */
export function nextColor(used: string[]): string {
  const taken = new Set(used.map((c) => c.toUpperCase()))
  return PALETTE.find((p) => !taken.has(p.color.toUpperCase()))?.color ?? DEFAULT_COLOR
}
