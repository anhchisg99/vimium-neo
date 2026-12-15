# Vimium - The Hacker's Browser

Vimium is a browser extension that provides keyboard-based navigation and control of the web in the
spirit of the Vim editor.

[Watch the demo video](https://www.youtube.com/watch?v=t67Sn0RGK54).

**Installation instructions:**

* Chrome:
  [Chrome web store](https://chromewebstore.google.com/detail/vimium/dbepggeogbaibhgnhhndojpepiihcmeb)
* Edge:
  [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/vimium/djmieaghokpkpjfbpelnlkfgfjapaopa)
* Firefox: [Firefox Add-ons](https://addons.mozilla.org/en-GB/firefox/addon/vimium-ff/)

To install from source, see [here](CONTRIBUTING.md#installing-from-source).

Vimium's Options page can be reached via a link on the help dialog (type `?`) or via the button next
to Vimium on the extension pages of Chrome and Edge (`chrome://extensions`), or Firefox
(`about:addons`).

## Keyboard Bindings

Modifier keys are specified as `<c-x>`, `<m-x>`, and `<a-x>` for ctrl+x, meta+x, and alt+x
respectively. For shift+x and ctrl-shift-x, just type `X` and `<c-X>`. See the next section for how
to customize these bindings.

Once you have Vimium installed, you can see this list of key bindings at any time by typing `?`.

Navigating the current page:

    ?       show the help dialog for a list of all available keys
    h       scroll left
    j       scroll down
    k       scroll up
    l       scroll right
    gg      scroll to top of the page
    G       scroll to bottom of the page
    d       scroll down half a page
    u       scroll up half a page
    f       open a link in the current tab
    F       open a link in a new tab
    r       reload
    gs      view source
    i       enter insert mode -- all commands will be ignored until you hit Esc to exit
    yy      copy the current url to the clipboard
    yf      copy a link url to the clipboard
    gf      cycle forward to the next frame
    gF      focus the main/top frame

Navigating to new pages:

    o       Open URL, bookmark, or history entry
    O       Open URL, bookmark, history entry in a new tab
    b       Open bookmark
    B       Open bookmark in a new tab

Using find:

    /       enter find mode
              -- type your search query and hit enter to search, or Esc to cancel
    n       cycle forward to the next find match
    N       cycle backward to the previous find match

For advanced usage, see [regular expressions](https://github.com/philc/vimium/wiki/Find-Mode) on the
wiki.

Navigating your history:

    H       go back in history
    L       go forward in history

Manipulating tabs:

    J, gT   go one tab left
    K, gt   go one tab right
    g0      go to the first tab. Use ng0 to go to n-th tab
    g$      go to the last tab
    ^       visit the previously-visited tab
    t       create tab
    yt      duplicate current tab
    x       close current tab
    X       restore closed tab (i.e. unwind the 'x' command)
    T       search through your open tabs
    W       move current tab to new window
    <a-p>   pin/unpin current tab

Using marks:

    ma, mA  set local mark "a" (global mark "A")
    `a, `A  jump to local mark "a" (global mark "A")
    ``      jump back to the position before the previous jump
              -- that is, before the previous gg, G, n, N, / or `a

Additional advanced browsing commands:

    ]], [[  Follow the link labeled 'next' or '>' ('previous' or '<')
              - helpful for browsing paginated sites
    <a-f>   open multiple links in a new tab
    gi      focus the first (or n-th) text input box on the page. Use <tab> to cycle through options.
    gu      go up one level in the URL hierarchy
    gU      go up to root of the URL hierarchy
    ge      edit the current URL
    gE      edit the current URL and open in a new tab
    zH      scroll all the way left
    zL      scroll all the way right
    v       enter visual mode; use p/P to paste-and-go, use y to yank
    V       enter visual line mode
    R       Hard reload the page (skip the cache)

Vimium supports command repetition so, for example, hitting `5t` will open 5 tabs in rapid
succession. `<Esc>` (or `<c-[>`) will clear any partial commands in the queue and will also exit
insert and find modes.

There are additional commands which aren't included in this README; refer to the help dialog (type
`?`) for a full list.

## Custom Key Mappings

You may remap or unmap any of the default key bindings in the "Custom key mappings" on the options
page.

Enter one of the following key mapping statements per line:

* `map key command`: Maps a key to a Vimium command. Overrides Chrome's default behavior for that
  key, if any.
* `unmap key`: Unmaps a key and restores Chrome's default behavior (if any).
* `unmapAll`: Unmaps all bindings. This is useful if you want to completely wipe Vimium's defaults
  and start from scratch with your own setup.

Examples:

* `map <c-d> scrollPageDown` maps ctrl+d to scrolling the page down. Chrome's default behavior of
  showing a bookmark dialog is suppressed.
* `map r reload hard` maps the r key to reloading the page, and also includes the "hard" option to
  hard-reload the page.
* `unmap <c-d>` removes any mapping for ctrl+d and restores Chrome's default behavior.
* `unmap r` removes any mapping for the r key.

See the [docs](https://vimium.github.io/commands/) for every Vimium command and its options.

You can add comments to key mappings by starting a line with `"` or `#`.

The following special keys are available for mapping:

* `<c-*>`, `<a-*>`, `<s-*>`, `<m-*>` for ctrl, alt, shift, and meta (command on Mac) respectively
  with any key. Replace `*` with the key of choice.
* `<left>`, `<right>`, `<up>`, `<down>` for the arrow keys.
* `<f1>` through `<f12>` for the function keys.
* `<space>` for the space key.
* `<tab>`, `<enter>`, `<delete>`, `<backspace>`, `<insert>`, `<home>` and `<end>` for the
  corresponding non-printable keys.

Shifts are automatically detected so, for example, `<c-&>` corresponds to ctrl+shift+7 on an English
keyboard.

## How to allow Vimium to work on new tab pages

* Vimium will work on new tab pages which are opened with Vimium's `createTab` command (mapped to
  `t` by default).
* To have Vimium work on <em>all</em> new tab pages opened by the browser (e.g. via `cmd-t` or
  `ctrl-t` shortcuts), a companion
  [Vimium New Tab Page extension](https://github.com/philc/vimium-new-tab/) is required.
* Once that is installed, all new tabs will open a blank Vimium new tab page.

## Changes in this fork

Tài liệu về những gì đã được thêm hoặc sửa so với Vimium gốc, và cách cài đặt để dùng.

### Cài đặt

1. Mở `chrome://extensions`, bật **Developer mode**.
2. Bấm **Load unpacked** và chọn thư mục của repo này.
3. Sau mỗi lần sửa code: bấm nút reload của extension ở `chrome://extensions`, **rồi tải lại các tab
   đang mở**. Tab chưa tải lại vẫn chạy code cũ, và có thể báo lỗi `Extension context invalidated`.
4. Extension cần thêm quyền `downloads` (dùng cho tải ảnh). Chrome có thể hỏi xác nhận lần đầu.

Chạy test (không cần cài Deno vào máy, dùng `npx`):

```
npx --yes deno run -A make.js test-unit        # unit test
PUPPETEER_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  npx --yes deno run -A make.js test-dom       # DOM test, chạy trong Chrome
```

Test e2e (`test-e2e`) hiện fail 9/9 cả trên bản Vimium gốc, nên không dùng được để kiểm tra. Nghi do
Chrome bản chính thức không còn nạp extension bằng cờ dòng lệnh, chưa xác nhận.

### Đổi phím tắt

Mọi phím tắt dưới đây đổi được trong **Options → Custom key mappings**, cùng cách với các command
khác của Vimium. Ví dụ:

```
map <a-I> focusInputByNumber     # gán hoặc đổi phím
unmap <enter>                    # bỏ phím mặc định
```

Vimium viết Shift+chữ thành chữ hoa, nên Shift+Option+I là `<a-I>`, Cmd+Shift+I là `<m-I>`. Các
command mới đều có trong help dialog (`?`).

### Tính năng mới

| Phím mặc định | Command | Việc làm |
|---|---|---|
| `Enter` | `focusInputSmart` | Focus input thông minh (xem bên dưới) |
| `Shift+Option+I` (`<a-I>`) | `focusInputByNumber` | Đánh số 1, 2, 3... mọi input, gõ số để focus |
| `Cmd+Shift+I` (`<m-I>`) | `LinkHints.activateModeToDownloadImage` | Hiện hint trên ảnh, gõ hint để tải ảnh |

**Enter: `focusInputSmart`**
- Chỉ xét **input search**. Các input khác bị bỏ qua; muốn focus chúng thì dùng
  `focusInputByNumber`. Không có input search nào thì hiện thông báo "No search input to focus."
- Cách nhận biết input search: `type=search`, `role=searchbox`, `enterkeyhint` hoặc `inputmode` là
  `search`, nằm trong `role=search`, hoặc tên, id, placeholder, aria-label chứa "search" hay
  "tìm kiếm". Nếu **không input nào** khớp, Vimium mở rộng ra các phần tử cha gần input (tối đa 5
  cấp, bỏ qua vùng cao hơn 250px): cha có id, class, role, name, aria-label, title hay data-testid
  chứa "search"/"tìm kiếm"/"query", hoặc bên trong cha có nút hay icon search. Hàm
  `looksLikeSearchByContext` trong [mode_normal.js](content_scripts/mode_normal.js).
- Một input duy nhất thì focus luôn. Nhiều input thì hiện số cạnh từng input (tối đa 9), gõ số để
  chọn, Enter chọn số 1.
- Nếu có nhiều input search, ưu tiên input nằm trong dialog đang mở, rồi input gần điểm click gần
  nhất trên `facebook.com` và `messenger.com` (trong 60 giây, cách tối đa 300px).
- Sau khi focus bằng command này, nhấn Enter (không Shift) trong input thì tự bỏ focus sau 100ms.
- Enter không còn nhấp vào link hay button đang được focus.
- Trên `gemini.google.com`, `claude.ai`, `chatgpt.com`, `openai.com` và host chứa `deepseek`, Vimium
  **không xử lý Enter**, để extension riêng của bạn (focus ô chat) nhận được phím. Trên các trang
  này Enter cũng không nhấp vào phần tử đang focus. Danh sách host nằm trong hàm
  `isAiChatSite` ở [mode_normal.js](content_scripts/mode_normal.js).
- Cũng trên các trang này, ở normal mode, **phím ký tự chưa được map** (ví dụ `q`, `w`, `z`) bị Vimium
  chặn lại, không để trang chuyển chúng vào ô chat. Các trang này có handler "gõ ở đâu cũng nhảy vào
  ô chat", nên trước đây gõ nhầm phím sẽ làm chữ hiện trong ô nhập và ô nhập bị focus. Không bị chặn:
  Enter, Space, phím có Ctrl/Cmd/Alt, phím chức năng (Esc, Tab, mũi tên...), phím bạn đã khai báo là
  pass key, và mọi phím khi bạn đang ở trong một ô nhập. Trang không nằm trong danh sách host thì
  hành vi không đổi.
- Trên `claude.ai`, khi gửi prompt đầu tiên của hội thoại mới, trang chuyển sang URL của hội thoại
  rồi tự focus vào ô chat mới render, khiến bạn quay lại insert mode ngay khi muốn cuộn hay điều
  hướng. Vì vậy sau khi nhấn Enter (không Shift) trong một ô nhập, ô nhập nào lấy focus trong 5 giây
  tiếp theo sẽ bị bỏ focus, cho tới khi bạn nhấn phím khác hoặc click. `GrabBackFocus` không xử lý
  được trường hợp này vì nó chỉ chạy lại sau khi click link. Xem `BlurRefocusAfterSubmit` trong
  [vimium_frontend.js](content_scripts/vimium_frontend.js).

**Shift+Option+I: `focusInputByNumber`**
- Luôn hiện số cho mọi input đang nhìn thấy, kể cả khi chỉ có một.
- Nhiều hơn 9 input thì gõ được số nhiều chữ số (ví dụ `12`): chọn ngay khi số không thể là phần đầu
  của số lớn hơn, nếu không thì chờ 700ms hoặc nhấn Enter. Backspace xóa chữ số vừa gõ.
- Sau khi chọn, input **không** tự bỏ focus khi bạn nhấn Enter (khác với `focusInputSmart`).
- **Khi có dialog/popup đang mở, chỉ đánh số input trong popup đó**, bỏ qua toàn bộ input ở nền
  (kể cả popup không modal). Hàm `scopeToPopup` trong
  [mode_normal.js](content_scripts/mode_normal.js) nhận diện popup theo thứ tự:
  1. Popup tự khai báo: `role="dialog"`, `role="alertdialog"`, `aria-modal="true"`, `<dialog open>`
     (cả `show()` lẫn `showModal()`), popover đang mở.
  2. Nếu không có: phần tử đang hiện, đặt `position: fixed` hoặc `absolute`, có class chứa `modal`,
     `popup`, `popover`, `dialog`, `lightbox` hoặc `overlay` (ví dụ Bootstrap không có `role`).
  3. Nếu vẫn không nhận ra popup: loại các input bị lớp phủ (backdrop) che mất giữa ô, và input nằm
     trong vùng `aria-hidden="true"` hoặc `inert` (thư viện modal thường đánh dấu phần nền như vậy).
  Có nhiều popup thì chọn popup đang chứa phần tử có focus, rồi popup bạn vừa click vào, rồi popup
  trên cùng (lồng nhau thì lấy popup trong cùng). Nếu việc lọc làm không còn input nào thì quay về
  danh sách đầy đủ. Dialog bị ẩn hoặc không chứa input thì bị bỏ qua. Thanh header hoặc sidebar
  cố định có ô tìm kiếm **không** bị coi là popup. `focusInputSmart` (Enter) dùng chung bước 1 và 2
  khi thu hẹp input theo popup.
- **Input trong Shadow DOM** (trang dựng bằng web component, ví dụ ô tìm kiếm của Reddit):
  `focusInputByNumber`, `focusInputSmart` (Enter) và `gi` đều thấy input nằm trong shadow root loại
  `open`, kể cả shadow root lồng nhau. Popup nằm trong shadow root, hoặc shadow root nằm trong popup,
  cũng được nhận diện. XPath và `querySelectorAll` không tự đi vào shadow root, nên code duyệt DOM
  bằng `DomUtils.getAllElements`, và dùng `DomUtils.composedContains`, `composedClosest`,
  `getDeepActiveElement` ([dom_utils.js](lib/dom_utils.js)) khi cần kiểm tra qua ranh giới shadow.
- **Chưa hỗ trợ:** shadow root loại `closed` và input nằm trong iframe (lệnh chỉ thấy input của frame
  đang có focus), và popup vẽ bằng `div` thuần, không `role`, không class gợi ý, không lớp phủ che
  nền, không `aria-hidden` ở nền. Gặp trang như vậy thì báo để thêm cách nhận diện.
- Dùng được cả khi đang focus một input: nhấn lại phím tắt để hiện số và chuyển sang input khác.
  Chỉ áp dụng cho phím có phím bổ trợ (Alt, Ctrl, Cmd), để phím chữ thường vẫn gõ vào input.
- **Tắt trên `translate.google.com`** (không làm gì).

**Tải ảnh: Cmd+Shift+I**
- Hint chỉ hiện trên thẻ `<img>` đang nhìn thấy, từ 16px trở lên. Không nhận ảnh nền CSS, canvas, svg.
- URL `data:` hoặc `blob:` được tải trong trang, URL khác tải qua `chrome.downloads` ở background.

**Màu số hint của input.** Các số có class riêng `vimiumInputNumber`, tách khỏi hint link, theo
Catppuccin Frappe: nền `#a6d189`, chữ và viền `#292c3c`. Muốn đổi màu, sửa khối
`vimiumInputNumber` trong [vimium.css](content_scripts/vimium.css). Ô "CSS for Vimium UI" trong
Options không ảnh hưởng tới các số này.

**Tìm kiếm chỉ trong vùng nhìn thấy (Cmd+F)**, bật trong Options → "Find only in the visible area of
the page" (mặc định **tắt**). Cài đặt tên `findOnlyInViewport`, xử lý ở
[mode_find.js](content_scripts/mode_find.js).
- Khi bật, find của Vimium (`/`, `n`, `N`) chỉ khớp chữ đang hiện trên màn hình. Số kết quả trong HUD
  chỉ đếm các kết quả đó, và Vimium **không cuộn** trang tới kết quả.
- "Đang nhìn thấy" nghĩa là nằm trong viewport và không bị cắt bởi vùng cuộn con. Ví dụ tin nhắn đã
  cuộn khuất trong một khung chat không được tính, dù khung đó đang ở trong màn hình. Chữ ẩn
  (`display: none`, `visibility: hidden`) cũng không tính. Kết quả nằm **một phần** trong màn hình
  vẫn được tính.
- `n`/`N` tính lại vùng nhìn thấy mỗi lần bấm nên theo kịp khi bạn cuộn: nhảy tới kết quả kế tiếp
  (hoặc trước đó) sau vị trí đang chọn rồi quay vòng. Không có kết quả nào thấy được thì báo "No
  visible matches". Chữ chỉ có ở dưới màn hình sẽ không được tìm thấy.
- **Cmd+F** (chỉ macOS, chỉ khi bật tùy chọn này) mở thanh find của Vimium thay cho thanh find của
  Chrome. Bấm Cmd+F lần nữa khi thanh find đang mở thì chọn sẵn chữ đang tìm để gõ đè. Khi đang
  focus một ô nhập, Cmd+F vẫn dành cho trình duyệt. Nếu bạn tự gán `<m-f>` trong Custom key mappings
  thì phép gán của bạn được ưu tiên. Windows/Linux dùng `/`, vì `Ctrl+F` đã là phím cuộn trang.
- Tắt tùy chọn thì mọi thứ về như cũ: find tìm toàn trang, cuộn tới kết quả, và Cmd+F mở thanh find
  của Chrome.
- Chưa hỗ trợ: chữ trong Shadow DOM và iframe (find của Vimium vốn không tìm trong đó).

**Google Translate (`translate.google.com`)**, file [google_translate.js](content_scripts/google_translate.js):
- Ô nhập nguồn không thể focus bằng click, Tab, hay do chính trang gọi. Cách duy nhất là nhấn
  **Enter** ở normal mode.
- Khi gõ, ô được tô sáng viền xanh. Trong lúc gõ, Vimium giữ lại các sự kiện `input` nên Google chưa
  dịch. Nhấn Enter lần nữa (hoặc Esc) thì bỏ focus và Google bắt đầu dịch. Shift+Enter xuống dòng.
- Ô tự bỏ focus khi chuyển trang (đổi ngôn ngữ, đổi đường dẫn). Việc này dò URL mỗi 300ms.
- Cách "giữ lại input event" chưa kiểm chứng trên trang thật. Nếu Google không dịch sau Enter thì
  cần chỉnh lại. Selector ô nhập có thể cần sửa nếu Google đổi giao diện.

### Sửa lỗi và cải thiện

- **Visual mode:** Cmd+C (Ctrl+C trên Windows/Linux) giờ copy chữ đang chọn rồi thoát visual mode như
  `y`. Trình duyệt tự thực hiện việc copy, thay vì ghi clipboard bất đồng bộ qua iframe HUD, vốn
  có thể thất bại và để lại chữ cũ.
- **Clipboard (HUD):** nếu `navigator.clipboard.writeText` bị từ chối thì thử lại bằng
  `execCommand("copy")`, luôn trả lại focus, và báo lỗi nếu vẫn thất bại. Paste luôn gửi phản hồi
  để iframe HUD không bị kẹt. Khi đọc clipboard lỗi, lệnh mở URL từ clipboard không làm gì.
- **Tìm kiếm (`/`):** thay mọi khoảng trắng không ngắt (`\u00A0`) trong truy vấn, trước đây chỉ thay
  cái đầu tiên.
- **Cuộn trang:** trên trang ứng dụng một trang (chat, v.v.) vùng cuộn thường là một div bên trong.
  Nếu vùng cuộn đã nhớ bị xóa khỏi DOM hoặc không cuộn được, Vimium quét lại để chọn vùng cuộn
  khác (cả trong shadow DOM mở). Xem [scroller.js](content_scripts/scroller.js).
- **Extension bị reload:** `onFocus` và `checkEnabledAfterURLChange` tự gỡ khi extension đã bị
  reload, thay vì ném lỗi `Extension context invalidated`.
- **Link hint nhanh hơn:** dùng `elementFromPoint` thay `elementsFromPoint` khi kiểm tra phần tử bị
  che (tránh dựng cả chồng phần tử, gọi tới 5 lần cho mỗi hint), và gắn các marker vào DOM bằng một
  `DocumentFragment`. Chưa đo tốc độ thực tế. Tắt "Use the link's name and characters for link-hint
  filtering" trong Options cũng làm bước `f` nhẹ hơn.

### Hạn chế đã biết

- Phần lớn các tính năng trên **chưa được thử trên trình duyệt thật**, mới có test unit và DOM
  (không kiểm tra các tính năng này).
- Việc nhận biết khung bài đăng và khung chat của Facebook dựa trên thuộc tính chung (`role=dialog`,
  vị trí click), có thể lệch nếu Facebook đổi cấu trúc.
- Chỉ sửa `manifest.json` cho Chrome. Nếu build cho Firefox thì cần thêm quyền `downloads` tương tự.

## More documentation

* [FAQ](https://github.com/philc/vimium/wiki/FAQ)
* [Command listing](https://vimium.github.io/commands/)
* [Vimium's GitHub wiki](https://github.com/philc/vimium/wiki): documentation for the more advanced
  features.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for details.

## Release Notes

See [CHANGELOG](CHANGELOG.md) for the major changes in each release.

## License

Copyright (c) Phil Crosby, Ilya Sukhar. See [MIT-LICENSE.txt](MIT-LICENSE.txt) for details.
