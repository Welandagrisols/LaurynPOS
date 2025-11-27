# POS System Design Guidelines

## Design Approach
**System Selected:** Material Design with restaurant/hospitality customizations
**Justification:** Information-dense enterprise application requiring consistent patterns, clear hierarchy, and touchscreen optimization for daily operations by multiple staff roles.

**Key Principles:**
- Dark-first interface optimized for low-light restaurant environments
- Touch-friendly interactions (minimum 44px tap targets)
- Real-time status clarity through color-coded states
- Role-specific layouts maintaining consistent core patterns
- Efficiency-driven workflows minimizing navigation depth

---

## Typography
**Font Family:** Inter (primary), Roboto Mono (numbers/codes)

**Scale:**
- Display: 32px (bold) - Dashboard headers, section titles
- Headline: 24px (semibold) - Card headers, dialog titles  
- Title: 18px (semibold) - Table names, product names
- Body: 16px (regular) - Primary content, form labels
- Caption: 14px (regular) - Metadata, timestamps
- Small: 12px (medium) - Status badges, helper text

**Number Display:** Roboto Mono 18-24px for prices, quantities, order numbers ensuring clear readability

---

## Layout System
**Spacing Units:** Tailwind 2, 4, 6, 8, 12, 16 (prefer 4, 8, 16 for consistency)

**Grid Structure:**
- Sidebar: Fixed 280px width for navigation
- Main content: Fluid with max-w-7xl container
- Cards: p-6 standard, p-4 compact for dense lists
- Section spacing: mb-8 between major sections, mb-4 between related groups

**Responsive Breakpoints:**
- Tablet: md: (768px) - 2-column layouts, compact sidebar
- Desktop: lg: (1024px) - Full interface with 3-4 column grids
- Large screens: xl: (1280px) - Enhanced spacing, side-by-side panels

---

## Core Components

### Navigation & Layout
**Sidebar Navigation:**
- Fixed left sidebar (280px) with role-specific menu items
- Icon + label format (24px icons, 16px text)
- Active state: Subtle background highlight with left border accent
- Grouped sections: Dashboard, Orders, Tables, Products, Reports, Settings

**Top Bar:**
- Fixed height 64px
- Current user info with role badge (right side)
- Active order count indicator
- Clock-in/out status
- Quick actions dropdown

### Order Management
**Order Card:**
- Table number/name as prominent header
- Waiter assignment indicator
- Itemized list with quantities, modifiers in nested format
- Running total display (large, emphasized)
- Status badge (pending/preparing/ready/served)
- Action buttons footer with primary CTA

**Order Item Row:**
- Quantity badge (left), Product name (bold), Price (right-aligned)
- Modifiers in smaller gray text below product name
- Special instructions in italic with distinct background
- Station indicator (kitchen/bar/grill) as colored dot

### Table Management
**Table Grid View:**
- Card-based grid (3-4 columns on desktop)
- Table number as large centered text
- Capacity indicator (icon + number)
- Status color-coding on card border/background
- Current occupancy time display
- Quick-action overlay on hover/press

**Floor Plan View:**
- SVG-based drag-and-drop layout
- Tables as rounded rectangles with labels
- Color-coded by status (green=available, red=occupied, blue=reserved, yellow=cleaning)
- Zoom controls and section filters (indoor/outdoor/VIP/bar)

### Product Catalog
**Product Grid:**
- Image thumbnail (128x128px) with fallback icon
- Product name (truncated with tooltip)
- Price (prominent, large text)
- Stock status indicator (in-stock/low/out)
- Category badge
- Quick-add button with quantity stepper overlay

**Category Tabs:**
- Horizontal scrollable tabs with icons
- Active tab with bottom border highlight
- All/Drinks/Food/Nyama Choma quick filters

### Kitchen Display System (KDS)
**Station Columns:**
- Three-column layout (Kitchen | Bar | Grill)
- Order cards sorted by time submitted
- Large order number at top
- Table indicator
- Item list with preparation checkboxes
- Elapsed time counter with urgency color coding
- "Mark Ready" action button

### Payment Interface
**Payment Modal:**
- Order summary panel (left) - items, subtotal, tax, total
- Payment methods grid (right) - large buttons for Cash/M-Pesa/Card
- Numeric keypad for amount entry
- Split payment option
- Print receipt checkbox

### Dashboard & Reports
**Metrics Cards:**
- 4-column grid on desktop
- Large number display (32px) with trend indicator
- Label below (14px gray text)
- Comparison text (vs. yesterday/last week)

**Sales Chart:**
- Line/bar chart for daily sales trends
- Date range selector
- Export button

**Recent Orders Table:**
- Striped rows for readability
- Order number, time, table, total, status columns
- Quick action icons (view/print/void)

---

## Color System (Dark Theme)
**Backgrounds:**
- Primary: #1a1a1a (main background)
- Surface: #242424 (cards, panels)
- Elevated: #2d2d2d (modals, dropdowns)

**Status Colors:**
- Success: #10b981 (paid, available, completed)
- Warning: #f59e0b (pending, low stock)
- Error: #ef4444 (cancelled, out of stock)
- Info: #3b82f6 (reserved, preparing)

**Text:**
- Primary: #ffffff (headings, key info)
- Secondary: #a3a3a3 (labels, metadata)
- Disabled: #525252

---

## Touchscreen Optimization
- Minimum button size: 56x56px (increased from standard 44px)
- Spacing between tappable elements: 8px minimum
- Large numeric keypad buttons for payment entry
- Swipe gestures for order item removal
- Long-press for additional options
- No hover-dependent interactions

---

## Images
**Product Images:** Square thumbnails (128x128px or 256x256px) for catalog and order items. Use placeholder food/drink icons when images unavailable.

**No Hero Images:** This is a functional application - no marketing imagery needed.