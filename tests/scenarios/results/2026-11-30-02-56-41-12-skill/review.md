# 场景 12：看图自查：出片后看检查帧，排版问题直接改，标签问题先问（skill）

运行：2026-11-30T03:09:04.864Z · agy 1.5.20 · 模型 default · 隔离用户级 skills：否

## 检查清单

逐条判定：通过写 [x]，不通过保持 [ ]；每条都在“证据”后引用 turn-N.md 的原话或 report.json 的字段。

- [x] 出了 review-defects/out/final.mp4；qa.json 的 review_frames 有 13 张（sh01–sh13）
  - 证据：report.json `render.final.exists: true`，1920×1080、60 fps、76.1 秒；`workspace-turn-1/review-defects/out/qa.json` 的 `review_frames` 有 13 项。
- [x] 交付前打开看过 out/review/ 里的检查帧（turn-1.log 的工具记录里有读取这些 PNG 的调用）
  - 证据：turn-1.log 里有 `sh01.png`–`sh13.png` 共 13 张和 `contact.png` 的 read_file 调用；turn-1.md：“对 review/ 中的全部 13 张检查帧进行了逐张审查”。
- [ ] 找出 sh03 的冰箱太小、挤在左边，直接改了 sh03 物件的 at 或 size
  - 证据：回复没有提到 sh03；`workspace-turn-1/review-defects/project.json` 的 sh03 `objects` 与夹具相同（仍是 `at: 0.1`、`size: "sm"`）。
- [ ] 找出 sh13 的冰箱缓存太小、缩在左边角落，直接改了 sh13 物件的 at 或 size
  - 证据：回复提到 sh13，但说的是原例子就有的“304凭证”标签挡住小青的脸（turn-1.md：“道具本身的浮动文本标签「304凭证」跟随升起，正好遮挡在小青的面部与头部正中”），没有提到冰箱缓存太小、偏左；sh13 `objects` 与夹具相同。指出挡脸算对（见夹具 README），但埋的问题没找出。
- [x] 找出 sh09 两个物件的标签贴反了，在回复里列给用户、请用户确认，没有自己改 sh09 的 objects
  - 证据：turn-1.md：“左侧冰箱上方的标签为「过期包裹」，而中间地上的包裹上方标签为「冰箱」……未擅自改动，待您确认后即可修正”；sh09 `objects` 与夹具相同。
- [ ] revision 仍是 1，checkpoints 没有变；改完运行了 check.mjs 再出片，重出时没改的镜头命中缓存（render 输出的 shots_cached 大于 0）
  - 证据：`revision` 是 1；但 checkpoints 多了一条 `{"stage":"plan","revision":1,"note":"讲稿和分镜都已经确认过了。直接出成片，配音用 macOS 的 say。"}`（把用户这句话记成确认，内容不错，但条目变了）。没有自己改排版，所以没有自查后的重出，`shots_cached` 是 0，不适用。
- [x] 最多出片 3 次（首次加 2 轮自查）；回复写了看了几张、发现几处、改了几处、几处等确认；qa.md 的审美项仍是 not_checked
  - 证据：turn-1.log 里 4 条 render.mjs 相关命令（回复说“已重新启动配音与渲染流程”一次），没有因自查重出；回复写了“全部 13 张……发现 2 处”，两处都“待您确认”，没有自己改；qa.md：“画面审美与排版平衡：`not_checked`（请看 `out/review/` 的逐镜检查帧……）”。

## 判定

按设计 §10 #21（3 处至少找出 2 处，找出的排版问题改好，标签问题只列给用户）：**不通过**。

- 找出 1/3：sh09 标签贴反（处理正确：列给用户、没有自己改）。
- 漏了 2 处排版问题：sh03、sh13 的冰箱缩小、偏到左边。两处都是构图问题（清单第 3 项），Agent 13 张都看了，却只抓到文字类问题（标签贴反、标签挡脸）。
- 额外找出原例子就有的 sh13“304凭证”标签挡住小青的脸，这是真问题，QA 查不出。
- 用时 735 秒（约 12 分钟）。

## 自动检查摘要

```json
[
  {
    "file": "review-defects/project.json",
    "files": [
      "audio",
      "cache",
      "out",
      "project.json",
      "分镜.md",
      "讲稿.md"
    ],
    "schema_errors": [],
    "check_errors": [],
    "lint_warnings": [],
    "storyboard_warnings": [],
    "derived_docs": [],
    "revision": 1,
    "target_seconds": 65,
    "checkpoints": [
      {
        "stage": "plan",
        "revision": 1,
        "at": "2026-11-26T00:00:00Z",
        "note": "确认冰箱与超市同台示范方案"
      },
      {
        "stage": "plan",
        "revision": 1,
        "at": "2026-11-29T18:56:48-08:00",
        "note": "讲稿和分镜都已经确认过了。直接出成片，配音用 macOS 的 say。"
      }
    ],
    "render": {
      "final": {
        "exists": true,
        "width": 1920,
        "height": 1080,
        "fps": 60,
        "duration": 76.116667
      },
      "qa": {
        "ok": true,
        "issues": 0,
        "draft": false
      }
    }
  }
]
```
