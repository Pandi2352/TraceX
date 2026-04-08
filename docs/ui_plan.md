# 🎨 TraceX: Design Architecture & UI Plan

TraceX follows a "Deep Night, High Command" aesthetic, prioritizing professional data density and surgical layout precision over decorative fluff.

## 🌈 Color Palette
We will utilize a modern, high-contrast dark mode system built with HSL variables.

- **Surface-1 (Dark)**: The deep foundation. `hsl(240 10% 3.9%)`
- **Surface-2 (Base)**: Primary layout areas. `hsl(240 10% 6%)`
- **Surface-3 (Contrast)**: Borders and separated headers. `hsl(240 5% 10%)`
- **Accent (Sapphire)**: Primary action color. `hsl(217 91% 60%)`
- **Error (Crimson)**: Bug severity "Critical" / Delete. `hsl(0 84% 60%)`
- **Warning (Amber)**: Bug priority "High". `hsl(38 92% 50%)`
- **Success (Emerald)**: Status "Resolved/Closed". `hsl(142 70% 45%)`

## 🖋️ Typography & Icons
- **Font Stack**: **Inter** (Interface) or **Geist Mono** (IDs/Codes/Stack Traces).
- **Icons**: **Lucide React** (Clean, consistent 24x24 icons).
- **Sizing**: Use a tighter scale for high density (`text-sm` as base).

## 🔳 Component Principles
1. **Surgical Precision**: 1px borders separate all meaningful layout regions. No heavy drop shadows.
2. **High-Density**: Minimize white space; maximize data visibility for technical users.
3. **Ghost Interactions**: Hover states should subtly lighten backgrounds or highlight borders.
4. **Interactive Data**: Columns in lists should be sortable, and everything should have a copy-to-clipboard shortcut where relevant.

## 🎉 Interactivity & Motion
- **Micro-animations**: Subtle transitions (150ms) for modals and hover states.
- **Loading States**: Skeleton screens instead of spinners for a more premium feel.
- **Glassmorphism**: Subtle use of `backdrop-blur` on headers and sidebars.

## 📱 Layout Strategy
1. **Main Shell**: Persistent sidebar (collapsible) and a fixed top-level navigation.
2. **Contextual Sub-headers**: Secondary navigation within projects or bugs (Tabs).
3. **Command Bar**: Global search (Cmd+K) for navigating across the whole application.
