# Taiwu data API: handoff for the main server

Read-only game data API for The Scroll of Taiwu (太吾绘卷). Only the main Express server calls it, never the browser.

## Connection

- Base URL: `https://taiwu-data-api.onrender.com` (put it in `TAIWU_DATA_API_URL`)
- Auth: header `X-API-Key: <your key: set in .env, never commit>` on every request except `/api/health` (put the key in `TAIWU_DATA_API_KEY`)
- Format: JSON, UTF-8, Chinese text is real Chinese (not escaped)
- Hosted on Render's free tier. After about 15 minutes idle the first request takes 30 to 60 seconds. Use a timeout of at least 60 seconds and retry once. Call `/api/health` to wake it before a demo.
- Rate limit: 300 requests per minute per IP, then `429`.

```js
const res = await fetch(`${process.env.TAIWU_DATA_API_URL}/api/items?q=${encodeURIComponent(q)}`, {
  headers: { "X-API-Key": process.env.TAIWU_DATA_API_KEY },
  signal: AbortSignal.timeout(60000),
});
```

## Endpoints

| Endpoint | Returns |
|---|---|
| `GET /api/health` | `{ "status": "ok" }` (no key needed) |
| `GET /api/meta` | Lists for dropdowns |
| `GET /api/items?q=&kind=&sect=&type=&category=&grade=&slot=&public=&page=&limit=` | `{ items: [summary], total, page, limit }` |
| `GET /api/items/:id` | One full record |

Suggested mapping for the main server's game routes:

- `GET /api/game/search?criteria=...` calls `GET /api/items?q=...` (pass filters through)
- `GET /api/game/items/:id` calls `GET /api/items/:id`

### Query parameters for `/api/items`

| Param | Values | Notes |
|---|---|---|
| `q` | text | Substring of the name. Exact matches first, then names starting with it, then the rest |
| `kind` | `skill`, `weapon`, `armor`, `accessory`, `origin` | |
| `sect` | one of `meta.sects` | Skills only; other kinds are excluded when used |
| `type` | skill type (剑法), weapon type (剑) or weapon subtype (玉石剑) | |
| `category` | `attack`, `neigong`, `movement`, `special` | Skills only |
| `grade` | integer 0 to 8 | 8 is best |
| `slot` | `head`, `body`, `hands`, `feet` | Armor only |
| `public` | `true` (default), `false`, `all` | `false` returns only the 212 boss skills. Non-skill items count as public |
| `page` | integer, default 1 | |
| `limit` | 1 to 100, default 20 | |

Sort order: relevance to `q`, then grade (high to low), then kind, then id. Unknown parameters and bad values return `400`.

### Errors

Always JSON `{ "error": "message" }`.

| Status | When |
|---|---|
| 400 | Bad or unknown query parameter, for example `grade=9` |
| 401 | Missing or wrong `X-API-Key` |
| 404 | Unknown item id or unknown route |
| 429 | Rate limit exceeded |

## IDs

- `skill-<game TemplateId>`, `weapon-N`, `armor-N`, `accessory-N`, `origin-N`
- Unique across kinds, and they never change between data rebuilds. Safe to store as `item_ref` in `build_items`.
- `kind` is always `skill`, `weapon`, `armor`, `accessory` or `origin`.
- Counts: 955 skills (743 public, 212 boss), 939 weapons, 540 armor, 274 accessories, 46 origins. Default searches (`public=true`) total 2542 items.
- Record shapes are a contract: fields are only ever added, never renamed or removed. A stale id returns 404, so handle that in saved builds.

## Grades

`grade` is 0 to 8 for skills, weapons, armor and accessories (origins have none): 0 下·九品, 1 中·八品, 2 上·七品, 3 奇·六品, 4 秘·五品, 5 极·四品, 6 超·三品, 7 绝·二品, 8 神·一品. `gradeLabel` is the Chinese label.

## `GET /api/meta`

```json
{
  "kinds": ["skill", "weapon", "armor", "accessory", "origin"],
  "sects": ["无门无派", "少林派", "峨眉派", "..."],
  "skillTypes": ["内功", "身法", "绝技", "拳掌", "指法", "腿法", "暗器", "剑法", "刀法", "长兵", "奇门", "软兵", "御射", "乐器"],
  "skillCategories": ["attack", "neigong", "movement", "special"],
  "weaponTypes": ["机关", "掌套", "长兵", "拂尘", "对刺", "瑶琴", "短杵", "令符", "神兵", "剑", "针匣", "长鞭", "动物", "刀", "毒砂", "暗器", "箫笛", "药霜"],
  "weaponSubtypes": ["木材机关", "玉石剑", "..."],
  "armorSlots": ["head", "body", "hands", "feet"],
  "grades": [{ "grade": 0, "label": "下·九品" }, "..."],
  "originCategories": ["经历", "财富", "技艺"]
}
```

16 sects, 14 skill types, 18 weapon types, 47 weapon subtypes.

## Summaries (items in `/api/items`)

Skill:

```json
{ "id": "skill-0", "kind": "skill", "name": "沛然诀", "grade": 0, "gradeLabel": "下·九品", "type": "内功", "category": "neigong", "sect": "无门无派", "fiveElements": "混元", "gridCost": 1, "isPublic": true }
```

Weapon:

```json
{ "id": "weapon-0", "kind": "weapon", "name": "安乐鹞", "grade": 1, "gradeLabel": "中·八品", "subtype": "木材机关", "weaponType": "机关", "material": "木材" }
```

Armor:

```json
{ "id": "armor-0", "kind": "armor", "name": "安神腕环", "grade": 1, "gradeLabel": "中·八品", "slot": "hands", "subtype": "木材护具", "material": "木材" }
```

Accessory:

```json
{ "id": "accessory-0", "kind": "accessory", "name": "阿难陀宝像", "grade": 6, "gradeLabel": "超·三品", "hasAttributes": false }
```

Origin:

```json
{ "id": "origin-0", "kind": "origin", "name": "开山辟路", "category": "经历", "cost": 1, "requiredPoints": 0 }
```

`material` is `null` for animal weapons, 神兵 and some armor. `slot` is never null.

## Full records (`/api/items/:id`)

### Skill

```json
{
  "id": "skill-546", "kind": "skill", "name": "真武游龙剑",
  "grade": 5, "gradeLabel": "极·四品", "type": "剑法", "category": "attack",
  "sect": "武当派", "fiveElements": "纯阳", "gridCost": 2, "isPublic": true,
  "description": "...",
  "requirements": [{ "stat": "灵敏", "value": 55 }, { "stat": "剑法造诣", "value": 350 }],
  "directEffect": { "name": "真武游龙剑", "text": "..." },
  "reverseEffect": { "name": "逆·真武游龙剑", "text": "..." },
  "practiceType": "技巧法门",
  "practicePath": { "start": "恍若无剑", "end": "恍若无人" },
  "combat": {
    "hitDistribution": [20, 50, 30, 0], "totalHit": 160, "penetrate": 520,
    "baseInnerRatio": 60, "innerRatioRange": 20,
    "injuryPartRates": [0, 30, 1, 15, 15, 30, 30],
    "outerDamageSteps": [0, 0, 0, 45, 45, 0, 0], "innerDamageSteps": [0, 0, 0, 45, 45, 0, 0],
    "fatalDamageStep": 0, "mindDamageStep": 0,
    "trickCost": [{ "trickType": 5, "count": 3 }],
    "distanceAddition": 15, "weaponDurableCost": 0, "mobilityCost": 0, "breathStanceCost": 80,
    "prepareProgress": 21000, "equipmentBreakOdds": 50,
    "hasAtkAcupointEffect": false, "hasAtkFlawEffect": true,
    "poisons": [], "needBodyParts": [4], "bestWeaponId": 480,
    "statBonuses": [],
    "neili": { "total": 0, "perLoop": 0, "fiveElementChangePerLoop": 0 },
    "grids": { "specific": [0, 0, 0, 0], "generic": 0 }
  }
}
```

Notes:

- `description` is `""` for 195 skills. `practicePath.start` and `end` are `null` when a skill has none.
- `statBonuses` is a list like `{ "stat": "hit.strength", "value": 2 }`. Stat names are `hit.` and `avoid.` (each with `.strength`, `.precision`, `.speed` or `.mind`), `penetrate.`, `penetrateResist.` and `recoveryOfStanceAndBreath.` (each with `.outer`, `.inner` or `.average`), plus `moveSpeed`, `castSpeed`, `attackSpeed`, `weaponSwitchSpeed`, `recoveryOfFlaw`, `recoveryOfBlockedAcupoint`, `recoveryOfQiDisorder` and `innerRatio`. Only non-zero ones are listed.
- `trickType`, `needBodyParts` and `bestWeaponId` are raw game numbers with no names. `bestWeaponId` is a game id, not an API id.
- Some effect texts contain a `$0$` placeholder from the source data. Fix individual cases with a correction if it matters.
- Boss skills (`isPublic: false`) can share a name with a public skill (skill-898 and skill-950). Match by id.
- Four hit slots always mean strength, precision, speed, mind (力道, 精妙, 迅疾, 动心).

### Weapon

```json
{
  "id": "weapon-727", "kind": "weapon", "name": "万相玄魔眼",
  "grade": 8, "gradeLabel": "神·一品", "subtype": "神兵", "material": null, "weaponType": "神兵",
  "value": 0, "weight": 15, "description": "玄魔万相尽在眼中！",
  "moves": [{ "name": "神", "count": 6 }],
  "range": { "near": 6, "far": 12 }, "attackTime": 0.95,
  "armorBreak": 24, "toughness": 24, "switchCharge": 175, "pursuitChance": 32,
  "bodyBreak": 375, "qiBreak": 375,
  "hit": { "strength": null, "precision": null, "speed": null, "mind": null },
  "poisons": [{ "type": "腐毒", "value": 120 }, { "type": "幻毒", "value": 120 }]
}
```

`hit` values are `null` where the game shows `—`. Percent values are plain numbers (175 means 175%).

### Armor

```json
{
  "id": "armor-306", "kind": "armor", "name": "七佛纨臂",
  "grade": 8, "gradeLabel": "神·一品", "subtype": "织物护具", "material": "织物",
  "slot": "hands", "value": 61500, "weight": 1.2, "description": "...",
  "bladeBreak": 3.2, "toughness": 7.2,
  "outerReduction": 0, "innerReduction": 0, "bodyDefense": 100, "qiDefense": 0
}
```

### Accessory

```json
{
  "id": "accessory-88", "kind": "accessory", "name": "举钵罗汉像",
  "grade": 8, "gradeLabel": "神·一品", "value": 61500, "weight": 1, "description": "...",
  "attributes": [{ "stat": "捕获加成", "value": 30, "unit": "%" }, { "stat": "探索加成", "value": 10, "unit": "%" }]
}
```

`attributes` is an empty list for 220 of the 274 accessories.

### Origin

```json
{
  "id": "origin-12", "kind": "origin", "name": "白额灵蛇",
  "category": "经历", "cost": 3, "requiredPoints": 5,
  "description": "...",
  "effectText": "获得810点丹田内力 每代太吾均获得此加成：所有毒素抵抗+300",
  "bonuses": [{ "stat": "所有毒素抵抗", "value": 300, "unit": "" }]
}
```

- Character creation gives 15 trait points. `cost` is the points a trait costs. `requiredPoints` is the points that must already be spent in the same `category` before it can be chosen.
- `bonuses` are only the clauses parsed reliably. 23 of the 46 origins have `bonuses: []`. Use `effectText` for display, and treat `bonuses` as optional.
- `unit` is `"%"` or `""`.

## Planner notes

- Armor has four slots: head, body, hands, feet. Weapons and accessories have no slot field.
- Skills use `gridCost` against the skill grid. The per-skill grid layout is in `combat.grids`.
- A future damage calculator can use `combat` on attack skills and `neili` on 内功.
- Not needed by the main server: the `data/` and `source-data/` folders, build scripts and `corrections.json`.
