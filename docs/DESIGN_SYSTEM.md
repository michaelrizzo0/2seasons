# 2 Seasons HVAC - Design System

## 🎨 Color Palette

### Primary Brand Colors
```css
/* Suggested HVAC Industry Colors */
--brand-primary: #0066CC;      /* Trust Blue - reliability, professionalism */
--brand-secondary: #FF6B35;    /* Warm Orange - heating, energy */
--brand-accent: #00A8E8;       /* Cool Cyan - cooling, freshness */
--brand-success: #10B981;      /* Green - efficiency, eco-friendly */
--brand-warning: #F59E0B;      /* Amber - caution, maintenance */
--brand-danger: #EF4444;       /* Red - emergency, urgent */
```

### Current System Colors
```css
--background: #0a0a0a;         /* Dark background */
--foreground: #ededed;         /* Light text */
--accent: #0a84ff;             /* Blue accent */
--surface: mix(background + white)  /* Glass surface */
--border: mix(foreground + transparent)  /* Borders */
```

### Semantic Colors
```css
/* Status Colors */
--status-scheduled: #3B82F6;   /* Blue */
--status-in-progress: #F59E0B; /* Amber */
--status-completed: #10B981;   /* Green */
--status-cancelled: #6B7280;   /* Gray */
--status-emergency: #EF4444;   /* Red */

/* Equipment Type Colors */
--equipment-furnace: #F97316;  /* Orange */
--equipment-ac: #0EA5E9;       /* Sky Blue */
--equipment-heat-pump: #8B5CF6; /* Purple */
--equipment-mini-split: #06B6D4; /* Cyan */
--equipment-thermostat: #FBBF24; /* Yellow */
```

---

## 📐 Spacing System

```css
--space-xs: 0.25rem;   /* 4px */
--space-sm: 0.5rem;    /* 8px */
--space-md: 1rem;      /* 16px */
--space-lg: 1.5rem;    /* 24px */
--space-xl: 2rem;      /* 32px */
--space-2xl: 3rem;     /* 48px */
--space-3xl: 4rem;     /* 64px */
```

---

## 🔤 Typography

### Font Families
```css
--font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
--font-mono: 'SF Mono', Monaco, 'Cascadia Code', monospace;
```

### Font Sizes
```css
--text-xs: 0.75rem;    /* 12px */
--text-sm: 0.875rem;   /* 14px */
--text-base: 1rem;     /* 16px */
--text-lg: 1.125rem;   /* 18px */
--text-xl: 1.25rem;    /* 20px */
--text-2xl: 1.5rem;    /* 24px */
--text-3xl: 1.875rem;  /* 30px */
--text-4xl: 2.25rem;   /* 36px */
```

### Font Weights
```css
--font-normal: 400;
--font-medium: 500;
--font-semibold: 600;
--font-bold: 700;
```

---

## 🎭 Glass Morphism Components

### Glass Card
```tsx
<div className="glass rounded-xl2 p-6">
  Content here
</div>
```

### Glass Button
```tsx
<button className="btn btn-outline">
  Click Me
</button>
```

### Glass Input
```tsx
<input className="site-search" placeholder="Search..." />
```

---

## 🔘 Button Styles

### Primary Button
```tsx
<button className="btn btn-primary">
  Primary Action
</button>
```

### Outline Button
```tsx
<button className="btn btn-outline">
  Secondary Action
</button>
```

### Small Button
```tsx
<button className="btn btn--sm">
  Small
</button>
```

### Cupertino Style
```tsx
<button className="btn-cupertino">
  iOS Style
</button>
```

---

## 📊 Status Badges

```tsx
{/* Scheduled */}
<span className="px-3 py-1 rounded-lg text-xs font-medium bg-blue-500/20 text-blue-300">
  Scheduled
</span>

{/* In Progress */}
<span className="px-3 py-1 rounded-lg text-xs font-medium bg-yellow-500/20 text-yellow-300">
  In Progress
</span>

{/* Completed */}
<span className="px-3 py-1 rounded-lg text-xs font-medium bg-green-500/20 text-green-300">
  Completed
</span>

{/* Emergency */}
<span className="px-3 py-1 rounded-lg text-xs font-medium bg-red-500/20 text-red-300">
  Emergency
</span>
```

---

## 🃏 Card Patterns

### Info Card
```tsx
<div className="glass rounded-xl2 p-6">
  <div className="flex items-center gap-4">
    <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
      <svg className="w-6 h-6 text-blue-400">...</svg>
    </div>
    <div>
      <div className="text-2xl font-bold">$12,450</div>
      <div className="text-sm text-white/60">Total Revenue</div>
    </div>
  </div>
</div>
```

### Action Card
```tsx
<div className="glass rounded-xl2 p-6 hover:bg-white/[0.07] transition cursor-pointer">
  <h3 className="text-lg font-semibold mb-2">Card Title</h3>
  <p className="text-white/70 text-sm">Card description goes here...</p>
</div>
```

---

## 🎨 Gradient Backgrounds

```css
/* Blue Gradient */
background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);

/* Warm Gradient (for heating) */
background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);

/* Cool Gradient (for cooling) */
background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);

/* Success Gradient */
background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
```

---

## 🎯 Icon System

### Use Heroicons or custom SVG:
```tsx
{/* Check Icon */}
<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
</svg>

{/* Warning Icon */}
<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
</svg>
```

---

## 📱 Responsive Breakpoints

```css
/* Mobile First */
sm: 640px   /* Small devices */
md: 768px   /* Tablets */
lg: 1024px  /* Laptops */
xl: 1280px  /* Desktops */
2xl: 1536px /* Large screens */
```

---

## 🎪 Animation & Transitions

### Default Transitions
```css
transition: all 0.2s ease-in-out;
```

### Hover Scale
```css
hover:scale-105 transition-transform
```

### Loading Spinner
```tsx
<div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
```

---

## 🎨 Example Layouts

### Dashboard Header
```tsx
<div className="flex items-center justify-between mb-6">
  <div>
    <h1 className="text-3xl font-bold">Dashboard</h1>
    <p className="text-white/60 mt-1">Welcome back, John</p>
  </div>
  <button className="btn btn-primary">
    + New Booking
  </button>
</div>
```

### Stats Grid
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
  {stats.map(stat => (
    <div key={stat.id} className="glass rounded-xl2 p-6">
      <div className="text-2xl font-bold">{stat.value}</div>
      <div className="text-sm text-white/60">{stat.label}</div>
    </div>
  ))}
</div>
```

### Table with Actions
```tsx
<div className="glass rounded-xl2 p-6">
  <table className="w-full">
    <thead className="border-b border-white/10">
      <tr className="text-left">
        <th className="pb-3 font-semibold">Customer</th>
        <th className="pb-3 font-semibold">Service</th>
        <th className="pb-3 font-semibold">Status</th>
        <th className="pb-3 font-semibold text-right">Actions</th>
      </tr>
    </thead>
    <tbody className="divide-y divide-white/5">
      {/* Table rows */}
    </tbody>
  </table>
</div>
```

---

## 🎯 Component Patterns

### Empty State
```tsx
<div className="text-center py-12">
  <div className="text-6xl mb-4">🔧</div>
  <h3 className="text-xl font-semibold mb-2">No items found</h3>
  <p className="text-white/60 mb-4">Get started by creating a new item</p>
  <button className="btn btn-primary">Create Item</button>
</div>
```

### Loading State
```tsx
<div className="flex items-center justify-center py-20">
  <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
</div>
```

### Success Message
```tsx
<div className="rounded-xl p-4 bg-green-500/10 border-2 border-green-500/50">
  <div className="flex items-center gap-2">
    <svg className="w-5 h-5 text-green-400">...</svg>
    <span className="font-semibold text-green-400">Success!</span>
  </div>
  <p className="text-sm text-white/80 mt-1">Your changes have been saved.</p>
</div>
```

---

## 🎨 Customization Guide

### To Match Your Website:

1. **Update Primary Color**:
```css
:root {
  --accent: #YOUR_BRAND_COLOR;
}
```

2. **Update Background**:
```css
:root {
  --background: #YOUR_BG_COLOR;
  --foreground: #YOUR_TEXT_COLOR;
}
```

3. **Add Brand Gradients**:
```css
.gradient-primary {
  background: linear-gradient(135deg, #COLOR1, #COLOR2);
}
```

4. **Custom Button Styles**:
```css
.btn-brand {
  background: var(--brand-primary);
  color: white;
  border: none;
}
```

---

## 📋 Best Practices

### Do's ✅
- Use glass morphism for cards and modals
- Maintain consistent spacing (use system tokens)
- Use semantic colors for statuses
- Keep animations subtle (200ms)
- Use proper contrast ratios (WCAG AA)
- Mobile-first responsive design

### Don'ts ❌
- Don't mix too many colors
- Don't use jarring animations
- Don't forget hover states
- Don't skip loading states
- Don't use inline styles
- Don't ignore accessibility

---

## 🚀 Quick Start

### Basic Page Layout
```tsx
export default function MyPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-semibold">Page Title</h1>
        <p className="text-white/60 mt-1">Page description</p>
      </div>

      {/* Content */}
      <div className="glass rounded-xl2 p-6">
        {/* Your content here */}
      </div>
    </div>
  );
}
```

---

**Your design system is production-ready with beautiful glass morphism effects!** 🎨✨
