# SPEEDTOOL

工具專案主庫，集中管理各項腳本與工具原始碼。

## 目錄結構

```
SPEEDTOOL/
├── docs/          # 說明文件、使用筆記
├── scripts/       # 可直接執行的腳本（Console / 書籤 / shell）
├── src/           # 主要原始碼
└── README.md
```

## 工作流程

1. 改檔案（AI 直接在此工作區修改）
2. commit
3. push 到 `git@github.com:lucank777/SPEEDTOOL.git`（main）

## 書籤小程式（index.html）

| # | 名稱 | 內容 |
|---|---|---|
| 1 | 變速 | 遊戲速度面板 1～100 倍，可拖曳、可固定（僅限單人） |
| 2 | 卡片＋變速 | 王必掉卡、一般怪 1% 掉卡、周目分層，附變速面板 |
| 3 | 變速＋法師技能 | 變速面板 ＋ 法師三箭（火箭／冰箭／雷擊）改全圖搜敵、最近目標優先 |

`src/mage_speed.js` 是 [3] 的可讀版原始碼，`index.html` 內嵌的是同一份的單行書籤版本。
