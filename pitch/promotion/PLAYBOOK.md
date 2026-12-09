# Promo publishing playbook

Written 2026-12-01 after a run that wasted hours on avoidable errors. Every rule
below came from a failure, not from theory. Read this before posting anywhere.

## The seven rules that would have saved the day

1. **Look at the screen before you click.** Screen recording is authorized on this
   machine (`screencapture -x file.png` works). Guessing a coordinate from
   `getBoundingClientRect()` is not enough: 小红书's submit button sat at x≈759 in the
   bar, and an hour went into clicking x≈994 because the bar's rect was 680px wide and
   I assumed the button was flush right. Capture, look, then click.
2. **Check the destination's post list before publishing, and again after.** The owner
   asked for this explicitly. 小红书 take-down / duplicate posts are hard to undo. If the
   list already shows today's item, stop — do not publish a second time.
3. **Never claim a post you did not verify.** Read the platform's own list/detail page
   and quote the title, timestamp and status. "快门点了" is not evidence.
4. **Do not steal focus while the owner is working.** Run everything you can inside
   background tabs with `execute javascript`. Only when a trusted click is unavoidable
   (see 小红书 below) activate Chrome, do the single click, and say so in the report.
   No System Events keystrokes, no native file dialogs.
5. **Upload local files by injection, not by dialog.** Page JS cannot set a file input
   from a path, but it can build a File and assign it:
   `atob(base64) → Uint8Array → new File([...]) → DataTransfer → input.files → dispatch
   change`. Verified working on 小红书 (图片 and 视频), 抖音 (图文), 视频号 (never got far
   enough). No file picker, no focus theft.
6. **No tab, no post.** A channel whose site has no open tab cannot be published, and
   opening one raises Chrome in front of the owner. On 2026-12-04 Chrome had eleven tabs
   and none on any platform. Record the channel as not posted, reason "no tab open",
   and tell the owner which pages to leave open.
- **Read the tab list before anything else.** It happened again on 2026-12-05: ten tabs, none
  on a platform, the screen locked since the night before. On such a morning the only channel
  the run can post to is GitHub Discussions, which goes through `gh` (with
  `HTTPS_PROXY=http://127.0.0.1:7897`, `createDiscussion` in the Announcements category) and
  needs no browser. Build the copy and the assets anyway and mark the other channels "no tab
  open"; they can go out later from the same file.
7. **Read the lock state before a real click.** `ioreg -n Root -d1 -a | grep -c
   CGSSessionScreenIsLocked` prints 1 and `lsappinfo front` names `loginwindow` while the
   owner's screen is locked. Locked, nothing can be clicked and no QR code can be scanned. On
   2026-12-04 the 小红书 form was filled and checked at 11:36 and the screen was locked at
   11:37. The form stayed ready in its tab and the channel was recorded as not posted; the
   owner pressed 发布 at 14:01 and it went out (also `ioreg -c IOHIDSystem`, field
   `HIDIdleTime`, tells whether the owner is at the keyboard). `HIDIdleTime` was under 300 ms all
   evening on 2026-12-08 while the owner typed in other apps, so it only tells that somebody is at
   the keyboard, not that it is free.
8. **Talk to the owner's Chrome by process id, never by name (2026-12-08).** `tell application
   "Google Chrome"` reaches any running Chrome with that bundle id. On 2026-12-08 a headless Chrome
   left by another session since 02:59 took every command sent by name: the tab list showed its one
   window with the bobo waitlist page, and `execute javascript` answered 「通过 AppleScript 执行
   JavaScript 的功能已关闭」 while the owner's Chrome had that switch on. Two reports that day
   said "Chrome has one tab" and the owner was asked to turn the switch on; both were wrong, and
   the owner was brought four takeovers of about one second before the cause was found. Read with
   `pitch/promotion/tools/cjs.swift` (below) before saying anything about tabs or switches.

## Channel-by-channel notes

### Reaching one Chrome by process id (2026-12-08)
- Build once: `swiftc -O pitch/promotion/tools/cjs.swift -o /tmp/cjs`. The owner's Chrome is the
  `Google Chrome` line of `ps -axo pid,command` without `--headless`. `cjs wlist <pid>` lists
  windows (index, id, active tab index, name) and `cjs tlist <pid> <window-index>` lists tabs
  (index, id, title, address). Window and tab indexes follow z-order, so look them up by id before
  each call: `CPID=<pid> CWID=<window id> CTID=<tab id> pitch/promotion/tools/wtab <js-file>…`
  runs scripts in that tab and prints each value or error. The wrapper refuses to run without the
  three ids, so it cannot land in yesterday's tab by accident.
- What works by process id: reading any property and `execute javascript`, in hidden tabs too.
- What is refused by process id: `make new tab` (-1701), the open-URL event (-1708) and
  `set active tab index` (-1708). No page can be opened and no tab brought forward this way.
- With no platform tab open and the owner unwilling to open any, the run of 2026-12-08 borrowed
  one background tab of theirs (a page of their own site) and moved it from platform to platform
  with `location.assign`, after telling them. Say which tab, and put it back at the end.
- Find all of this out by process id, with the screen left alone. Do not test on the owner's
  screen: the owner's words that evening were 「怎么 突然 又折腾我呀」 and 「你别玩我」.
- The owner opened no page that evening. The pages of the runs of 2026-11-26 and 2026-12-04 were
  opened by the agent, after 「视频号 你弄吧」 and three times 「抓我」. When the owner said
  「之前就是你打开的」 they were right about those, and the answer 「六家的页面本来就开着」 was
  wrong.

### X / Twitter — works, fully scriptable
- Compose at `https://x.com/compose/post`; the editor is a contenteditable and React
  only updates on `document.execCommand('insertText', false, text)`. Setting
  `innerText` fills the box but the Post button stays disabled.
- Post 1, then open `/<handle>/status/<id>`, click `[data-testid="reply"]`, insert,
  click `[data-testid="tweetButton"]`. Verify on `/<handle>/with_replies` — the thread
  page itself only lists the first two.
- **Paragraph breaks do not survive insertion.** `insertText` with `\n\n` gets its
  break swallowed and the text can land twice; `insertParagraph` inserts the second
  block twice, and if the caret is still at the start (after `selectAllChildren` +
  `deleteFromDocument`) the blocks come out reversed. Put the caret at the end with a
  collapsed Range first, and post a single block — split length across posts of a
  thread rather than paragraph breaks inside one.
- X redirects `/home` to `/i/premium_sign_up` on some accounts; that is X, not us.
- **`insertText` can put the text in twice**, in a visible tab and in a hidden one (two fills
  of three on 2026-12-04). The first read-back shows one copy; three seconds later there are
  two. One synthetic paste puts it in once and it stays: a `ClipboardEvent('paste')` with
  `text/plain` in its `clipboardData`, fired on the Draft.js editable. Read the box back
  after three seconds before pressing Post.
- **The reply modal does not open in a hidden tab.** The click on `[data-testid="reply"]`
  leaves the dialog at height 0. `https://x.com/compose/post?in_reply_to=<id>` puts the home
  timeline's top box into reply mode instead: the page shows "Replying to @handle", the editor
  is `[data-testid="tweetTextarea_0"]` and the button is `[data-testid="tweetButtonInline"]`
  with the text Reply. Its `text=` parameter prefilled nothing. Posting worked from the hidden
  tab both times.
- Proof of the thread without the page: `curl -x http://127.0.0.1:7897
  'https://cdn.syndication.twimg.com/tweet-result?id=<id>&token=a&lang=en'` returns
  `in_reply_to_status_id_str`. Direct, without the proxy, the host does not answer.
- **From a hidden tab, by process id (2026-12-08, 18:36 to 18:55, three posts).** The composer of
  `/compose/post` mounts in a hidden tab and Post enables within seconds. On
  `/compose/post?in_reply_to=<id>` the page holds two composers: the home timeline's inline one
  (`tweetButtonInline`, empty and disabled) and the reply dialog (`[role="dialog"]` holding
  `tweetTextarea_0` and `tweetButton`, "Reply回复"). Find the editor that holds the text, then the
  button inside that editor's dialog; the inline button stays disabled and a guard that reads it
  stops a good post. The dialog's button took up to ten seconds to enable. A picture goes in
  through the dialog's `input[data-testid="fileInput"]` (base64 → File → DataTransfer → `files` →
  `change`); its `src` still reads `blob:` when Post is pressed, and the picture arrives. The
  toast's link is the new post. Press only when the text is equal, the button is enabled, the page
  says "Replying to @handle" and the address carries the parent's id.
- `api.fxtwitter.com/<handle>/status/<id>` gives `text`, `replying_to_status` and `media.all`
  through the proxy; it is the read-back for a whole thread.

### LinkedIn — works from a background tab (first scripted post 2026-12-04, 11:28)
- The owner added it on 2026-12-04 ("你后面把 linkin也加入发布的平台之一"). It needs a
  tab on linkedin.com with a live session. Logged out, the site lands on `/login` or
  `/authwall`: that is the owner's scan, not a retry.
- `https://www.linkedin.com/sharing/share-offsite/?url=<link>` now redirects to
  `https://www.linkedin.com/sharing/compose`, a full page, and drops the link. Put the link
  into the text instead. The owner's UI is in Chinese.
- The editor is `div.tiptap.ProseMirror[role="textbox"][contenteditable="true"]`, placeholder
  分享您的看法… . One synthetic paste (`ClipboardEvent` with `text/plain`, as on X) of the
  single block lands it exactly, with no doubling. A URL inside the text becomes a preview
  card: 正在加载预览… for about ten seconds, then the page title and its host.
- The panel's header shows 公开发布 (visibility), 评论: 任何人 and 添加协作者. The submit
  button is the one `button` whose text is `动态` (Post in the English UI), at the bottom
  right of the panel. It reads `disabled=false` while the box is empty, so guard the click
  with the read-back.
- `button.click()` publishes from the hidden tab. The page then lands on
  `/feed/?shareActive=true&url=…&shareUrl=…` with the new post first in the feed, marked 现在.
- Verify on the owner's activity page: `/in/me/recent-activity/all/` redirects to
  `/in/<handle>/recent-activity/all/`. Before the first post it read 目前没有可查看的内容;
  after it the post is the first item with a relative time. The DOM carries no activity id
  and no permalink, and the comment button does not reveal one.
- No focus was taken.

### 小红书 — works, but the submit button is a closed shadow DOM
- Page: `creator.xiaohongshu.com/publish/publish?target=image` (图文) or `target=video`.
- Upload by DataTransfer injection (above). Editor then shows `1/18`.
- Title: `input[placeholder*="标题"]` via the native value setter + `input` event.
  Body: the `[contenteditable=true]` div via `execCommand('insertText')`. Clean the copy
  first: the markdown extraction leaves `---` and runs of 4 newlines.
- **The publish control is `<xhs-publish-btn>`, a custom element with a CLOSED shadow
  root.** Attribute shows `submit-disabled="false"` but is not a reliable readiness
  signal. JS `.click()` on the host does nothing; a synthetic mouse sequence on the host
  does nothing; dispatching custom events does nothing; `shadowRoot` is `null`; there are
  no Vue/React internals on the element. Forcing `attachShadow` open after mount has no
  effect on an already-mounted component, and a page reload wipes the patch.
- **It only publishes on a real, OS-level click at the button's pixel.** What works:
  activate Chrome, `screencapture -x`, locate the red 发布 button at the bottom of the
  content column (≈ x 759, y 935 on a 1512×861 viewport), `cliclick "c:759,935"`.
  Success = URL becomes `/publish/success` and the note appears in
  `new/note-manager` as 审核中.
- Without that click the button click *appears* to work (page resets, 草稿箱 count
  increments) but only drafts accumulate. Drafts are the signature of this failure.
- **The fill works from a hidden tab** (2026-12-04, about two minutes). The image goes in
  through `input.upload-input`. The body lands as one synthetic paste with a blank line
  between paragraphs (15 `<p>`, read back equal to the copy). Each topic is typed as `#word`
  and picked from `#creator-editor-topic-container .item` four seconds later; 唯心, 哲学,
  AI助手, 个人助理 and 人工智能 all exist as topics.
- **The AI declaration is the select under 内容设置** named 添加内容类型声明
  (`aria-label="内容类型声明"`). Synthetic clicks on it open nothing. Its options sit hidden
  in the DOM (虚构演绎，仅供娱乐, 笔记含AI合成内容, 来源转载); firing the pointer sequence on
  the `.d-option` whose `.d-option-name` is 笔记含AI合成内容 selects it, and the select then
  reads 笔记含AI合成内容.
- 声明原创 is a switch in the same section (`.custom-switch-card` with a hidden checkbox).
  Leave it off when the copy is agent-written. 公开可见 is a select, not a switch; 定时发布
  and 允许正文复制 are switches.
- Only the publish needs the real click. Check the screen is unlocked first (rule 7).
- **The filled form waits.** On 2026-12-04 it stood complete in its tab from 11:36 to 14:01,
  and the owner's own click on 发布 published it. A background press does not exist: Chrome's
  accessibility tree carries the web content of the front window only (tried 2026-12-04 with
  `AXUIElementPerformAction`), so a button in a hidden window cannot be pressed that way.
- After publishing the tab lands on `publish?source=&published=true`. Proof is
  `new/note-manager`: the note is the first card, under 已发布, with 审核中 empty.

### 抖音 — works, scriptable end to end
- Page: `creator.douyin.com/creator-micro/content/upload?default-tab=3` (发布图文).
- Upload by injection; the page then reports 「已添加1张图片」.
- Title input `[placeholder*="标题"]` is capped at **20 characters** — truncation mid-
  phrase looks broken, so write a short title instead (「十个读 paper 的九个念错」).
- Body: the contenteditable with `data-placeholder` containing 描述.
- A plain `.click()` on the `button` whose text is 发布 works; it navigates to
  `content/manage`. Verify: the 作品 count increments and the item shows at the top.
- 图文, 2026-12-04, from a hidden tab with the screen locked: the image goes in through
  `input[type=file][accept*="image/"]`; the page moves to `content/post/image?…` and reports
  已添加1张图片. The title placeholder is 添加作品标题. The Slate editor takes one paste with
  a newline between lines, and blank lines stay as empty lines. The topic list and its rows
  (`.mention-suggest-F02Ddw .tag-dVUDkJ`), the 自主声明 dialog and a JS click on 发布 all
  worked as on the video form.
- **Image post from a hidden tab, 2026-12-08, stopped half way.** The image form is
  `content/post/image?…`; its input is `input[type=file][accept*="image/png"]`, the title counts
  `0/20`, the declaration box reads 请选择自主声明 until it is set. A paste with `\n\n` between
  paragraphs gives one `.ace-line` per paragraph and keeps the empty lines. `#程序员` typed after
  `insertParagraph` opened the list and became a chip. `#英语发音` typed next stayed plain text
  and opened no list. The caret helper had put the caret at the end of that `.ace-line`, after the
  chip and its trailing spaces; whether that is why the list stayed shut was not found out before
  the owner stopped the run. The form was left half filled with 发布 enabled, which is not to
  happen again: finish a form or clear it before a turn ends, and when the owner stops a run, say
  in the report that a filled form is still open.
- The comment manager (`creator-micro/interactive/comment`) opened on the newest work by
  itself. Its `comment/list/select` request carries `aweme_id`, which gives
  `https://www.douyin.com/video/<aweme_id>`. The comment box is
  `div[contenteditable].input-d24X73` and 发送 sits to its right; a JS click sends it.

### 视频号 — works once you find the wujie shadow root
- `/platform/post/create` looks like a bare shell (`视频号 · 助手 | 30`, no text, no
  inputs) because the whole app is mounted inside `document.querySelector('wujie-app').shadowRoot`.
  Query the shadow root, not the document: that is where `input[type=file]`, the
  `.input-editor` description box and the buttons live.
- Upload by DataTransfer injection into that input; a 9:16 mp4 was accepted and the
  editor appeared with a cover preview.
- 短标题 rejects "特殊字符" — a Chinese comma fails with 「标题包含特殊字符…逗号可用空格代替」.
  Use a space. The 发表 button then posts and redirects to `/platform/post/list`.
- 视频标注 → 「含AI生成内容」 is a select; click the option through
  `.ant-select-item-option-content` (a coordinate click lands on the cover picker instead).
- `/post/create` → `login.html` just means the session expired; the QR is normal.
- On the list page the shadow root's `html` element returns an empty `innerText`; read
  `root.querySelector('body').innerText`. On 2026-12-04 位置 came filled with 华盛顿 and the
  two location actions from 12-01 cleared it. `wx-step` with `__APPEND__ true` for the first
  paragraph leaves no empty first line. 发表 by JS click worked from the hidden tab, and the
  toast said 已发表.

### 快手 — the upload starts only while the tab is visible; publish by real click
- Logged in when `cp.kuaishou.com/article/publish/video` renders the editor instead of
  redirecting to `passport.kuaishou.com`.
- **Why an injected file "gets cleared".** The page's `verifyFile` measures the video with
  `getFileDuration`, which is `new Audio(URL.createObjectURL(file))` waiting for
  `loadedmetadata`. A media element in a hidden tab fires nothing: on 2026-12-04 neither
  `loadedmetadata` nor `error` came in 15 s, also after the blob URL was revoked. The change
  handler has already reset the input by then, the page looks idle, and
  `performance.getEntriesByType('resource')` shows no request. Whether the 12-02 tab that
  took the file was visible was not recorded, so treat visibility as the rule: inject while
  the tab is visible. Raise the window, switch to the tab, dispatch `change`, switch back
  (about three seconds of the owner's screen), or the owner drops the file in.
- The page takes about 20 seconds to render in a hidden tab. Its input is the single
  `input[type=file][accept*="video"]`: assign `input.files = dt.files` and dispatch
  `change`. The drop zone runs the same check through `DragEvent('drop', {dataTransfer})`.
  The file is not the problem: `renbench-9x16.mp4` is H.264 High, yuv420p, 1080×1920, 6 s,
  161 KB, the same shape as the 12-01 video 快手 took.
- **Keep the tab visible until the upload is done.** What worked on 2026-12-04 at 15:36:
  the tab shown, `change` dispatched, then left in front while the status went 上传中 from
  0% to 99% and a `video` and a cover image appeared, about 11 seconds; only then was the
  tab switched back. The first try switched back after 0.8 s and the upload failed (three
  requests ended with status 0 after 33 to 42 s). 重新上传 opens the file picker (a JS
  click sends nothing) and 刷新 did nothing by a JS click or by a real one; to retry,
  dispatch `change` again.
- **Set 作者声明 before anything else.** With the owner at the machine the form can be
  published the moment it looks ready: on 2026-12-04 发布 was pressed at 15:37 while the
  hashtags were still being typed, and the post went out without 内容为AI生成. `编辑作品`
  (`article/edit/video?workId=…`) changes the description afterwards (a JS click on its
  发布 saves) and has no 作者声明 field. Hashtags stay plain text there; the editor turned
  `#AI` into no chip.
- Description: the contenteditable near 作品描述. **At most 4 hashtags** — a fifth is
  rejected with 「最多只能添加4个话题」 and the page jumps back to the top, which looks
  exactly like a silent failure.
- 作者声明 → 「内容为AI生成」 is an ant select; click the option through
  `.ant-select-item-option-content` (a coordinate click lands on the cover picker
  instead). It cannot be edited after publishing.
- A JS `.click()` on 发布 does nothing, and after the real click the page can take 8–10
  seconds to move; the first two seconds look like a dead button. Scroll it into view
  (`scrollIntoView({block:'center'})`), screenshot, and click with `cliclick`.
- A captcha may appear before publishing; it needs a human. Ask, then continue.
- Verify on `cp.kuaishou.com/article/manage/video` — 作品 count, 审核中.

### 2026-12-07 — three additions that saved the day
- **cliclick takes screen points, not pixels.** On this 3024×1964 display the Retina factor is 2: divide screenshot pixel coordinates before clicking. A click in pixel space lands somewhere else and looks like a dead button. 小红书 published on the first click once this was fixed.
- **快手 image posts upload by a DragEvent drop, not by setting `input.files`.** The change handler ran and cleared the input, the page never advanced; dispatching `dragenter`, `dragover`, `drop` with the same `DataTransfer` on the drop zone worked. A JS `.click()` on 发布 then published the 图文 (unlike the video form). The 图文 form has no 作者声明 AI option, so put 「内容由AI生成」 in the description.
- **视频号 video mark** lives in the wujie shadow root as `.option-main` inside `.mark-tag-select`; the ant-select option classes never appear. 位置 clears through the `.location-item` reading 不显示位置, not through a 删除 chip.

### Bluesky — check the session before planning anything
- 快手: `cp.kuaishou.com/*` redirects to `passport.kuaishou.com/.../login` when logged
  out. Test the redirect, not the tab title.
- Bluesky: logged in only when `[data-testid="composeFAB"]` exists; the Discover feed
  renders for logged-out visitors too, so a feed is not a session.

### Reddit — do not post
- `old.reddit.com/r/<sub>/submit` accepted a filled form but silently refused every
  submit (no error, empty recaptcha, page simply reloaded); `requestSubmit`, the real
  submit button and a fixed duplicate `kind` field all failed.
- r/programming bans LLM-written content and "I made this" posts outright.
- r/LocalLLaMA enforces a 1/10 self-promotion rule and requires disclosure.
- Treat Reddit as manual unless the submission is verifiably received.

### Comments — answering them from hidden tabs (first done 2026-12-04)
- **抖音.** `creator-micro/interactive/comment` opens on the newest work. 选择作品 opens a
  side sheet with every work and its comment count; click the card (`.card-OiVt4v` whose text
  holds 发布于…). A comment row is `.container-sXKyMs`; 回复 is the `.item-M3fSkJ` that ends in
  回复. The click opens `div[contenteditable].input-d24X73` inside that row, with 取消 and
  发送 (`aria-disabled="true"` while empty). One synthetic paste lands the text; a JS click on
  发送 answers 回复成功. Proof: the reply is listed under the comment as 安子岩 作者 刚刚.
  `content/manage` gives 播放 / 点赞 / 评论 / 分享 / 收藏 per work.
- **快手.** `cp.kuaishou.com/article/comment` opens on the newest video. 选择视频
  (`.comment__header__video-btn`) opens a drawer whose `.video-item` rows are the videos;
  click one to switch. 回复 on a `.comment-item` shows `.comment-input__wrapper`, whose
  `.comment-input` keeps a `disabled` attribute and is editable anyway. One synthetic paste,
  then a JS click on `.sure-btn` (it has `sure-btn--is-active` when ready). Proof: a row
  reading 五花肉讲ai回复<name>: 刚刚 with the text.
- **视频号.** The route is `/platform/comment` (`/platform/comment/list` redirects home);
  it takes about 15 s and lists each video with its comment count. 评论管理 on a post card
  does nothing by script.
- **小红书.** `/new/comment-manager?noteId=<id>` loads the note header, and the comment list
  answers 您当前登录的账号没有权限访问 (two retries and a reload, 2026-12-04). The note ids
  sit in each card's `data-impression` attribute on `new/note-manager` as escaped JSON.
  `/new/comment` does not exist. The note cards' five counters carry no text headers.
- **X and LinkedIn.** `/notifications` lists replies and mentions; on 2026-12-04 the posts had
  none.
- **Reply text.** Facts only from the post, the dictionary rows and the day's copy file. No
  link, address, hashtag, @, emoji or ask; at most 40 Chinese characters; two replies under
  one post must differ. One useful draft rule from the check: "最容易读错的是 Neon" is a
  ranking the sources do not state; name the reading instead. The drafts and the checks of
  2026-12-04 are in `2026-12-04-renbench.md`.
- Read every platform's own list again after posting and quote the row.

### Reading a page through `execute javascript`
- A result above about 10 KB fails with -39 (文件结尾错误). Return at most 5,000 characters a
  call, in slices.
- `missing value` means the script threw. On 2026-12-04 it was a placeholder left in a
  generated script by a `sed` without `g`.
- `id of tabs` comes back as text. Compare with `as integer`, or the lookup never matches.

## Copy rules
- **No site address on what 抖音, 快手 and 视频号 show.** The owner's rule of 2026-11-26
  (「套路一般都是 评论区 放 这种链接」): the card and the video for these three carry the GitHub
  name in their footer and no address (`card-noaddr.html` beside `card.html`, 2026-12-08), and the
  address goes in the first comment. 小红书 is the exception: its comments are a violation zone,
  so its card carries the address and its body says 「地址在图上」. A body that says 「地址在图上」
  is wrong on 抖音: write 「地址在评论区」 there.
- Hook first: what the thing is and its story, or the maker's own line. Name the wrong reading
  early, give one memorable reason and one link.
- No asks for stars, upvotes, shares or follows. Ever. It is bannable on Reddit and
  against HN's guidelines.
- Chinese channels get Chinese copy (hook in the first line), not a translation of the
  English thread.
- Publish verbatim from the day's file; do not improvise in the composer.
- **The nine-point gate** (owner, 2026-12-08: 「至少需要 9分再发吧」, after calling the earlier
  posts 「垃圾 没意义」). Nothing goes out on any channel, not even the GitHub Discussion, until
  blind readers give both the X thread and the 小红书 note a mean of 9 or more out of 10.
  Readers get the copy alone and a fixed scale: 1 to 3 you scroll away, 4 to 5 you read it and
  feel nothing, 6 to 7 you remember one thing, 8 you open the link or save it, 9 you forward it
  or quote a line and can say why, 10 you go and do the thing. Three readers per version, three
  fresh readers on the winner, at most three rounds. Never tell the readers which score is
  wanted and never widen the scale to pass. Below 9, publish nothing and say so in the ledger.
  On 2026-12-08 the pstack copy scored 6 and 5 after two rounds and went out as Discussion #57
  anyway; that is what the gate is for.
- Run the review as one Workflow with at most four agents in flight (a semaphore in the
  script) and a retry after a pause for each failed agent. Ten agents at once were stopped by
  the provider on 2026-12-08, and the owner's instruction was 「你自己控制速率重试呀」.
- What readers rejected on 2026-12-07 and 2026-12-08: opening with 「X is two words」 (it
  answers a question nobody asked); a name with no word on what the thing is (two readers took
  pstack for the Linux command that prints stack traces); a view count or a star count in the
  text (read as padding); 「this week's release」 before the names (reads as a product update);
  IPA in a Chinese body; a punchline the reader cannot add up; 「each with a source link」 (658
  rows have none); a title whose spaces push it over the limit.

## Report format
One line per channel: posted + URL + platform status, or not posted + the exact reason.
Nothing in between.
