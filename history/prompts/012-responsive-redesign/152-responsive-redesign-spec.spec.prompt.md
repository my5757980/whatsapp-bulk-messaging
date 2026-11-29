---
id: 152
title: Responsive Redesign Spec
stage: spec
date: 2026-11-30
surface: agent
model: claude-opus-5-5
feature: 012-responsive-redesign
branch: 012-responsive-redesign
user: Muhammad Yaseen
command: /sp.specify
labels: ["spec", "responsive", "design-system", "ui-ux", "motion", "illustrations", "dashboard"]
links:
  spec: specs/012-responsive-redesign/spec.md
  ticket: null
  adr: null
  pr: null
files:
 - specs/012-responsive-redesign/spec.md
 - specs/012-responsive-redesign/checklists/requirements.md
tests:
 - none (specification); the quality checklist passed on the second iteration
---

## Prompt

achaaa claude ya to huaa sab likin agayy bharnayy sayy phlayy ab is merayy project ko 100% responsive banooo aik aik feature sab kuch aik section ya feature na hilaa hu 100% poora project responsivee banoooo ok aik to ya or dusaraa ya hamaraa project kitnaa uiux aik dam bekar zeroo phikaaa ab tum khud shochoo jis website aiseny ko hum nayy reverse engineering kiaaa hi wo kinaaa professional decent colors animations srolling animation haii sab kuch to mayy tum ko bataac rahaaa hu exampleee ab meraa bhii ya project 100% responsive banoo aik aik featuree chooti sayy chooti screen sayy lay kar baari sayy baari screen taak or poora project uiux decent colors animations useee karooo aik dam professional banooo use karooo koi bhuii liberayyy kuch bhiiii jo tum ko bhTER lagayyy likin dekho kar asaaa lagayyy asaaa banoooom  decent colors abnimation picture  jis tarahaaa aisenyyy haiiii likin mayy wo tum koo example kayy taur par bataa rahaa huuu poora us ko hi copyy mat karnaaa hamara kuch alag interactive crativee honaaa chiyaaa full efforrt lagooooooo

(Run as `/sp.specify` with an English description: a professional, responsive redesign of the
whole platform, 320–2560 px, an original identity, motion, imagery and an overview home page, with
the competitor as the quality bar only.)

## Response snapshot

- Created branch `012-responsive-redesign` and `specs/012-responsive-redesign/spec.md` with six
  user stories:

  | Story | Priority | What it covers |
  |---|---|---|
  | US1 | P1 | every screen works from 320 to 2560 px |
  | US2 | P1 | an original visual identity and design guide |
  | US3 | P2 | motion and feedback, honouring reduced motion |
  | US4 | P2 | original imagery, empty states and a first-steps guide |
  | US5 | P2 | an overview home page with key numbers and charts |
  | US6 | P3 | the phone app and public pages share the look |

- 35 functional requirements and 10 measurable success criteria. Key criteria:
  - SC-001: a screen check at 11 widths with no sideways scrolling;
  - touch areas of at least 44 px;
  - WCAG 2.2 AA;
  - no movement with reduced motion;
  - pages no slower than before;
  - every existing test still passing;
  - nothing copied.
- A screen inventory of all 78 web routes, the 011 phone screens and the public pages, so "no
  section left out" can be tested.
- The demo's finding is recorded as the first case: the live chat page scrolls sideways at
  1280–1600 px.
- No clarification markers. Defaults recorded as assumptions:
  - English and left to right, light theme only;
  - the platform's own palette with the company's name and an original logo mark;
  - the home page as the computer landing page;
  - the flow canvas can be viewed on phones and is edited on larger screens.

## Outcome

- ✅ Impact: the redesign has a testable spec; ready for /sp.plan (or /sp.clarify).
- 🧪 Tests: none (spec); the quality checklist passed after removing an API path from Dependencies.
- 📁 Files: spec.md and checklists/requirements.md.
- 🔁 Next prompts: /sp.plan for 012.
- 🧠 Reflection: a full screen inventory turns "every feature, no section left out" into a check
  that can pass or fail, rather than a promise.

## Evaluation notes (flywheel)

- Failure modes observed: the first draft named an API path in the spec.
- Graders run and results (PASS/FAIL): spec quality checklist PASS (iteration 2).
- Prompt variant (if applicable): none.
- Next experiment (smallest change to try): none.
