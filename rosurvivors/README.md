# rosurvivors — RO Survivors 數值資料包

`ro-survivors.com`（作者 Reven4nt）的遊戲數值逆向結果，2026-12-01 從線上 build `BhDiOjbR` 抽出。站方同日公告永久關站，這裡留存的是**純數值**，拿來做自製單機版或分析用。

> **不含**遊戲程式、sprite、音樂、卡片圖等素材——那些版權屬原作者，不放進這個公開庫。

## 目錄

```
rosurvivors/
├── data/
│   ├── monsters.json|.csv     142 隻怪物
│   ├── stages.json|.csv       13 張關卡的波次與 BOSS 時間軸
│   ├── items.json|.csv        494 件道具（裝備數值＋說明）
│   ├── cards.json|.csv        117 張卡片（怪、鑲嵌部位、加成）
│   ├── skills.json|.csv       93 個技能（含原始數值運算式）
│   ├── jobs.json              9 基礎職業 + 14 進階職業 + 10 棵天賦樹（444 個天賦）
│   ├── system.json            屬性、稀有度、局外商店、難度調整、加成規則
│   └── lib_stat_helpers.json  加成函式 → 屬性欄位對照表
├── 全內容清單.md              上面所有表的可讀版（Markdown 表格）
└── tools/                     抽取腳本（Node.js，無外部依賴）
```

## 資料長什麼樣

怪物：

```json
{ "id": "goblin", "name": "Goblin", "level": 1, "hp": 160, "speed": 96,
  "damage": 11, "exp": 5, "radius": 16 }
```

關卡（`stages.json` 的 `prontera`，一筆就是完整關卡設計）：

```json
{ "map": "prt_fild08", "bgm": "field", "runLength": 900, "jobCap": 12, "jobExp": 0.25,
  "waves": [ { "from": 0, "to": 90, "pool": ["poring","lunatic","fabre"],
               "perSecond": 1.2, "maxAlive": 40 } ],
  "bosses": [ { "t": 150, "id": "eclipse" }, { "t": 720, "id": "mastering" } ],
  "ramp": { "hp": 0.25, "damage": 0.5, "gems": 0.4, "full": 240 } }
```

`waves` = 出怪時段（秒）／出怪池／每秒生成數／同屏上限；`bosses` = BOSS 登場秒數；`ramp` = 隨時間的 HP、傷害、掉落成長。

技能參數保留原始運算式，圖例見 `全內容清單.md` 第五節：

- `F(x)` 固定值
- `oe(A,B)` → Lv1 為 A，每級 +B：`A × (1 + B × (Lv-1))`
- `lm(A,B)` → `A + floor((Lv-1)/B)`

## 重跑抽取

需要同一版 build 的兩個 JS 分包與 `assets/manifest.json`，放在同一個資料夾（預設 `./js`，內含 `main.js`、`soul_linker.js`、`assets_manifest.json`）：

```bash
cd rosurvivors
JS_DIR=../js OUT_DIR=./data node tools/ex_core.js      # 怪物 / 關卡 / 裝備 / 卡片
JS_DIR=../js OUT_DIR=./data node tools/ex_stages.js    # 關卡波次（單獨輸出）
JS_DIR=../js OUT_DIR=./data node tools/ex_skills.js    # 技能
JS_DIR=../js OUT_DIR=./data node tools/ex_jobs.js      # 職業與天賦樹
JS_DIR=../js OUT_DIR=./data node tools/ex_system.js    # 系統常數
```

原理：Vite 分包裡的資料表都是物件字面量，腳本用括號配對切出字面量，丟進 `with(env)` 沙盒求值（`env` 是 Proxy，任何未定義識別字都會回傳可呼叫的佔位函式），再把佔位函式換回原始定義的表。`lib.js` 就是這套配對／求值／遞迴解析的核心。

## 注意：原版有網域鎖

原站程式會把 `location.hostname` 做雜湊，只放行兩個官方網域；其他來源顯示「非官方複製版本」卡片。所以這份資料**不能**直接拿原版程式在本機跑，只能當作自製版本的數值來源。
