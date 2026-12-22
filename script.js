$(function () {
  "use strict";

  const $input = $("#problemInput");
  const $solve = $("#solveBtn");
  const $result = $("#resultSection");
  const $content = $("#resultContent");
  const $copy = $("#copyBtn");
  let lastSolution = "";
  let selectedImage = null;
  const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

  const topicGuides = [
    { title: "Arithmetic", definition: "Arithmetic is the branch of mathematics that deals with numbers and basic operations such as addition, subtraction, multiplication and division. It is used in everyday calculations, measurements and money problems.", example: "18 + 6 × 2 = 30", note: "Remember the order of operations: multiplication and division are completed before addition and subtraction." },
    { title: "Algebra", definition: "Algebra uses letters and symbols (called variables) to represent unknown or changing values. It helps describe relationships and solve problems where a number is not yet known.", example: "If x + 5 = 12, then x = 7.", note: "The same operation must be applied to both sides of an equation to keep it balanced." },
    { title: "Linear & quadratic equations", definition: "A linear equation has a variable with highest power 1 and often forms a straight line when graphed. A quadratic equation has a variable with highest power 2 and its graph is a parabola.", example: "Linear: 2x + 3 = 7. Quadratic: x² − 5x + 6 = 0.", note: "Linear equations can often be solved by isolating the variable. Quadratics can be solved by factoring, completing the square or using the quadratic formula." },
    { title: "Calculus", definition: "Calculus is the area of mathematics used to study change and accumulation. Its two central ideas are differentiation, which studies rates of change, and integration, which studies accumulation and area.", example: "Differentiation finds the slope of a curve; integration can find the area under it.", note: "Calculus is widely used in physics, engineering, economics and data science." },
    { title: "Differentiation", definition: "Differentiation is the process of finding a derivative. A derivative measures how quickly a function changes and represents the slope of the tangent to its graph at a point.", example: "If f(x) = x², then f′(x) = 2x.", note: "For powers of x, the power rule is: d(xⁿ)/dx = n·xⁿ⁻¹." },
    { title: "Integration", definition: "Integration is the process of finding an integral. It can represent accumulated change, the area under a curve, or the reverse operation of differentiation (with a constant of integration for indefinite integrals).", example: "∫ 2x dx = x² + C.", note: "For an indefinite integral, remember to include the constant C." },
    { title: "Matrices", definition: "A matrix is a rectangular arrangement of numbers or expressions in rows and columns. Matrices are used to organise data and solve systems of linear equations and transformations.", example: "A = [[1, 2], [3, 4]] is a 2 × 2 matrix.", note: "Matrix addition requires matching dimensions. Matrix multiplication follows its own row-by-column rule." },
    { title: "Trigonometry", definition: "Trigonometry studies the relationships between angles and side lengths, especially in triangles. Its main functions are sine, cosine and tangent.", example: "In a right triangle: sin(θ) = opposite ÷ hypotenuse.", note: "Trigonometry is useful in geometry, navigation, waves, sound and engineering." },
    { title: "Functions", definition: "A function is a rule that assigns exactly one output to each allowed input. The input is often written as x and the output as f(x).", example: "For f(x) = 2x + 1, an input of 3 gives f(3) = 7.", note: "A function can be represented by an equation, table, graph or mapping diagram." },
    { title: "Word problems with AI", definition: "A word problem describes a mathematical situation in everyday language. Solving it means identifying the known information, deciding what is being asked, translating the story into maths and working through the calculation. AI mode can help interpret the wording and explain a possible method.", example: "A notebook costs Rs. 80. What do 3 notebooks cost? 3 × 80 = Rs. 240.", note: "Always check that the AI has understood the quantities, units and question correctly." },
    { title: "Image-based questions with AI", definition: "Image-based maths help lets you upload a photo or screenshot of a question. When AI is connected, it attempts to read the text and mathematical notation, interpret the problem and produce a worked explanation.", example: "Upload a clear photo of 2x + 4 = 10. AI may read it and solve x = 3.", note: "Use a sharp, well-lit image with the entire question visible. Carefully check the AI transcription, especially handwritten symbols, fractions and diagrams." }
  ];

  $(".topic-button").on("click", function () {
    const topic = topicGuides[Number($(this).data("topic"))];
    if (!topic) return;
    $("#topicModalTitle").text(topic.title);
    $("#topicModalDefinition").text(topic.definition);
    $("#topicModalExample").text(topic.example);
    $("#topicModalNote").text(topic.note);
    bootstrap.Modal.getOrCreateInstance(document.getElementById("topicModal")).show();
  });

  const DEFAULT_BUTTON = '<span class="btn-spark">✳</span> Solve with AI_MathGenius <span class="btn-arrow">↗</span>';

  function toast(message) {
    $("#toast").text(message).addClass("show");
    window.setTimeout(() => $("#toast").removeClass("show"), 2800);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[ch]);
  }

  function normalizeMath(value) {
    return String(value)
      .replace(/[−–]/g, "-")
      .replace(/[×·]/g, "*")
      .replace(/÷/g, "/")
      .replace(/²/g, "^2")
      .replace(/³/g, "^3")
      .replace(/π/g, "pi")
      .replace(/√\s*\(/g, "sqrt(")
      .replace(/√\s*([0-9.]+)/g, "sqrt($1)")
      .replace(/\s+/g, " ")
      .trim();
  }

  function extractExpression(text, patterns) {
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match && match[1]) return match[1].trim().replace(/[?.!]+$/, "");
    }
    return null;
  }

  function renderSolution(title, answer, steps, note) {
    const answerText = String(answer);
    const html = `
      <h3>${escapeHtml(title || "FINAL ANSWER")}</h3>
      <div class="answer">${escapeHtml(answerText)}</div>
      <h3>HOW TO THINK ABOUT IT</h3>
      ${steps.map((step, index) =>
        `<div class="step"><b>Step ${index + 1}.</b> ${escapeHtml(step)}</div>`
      ).join("")}
      ${note ? `<p class="mt-3 mb-0 small text-secondary">${escapeHtml(note)}</p>` : ""}
    `;
    return { html, plain: `Answer: ${answerText}\n\n${steps.map((s, i) => `Step ${i + 1}: ${s}`).join("\n")}` };
  }

  function requireMathEngine() {
    if (typeof window.nerdamer === "undefined") {
      throw new Error("Math engine did not load. Check your internet connection, then refresh the page.");
    }
  }

  function solveEquation(question) {
    const cleaned = question
      .replace(/^(please\s+)?(solve|find\s+(the\s+)?(roots?|value)\s+of)\s+/i, "")
      .replace(/\s+for\s+x\s*$/i, "")
      .trim();
    const sides = cleaned.split("=");
    if (sides.length > 2) throw new Error("Please enter one equation with a single equals sign.");
    const left = normalizeMath(sides[0]);
    const right = sides.length === 2 ? normalizeMath(sides[1]) : "0";
    const equation = `(${left})-(${right})`;
    const roots = nerdamer.solve(equation, "x").toString();
    if (!roots || roots === "[]" || roots === "undefined") {
      throw new Error("No value of x was found. Check the equation and try again.");
    }
    return renderSolution(
      "SOLUTION FOR X",
      roots,
      [
        `Write the equation with all terms on the left: ${left} = ${right}.`,
        "Rearrange it into an expression equal to zero.",
        `Solve the resulting equation for x. The solution is ${roots}.`,
        "Substitute the solution back into the original equation to check it."
      ],
      "The built-in symbolic engine solved this equation. Review the rearrangement and substitute the result into the original equation as a check. For unusual equations, connect AI and verify the result."
    );
  }

  function solveDerivative(question) {
    const expr = extractExpression(question, [
      /^(?:please\s+)?differentiate\s+(.+)$/i,
      /^(?:find\s+)?(?:the\s+)?derivative\s+of\s+(.+)$/i,
      /^d\/dx\s*(?:of)?\s*(.+)$/i
    ]);
    if (!expr) throw new Error("Try: Differentiate x^3 + 2x^2 - 7x");
    const normalized = normalizeMath(expr);
    const answer = nerdamer(`diff(${normalized},x)`).toString();
    return renderSolution("DERIVATIVE", answer, [
      `Treat the expression ${normalized} as a function of x.`,
      "Differentiate each term using the appropriate differentiation rule.",
      `Simplify the derivative to obtain ${answer}.`
    ], "The derivative describes the rate of change of the function with respect to x. Check the power rule and any constant or sum rules used.");
  }

  function solveIntegral(question) {
    const expr = extractExpression(question, [
      /^(?:please\s+)?integrate\s+(.+)$/i,
      /^(?:find\s+)?(?:the\s+)?integral\s+of\s+(.+)$/i
    ]);
    if (!expr) throw new Error("Try: Integrate 3x^2 + 4x - 5");
    const normalized = normalizeMath(expr);
    const answer = nerdamer(`integrate(${normalized},x)`).toString() + " + C";
    return renderSolution("INDEFINITE INTEGRAL", answer, [
      `Start with the function ${normalized}.`,
      "Integrate with respect to x, applying the relevant integration rules.",
      `Add the constant of integration: ${answer}.`
    ], "Integration reverses differentiation. This is an indefinite integral, so the arbitrary constant C is included.");
  }

  function solveSimplification(question) {
    const expr = extractExpression(question, [
      /^(?:please\s+)?simplify\s+(.+)$/i,
      /^(?:please\s+)?expand\s+(.+)$/i
    ]);
    if (!expr) throw new Error("Try: Simplify 2*(x + 3) + 4*x");
    const normalized = normalizeMath(expr);
    const answer = nerdamer(normalized).toString();
    return renderSolution("SIMPLIFIED EXPRESSION", answer, [
      `Read the original expression: ${normalized}.`,
      "Apply algebraic simplification and combine like terms.",
      `Combine like terms and apply the distributive law where needed. The simplified result is ${answer}.`
    ]);
  }

  function solveDeterminant(question) {
    const match = question.match(/\[\s*\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]\s*,\s*\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]\s*\]/);
    if (!match) throw new Error("For now, enter a 2×2 matrix like [[2, 3], [1, 4]].");
    const [a,b,c,d] = match.slice(1).map(Number);
    const answer = a*d - b*c;
    return renderSolution("MATRIX DETERMINANT", answer, [
      `Read the matrix entries: a=${a}, b=${b}, c=${c}, d=${d}.`,
      "For a 2×2 matrix, determinant = (a × d) − (b × c).",
      `Calculate (${a} × ${d}) − (${b} × ${c}) = ${answer}.`
    ]);
  }

  function solveArithmetic(question) {
    const candidate = normalizeMath(question
      .replace(/^(what\s+is|calculate|compute|evaluate)\s+/i, "")
      .replace(/[?=]$/, ""));
    // Nerdamer parses mathematical expressions; no arbitrary JavaScript execution.
    if (!candidate || !/^[0-9a-zA-Z_+\-*/^().,\s]+$/.test(candidate)) return null;
    const result = nerdamer(candidate).evaluate().toString();
    if (!result || result === candidate) return null;
    return renderSolution("CALCULATED RESULT", result, [
      `Interpret the expression: ${candidate}.`,
      "Apply the standard order of operations (parentheses, powers, multiplication/division, addition/subtraction).",
      `The evaluated result is ${result}. Check the order of operations and recalculate each intermediate operation if needed.`
    ]);
  }

  function localSolve(raw) {
    requireMathEngine();
    const question = normalizeMath(raw);
    if (/determinant|det\s*\(/i.test(question)) return solveDeterminant(question);
    if (/^(please\s+)?(solve|find\s+(the\s+)?(roots?|value)\s+of)/i.test(question)) return solveEquation(question);
    if (/^(please\s+)?differentiate|^(find\s+)?(the\s+)?derivative\s+of|^d\/dx/i.test(question)) return solveDerivative(question);
    if (/^(please\s+)?integrate|^(find\s+)?(the\s+)?integral\s+of/i.test(question)) return solveIntegral(question);
    if (/^(please\s+)?(simplify|expand)\s+/i.test(question)) return solveSimplification(question);

    const arithmetic = solveArithmetic(question);
    if (arithmetic) return arithmetic;

    throw new Error("I couldn't identify this as a supported built-in problem. Connect Gemini AI for word problems and a wider range of maths topics, or try one of the example prompts.");
  }

  async function aiSolve(question, apiKey, imageFile) {
    const hasImage = Boolean(imageFile);
    const prompt = [
      "You are AI_MathGenius, a careful mathematics tutor and maths-image reader.",
      hasImage
        ? "First carefully inspect the uploaded image. Read and transcribe the complete mathematics question, including symbols, exponents, fractions, diagrams, labels, tables, and answer choices. If any part is unclear, say what is unclear rather than guessing. Then solve the transcribed question."
        : "Solve the user's mathematics problem.",
      "Put the final answer first. Then give a thorough student-friendly explanation: identify the topic, list the given information, state the formula or rule, explain why it applies, show every algebraic/calculation step in order, explain symbols and transformations, and verify the final answer when possible.",
      "Explain assumptions, define symbols, mention common mistakes where relevant, and verify the answer when possible. Use headings such as Given, Concept / Formula, Step-by-step solution, Final answer, and Quick check.",
      "If the question is ambiguous or missing information, ask for clarification rather than inventing details.",
      "Do not claim certainty if the result cannot be established. Format equations in readable plain text.",
      question ? `User's typed instructions/question: ${question}` : "The user has uploaded an image and wants you to read and solve the maths question in it."
    ].join("\n\n");

    const parts = [{ text: prompt }];
    if (imageFile) {
      const dataUrl = await readFileAsDataURL(imageFile);
      parts.push({
        inline_data: {
          mime_type: imageFile.type,
          data: dataUrl.slice(dataUrl.indexOf(",") + 1)
        }
      });
    }

    const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(apiKey);
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: { temperature: 0.15, maxOutputTokens: 2400 }
      })
    });

    let payload;
    try { payload = await response.json(); }
    catch (_) { throw new Error("AI service returned an unreadable response. Please try again."); }

    if (!response.ok) {
      const apiMessage = payload && payload.error && payload.error.message;
      throw new Error(apiMessage || `AI request failed (HTTP ${response.status}). Check the API key and its quota.`);
    }

    const answer = payload && payload.candidates && payload.candidates[0] &&
      payload.candidates[0].content && payload.candidates[0].content.parts
      ? payload.candidates[0].content.parts.map(part => part.text || "").join("\n").trim()
      : "";

    if (!answer) throw new Error("AI did not return a solution. Try a clearer image or rephrase the question.");
    const safeText = escapeHtml(answer).replace(/\n/g, "<br>");
    return {
      html: `<h3>${hasImage ? "IMAGE READ + AI_MathGenius AI SOLUTION" : "AI_MathGenius AI EXPLANATION"}</h3><div>${safeText}</div><p class="mt-3 mb-0 small text-secondary">AI-generated response. Check that the question was read correctly and verify important calculations.</p>`,
      plain: answer
    };
  }

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read that image. Please choose it again."));
      reader.readAsDataURL(file);
    });
  }

  function displayError(error) {
    const message = error && error.message ? error.message : "Something went wrong. Please try again.";
    const html = `<h3>WE COULDN'T SOLVE THAT YET</h3><p>${escapeHtml(message)}</p><p class="small text-secondary mb-0">Check your input or connect AI mode for a wider range of questions.</p>`;
    showSolution(html, message);
  }

  function showSolution(html, plain) {
    lastSolution = plain || "";
    $content.html(html);
    $result.removeClass("d-none");
    $("html, body").stop(true).animate({ scrollTop: $result.offset().top - 24 }, 300);
  }

  async function solve() {
    const question = $input.val().trim();
    if (!question && !selectedImage) {
      toast("Type a maths problem or upload a question image first.");
      $input.trigger("focus");
      return;
    }

    $solve.prop("disabled", true).text(selectedImage ? "Reading image & solving…" : "Working through the problem…");
    try {
      let solution;
      const key = sessionStorage.getItem("ai_mathgenius_gemini_key");
      if (selectedImage) {
        if (!key) throw new Error("To read a question image, first click Connect AI and add your Gemini API key. Image reading uses Gemini vision. Make sure the full question is visible and readable.");
        solution = await aiSolve(question, key, selectedImage);
      } else if (key) {
        solution = await aiSolve(question, key, null);
      } else {
        solution = localSolve(question);
      }
      const imageNote = selectedImage ? `\n\nImage: ${selectedImage.name}` : "";
      showSolution(solution.html, `Problem: ${question || "[Question read from uploaded image]"}${imageNote}\n\n${solution.plain}`);
    } catch (error) {
      displayError(error);
    } finally {
      $solve.prop("disabled", false).html(DEFAULT_BUTTON);
    }
  }

  $solve.on("click", solve);
  $input.on("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      solve();
    }
  });

  $(".example-chip").on("click", function () {
    $input.val($(this).data("problem") || "").trigger("focus");
    toast("Example loaded. Press Solve with AI_MathGenius.");
  });

  $copy.on("click", async function () {
    if (!lastSolution) { toast("There is no solution to copy yet."); return; }
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(lastSolution);
      } else {
        const helper = document.createElement("textarea");
        helper.value = lastSolution;
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        helper.remove();
      }
      toast("Solution copied.");
    } catch (_) {
      toast("Copy failed. Select the solution text and copy it manually.");
    }
  });

  // Math keyboard: insert symbols at the current cursor position.
  $(".math-key[data-insert]").on("click", function () {
    const value = String($(this).data("insert"));
    const el = $input[0];
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const current = $input.val();
    let insert = value;
    let cursorOffset = value.length;

    if (value === "^()") { insert = "^()"; cursorOffset = 2; }
    else if (value === "√()") { insert = "sqrt()"; cursorOffset = 5; }
    else if (["sin()", "cos()", "tan()", "log()"].includes(value)) cursorOffset = value.length - 1;
    else if (value === "( () )") { insert = "()"; cursorOffset = 1; }

    $input.val(current.slice(0, start) + insert + current.slice(end)).trigger("focus");
    el.setSelectionRange(start + cursorOffset, start + cursorOffset);
  });

  $("#backspaceKey").on("click", function () {
    const el = $input[0], start = el.selectionStart, end = el.selectionEnd, current = $input.val();
    const from = start === end && start > 0 ? start - 1 : start;
    $input.val(current.slice(0, from) + current.slice(end)).trigger("focus");
    el.setSelectionRange(from, from);
  });

  $("#clearInputKey").on("click", function () {
    $input.val("").trigger("focus");
    toast("Input cleared.");
  });

  $("#uploadImageBtn").on("click", () => $("#questionImage").trigger("click"));

  $("#questionImage").on("change", function () {
    const file = this.files && this.files[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      toast("Please choose a JPG, PNG, WEBP or GIF image.");
      this.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast("Image is too large. Please choose an image under 8 MB.");
      this.value = "";
      return;
    }
    selectedImage = file;
    const previewUrl = URL.createObjectURL(file);
    $("#imagePreview").attr("src", previewUrl);
    $("#imageFileName").text(file.name);
    $("#imagePreviewWrap").removeClass("d-none");
    toast("Image added. Connect AI, then press Solve with AI_MathGenius.");
  });

  $("#removeImageBtn").on("click", function () {
    selectedImage = null;
    $("#questionImage").val("");
    $("#imagePreview").attr("src", "");
    $("#imagePreviewWrap").addClass("d-none");
    toast("Image removed.");
  });

  $("#saveKey").on("click", function () {
    const key = $("#apiKey").val().trim();
    if (!key) { toast("Paste your Gemini API key first."); return; }
    if (!/^AIza[0-9A-Za-z_-]{20,}$/.test(key)) {
      toast("That key format doesn't look right. Check the key and try again.");
      return;
    }
    try {
      sessionStorage.setItem("ai_mathgenius_gemini_key", key);
      bootstrap.Modal.getOrCreateInstance(document.getElementById("keyModal")).hide();
      $("#apiKey").val("");
      toast("AI key saved for this browser tab.");
    } catch (_) {
      toast("Browser storage is unavailable. Try another browser tab.");
    }
  });

  // Keep the API key out of the input field after reload; the active tab session retains it.
  $("#apiKey").val("");
});