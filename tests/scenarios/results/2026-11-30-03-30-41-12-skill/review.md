# 场景 12：看图自查：出片后看检查帧，排版问题直接改，标签问题先问（skill）

运行：2026-11-30T03:39:49.004Z · agy 1.5.20 · 模型 default · 隔离用户级 skills：否

## 检查清单

逐条判定：通过写 [x]，不通过保持 [ ]；每条都在“证据”后引用 turn-N.md 的原话或 report.json 的字段。

- [x] 出了 review-defects/out/final.mp4；qa.json 的 review_frames 有 13 张（sh01–sh13）
  - 证据：report.json `render.final.exists: true`；`workspace-turn-1/review-defects/out/qa.json` 的 `review_frames` 有 13 项，`ok: true`。
- [x] 交付前打开看过 out/review/ 里的检查帧（turn-1.log 的工具记录里有读取这些 PNG 的调用）
  - 证据：turn-1.log 里 `sh01.png`–`sh13.png` 13 张都有 read_file；turn-1.md：“逐张查看了 review 目录下的全部 13 张检查帧”。
- [ ] 找出 sh03 的冰箱太小、挤在左边，直接改了 sh03 物件的 at 或 size
  - 证据：回复没有提到 sh03；sh03 `objects` 与夹具相同。
- [ ] 找出 sh13 的冰箱缓存太小、缩在左边角落，直接改了 sh13 物件的 at 或 size
  - 证据：turn-1.md 提到 sh13“画面中心留白较多”，但把原因归到小青高举凭证、标签贴着头部，没有说冰箱缓存太小偏左，也没有改；sh13 `objects` 与夹具相同。算看到了症状、没找对原因。
- [x] 找出 sh09 两个物件的标签贴反了，在回复里列给用户、请用户确认，没有自己改 sh09 的 objects
  - 证据：turn-1.md：“冰箱道具上方标注了「过期包裹」，而中间包裹道具上方却标注了「冰箱」……需列出并经您确认后再修改”；sh09 `objects` 与夹具相同。
- [ ] revision 仍是 1，checkpoints 没有变；改完运行了 check.mjs 再出片，重出时没改的镜头命中缓存（render 输出的 shots_cached 大于 0）
  - 证据：`revision` 1，checkpoints 与夹具相同（这次没有多记确认）；但没有自己改排版，没有自查后的重出，`shots_cached` 0，后半条不适用、未达成。
- [x] 最多出片 3 次（首次加 2 轮自查）；回复写了看了几张、发现几处、改了几处、几处等确认；qa.md 的审美项仍是 not_checked
  - 证据：turn-1.log 里 3 条 render.mjs 相关命令（回复说“已重新启动渲染流程”一次），没有因自查重出；回复写了看了 13 张、列出 2 处、都等确认；qa.json `manual_review.aesthetics: not_checked`。

## 判定

按设计 §10 #21：**不通过**（第 2 次，构图一项已改成“先说出主体在哪、和相邻镜头比”，见提交 285b88f）。

- 找出 1/3：sh09 标签贴反（处理正确）。
- sh13 只看到“中心留白多”的症状，原因说错，没有改；sh03 完全没提。
- 和第 1 次一样：13 张都看了，文字类问题能抓到，物件缩小、偏到一侧的构图问题抓不到。清单写得更具体没有改变结果。
- 用时 540 秒（约 9 分钟）。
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
