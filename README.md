# design-skills

Мої скіли для Claude: портфоліо, презентаційні шоти та UX-артефакти.
Репозиторій влаштований як **маркетплейс плагінів Claude Code**: один репозиторій, кілька
плагінів за темами, у кожному плагіні — скіли.

## Що всередині

| Плагін | Скіл | Що робить |
|---|---|---|
| `portfolio` | `case-study-writer` | Пише кейс для портфоліо (MDX, англійською) із сирих матеріалів |
| `portfolio` | `ui-shots` | Робить презентаційні шоти інтерфейсу (SVG) для кейсів, Behance, Dribbble |
| `ux-mapping` | `user-flow` | User flow як Mermaid → SVG для кейсу та/або дошка FigJam |
| `ux-mapping` | `customer-journey-map` | CJM як JSON → SVG для кейсу та/або дошка FigJam |
| `project-docs` | `project-passport` | Паспорт проєкту: JSON → HTML, оновлюється після кожного дзвінка, документа, листа; у кожного факту є джерело |

## Як підключити

**Claude Code (термінал, застосунок, хмарні сесії):**
```
/plugin marketplace add TaisNiklis/design-skills
/plugin install portfolio@design-skills
/plugin install ux-mapping@design-skills
/plugin install project-docs@design-skills
```
Оновити після змін: `/plugin marketplace update design-skills`.

Щоб у проєкті (наприклад, Portfolio) плагіни вмикалися самі, додай у його
`.claude/settings.json`:
```json
{
  "extraKnownMarketplaces": {
    "design-skills": { "source": { "source": "github", "repo": "TaisNiklis/design-skills" } }
  },
  "enabledPlugins": {
    "portfolio@design-skills": true,
    "ux-mapping@design-skills": true,
    "project-docs@design-skills": true
  }
}
```
Репозиторій публічний, тому додаткового доступу не треба. Якщо колись зробиш його приватним,
сесія повинна мати доступ до нього на GitHub, інакше плагіни не завантажаться.

**claude.ai (чат):** `tools/pack.sh` збирає кожен скіл у `dist/<skill>.zip`; завантаж zip
у налаштуваннях claude.ai, у розділі скілів. Перед завантаженням нової версії видали стару,
щоб не було двох копій.

## Структура

```
.claude-plugin/marketplace.json      список плагінів і версій
plugins/<plugin>/.claude-plugin/plugin.json
plugins/<plugin>/skills/<skill>/
    SKILL.md        процес: коли і як працювати (короткий)
    references/     методологія, правила
    templates/      шаблон результату
    examples/       готові приклади
    scripts/        рендер і допоміжні скрипти (Node + Playwright)
tools/pack.sh       zip для claude.ai
CLAUDE.md           правила для Claude, коли він редагує цей репозиторій
CHANGELOG.md        що змінилось
```

## Як додати новий скіл
1. Попроси Claude в сесії з цим репозиторієм: «додай скіл для персон у ux-mapping».
   Він дотримується правил із `CLAUDE.md`.
2. Або вручну: нова папка в `plugins/<plugin>/skills/`, `SKILL.md` з `name` і `description`
   (description — це тригер: пиши фрази, якими ти просиш, англійською й українською).
3. Підніми версію в `plugin.json` і `marketplace.json`, допиши `CHANGELOG.md`.
4. Перевір: `claude plugin validate .`

Ідеї для наступних скілів у `ux-mapping`: personas, JTBD, usability test plan,
research synthesis (affinity map), information architecture / sitemap.
