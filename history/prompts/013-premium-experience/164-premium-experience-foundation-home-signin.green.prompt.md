---
id: 164
title: Premium Experience Foundation Home Sign-in
stage: green
date: 2026-12-01
surface: agent
model: claude-opus-5-5
feature: 013-premium-experience
branch: 013-premium-experience
user: Muhammad Yaseen
command: master task (premium UI/UX transformation)
labels: ["design-system", "relay", "typography", "gsap", "imagery", "home", "sign-in", "shell", "accessibility"]
links:
  spec: specs/013-premium-experience/spec.md
  ticket: null
  adr: null
  pr: null
files:
 - DESIGN.md
 - README.md
 - specs/013-premium-experience/spec.md, plan.md, tasks.md
 - apps/web/package.json, package-lock.json (gsap 3.15.1 added, motion removed)
 - apps/web/src/app/globals.css (Relay tokens, radius and depth scale, motion tokens, layer animations)
 - apps/web/src/app/layout.tsx, apps/web/src/app/fonts/ (Atkinson Hyperlegible Next and Mono, Bricolage Grotesque)
 - apps/web/src/assets/art/signin-conversation.webp, campaign-sent.webp (generated, tastepix)
 - apps/web/src/lib/motion/gsap.ts, apps/web/src/lib/overview.ts, apps/web/src/lib/design/palette.ts
 - apps/web/src/components/ui/ (button, badge, card, input, dialog, sheet, dropdown-menu, popover, toaster, key-moment, skeleton)
 - apps/web/src/components/shell/ (account-menu new, top-bar, side-nav, mobile-drawer, app-shell)
 - apps/web/src/components/overview/ (journey-band new, ledger new, first-steps, trend, trend-chart; overview-cards removed)
 - apps/web/src/components/auth/auth-frame.tsx (new), apps/web/src/app/(auth)/ (layout, login, invite)
 - apps/web/src/app/(dashboard)/page.tsx, campaigns/[id]/page.tsx, settings/design/page.tsx; 8 files without all-caps labels
 - apps/web/tests/ (design-contrast, gsap-loader new, overview-journey new)
 - apps/web/e2e/ (growth-helpers, inbox-us7-alerts, security-us6-2fa, home-us5)
tests:
 - vitest web: 16 files, 189 tests pass (contrast 53 pairs incl. Relay, GSAP loader 4, journey 4)
 - tsc web: pass; eslint web (src, e2e, tests): pass
 - rendered with Playwright on the demo API: sign-in 1440 and 390, home 1440 and 390 (screenshots in .playwright-mcp/qa)
---

## Prompt

# MASTER TASK: Complete Premium UI/UX Transformation, Visual Design, Animation & Interaction Engineering

You are acting as a world-class multidisciplinary team consisting of:

- Senior Product Designer
- Award-winning UI/UX Designer
- Senior Frontend Architect
- Creative Developer
- Motion Graphics Engineer
- GSAP Animation Specialist
- Framer Motion / Motion Specialist
- Visual Design Director
- Accessibility & Performance Engineer

Your mission is to transform my EXISTING project into a world-class, premium-quality, visually stunning, highly interactive digital product.

## 1. PRIMARY OBJECTIVE

My project is already developed and responsive. However, its current UI/UX lacks the visual quality, personality, sophistication, creativity, and premium experience found in the world's best websites and applications.

I do NOT want another ordinary professional-looking dashboard or generic SaaS interface.

I want a genuinely impressive product with:

- Exceptional visual hierarchy.
- Beautiful typography.
- Sophisticated color systems.
- High-quality project-related imagery.
- Smooth, meaningful animations.
- Rich micro-interactions.
- Interactive components.
- Beautiful page transitions.
- Carefully designed layouts.
- Consistent design language.
- Premium visual details.
- Excellent desktop, tablet, and mobile experiences.

Think of the quality and attention to detail found in products like Linear, Stripe, Vercel, Framer, Apple, Raycast, and other outstanding digital experiences.

These are quality references, NOT templates to copy.

Create a unique visual identity appropriate for MY actual project.

## 2. FIRST: DEEPLY ANALYZE THE ENTIRE PROJECT

Before changing anything:

1. Inspect the complete project structure.
2. Understand the existing technology stack.
3. Identify the frontend framework and architecture.
4. Inspect all pages, routes, layouts, components, and shared UI elements.
5. Inspect existing CSS, design tokens, typography, colors, and styling conventions.
6. Identify existing animation libraries and dependencies.
7. Understand the purpose of every major page and component.
8. Identify visually weak, outdated, inconsistent, or unfinished areas.
9. Identify existing functionality that must remain intact.
10. Identify opportunities for meaningful visual and interaction improvements.

Do not make assumptions about the project.

Do not replace the entire application with a new template.

Do not remove existing features or functionality.

Preserve the existing backend, APIs, authentication, database integrations, business logic, and routing.

## 3. USE ALL INSTALLED DESIGN SKILLS AND MCP TOOLS

You MUST inspect your available skills, MCP servers, and tools before implementation.

Check which tools are actually available and use the relevant ones.

Specifically:

### Frontend Design
Use the installed frontend-design skill.

Apply its design principles to produce a distinctive, polished, production-quality interface.

### UI/UX Design
Use the installed UI/UX design skills, including UI UX Pro Max or equivalent if available.

Use them for:
- Design system creation.
- Color palette selection.
- Typography pairing.
- Spacing systems.
- Component consistency.
- Visual hierarchy.
- Accessibility.
- Responsive layouts.

### GSAP
Use the installed GSAP skill where available.

Apply GSAP for appropriate advanced motion experiences, including:
- Scroll-triggered animations.
- Timeline-based sequences.
- Staggered entrances.
- Scroll-based storytelling.
- Complex transitions.
- Sophisticated interactive effects.

### Motion / Framer Motion
Use the available Motion or Framer Motion tools and skills.

Apply them for:
- Page transitions.
- Component animations.
- Interactive feedback.
- Hover effects.
- Modal transitions.
- Layout animations.
- Navigation interactions.

### Superdesign
Use the installed Superdesign skill where available for visual exploration, design iterations, and improved UI concepts.

### Design Artifact Loop
Use the installed design-artifact-loop skill where available.

Create a visual iteration workflow:
Design → Implement → Render → Inspect → Improve → Verify.

### Image Generation MCP
Use the connected image-generation MCP server.

Generate original, high-quality images and visual assets that are directly relevant to my project's actual industry, purpose, audience, and features.

Do not use random decorative images.

Save generated assets in the appropriate existing project directory and integrate them properly.

If image generation is unavailable, use suitable existing assets or reliable image sources. Never invent image URLs.

### Figma MCP
If connected and relevant, use Figma MCP for design inspection and design-related workflows.

IMPORTANT:
Do not merely mention these tools in your response. Actually invoke and use available tools and skills when relevant.

Never claim a skill, MCP, or tool was used if it was not actually available or executed.

## 4. CREATE A COMPLETE DESIGN DIRECTION

Before implementation, establish a coherent design direction.

Analyze the project's actual purpose and choose:

- Primary and secondary colors.
- Accent colors.
- Background and surface colors.
- Typography system.
- Heading hierarchy.
- Body text styles.
- Border and radius system.
- Shadows and depth.
- Spacing scale.
- Icon style.
- Image and illustration style.
- Animation principles.
- Interaction patterns.

The design should feel intentional and distinctive.

Avoid:
- Generic AI-generated SaaS designs.
- Random gradients.
- Excessive glassmorphism.
- Unnecessary glowing effects.
- Repetitive cards everywhere.
- Default-looking layouts.
- Excessive rounded corners.
- Unnecessary decorative elements.
- Poor contrast.
- Generic stock imagery.
- Inconsistent typography.

Do not use a visual effect just because it looks trendy. Every design decision must serve the product.

Create or update a DESIGN.md file documenting the final design system.

## 5. TRANSFORM THE ENTIRE UI/UX

Review and improve every existing page.

Pay particular attention to:

### Navigation
- Beautiful navigation system.
- Proper active states.
- Smooth dropdown interactions.
- Elegant sidebar or header behavior.
- Responsive mobile navigation.

### Hero Sections
- Strong visual hierarchy.
- Compelling typography.
- Relevant visual assets.
- Carefully designed composition.
- Subtle, premium entrance animations.

### Dashboards
- Clear information hierarchy.
- Beautiful data visualization.
- Well-designed tables.
- Professional statistics sections.
- Meaningful empty states.
- Consistent component styling.

### Forms and Inputs
- Beautiful input fields.
- Proper focus states.
- Validation feedback.
- Smooth interaction states.
- Clear error and success messages.

### Buttons and Controls
- Carefully designed primary and secondary buttons.
- Hover and active states.
- Loading states.
- Disabled states.
- Meaningful interaction feedback.

### Cards and Content Sections
- Better visual composition.
- Consistent spacing.
- Appropriate depth.
- Sophisticated hover behavior.
- Clear content hierarchy.

### Modals and Popovers
- Smooth opening and closing.
- Proper positioning.
- Accessible keyboard interactions.
- Beautiful backdrops.

### Mobile Experience
- Proper responsive navigation.
- No horizontal overflow.
- Touch-friendly controls.
- Correct spacing.
- Optimized typography.
- Proper mobile animations.

Do not focus only on the landing page. The ENTIRE application must have a consistent visual quality.

## 6. ADVANCED ANIMATION ENGINEERING

Animations must feel smooth, intentional, and premium.

Use GSAP and Motion/Framer Motion where appropriate.

Implement relevant experiences such as:

- Smooth page entrance animations.
- Staggered content reveals.
- Scroll-triggered animations.
- Interactive navigation.
- Sophisticated hover effects.
- Button micro-interactions.
- Smooth modal transitions.
- Animated dropdowns.
- Subtle background movement.
- Interactive visual elements.
- Loading and progress animations.
- Meaningful feedback transitions.

Animation principles:

1. Every animation must have a purpose.
2. Avoid unnecessary movement.
3. Use appropriate easing curves.
4. Keep durations consistent.
5. Avoid animation conflicts.
6. Prevent layout shifts.
7. Optimize performance.
8. Support prefers-reduced-motion.
9. Avoid excessive animation on mobile.
10. Ensure animations never interfere with functionality.

Do not install multiple animation libraries unnecessarily if equivalent functionality already exists.

## 7. HIGH-QUALITY PROJECT-RELATED VISUAL ASSETS

Use the image-generation MCP to create original visual assets where appropriate.

First understand the project.

Then generate assets based on actual product requirements.

Possible assets include:
- Hero illustrations.
- Product-related imagery.
- Feature illustrations.
- Background visuals.
- Empty-state illustrations.
- Custom visual elements.

Requirements:

- Consistent visual style.
- High-quality composition.
- Appropriate aspect ratios.
- Correct placement.
- Optimized image formats.
- Proper loading behavior.
- Responsive image handling.

Do not generate images for every section unnecessarily.

Do not use random images simply to make the application look colorful.

## 8. TECHNICAL REQUIREMENTS

This is an existing production project.

Therefore:

- Preserve existing functionality.
- Maintain existing routes.
- Preserve API integrations.
- Maintain authentication behavior.
- Avoid unnecessary dependencies.
- Avoid duplicate CSS.
- Avoid breaking existing components.
- Follow the existing coding architecture.
- Maintain accessibility standards.
- Optimize loading performance.
- Prevent console errors.
- Ensure clean responsive behavior.

Do not sacrifice functionality for visual appearance.

## 9. VISUAL VERIFICATION IS MANDATORY

Do not consider implementation complete just because the code compiles.

Use the available browser automation or browser inspection tools if installed.

For every important page:

1. Open the actual page.
2. Inspect the rendered interface.
3. Check desktop layout.
4. Check tablet layout.
5. Check mobile layout.
6. Inspect animations.
7. Test interactive elements.
8. Identify visual inconsistencies.
9. Fix spacing, typography, alignment, and overflow issues.
10. Repeat the inspection after corrections.

Use screenshots and visual comparisons wherever supported.

If browser tools are unavailable, use available alternatives and clearly report what could not be visually verified.

## 10. IMPLEMENTATION WORKFLOW

Follow this sequence:

PHASE 1 — Project Audit
Understand the entire application and identify weaknesses.

PHASE 2 — Design Research
Inspect relevant design references and establish a unique visual direction.

PHASE 3 — Design System
Create consistent design tokens, typography, colors, spacing, and component guidelines.

PHASE 4 — Visual Asset Generation
Generate relevant project-specific visual assets using the connected MCP.

PHASE 5 — Core UI Transformation
Improve the shared layout, navigation, typography, buttons, forms, cards, and components.

PHASE 6 — Page-by-Page Transformation
Improve every existing page and route.

PHASE 7 — Animation Engineering
Add meaningful GSAP and Motion interactions.

PHASE 8 — Responsive Optimization
Polish desktop, tablet, and mobile experiences.

PHASE 9 — Visual QA
Render, inspect, test, identify issues, and refine.

PHASE 10 — Final Verification
Run the available checks and fix regressions.

Do not stop after the first successful implementation.

## 11. EXECUTION RULES

- Work directly in the existing project.
- Do not create a separate demo application.
- Do not deliver only a design proposal.
- Do not stop after analysis.
- Do not ask me to manually implement individual sections.
- Make appropriate design decisions independently.
- Use available tools and skills rather than ignoring them.
- Prioritize quality over rushing.
- Do not make destructive changes without checking their impact.
- Keep the project functional throughout the process.

If the project is too large to transform in one pass, divide it into logical sections and complete them systematically.

Maintain a record of completed and pending work so nothing gets missed.

## 12. FINAL QUALITY STANDARD

The final product should feel like a carefully designed, professionally engineered digital product rather than a generic AI-generated interface.

I expect:

- Distinctive visual identity.
- Premium UI/UX.
- Beautiful typography.
- Thoughtful colors.
- Relevant original imagery.
- Sophisticated animations.
- Smooth interactions.
- Consistent components.
- Responsive layouts.
- Excellent usability.
- Production-quality implementation.

FINAL INSTRUCTION:

Start by inspecting the entire project and all available skills/MCP tools.

Then establish the design direction and execute the complete transformation.

Use every relevant installed capability that is genuinely available.

Do not just tell me what you would do. Actually implement, render, inspect, refine, and verify the work.

Your goal is to make the existing project look and feel dramatically better while preserving everything that already works.

## Response snapshot

- Audit: screenshots of sign-in, home (1440 and 390), campaigns and live chat showed the generic SaaS card kit
  (eight identical stat cards), all-caps menu labels, a busy top bar, long phone scrolling and a light
  scroll bar on the dark menu.
- Tools actually used: frontend-design skill (direction and anti-patterns), gsap-react and gsap-core skills
  (lazy loader, matchMedia, scoping, cleanup), design-artifact-loop principles (its design_review tool is
  not installed, so the render → inspect → fix loop ran on the real app with Playwright), tastepix image
  generation (two images; the balance ran out after the second), Playwright MCP for rendering. Superdesign
  needs the owner's login (`superdesign login`); UI UX Pro Max and a Motion skill are not installed; Figma
  has no file of this project to inspect.
- Feature 013 "Relay": spec, plan, tasks and DESIGN.md; palette from the product's world (lagoon, mist,
  marigold for waiting on a person, read-receipt blue, harbor ink, iris), Atkinson Hyperlegible Next +
  Bricolage Grotesque (+ Mono for codes), radius and depth by hierarchy, motion tokens.
- Batch 1 implemented: tokens and fonts; buttons (busy state), fields, badges, cards; menus, popovers,
  dialogs, sheets and toasts that animate open and closed; the frame (sentence-case menu, marigold unread
  badge, quiet scroll bar, account menu with Alerts, Two-factor and Sign out); the home page's message
  journey band (GSAP: ribbon draws, numbers count, ticks land, once per session) and one ledger panel;
  a lighter setup guide; sign-in with the layered-paper art (GSAP entrance, pointer parallax); the
  campaign moment with its own art; Read dashed in read blue; GSAP added and the unused `motion` removed.

## Outcome

- ✅ Impact: a distinctive identity on every screen through shared tokens and parts; home and sign-in redesigned.
- 🧪 Tests: 189 unit tests, tsc and eslint pass locally; CI (screens, e2e, web-perf) next.
- 📁 Files: listed above.
- 🔁 Next prompts: batch 2 — live chat (bubbles, composer tools, FLIP list), lists and forms, empty-state art.
- 🧠 Reflection: the generated art set the palette; one image settled colour, motif and mood at once.

## Evaluation notes (flywheel)

- Failure modes observed: a long inline heredoc broke the shell; CRLF files needed a line-ending aware edit
  script; the image service ran out of balance after two images.
- Graders run and results (PASS/FAIL): unit, contrast, tsc, eslint PASS.
- Prompt variant (if applicable): none.
- Next experiment (smallest change to try): FLIP the live chat list with GSAP and measure INP in web-perf.
