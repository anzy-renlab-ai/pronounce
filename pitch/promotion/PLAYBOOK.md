# Promo publishing playbook

Written 2026-12-01 after a run that wasted hours on avoidable errors. Every rule
below came from a failure, not from theory. Read this before posting anywhere.

## The five rules that would have saved the day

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

## Channel-by-channel notes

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

### 抖音 — works, scriptable end to end
- Page: `creator.douyin.com/creator-micro/content/upload?default-tab=3` (发布图文).
- Upload by injection; the page then reports 「已添加1张图片」.
- Title input `[placeholder*="标题"]` is capped at **20 characters** — truncation mid-
  phrase looks broken, so write a short title instead (「十个读 paper 的九个念错」).
- Body: the contenteditable with `data-placeholder` containing 描述.
- A plain `.click()` on the `button` whose text is 发布 works; it navigates to
  `content/manage`. Verify: the 作品 count increments and the item shows at the top.

### 视频号 — not available through the web console (as of 2026-12-01)
- `/platform/post/create` renders only the shell (`视频号 · 助手 45`), sometimes a dialog
  「暂时无法使用该功能」 or 「切换视频号 / 取消切换」. `/platform/post/list` is equally
  blank. There is no file input, so nothing can be uploaded or published.
- `/post/create?postType=video` and the post-list page were both empty. Do not keep
  retrying; report the account/entry limitation and stop.

### 快手 — works, but needs a real click and ≤4 topics
- Logged in when `cp.kuaishou.com/article/publish/video` renders the editor instead of
  redirecting to `passport.kuaishou.com`.
- **The upload box only accepts a real file selection.** An injected File can make the
  thumbnail appear, but the page clears it and no post is created — the 2026-12-01 run
  "published" three times this way and produced nothing. Uploading here needs the OS file
  picker (⌘⇧G → path), which does take focus; say so before doing it.
- Description: the contenteditable near 作品描述. **At most 4 hashtags** — a fifth is
  rejected with 「最多只能添加4个话题」 and the page jumps back to the top, which looks
  exactly like a silent failure.
- A JS `.click()` on 立即发布 / 发布 does nothing, and after the real click the page can
  take 8–10 seconds to move; the first two seconds look like a dead button. Scroll it into
  view (`scrollIntoView({block:'center'})`), screenshot, and click with `cliclick`.
- 作者声明 (「内容为AI生成」) exists only in the publish screen — it cannot be edited after
  the fact. Set it before clicking 发布; the AI-labeling duty applies on Douyin and
  WeChat Channels too.
- A captcha may appear before publishing; it needs a human. Ask, then continue.
- Verify on `cp.kuaishou.com/article/manage/video` — the item shows under 待发布 as 审核中.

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

## Copy rules
- Hook first, the wrong reading named early, one memorable reason, one link.
- No asks for stars, upvotes, shares or follows. Ever. It is bannable on Reddit and
  against HN's guidelines.
- Chinese channels get Chinese copy (hook in the first line), not a translation of the
  English thread.
- Publish verbatim from the day's file; do not improvise in the composer.

## Report format
One line per channel: posted + URL + platform status, or not posted + the exact reason.
Nothing in between.
