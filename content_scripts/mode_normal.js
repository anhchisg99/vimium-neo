// AI chat sites. These pages have their own handlers which grab typing from anywhere on the page
// and redirect it into the chat input, and some users run another extension there which implements
// its own <enter> behavior (focusing the chat input).
function isAiChatSite() {
  const host = globalThis.location?.hostname || "";
  return host === "gemini.google.com" || host === "claude.ai" ||
    host.endsWith(".claude.ai") || host === "chatgpt.com" || host.endsWith(".chatgpt.com") ||
    host.endsWith("openai.com") || host.includes("deepseek");
}

// On AI chat sites Vimium doesn't handle <enter>, so the event reaches the other extension.
// Vimium's key listener is on window, which runs before listeners on document, so otherwise Vimium
// would swallow the key first.
const shouldLeaveEnterToPage = isAiChatSite;

// In normal mode, a plain typed character which Vimium doesn't use is normally passed on to the
// page. On AI chat sites the page responds by moving the text into the chat input, so keys pressed
// for navigation (or by mistake) end up typed into the box. Returns true if this keydown is such a
// stray character and should be swallowed.
function isStrayTypingOnAiSite(event, keyChar) {
  return isAiChatSite() &&
    // Space activates a focused button and scrolls the page; leave it alone. Enter is handled
    // separately (see shouldLeaveEnterToPage).
    event.key !== " " &&
    !event.isComposing && event.key !== "Process" &&
    KeyboardUtils.isPrintable(event) &&
    // If an editable element has the focus, the user is typing into it on purpose.
    !DomUtils.isEditable(document.activeElement) &&
    keyChar != null;
}

class NormalMode extends KeyHandlerMode {
  isPassKey(keyChar) {
    if (keyChar === "<enter>" && shouldLeaveEnterToPage()) {
      return true;
    }
    return super.isPassKey(keyChar);
  }

  onKeydown(event) {
    const keyChar = KeyboardUtils.getKeyCharString(event);
    // On those sites <enter> reaches the page, but it must not activate (click) a focused link or
    // button. Cancelling the default action doesn't stop the other extension from seeing the key.
    if (
      shouldLeaveEnterToPage() && keyChar === "<enter>" &&
      !DomUtils.isEditable(document.activeElement)
    ) {
      event.preventDefault();
    }
    // With the "find only in the visible area" option on, Cmd+F opens Vimium's find (which is
    // limited to the visible area) rather than the browser's. A mapping of the user's own wins.
    if (
      keyChar === "<m-f>" && KeyboardUtils.platform === "Mac" &&
      Settings.get("findOnlyInViewport") && !this.isMappedKey(keyChar) &&
      !this.isPassKey(keyChar)
    ) {
      NormalModeCommands.enterFindMode();
      return this.suppressEvent;
    }
    const result = super.onKeydown(event);
    // Keys which Vimium doesn't map are swallowed on AI chat sites so they can't be typed into the
    // chat input. Keys the user has listed as pass keys still reach the page.
    if (
      result === this.continueBubbling && isStrayTypingOnAiSite(event, keyChar) &&
      !this.isPassKey(keyChar)
    ) {
      return this.suppressEvent;
    }
    return result;
  }

  init(options) {
    if (options == null) {
      options = {};
    }

    const defaults = {
      name: "normal",
      indicator: false, // There is normally no mode indicator in normal mode.
      commandHandler: this.commandHandler.bind(this),
    };

    super.init(Object.assign(defaults, options));

    chrome.storage.session.get(
      "normalModeKeyStateMapping",
      (items) => this.setKeyMapping(items.normalModeKeyStateMapping),
    );

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "session" && changes.normalModeKeyStateMapping?.newValue) {
        this.setKeyMapping(changes.normalModeKeyStateMapping.newValue);
      }
    });

    // Listen and handle "command" events coming from the background and originally sent from the
    // Vomnibar page.
    Utils.addChromeRuntimeOnMessageListener(["runNormalModeCommand"], (request, _sender) => {
      this.commandHandler(request);
    });
  }

  commandHandler({ command: registryEntry, count }) {
    if (registryEntry.command === "Vomnibar.activateCommandSelection") {
      // Store the raw count so the Vomnibar can propagate it to the selected command.
      registryEntry.options.prefixCount = count;
    }

    if (registryEntry.options.count) {
      count = (count ?? 1) * registryEntry.options.count;
    }

    // closeTabsOnLeft and closeTabsOnRight interpret a null count as "close all tabs in
    // {direction}", so don't default the count to 1 for those commands. See #4296.
    const allowNullCount = ["closeTabsOnLeft", "closeTabsOnRight"].includes(registryEntry.command);
    if (!allowNullCount && count == null) {
      count = 1;
    }

    if (registryEntry.noRepeat && count) {
      count = 1;
    }

    if ((registryEntry.repeatLimit != null) && (registryEntry.repeatLimit < count)) {
      const result = confirm(
        `You have asked Vimium to perform ${count} repetitions of the ` +
          `command "${registryEntry.command}". Are you sure you want to continue?`,
      );
      if (!result) {
        return;
      }
    }

    if (registryEntry.topFrame && DomUtils.isTopFrame()) {
      // We're already in the top frame, so run the command here rather than via the background
      // page. The round trip takes long enough that keys typed straight after a Vomnibar command
      // would reach normal mode before the Vomnibar starts buffering them.
      NormalModeCommands[registryEntry.command](frameId, registryEntry);
    } else if (registryEntry.topFrame) {
      // We never return to a UI-component frame (e.g. the help dialog), it might have lost the
      // focus.
      const sourceFrameId = globalThis.isVimiumUIComponent ? 0 : frameId;
      chrome.runtime.sendMessage({
        handler: "sendMessageToFrames",
        message: { handler: "runInTopFrame", sourceFrameId, registryEntry },
      });
    } else if (registryEntry.background) {
      chrome.runtime.sendMessage({ handler: "runBackgroundCommand", registryEntry, count });
    } else {
      const commandFn = NormalModeCommands[registryEntry.command];
      commandFn(count, { registryEntry });
    }
  }
}

const enterNormalMode = function (count) {
  const mode = new NormalMode();
  mode.init({
    indicator: "Normal mode (pass keys disabled)",
    exitOnEscape: true,
    singleton: "enterNormalMode",
    count,
  });
  return mode;
};

function findSelectedHelper(backwards) {
  const selection = globalThis.getSelection().toString();
  if (!selection) {
    return;
  }
  FindMode.updateQuery(selection);
  FindMode.saveQuery();
  FindMode.findNext(backwards);
}

const NormalModeCommands = {
  // Scrolling.
  scrollToBottom() {
    Marks.setPreviousPosition();
    Scroller.scrollTo("y", "max");
  },
  scrollToTop(count) {
    Marks.setPreviousPosition();
    Scroller.scrollTo("y", (count - 1) * Settings.get("scrollStepSize"));
  },
  scrollToLeft() {
    Scroller.scrollTo("x", 0);
  },
  scrollToRight() {
    Scroller.scrollTo("x", "max");
  },
  scrollUp(count) {
    Scroller.scrollBy("y", -1 * Settings.get("scrollStepSize") * count);
  },
  scrollDown(count) {
    Scroller.scrollBy("y", Settings.get("scrollStepSize") * count);
  },
  scrollPageUp(count) {
    Scroller.scrollBy("y", "viewSize", (-1 / 2) * count);
  },
  scrollPageDown(count) {
    Scroller.scrollBy("y", "viewSize", (1 / 2) * count);
  },
  scrollFullPageUp(count) {
    Scroller.scrollBy("y", "viewSize", -1 * count);
  },
  scrollFullPageDown(count) {
    Scroller.scrollBy("y", "viewSize", 1 * count);
  },
  scrollLeft(count) {
    Scroller.scrollBy("x", -1 * Settings.get("scrollStepSize") * count);
  },
  scrollRight(count) {
    Scroller.scrollBy("x", Settings.get("scrollStepSize") * count);
  },

  // Tab navigation: back, forward.
  goBack(count) {
    history.go(-count);
  },
  goForward(count) {
    history.go(count);
  },

  // Url manipulation.
  goUp(count) {
    let url = globalThis.location.href;
    if (url.endsWith("/")) {
      url = url.substring(0, url.length - 1);
    }

    let urlsplit = url.split("/");
    // make sure we haven't hit the base domain yet
    if (urlsplit.length > 3) {
      urlsplit = urlsplit.slice(0, Math.max(3, urlsplit.length - count));
      globalThis.location.href = urlsplit.join("/");
    }
  },

  goToRoot() {
    globalThis.location.href = globalThis.location.origin;
  },

  toggleViewSource() {
    chrome.runtime.sendMessage({ handler: "getCurrentTabUrl" }, function (url) {
      if (url.substr(0, 12) === "view-source:") {
        url = url.substr(12, url.length - 12);
      } else {
        url = "view-source:" + url;
      }
      chrome.runtime.sendMessage({ handler: "openUrlInNewTab", url });
    });
  },

  copyCurrentUrl() {
    chrome.runtime.sendMessage({ handler: "getCurrentTabUrl" }, function (url) {
      HUD.copyToClipboard(url);
      // This length is determined empirically based on a 350px width of the HUD. An alternate
      // solution is to have the HUD ellipsize based on its width.
      const maxLength = 40;
      if (url.length > maxLength) {
        url = url.slice(0, maxLength - 2) + "...";
      }
      HUD.show(`Yanked ${url}`, 2000);
    });
  },

  openCopiedUrlInNewTab(count, request) {
    HUD.pasteFromClipboard((url) =>
      chrome.runtime.sendMessage({
        handler: "openUrlInNewTab",
        position: request.registryEntry.options.position,
        url,
        count,
      })
    );
  },

  openCopiedUrlInCurrentTab() {
    HUD.pasteFromClipboard((url) =>
      chrome.runtime.sendMessage({ handler: "openUrlInCurrentTab", url })
    );
  },

  // Mode changes.
  enterInsertMode() {
    // If a focusable element receives the focus, then we exit and leave the permanently-installed
    // insert-mode instance to take over.
    return new InsertMode({ global: true, exitOnFocus: true });
  },

  enterVisualMode() {
    const mode = new VisualMode();
    mode.init({ userLaunchedMode: true });
    return mode;
  },

  enterVisualLineMode() {
    const mode = new VisualLineMode();
    mode.init({ userLaunchedMode: true });
    return mode;
  },

  enterFindMode() {
    Marks.setPreviousPosition();
    return new FindMode();
  },

  // Find.
  performFind(count) {
    for (let i = 0, end = count; i < end; i++) {
      FindMode.findNext(false);
    }
  },

  performBackwardsFind(count) {
    for (let i = 0, end = count; i < end; i++) {
      FindMode.findNext(true);
    }
  },

  findSelected() {
    findSelectedHelper(false);
  },

  findSelectedBackwards() {
    findSelectedHelper(true);
  },

  // Misc.
  mainFrame() {
    return focusThisFrame({ highlight: true, forceFocusThisFrame: true });
  },
  showHelp(sourceFrameId) {
    return HelpDialog.toggle({ sourceFrameId });
  },

  passNextKey(count, options) {
    // TODO(philc): OK to remove return statement?
    if (options.registryEntry.options.normal) {
      return enterNormalMode(count);
    } else {
      return new PassNextKeyMode(count);
    }
  },

  goPrevious() {
    const previousPatterns = Settings.get("previousPatterns") || "";
    const previousStrings = previousPatterns.split(",").filter((s) => s.trim().length);
    const target = findElementWithRelValue("prev") || findLink(previousStrings);
    if (target) {
      followLink(target);
    }
  },

  goNext() {
    const nextPatterns = Settings.get("nextPatterns") || "";
    const nextStrings = nextPatterns.split(",").filter((s) => s.trim().length);
    const target = findElementWithRelValue("next") || findLink(nextStrings);
    if (target) {
      followLink(target);
    }
  },

  focusInput(count) {
    // Focus the first input element on the page, and create overlays to highlight all the input
    // elements, with the currently-focused element highlighted specially. Tabbing will shift focus
    // to the next input element. Pressing any other key will remove the overlays and the special
    // tab behavior.
    let selectedInputIndex;
    const visibleInputs = getVisibleTextInputs().map((element, index) => (
      { element, index, rect: Rect.copy(element.getBoundingClientRect()) }
    ));

    visibleInputs.sort(
      function ({ element: element1, index: i1 }, { element: element2, index: i2 }) {
        // Put elements with a lower positive tabIndex first, keeping elements in DOM order.
        if (element1.tabIndex > 0) {
          if (element2.tabIndex > 0) {
            const tabDifference = element1.tabIndex - element2.tabIndex;
            if (tabDifference !== 0) {
              return tabDifference;
            } else {
              return i1 - i2;
            }
          } else {
            return -1;
          }
        } else if (element2.tabIndex > 0) {
          return 1;
        } else {
          return i1 - i2;
        }
      },
    );

    if (visibleInputs.length === 0) {
      HUD.show("There are no inputs to focus.", 1000);
      return;
    }

    // This is a hack to improve usability on the Vimium options page. We prime the recently-focused
    // input to be the key-mappings input. Arguably, this is the input that the user is most likely
    // to use.
    const recentlyFocusedElement = lastFocusedInput();

    if (count === 1) {
      // As the starting index, we pick that of the most recently focused input element (or 0).
      const elements = visibleInputs.map((visibleInput) => visibleInput.element);
      selectedInputIndex = Math.max(0, elements.indexOf(recentlyFocusedElement));
    } else {
      selectedInputIndex = Math.min(count, visibleInputs.length) - 1;
    }

    const hints = visibleInputs.map((tuple) => {
      const hint = DomUtils.createElement("div");
      hint.className = "vimium-reset internal-vimium-input-hint vimiumInputHint";

      // minus 1 for the border
      hint.style.left = (tuple.rect.left - 1) + globalThis.scrollX + "px";
      hint.style.top = (tuple.rect.top - 1) + globalThis.scrollY + "px";
      hint.style.width = tuple.rect.width + "px";
      hint.style.height = tuple.rect.height + "px";

      return hint;
    });

    return new FocusSelector(hints, visibleInputs, selectedInputIndex);
  },

  // Shows a number (1, 2, 3, ...) next to every visible input on the page; type a number to focus
  // that input. Bound to <a-I> (Shift+Option+I on macOS) by default. Does nothing on
  // translate.google.com.
  focusInputByNumber() {
    // Disabled on Google Translate, which has its own rules for focusing its text box.
    if (globalThis.location.hostname === "translate.google.com") {
      return;
    }
    // When a dialog or popup is open, only its inputs are numbered; the page behind it is ignored.
    const inputs = SmartInputFocus.scopeToPopup(SmartInputFocus.visibleInputs());
    if (inputs.length === 0) {
      HUD.show("There are no inputs to focus.", 1000);
      return;
    }
    // Unlike focusInputSmart, <enter> doesn't unfocus the input afterwards.
    return new SmartInputSelector(inputs, { blurOnEnter: false });
  },

  // Smart input focus, bound to <enter> by default.
  //  - Only search inputs are candidates.
  //  - A single candidate input is focused straight away. With several, numbered hints (1, 2, 3...)
  //    are shown; type a number to focus that input. <enter> picks #1.
  //  - Candidates are narrowed to an open dialog (e.g. a Facebook post), then the input nearest to
  //    the last click (e.g. a Facebook chat box), then a search input.
  //  - The input is blurred again after the user submits it with <enter>.
  focusInputSmart() {
    if (globalThis.GoogleTranslate?.handleEnter()) {
      return;
    }
    // <enter> is bound in normal mode, so it no longer activates (clicks) a focused link or button.
    // Only search inputs are considered. Use focusInputByNumber to reach any other input.
    const visible = SmartInputFocus.visibleInputs();
    let inputs = visible.filter((el) => SmartInputFocus.isSearch(el));
    if (inputs.length === 0) {
      // Nothing is clearly a search input; look at the surrounding elements of each input.
      inputs = visible.filter((el) => SmartInputFocus.looksLikeSearchByContext(el));
    }
    if (inputs.length === 0) {
      HUD.show("No search input to focus.", 1000);
      return;
    }
    const { chosen, candidates } = SmartInputFocus.choose(inputs);
    if (chosen) {
      SmartInputFocus.focus(chosen);
      return;
    }
    return new SmartInputSelector(candidates.slice(0, 9));
  },

  "LinkHints.activateMode": LinkHints.activateMode.bind(LinkHints),
  "LinkHints.activateModeToOpenInNewTab": LinkHints.activateModeToOpenInNewTab.bind(LinkHints),
  "LinkHints.activateModeToOpenInNewForegroundTab": LinkHints.activateModeToOpenInNewForegroundTab
    .bind(LinkHints),
  "LinkHints.activateModeWithQueue": LinkHints.activateModeWithQueue.bind(LinkHints),
  "LinkHints.activateModeToOpenIncognito": LinkHints.activateModeToOpenIncognito.bind(LinkHints),
  "LinkHints.activateModeToDownloadLink": LinkHints.activateModeToDownloadLink.bind(LinkHints),
  "LinkHints.activateModeToDownloadImage": LinkHints.activateModeToDownloadImage.bind(LinkHints),
  "LinkHints.activateModeToCopyLinkUrl": LinkHints.activateModeToCopyLinkUrl.bind(LinkHints),

  "Vomnibar.activate": Vomnibar.activate.bind(Vomnibar),
  "Vomnibar.activateInNewTab": Vomnibar.activateInNewTab.bind(Vomnibar),
  "Vomnibar.activateTabSelection": Vomnibar.activateTabSelection.bind(Vomnibar),
  "Vomnibar.activateBookmarks": Vomnibar.activateBookmarks.bind(Vomnibar),
  "Vomnibar.activateBookmarksInNewTab": Vomnibar.activateBookmarksInNewTab.bind(Vomnibar),
  "Vomnibar.activateCommandSelection": Vomnibar.activateCommandSelection.bind(Vomnibar),
  "Vomnibar.activateEditUrl": Vomnibar.activateEditUrl.bind(Vomnibar),
  "Vomnibar.activateEditUrlInNewTab": Vomnibar.activateEditUrlInNewTab.bind(Vomnibar),

  "Marks.activateCreateMode": Marks.activateCreateMode.bind(Marks),
  "Marks.activateGotoMode": Marks.activateGotoMode.bind(Marks),
};

// The types in <input type="..."> that we consider for focusInput command. Right now this is
// recalculated in each content script. Alternatively we could calculate it once in the background
// page and use a request to fetch it each time.
// Should we include the HTML5 date pickers here?

// The corresponding CSS selector for such elements.
const textInputSelector = (function () {
  const textInputTypes = ["text", "search", "email", "url", "number", "password", "date", "tel"];
  const types = [":not([type])", ...textInputTypes.map((type) => `[type="${type}"]`)].join(", ");
  return [
    `input:is(${types}):not([disabled], [readonly])`,
    "textarea",
    '[contenteditable=""]',
    '[contenteditable="true" i]',
  ].join(", ");
})();

// The visible text inputs on the page (or in the fullscreen element), in page order, including
// those inside open shadow roots, as used by sites built from web components such as Reddit.
function getVisibleTextInputs() {
  const root = document.webkitIsFullScreen
    ? document.webkitFullscreenElement
    : document.documentElement;
  return DomUtils.getAllElements(root).filter((element) =>
    element.matches(textInputSelector) && DomUtils.getVisibleClientRect(element, true)
  );
}

// used by the findAndFollow* functions.
const followLink = function (linkElement) {
  if (linkElement.nodeName.toLowerCase() === "link") {
    globalThis.location.href = linkElement.href;
  } else {
    // if we can click on it, don't simply set location.href: some next/prev links are meant to
    // trigger AJAX calls, like the 'more' button on GitHub's newsfeed.
    linkElement.scrollIntoView();
    DomUtils.simulateClick(linkElement);
  }
};

// Find links which have text matching any one of `linkStrings`. If there are multiple candidates,
// they are prioritized for shortness, by their position in `linkStrings`, how far down the page
// they are located, and finally by whether the match is exact. Practically speaking, this means we
// favor 'next page' over 'the next big thing', and 'more' over 'nextcompany', even if 'next' occurs
// before 'more' in `linkStrings`.
function findLink(linkStrings) {
  const linksXPath = DomUtils.makeXPath([
    "a",
    "*[@onclick or @role='link' or contains(@class, 'button')]",
  ]);
  const links = DomUtils.evaluateXPath(linksXPath, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE);
  let candidateLinks = [];

  // At the end of this loop, candidateLinks will contain all visible links that match our patterns
  // links lower in the page are more likely to be the ones we want, so we loop through the snapshot
  // backwards.
  for (let i = links.snapshotLength - 1; i >= 0; i--) {
    const link = links.snapshotItem(i);

    // NOTE(philc): We used to enforce the bounding client rect on the link had nonzero width and
    // height. However, that's not a valid requirement. If an anchor tag has a single floated span
    // as a child, the anchor is still clickable even though it appears to have zero height. This is
    // the case with Google Search's "next" links as of 2025-06. See #4650.

    const computedStyle = globalThis.getComputedStyle(link, null);
    const isHidden = computedStyle.getPropertyValue("visibility") != "visible" ||
      computedStyle.getPropertyValue("display") == "none";
    if (isHidden) {
      continue;
    }

    let linkMatches = false;
    for (const linkString of linkStrings) {
      // SVG elements can have a null innerText.
      const matches = link.innerText?.toLowerCase().includes(linkString) ||
        link.value?.includes?.(linkString) ||
        link.getAttribute("title")?.toLowerCase().includes(linkString) ||
        link.getAttribute("aria-label")?.toLowerCase().includes(linkString);
      if (matches) {
        linkMatches = true;
        break;
      }
    }

    if (!linkMatches) {
      continue;
    }

    candidateLinks.push(link);
  }

  if (candidateLinks.length == 0) {
    return;
  }

  for (const link of candidateLinks) {
    link.wordCount = link.innerText.trim().split(/\s+/).length;
  }

  // We can use this trick to ensure that Array.sort is stable. We need this property to retain the
  // reverse in-page order of the links.

  candidateLinks.forEach((a, i) => a.originalIndex = i);

  // favor shorter links, and ignore those that are more than one word longer than the shortest link
  candidateLinks = candidateLinks
    .sort(function (a, b) {
      if (a.wordCount === b.wordCount) {
        return a.originalIndex - b.originalIndex;
      } else {
        return a.wordCount - b.wordCount;
      }
    })
    .filter((a) => a.wordCount <= (candidateLinks[0].wordCount + 1));

  for (const linkString of linkStrings) {
    const exactWordRegex = /\b/.test(linkString[0]) || /\b/.test(linkString[linkString.length - 1])
      ? new RegExp("\\b" + linkString + "\\b", "i")
      : new RegExp(linkString, "i");
    for (const candidateLink of candidateLinks) {
      if (
        candidateLink.innerText.match(exactWordRegex) ||
        candidateLink.value?.match(exactWordRegex) ||
        candidateLink.getAttribute("title")?.match(exactWordRegex) ||
        candidateLink.getAttribute("aria-label")?.match(exactWordRegex)
      ) {
        return candidateLink;
      }
    }
  }
}

function findElementWithRelValue(value) {
  const relTags = ["link", "a", "area"];
  for (const tag of relTags) {
    const els = document.getElementsByTagName(tag);
    for (const el of Array.from(els)) {
      if (el.hasAttribute("rel") && (el.rel.toLowerCase() === value)) {
        return el;
      }
    }
  }
}

// Helpers for the focusInputSmart command.
const SmartInputFocus = {
  // The most recent mouse click, used to find the input nearest to it.
  lastClick: null,

  isFacebook() {
    const host = globalThis.location.hostname;
    return /(^|\.)(facebook|messenger)\.com$/.test(host);
  },

  visibleInputs() {
    return getVisibleTextInputs();
  },

  isSearch(element) {
    if (element.type === "search" || DomUtils.composedClosest(element, '[role="search"]')) {
      return true;
    }
    if ((element.getAttribute("role") || "").toLowerCase() === "searchbox") {
      return true;
    }
    if (
      (element.getAttribute("enterkeyhint") || "").toLowerCase() === "search" ||
      (element.getAttribute("inputmode") || "").toLowerCase() === "search"
    ) {
      return true;
    }
    const text = [
      element.name,
      element.id,
      element.placeholder,
      element.getAttribute("aria-label"),
    ].join(" ").toLowerCase();
    return /search|tìm kiếm|tim kiem|\bq\b/.test(text);
  },

  // Used when no input is clearly a search input. Looks at the input's nearby ancestors (up to 5
  // levels, ignoring large containers) for hints that this is a search box: a role, id, class,
  // name or label mentioning search, or a search button or icon next to the input.
  looksLikeSearchByContext(element) {
    const pattern = /search|tìm\s*kiếm|tim\s*kiem|\bquery\b/i;
    const attributes = ["id", "class", "role", "name", "aria-label", "title", "data-testid",
      "data-test", "data-test-id", "data-action", "action", "placeholder"];
    const searchControlSelector = [
      '[aria-label*="search" i]',
      '[aria-label*="tìm kiếm" i]',
      '[title*="search" i]',
      '[data-testid*="search" i]',
      'button[type="search"]',
      '[class*="search" i]',
    ].join(",");

    let ancestor = DomUtils.getComposedParent(element);
    for (
      let level = 0;
      ancestor && level < 5;
      level++, ancestor = DomUtils.getComposedParent(ancestor)
    ) {
      if (ancestor === document.body || ancestor === document.documentElement) {
        break;
      }
      // Skip containers much larger than a search box (e.g. the whole page or a content column).
      const rect = ancestor.getBoundingClientRect();
      if (rect.height > 250) {
        break;
      }
      if (attributes.some((name) => pattern.test(ancestor.getAttribute(name) || ""))) {
        return true;
      }
      if (ancestor.querySelector(searchControlSelector)) {
        return true;
      }
    }
    return false;
  },

  distanceToClick(element, click) {
    const r = element.getBoundingClientRect();
    const dx = Math.max(r.left - click.x, 0, click.x - r.right);
    const dy = Math.max(r.top - click.y, 0, click.y - r.bottom);
    return Math.hypot(dx, dy);
  },

  // Dialogs and popups which declare themselves as such: ARIA dialogs, native <dialog>, and
  // popovers.
  openDialogs() {
    const selector = '[role="dialog"], [role="alertdialog"], [aria-modal="true"], dialog[open]';
    return DomUtils.getAllElements().filter((el) =>
      el.matches(selector) || this.isOpenPopover(el)
    );
  },

  // True if `el` is a popover which is currently shown with the Popover API.
  isOpenPopover(el) {
    if (!el.hasAttribute("popover")) {
      return false;
    }
    // Older browsers don't know :popover-open, and an unsupported selector throws.
    try {
      return el.matches(":popover-open");
    } catch (_error) {
      return false;
    }
  },

  // Many sites build their popups from plain elements with no dialog role. Find the visible
  // elements which look like one: a class name mentioning a modal or popup, positioned over the
  // page. Only elements containing some of `inputs` are considered.
  classHintedPopups(inputs) {
    const words = ["modal", "popup", "popover", "dialog", "lightbox", "overlay"];
    const selector = words.map((word) => `[class*="${word}" i]`).join(",");
    return DomUtils.getAllElements().filter((el) => {
      if (!el.matches(selector) || !inputs.some((input) => DomUtils.composedContains(el, input))) {
        return false;
      }
      const style = globalThis.getComputedStyle(el);
      return ["fixed", "absolute"].includes(style.position) && style.display !== "none" &&
        style.visibility !== "hidden" && parseFloat(style.opacity) !== 0;
    });
  },

  // If a dialog or popup which contains some of `inputs` is open, returns the one the user is most
  // likely working in; otherwise null. That's the dialog holding the focused element, else the one
  // the user last clicked in, else the topmost one (the last in document order, which is also the
  // innermost when dialogs are nested).
  topDialog(inputs) {
    const contains = DomUtils.composedContains;
    let dialogs = this.openDialogs().filter((d) => inputs.some((el) => contains(d, el)));
    if (dialogs.length === 0) {
      dialogs = this.classHintedPopups(inputs);
    }
    if (dialogs.length === 0) {
      return null;
    }
    const active = DomUtils.getDeepActiveElement();
    const clickTarget = this.lastClick && this.lastClick.target;
    return (active && dialogs.findLast((d) => contains(d, active))) ||
      (clickTarget && dialogs.findLast((d) => contains(d, clickTarget))) ||
      dialogs[dialogs.length - 1];
  },

  // True if something else is painted over the middle of `el`, such as the backdrop of a modal, so
  // that a click on it wouldn't reach the input.
  isCovered(el) {
    const rect = DomUtils.getVisibleClientRect(el, true);
    if (rect == null) {
      return false;
    }
    const x = rect.left + (rect.width / 2);
    const y = rect.top + (rect.height / 2);
    // This descends into shadow roots. document.elementFromPoint stops at a shadow root's host,
    // which would make every input inside a shadow root look covered.
    const hit = LocalHints.getElementFromPoint(x, y);
    const contains = DomUtils.composedContains;
    return hit != null && !contains(el, hit) && !contains(hit, el) &&
      !Array.from(el.labels || []).some((label) => contains(label, hit));
  },

  // When a popup is open, only its inputs can be used; everything behind it is left out.
  //  - If a dialog or popup is recognized (see topDialog), only the inputs inside it are kept.
  //  - Otherwise, inputs hidden behind an overlay, or in a part of the page which the site marked
  //    as inert or aria-hidden (which is what modal libraries do to the page behind a modal), are
  //    dropped.
  // If that would leave nothing, all of `inputs` are returned.
  scopeToPopup(inputs) {
    const popup = this.topDialog(inputs);
    const scoped = popup
      ? inputs.filter((el) => DomUtils.composedContains(popup, el))
      : inputs;
    const reachable = scoped.filter((el) =>
      DomUtils.composedClosest(el, '[inert], [aria-hidden="true"]') == null && !this.isCovered(el)
    );
    return reachable.length > 0 ? reachable : scoped;
  },

  // Returns { chosen, candidates }. `chosen` is set when there's an unambiguous input to focus;
  // otherwise `candidates` is the list, best first, to offer as numbered hints.
  choose(inputs) {
    let candidates = inputs;

    // 1. If a dialog containing inputs is open (e.g. a Facebook post), only consider its inputs.
    const dialog = this.topDialog(candidates);
    if (dialog != null) {
      candidates = candidates.filter((el) => DomUtils.composedContains(dialog, el));
    }
    if (candidates.length === 1) {
      return { chosen: candidates[0], candidates };
    }

    // 2. On Facebook/Messenger, prefer the input nearest to where the user last clicked (e.g. a
    // chat box).
    const click = this.lastClick;
    if (this.isFacebook() && click && (Date.now() - click.time) < 60000) {
      const ranked = candidates
        .map((element) => ({ element, distance: this.distanceToClick(element, click) }))
        .sort((a, b) => a.distance - b.distance);
      if (ranked[0].distance <= 300) {
        return { chosen: ranked[0].element, candidates };
      }
    }

    // 3. Prefer a search input.
    const search = candidates.filter((el) => this.isSearch(el));
    if (search.length === 1) {
      return { chosen: search[0], candidates };
    }
    candidates = [...search, ...candidates.filter((el) => !search.includes(el))];
    return { chosen: null, candidates };
  },

  // Focus `element`, and blur it again once the user submits it with <enter>.
  // If blurOnEnter is false, the input stays focused after the user presses <enter>.
  focus(element, { blurOnEnter = true } = {}) {
    DomUtils.simulateSelect(element);
    new InsertMode({
      singleton: "post-find-mode/focus-input",
      targetElement: element,
      indicator: false,
    });
    if (!blurOnEnter) {
      return;
    }
    const onKeyDown = (event) => {
      if (
        event.key !== "Enter" || event.shiftKey || event.isComposing ||
        !DomUtils.composedContains(element, DomUtils.getDeepActiveElement())
      ) {
        return;
      }
      cleanup();
      // Let the page handle the submit first.
      setTimeout(() => element.blur(), 100);
    };
    const cleanup = () => {
      globalThis.removeEventListener("keydown", onKeyDown, true);
      element.removeEventListener("blur", cleanup);
    };
    globalThis.addEventListener("keydown", onKeyDown, true);
    element.addEventListener("blur", cleanup);
  },
};

// Remember where the user last clicked.
globalThis.addEventListener("mousedown", (event) => {
  SmartInputFocus.lastClick = {
    x: event.clientX,
    y: event.clientY,
    // The first entry of the path is the real target even when it's inside a shadow root.
    target: event.composedPath?.()[0] ?? event.target,
    time: Date.now(),
  };
}, true);

// Shows a number next to each candidate input; typing a number focuses that input.
class SmartInputSelector extends Mode {
  constructor(inputs, focusOptions = {}) {
    super();
    super.init({
      name: "smart-input-selector",
      indicator: "Type a number to focus an input",
      exitOnEscape: true,
      exitOnClick: true,
      suppressAllKeyboardEvents: true,
      keydown: (event) => {
        if (event.repeat) {
          return this.suppressEvent;
        }
        const select = (index) => {
          clearTimeout(this.timerId);
          this.exit();
          SmartInputFocus.focus(inputs[index], focusOptions);
        };
        if (/^[0-9]$/.test(event.key)) {
          // Numbers can have several digits when there are more than 9 inputs. Select as soon as
          // the typed number can't be the start of a larger one; otherwise wait for <enter> or a
          // short pause.
          clearTimeout(this.timerId);
          const next = this.typed + event.key;
          const n = parseInt(next);
          if (n >= 1 && n <= inputs.length) {
            this.typed = next;
            if (n * 10 > inputs.length) {
              select(n - 1);
            } else {
              this.timerId = setTimeout(() => select(n - 1), 700);
            }
          } else if (this.typed === "") {
            // Not a valid first digit (e.g. 0, or beyond the last input); ignore it.
          } else {
            this.typed = "";
          }
        } else if (event.key === "Enter") {
          select(this.typed ? parseInt(this.typed) - 1 : 0);
        } else if (event.key === "Backspace") {
          this.typed = this.typed.slice(0, -1);
          clearTimeout(this.timerId);
        }
        return this.suppressEvent;
      },
    });
    // The digits typed so far.
    this.typed = "";
    this.timerId = null;

    const container = DomUtils.createElement("div");
    container.id = "vimiumInputMarkerContainer";
    container.className = "vimium-reset";
    inputs.forEach((input, i) => {
      const rect = input.getBoundingClientRect();
      const marker = DomUtils.createElement("div");
      // Styled in vimium.css (class vimiumInputNumber), separately from link hints.
      marker.className = "vimium-reset internal-vimium-hint-marker vimiumInputNumber";
      marker.style.left = rect.left + globalThis.scrollX + "px";
      marker.style.top = rect.top + globalThis.scrollY + "px";
      const label = DomUtils.createElement("span");
      label.textContent = String(i + 1);
      marker.appendChild(label);
      container.appendChild(marker);
    });
    this.container = container;
    document.documentElement.appendChild(container);
  }

  exit() {
    clearTimeout(this.timerId);
    super.exit();
    DomUtils.removeElement(this.container);
  }
}

class FocusSelector extends Mode {
  constructor(hints, visibleInputs, selectedInputIndex) {
    super(...arguments);
    super.init({
      name: "focus-selector",
      exitOnClick: true,
      keydown: (event) => {
        if (event.key === "Tab") {
          hints[selectedInputIndex].classList.remove("internal-vimium-selected-input-hint");
          selectedInputIndex += hints.length + (event.shiftKey ? -1 : 1);
          selectedInputIndex %= hints.length;
          hints[selectedInputIndex].classList.add("internal-vimium-selected-input-hint");
          DomUtils.simulateSelect(visibleInputs[selectedInputIndex].element);
          return this.suppressEvent;
        } else if (event.key !== "Shift") {
          this.exit();
          // Give the new mode the opportunity to handle the event.
          return this.restartBubbling;
        }
      },
    });

    const div = DomUtils.createElement("div");
    div.id = "vimiumInputMarkerContainer";
    div.className = "vimium-reset";
    for (const el of hints) {
      div.appendChild(el);
    }
    this.hintContainerEl = div;
    document.documentElement.appendChild(div);

    DomUtils.simulateSelect(visibleInputs[selectedInputIndex].element);
    if (visibleInputs.length === 1) {
      this.exit();
      return;
    } else {
      hints[selectedInputIndex].classList.add("internal-vimium-selected-input-hint");
    }
  }

  exit() {
    super.exit();
    DomUtils.removeElement(this.hintContainerEl);
    const activeElement = DomUtils.getDeepActiveElement();
    if (activeElement && DomUtils.isEditable(activeElement)) {
      return new InsertMode({
        singleton: "post-find-mode/focus-input",
        targetElement: activeElement,
        indicator: false,
      });
    }
  }
}

globalThis.NormalMode = NormalMode;
globalThis.NormalModeCommands = NormalModeCommands;
