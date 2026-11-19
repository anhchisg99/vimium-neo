// Site-specific behavior for https://translate.google.com.
//
//  - The source text box can't be focused by clicking, tabbing, or by the page itself (Google
//    autofocuses it on load and after some navigations). The only way to use it is <enter> in
//    normal mode.
//  - <enter> focuses the source text box and highlights it. While typing, Google isn't told about
//    the new text, so it doesn't start translating. Pressing <enter> again (or <shift-enter> for a
//    newline instead) tells Google, which starts the translation, and the box is unfocused. <esc>
//    also unfocuses the box.
//  - The box is unfocused whenever the page navigates (e.g. changing languages).

const GoogleTranslate = (() => {
  const isGoogleTranslate = () => globalThis.location?.hostname === "translate.google.com";
  const isEnabled = () => typeof isEnabledForUrl === "undefined" || isEnabledForUrl;

  const HIGHLIGHT_STYLE = {
    outline: "2px solid #a6d189",
    outlineOffset: "2px",
    boxShadow: "0 0 12px 2px rgba(166, 209, 137, 0.7)",
    borderRadius: "8px",
    transition: "box-shadow 150ms, outline-color 150ms",
  };

  // The source text box.
  function findSourceTextarea() {
    const candidates = [
      'textarea[jsname="BJE2fc"]',
      'textarea[aria-label="Source text"]',
      "textarea",
    ];
    for (const selector of candidates) {
      for (const el of document.querySelectorAll(selector)) {
        if (DomUtils.getVisibleClientRect(el, false)) {
          return el;
        }
      }
    }
    return null;
  }

  // True while the user is typing in the source text box, started with <enter>.
  let editing = false;

  // Keeps the source text box unfocused unless the user is editing it via <enter>.
  function installFocusGuard() {
    const isSource = (el) => el instanceof HTMLTextAreaElement && el === findSourceTextarea();

    // Block focusing by the page or by Tab.
    globalThis.addEventListener("focus", (event) => {
      if (!editing && isSource(event.target)) {
        event.target.blur();
      }
    }, true);

    // Block clicking into the box.
    const blockPointer = (event) => {
      if (!editing && event.isTrusted && isSource(event.target)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    for (const type of ["mousedown", "mouseup", "click", "pointerdown", "touchstart"]) {
      globalThis.addEventListener(type, blockPointer, true);
    }

    const blurIfFocused = () => {
      const el = findSourceTextarea();
      if (!editing && el && document.activeElement === el) {
        el.blur();
      }
    };
    DomUtils.documentReady().then(() => {
      blurIfFocused();
      setTimeout(blurIfFocused, 500);
      setTimeout(blurIfFocused, 1500);
    });

    // Unfocus on navigation. The URL also changes as text is translated, so ignore the text.
    const navigationKey = () => {
      const params = new URLSearchParams(globalThis.location.search);
      return [globalThis.location.pathname, params.get("sl"), params.get("tl"), params.get("op")]
        .join("|");
    };
    let previousKey = navigationKey();
    const onNavigated = () => {
      const key = navigationKey();
      if (key === previousKey) return;
      previousKey = key;
      const el = findSourceTextarea();
      if (el && document.activeElement === el) {
        el.blur(); // Also ends editing, via the blur handler in startEditing.
      }
      blurIfFocused();
      setTimeout(blurIfFocused, 300);
    };
    globalThis.addEventListener("popstate", onNavigated);
    globalThis.addEventListener("hashchange", onNavigated);
    // history.pushState doesn't fire an event, so poll.
    setInterval(onNavigated, 300);
  }

  // Focus and highlight the source text box for typing.
  function startEditing() {
    const textarea = findSourceTextarea();
    if (!textarea) {
      HUD.show("Couldn't find the text box.", 1500);
      return;
    }

    const savedStyle = {};
    for (const key of Object.keys(HIGHLIGHT_STYLE)) {
      savedStyle[key] = textarea.style[key];
      textarea.style[key] = HIGHLIGHT_STYLE[key];
    }

    let heldBackInput = false;
    let finished = false;
    editing = true;

    // Hold back input events so Google doesn't translate while the user is still typing.
    const onInput = (event) => {
      if (event.target === textarea && event.isTrusted) {
        heldBackInput = true;
        event.stopImmediatePropagation();
      }
    };

    const onKeyDown = (event) => {
      if (
        event.key === "Enter" && !event.shiftKey && !event.isComposing &&
        event.target === textarea
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
        textarea.blur();
      }
    };

    const cleanup = () => {
      if (finished) return;
      finished = true;
      editing = false;
      globalThis.removeEventListener("input", onInput, true);
      globalThis.removeEventListener("keydown", onKeyDown, true);
      textarea.removeEventListener("blur", cleanup);
      for (const key of Object.keys(HIGHLIGHT_STYLE)) {
        textarea.style[key] = savedStyle[key];
      }
      // Tell Google about the text, which starts the translation.
      if (heldBackInput) {
        textarea.dispatchEvent(new Event("input", { bubbles: true }));
      }
    };

    globalThis.addEventListener("input", onInput, true);
    globalThis.addEventListener("keydown", onKeyDown, true);
    textarea.addEventListener("blur", cleanup);

    DomUtils.simulateSelect(textarea);
    new InsertMode({
      singleton: "post-find-mode/focus-input",
      targetElement: textarea,
      indicator: false,
    });
  }

  if (isGoogleTranslate() && isEnabled()) {
    installFocusGuard();
  }

  return {
    // Returns true if the page is Google Translate and the key was handled.
    handleEnter() {
      if (!isGoogleTranslate()) return false;
      startEditing();
      return true;
    },
  };
})();

globalThis.GoogleTranslate = GoogleTranslate;
