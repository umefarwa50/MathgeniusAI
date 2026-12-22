AI_MathGenius — Student Mathematics Learning Workspace
======================================================

START
1. Extract the ZIP file.
2. Open index.html in Chrome or Edge.
3. Keep an internet connection enabled. Bootstrap, jQuery, Nerdamer and fonts
   are loaded from CDNs.
4. Type a question or choose one of the starter examples.

WHAT IS INCLUDED
- Student-friendly problem box for typed maths questions.
- Interactive maths keyboard: x, y, +, −, ×, ÷, =, powers, square root,
  pi, brackets, fractions, sin, cos, tan, log and factorial.
- Backspace and clear controls.
- Image upload with preview and remove option (JPG, PNG, WEBP, GIF; max 8 MB).
- Solution panel with final answer, explanation and copy button.
- Detailed feature guide, workflow, topic overview, FAQs and expanded footer.
- Responsive white / light blue / royal blue / deep navy / golden accent theme.

BUILT-IN SOLVER (NO API KEY)
The built-in Nerdamer engine supports a focused set of common tasks:
- Equations in x, for example: Solve 2x^2 + 5x - 3 = 0
- Differentiate: Differentiate x^3 + 2x^2 - 7x
- Integrate: Integrate 3x^2 + 4x - 5
- Simplify / expand expressions
- Basic arithmetic and symbolic expressions
- 2x2 determinant: determinant [[2, 3], [1, 4]]

GEMINI AI MODE (OPTIONAL)
1. Click Connect AI.
2. Paste a Gemini API key created through Google AI Studio.
3. Save the connection.
4. Ask a word problem or upload a question image, then press Solve.
AI mode is prompted to explain the topic, given information, formula/rule,
numbered working and a final check where possible. Check the image transcription.

IMPORTANT LIMITATIONS & SECURITY
- The built-in solver does not support every mathematical topic or format.
- Image reading and broader natural-language questions require Gemini AI mode.
- AI-generated results can be incorrect; verify important work and use this as
  a learning aid, not a replacement for your teacher or textbook.
- This is a browser-only demo. The Gemini key is stored in sessionStorage and
  requests are sent directly from the browser. Anyone with access to that
  browser session may be able to inspect it. Never publish a personal key on
  GitHub or use this approach for a public production website.
- For public deployment, create a secure server-side backend, store the key in
  a private environment variable, add rate limits and appropriate monitoring.
- If CDN libraries are blocked, the built-in solver may not load.
