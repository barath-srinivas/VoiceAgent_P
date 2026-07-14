---
name: Atmospheric Intelligence
colors:
  surface: '#111413'
  surface-dim: '#111413'
  surface-bright: '#373a38'
  surface-container-lowest: '#0c0f0e'
  surface-container-low: '#191c1b'
  surface-container: '#1d201f'
  surface-container-high: '#272b29'
  surface-container-highest: '#323534'
  on-surface: '#e1e3e0'
  on-surface-variant: '#bfc9c4'
  inverse-surface: '#e1e3e0'
  inverse-on-surface: '#2e3130'
  outline: '#89938f'
  outline-variant: '#3f4945'
  surface-tint: '#94d3c1'
  primary: '#94d3c1'
  on-primary: '#00382e'
  primary-container: '#004d40'
  on-primary-container: '#7ebdac'
  inverse-primary: '#29695b'
  secondary: '#e9c176'
  on-secondary: '#412d00'
  secondary-container: '#604403'
  on-secondary-container: '#dab36a'
  tertiary: '#ffb5a1'
  on-tertiary: '#512216'
  tertiary-container: '#693527'
  on-tertiary-container: '#e89f8c'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#afefdd'
  primary-fixed-dim: '#94d3c1'
  on-primary-fixed: '#00201a'
  on-primary-fixed-variant: '#065043'
  secondary-fixed: '#ffdea5'
  secondary-fixed-dim: '#e9c176'
  on-secondary-fixed: '#261900'
  on-secondary-fixed-variant: '#5d4201'
  tertiary-fixed: '#ffdbd1'
  tertiary-fixed-dim: '#ffb5a1'
  on-tertiary-fixed: '#370e04'
  on-tertiary-fixed-variant: '#6d382a'
  background: '#111413'
  on-background: '#e1e3e0'
  surface-variant: '#323534'
typography:
  display-lg:
    fontFamily: Libre Caslon Text
    fontSize: 48px
    fontWeight: '400'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Libre Caslon Text
    fontSize: 32px
    fontWeight: '400'
    lineHeight: '1.2'
  headline-md:
    fontFamily: Libre Caslon Text
    fontSize: 24px
    fontWeight: '400'
    lineHeight: '1.3'
  body-lg:
    fontFamily: Hanken Grotesk
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
    letterSpacing: 0.01em
  body-md:
    fontFamily: Hanken Grotesk
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  transcript-line:
    fontFamily: Hanken Grotesk
    fontSize: 20px
    fontWeight: '300'
    lineHeight: '1.5'
    letterSpacing: 0.02em
  label-caps:
    fontFamily: Hanken Grotesk
    fontSize: 12px
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: 0.1em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  unit: 8px
  container-max: 1120px
  gutter: 32px
  margin-desktop: 64px
  margin-mobile: 24px
  transcript-gap: 40px
---

## Brand & Style

The design system is anchored in the concept of "Atmospheric Intelligence." It moves away from the frantic, data-heavy dashboard aesthetic of traditional fintech and instead embraces a calm, focused environment for high-level consultation. The visual narrative is defined by depth and quiet authority.

The style is a blend of **Minimalism** and **Glassmorphism**, utilizing translucent layers to maintain a sense of space while grounding the user in a professional, premium environment. By prioritizing atmospheric depth over physical containers, the interface feels less like a tool and more like an immersive conversational presence. The UI should evoke a sense of "quiet confidence"—responsive but never intrusive.

## Colors

The palette is rooted in a dark, sophisticated "Atmospheric Depth." The background is not a flat black but a deep charcoal-to-teal gradient that provides a sense of infinite space.

- **Primary (Deep Teal):** Used for core brand moments and subtle interactive surfaces.
- **Surface (Warm Ivory):** The primary color for text and essential UI markers, chosen to reduce eye strain while maintaining a high-luxury feel.
- **Accents (Restrained Gold):** Reserved exclusively for the "Speaking" state of the voice agent and critical focus points.
- **Functional Statuses:** These use a "breathing" animation style. They are low-saturation to avoid breaking the premium aesthetic, appearing only when the system state changes.

## Typography

Typography is the primary vehicle for the brand’s authority. This design system uses a high-contrast pairing of a literary serif and a technical sans-serif.

- **Display & Headings:** Libre Caslon Text provides an editorial, established feel. Use it sparingly for brand statements and major section headers.
- **Body & Transcripts:** Hanken Grotesk is used for its exceptional clarity and modern proportions. Transcript lines should use a lighter weight (300) with generous line height to ensure maximum readability during live voice sessions.
- **Scalability:** On mobile, display sizes drop significantly to maintain a clean, single-column focus without aggressive wrapping.

## Layout & Spacing

The layout philosophy follows a **Fixed Grid** with an emphasis on "Airy Progression." Content is centered with significant horizontal margins to create a vertical "river" of conversation.

- **Vertical Rhythm:** A strict 8px baseline is used, but spacing between transcript lines is intentionally wide (40px) to allow each statement to breathe.
- **Safe Areas:** High-level navigation and the status orb occupy fixed positions, ensuring the central transcript area remains uncluttered.
- **Adaptive Rules:** On desktop, the transcript occupies the center 6 columns of a 12-column grid. On mobile, it expands to full width with 24px side margins.

## Elevation & Depth

This design system eschews traditional shadows in favor of **Tonal Layers and Backdrop Blurs.**

- **Surface Tiers:** Depth is indicated by changing the opacity of the Teal/Charcoal background. The further "forward" an element is, the more it catches the "light," appearing slightly lighter and more translucent.
- **Glassmorphism:** Overlays (like menus or settings) use a 20px backdrop blur with a 5% white border-stroke to define edges without using heavy chrome.
- **Shadows:** Only used as "Ambient Glows" for the status orb. These are large, soft blurs (60px+) that match the color of the current system state (e.g., a soft green glow when listening).

## Shapes

The shape language is **Soft and Precise.** 

The system uses a "Soft" rounding (0.25rem/4px) for most interactive elements to maintain a professional, architectural feel. The only exception is the **Status Orb**, which is perfectly circular and fluid, and the **CTAs**, which may use a slightly more pronounced rounding (rounded-lg) to signify their interactive nature. Avoid pill-shaped buttons; favor sophisticated rectangular forms with subtle softening.

## Components

### Morphing Status Orb
The heart of the UI. It is a generative SVG wave or sphere.
- **Neutral:** A slow, pulsing Deep Teal.
- **Active States:** Transitions through the status colors with a fluid, organic movement. No sharp edges or mechanical spins.

### Transcript Lines
- **No Cards:** Dialogue is presented as text against the background. 
- **Differentiation:** The Agent's voice is in the Primary Surface (Warm Ivory). The User's voice is slightly dimmed (70% opacity) to prioritize the advisor's response.
- **Timestamp:** Appears as a 'label-caps' style on hover or subtle tap.

### CTAs & Buttons
- **Primary:** Ghost-style buttons with a 1px Warm Ivory border and a subtle Deep Teal hover fill.
- **Press State:** A slight scale down (0.98) and a Soft Blue inner glow to indicate the system is processing the intent.

### Inputs & Footer
- **Inputs:** Minimalist underline style rather than boxed fields.
- **Footer:** A "Compact Clean" footer containing only essential session controls (End Session, Mute, Settings) in a low-contrast, translucent bar at the bottom of the viewport.