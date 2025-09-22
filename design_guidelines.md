# Travel Planning App Design Guidelines

## Design Approach: Utility-Focused Design System
**Selected System**: Material Design 3 with modern adaptations
**Justification**: This productivity-focused app prioritizes quick information scanning, real-time data clarity, and frequent daily use patterns typical of transportation planning tools.

## Core Design Elements

### A. Color Palette
**Light Mode:**
- Primary: 25 85% 45% (Deep blue for transport/reliability associations)
- Surface: 0 0% 98% (Clean background)
- On-surface: 220 15% 20% (High contrast text)

**Dark Mode:**
- Primary: 25 75% 65% (Lighter blue variant)
- Surface: 220 15% 8% (Dark background)
- On-surface: 0 0% 92% (Light text)

**Accent Colors:**
- Success (on-time): 120 60% 50%
- Warning (tight timing): 35 85% 55%
- Error (missed connection): 0 75% 55%

### B. Typography
**Primary Font**: Inter (Google Fonts)
- Headers: Inter 600 (Semibold)
- Body: Inter 400 (Regular)
- Captions/timestamps: Inter 500 (Medium)

**Hierarchy:**
- App title: 24px/600
- Section headers: 18px/600
- Primary text: 16px/400
- Secondary/time text: 14px/500
- Captions: 12px/400

### C. Layout System
**Tailwind Spacing Primitives**: 2, 4, 6, 8, 12
- Component padding: p-4, p-6
- Section margins: m-6, m-8
- Element gaps: gap-2, gap-4
- Container max-width: max-w-md (mobile-first)

### D. Component Library

**Dashboard Cards:**
- Elevated cards (shadow-md) with rounded-xl corners
- Next appointment card: Prominent with primary color accent
- Travel options: Compact horizontal cards with transport icons
- Time remaining: Large, bold countdown display

**Navigation:**
- Bottom tab navigation for mobile
- Icons: Train, Calendar, Settings, Profile
- Active state with primary color fill

**Data Display:**
- Timeline view for daily schedule
- Transport option cards with departure/arrival times
- Status indicators (green/yellow/red dots) for timing confidence
- Progress bars for journey segments

**Forms:**
- Floating labels for address inputs
- Location autocomplete with Google Places styling
- Time picker for schedule preferences
- Toggle switches for notification settings

**Overlays:**
- Confirmation modals for schedule updates
- Loading states with skeleton screens
- Error states with retry actions

### E. Animations
**Minimal and Purposeful:**
- Subtle card hover elevations (shadow transitions)
- Loading skeleton shimmer effects
- Smooth tab transitions (slide effect)
- No decorative animations - focus on data refresh feedback

## Mobile-First Considerations
- Single-column layout prioritizing vertical scroll
- Thumb-friendly touch targets (44px minimum)
- Swipe gestures for refreshing travel data
- Quick access to "Leave Now" emergency button

## Key UX Patterns
- Time-sensitive information hierarchy (next departure prominently displayed)
- One-tap actions for common tasks
- Offline capability indicators
- Real-time status updates with clear visual feedback

This utility-focused design emphasizes clarity, speed, and reliability - essential for a daily-use transportation planning tool.