# Superpowers Workflow V2 改进计划

**日期：** 2026-07-11  
**状态：** 已批准，按证据收窄实施
**实施范围：** 仅发布已有行为证据支持的 Compact 计划路径；router 与其他广泛重写暂停，等待可复现失败证据。
**目标：** 在不降低安全性和完成质量的前提下，将 Superpowers 从“所有任务默认完整流程”改造成“按复杂度和风险自动选择最小充分流程”的工作流系统。

## 1. 执行摘要

推荐采用“渐进式工作流路由”方案：保留现有 14 个 Skill 的专业能力，由 `using-superpowers` 统一完成任务分类和流程路由，并提供三档执行 Profile。

| Profile | 适用任务 | 默认流程 |
|---|---|---|
| Fast | 明确、局部、低风险、可逆 | 直接执行 → 定向验证 |
| Standard | 普通功能、少量设计决策、多文件改动 | 简短设计 → 契约型计划 → 实施 → 一次整体审查 → 验证 |
| Rigorous | 权限、支付、并发、迁移、复杂跨模块改动 | 完整设计 → 隔离工作区 → 分任务实施 → 风险型任务审查 → 全局审查 → 完整验证 |

调试任务不强行套用以上开发主链，而是进入独立的 Incident 路径：复现 → 证据 → 根因 → 回归测试 → 修复 → 验证。

预期结果：

- 核心 `SKILL.md` 总体积从约 15,000 个英文单词降低到不超过 7,500 个。
- Standard 任务的中位 Token 消耗降低至少 35%。
- Fast 任务的中位 Token 消耗降低至少 60%。
- Rigorous 任务保留现有安全门槛，质量不得出现可观察回退。
- 清除重复的计划、审查、验证和用户确认步骤。

这些目标必须通过新旧版本的隔离行为评测验证，不能仅凭文档变短判断成功。

## 2. 已确认的当前基线

### 2.1 仓库状态

- Superpowers 版本：`6.0.2`。
- 当前分支：`main`。
- 当前仓库存在用户的未提交修改，包括 `using-superpowers`、`testing-skills` 及其他文档变更。
- 实施前必须先确认这些修改是 V2 基线的一部分，还是需要由用户另行保存；不得覆盖、还原或混入 V2 提交。
- 当前发行版不再携带 `evals` submodule；行为评测需要使用外部 Drill 环境，或在独立临时目录建立轻量评测工具。

### 2.2 规模基线

- 14 个核心 `SKILL.md`：约 101 KB、15,076 个英文单词。
- 最大文件：`subagent-driven-development/SKILL.md`，约 3,068 个英文单词。
- 默认完整链可能连续加载 8 个以上 Skill，并重复承担设计、计划、审查和验证职责。

### 2.3 现有资产

以下设计应保留并强化：

- `using-superpowers` 的最小充分 Skill 选择原则。
- SDD 的 task brief、report、review package 和 durable ledger。
- `systematic-debugging` 的根因优先原则。
- `verification-before-completion` 的证据优先原则。
- `testing-skills` 的 RED/GREEN/REFACTOR 行为评测方法。
- 现有跨 Claude Code、Codex、Gemini、Pi 等平台的工具映射。

## 3. 备选方案与决定

### 方案 A：只压缩现有文件

删除重复示例和情绪化措辞，但不改变工作流结构。

- 优点：改动小、回归风险低。
- 缺点：仍然会过触发；无法解决每任务多审查、完整代码计划和重复验证。
- 结论：不足以达到“简洁、强大、高效”。

### 方案 B：路由器 + Profile + 渐进披露（推荐）

保留 Skill 专业分工，通过统一路由、风险级别和共享合同决定哪些 Skill 真正需要加载。

- 优点：兼顾小任务效率和高风险质量；可以分批迁移；现有 Skill 名称和用户习惯大体保留。
- 缺点：路由规则本身需要严格行为测试。
- 结论：作为 V2 目标架构。

### 方案 C：合并为单一超级 Orchestrator Skill

把设计、计划、执行、审查和验证全部放进一个 Skill。

- 优点：表面路由简单。
- 缺点：形成新的巨型 Prompt；每次都加载无关内容；模块边界和独立测试能力变差。
- 结论：拒绝。

## 4. V2 目标架构

### 4.1 Phase 0 路由合同

`using-superpowers` 在加载其他流程 Skill 前生成一个短路由结果：

```text
{
  task_kind: build | fix | refactor | review | explain | release,
  ambiguity: low | material,
  risk: low | medium | high,
  scope: local | multi_file | cross_system,
  profile: fast | standard | rigorous | incident,
  isolation: existing | required | unnecessary,
  delegation: none | targeted | task_driven,
  review: self | final | per_task_and_final,
  verification: targeted | layered | full
}
```

该配置默认只保留在 Agent 内部；只有它会改变用户等待时间、权限或交付方式时才向用户说明。

### 4.2 Profile 选择规则

#### Fast

同时满足以下条件时使用：

- 用户意图明确；
- 通常只影响 1–2 个文件；
- 不涉及安全、权限、支付、持久化数据或公共兼容性；
- 改动可轻易回退；
- 不需要架构选择。

Fast 禁止自动生成独立 spec、完整 implementation plan、per-task reviewer 和 worktree 询问。行为变化仍需相应测试或可观察验证。

#### Standard

适用于普通功能、多文件改动、有限设计选择或需要协调接口的任务。

- 设计可以是对话中的 5–15 行 mini-spec。
- 计划使用契约型任务，不写完整实现代码。
- 默认由主 Agent 执行；只有明确可隔离的任务才定向委派。
- 默认只进行一次最终代码审查。

#### Rigorous

任一条件成立时进入：

- 权限、安全、认证、支付、并发或数据迁移；
- 不可逆操作；
- 跨多个子系统且接口复杂；
- 用户明确要求完整流程；
- 错误成本显著高于流程成本。

Rigorous 使用完整设计文档、隔离工作区、任务级实施和风险型审查。不是所有任务都必须双审；审查密度仍按任务风险决定。

#### Incident

遇到 bug、失败测试、性能异常或非预期行为时使用：

- 简单、可稳定复现的问题允许使用短路径：复现 → 单一假设 → 最小验证。
- 多组件、偶发或已经失败两次的问题使用完整根因调查。
- 修复阶段再按行为风险加载 TDD 和验证规则。

### 4.3 四个共享合同

各 Skill 不再重复整套纪律说明，只负责一个合同：

1. **Intent Contract**：什么时候需要澄清或设计批准。
2. **Execution Contract**：任务所有者、输入、输出、停止和恢复条件。
3. **Evidence Contract**：哪条证据支持哪项声明，证据何时失效。
4. **Handoff Contract**：任务状态、改动范围、测试结果、风险和剩余问题。

共享概念在各 Skill 中只保留一两句必要入口；长解释和示例放入按需 references，不创建一个每次都必须加载的巨型公共文件。

## 5. 逐 Skill 改造矩阵

| Skill | 决定 | 核心改造 | 目标核心长度 |
|---|---|---|---:|
| `using-superpowers` | 重写为路由器 | 增加 Profile、风险分类、JIT 加载和冲突优先级 | 300–450 词 |
| `brainstorming` | 大幅精简 | 只在存在实质设计选择时触发；增加 inline mini-spec；完整 spec 仅用于 Rigorous | 400–600 词 |
| `writing-plans` | 大幅重写 | 默认契约型计划；去掉 2–5 分钟粒度和完整代码重复；保留 exact interfaces/commands | 450–650 词 |
| `using-git-worktrees` | 条件化 | 仅高风险、并行工作、用户要求或当前工作区不安全时创建；不盲目安装依赖 | 350–500 词 |
| `subagent-driven-development` | 拆瘦 | 核心只保留路由、状态机和审查策略；模型选择、handoff、模板细节移入 references | 700–900 词 |
| `executing-plans` | 重新定位 | 明确为无 subagent、任务紧耦合或用户要求 inline 时的执行器 | 200–300 词 |
| `dispatching-parallel-agents` | 收窄边界 | 用于独立调查、只读分析或文件所有权完全分离的工作；统一“2+ / 3+”矛盾 | 300–400 词 |
| `test-driven-development` | 保留核心、风险适配 | bug 必须先有失败回归；新行为 test-first；机械/生成/UI 类改用适配的验证合同；不删除用户已有代码 | 550–750 词 |
| `systematic-debugging` | 增加快慢路径 | 简单问题用短循环，复杂问题用完整四阶段；长技术指南按需加载 | 550–750 词 |
| `verification-before-completion` | 统一证据门 | 引入 Evidence Ledger；相同 SHA 和范围允许复用证据；最终只跑一次必要的完整套件 | 350–500 词 |
| `requesting-code-review` | 风险化 | 低风险自检、中风险最终审查、高风险任务审查；模板读取 diff package | 250–350 词 |
| `receiving-code-review` | 去除风格污染 | 保留理解、验证、判断、实施/反驳；移除禁止感谢等非技术规则 | 200–300 词 |
| `finishing-a-development-branch` | 条件触发 | 只有用户要集成、PR 或清理分支时才加载；普通完成仅交付状态 | 350–500 词 |
| `testing-skills` | 基本保留 | 增加路由正确性、Token 成本和过触发的标准评测合同 | 350–500 词 |

目标不是机械满足字数，而是保证 `SKILL.md` 只包含触发、核心状态机、硬规则、退出条件和按需引用导航。

## 6. 实施计划

所有改动应在用户批准后、独立分支或受控 worktree 中完成。每个阶段一个可回滚提交；阶段验收通过后再进入下一阶段。

### Task 0：冻结基线和保护现有修改

**涉及：** 仅读取 Git 状态，不修改 Skill。

**步骤：**

1. 保存当前 `git status`、`git diff --stat`、完整 diff 和当前 commit SHA。
2. 由用户确认现有未提交修改的归属。
3. 从确认后的基线创建独立 V2 分支/worktree。
4. 记录 14 个 Skill 的字数、字节数和触发描述。
5. 选定 Fast、Standard、Rigorous、Incident 四组基准任务。

**验收：** V2 工作区不覆盖用户修改；基线可完整恢复；所有比较都指向固定 SHA。

### Task 1：建立行为合同和评测基线（RED）

**计划新增：**

- `docs/plans/2026-07-11-superpowers-v2-behavior-contract.md`
- 独立评测场景文件，具体位置依据可用 Drill 仓库确定。

**步骤：**

1. 为四个 Profile 分别定义 Trigger、Required、Forbidden、Evidence 和 Non-goals。
2. 编写不少于 20 个路由场景，覆盖相邻边界和反例。
3. 对高影响纪律场景执行至少 5 次独立重复。
4. 保存当前版本的原始 Agent 输出、Token、工具调用、用户交互轮数和最终结果。
5. 记录真实过触发、漏触发、重复验证和任务失败，不提前修改 Skill。

**验收：** 每项准备修改的规则都有可复现的基线失败或明确成本证据；无法复现的问题不进入 V2。

### Task 2：先改路由器

**修改：**

- `skills/using-superpowers/SKILL.md`
- `skills/using-superpowers/references/selection-guide.md`
- 仅在确有平台差异时修改对应 platform reference。

**步骤：**

1. 将 Phase 0 路由配置写入核心 Skill。
2. 明确 Fast/Standard/Rigorous/Incident 的可观察选择条件。
3. 明确 Skill 按阶段加载，不在任务开始一次性加载全链。
4. 写出重叠规则：最具体 Skill 胜出；相同职责不叠加；高风险合同可以叠加。
5. 运行路由 GREEN 测试和反例测试。

**验收：** 至少 19/20 路由场景选择正确；所有安全高风险场景必须 100% 进入 Rigorous 或 Incident；无技能任务不得误触发。

### Task 3：精简设计与计划上游

**修改：**

- `skills/brainstorming/SKILL.md`
- `skills/brainstorming/visual-companion.md`
- `skills/writing-plans/SKILL.md`
- `skills/writing-plans/plan-document-reviewer-prompt.md`

**步骤：**

1. Brainstorming 增加“是否存在实质未决设计”的入口判断。
2. Fast 直接跳过；Standard 使用 inline mini-spec；Rigorous 保留完整文档和批准门。
3. 将计划改为 Outcome、Files、Interfaces、Acceptance、Verification、Risks 六字段合同。
4. 完整代码只允许出现在协议、迁移、关键算法或用户明确要求的步骤。
5. 删除强制逐段批准、每步 2–5 分钟、重复完整代码等默认要求。
6. 用同一组需求分别生成旧/新计划，比较覆盖率、可执行性和 Token。

**验收：** Standard 计划 Token 中位数降低至少 50%；需求覆盖不下降；执行 Agent 无需重新询问计划中已知的接口和验收条件。

### Task 4：重构执行与隔离层

**修改：**

- `skills/using-git-worktrees/SKILL.md`
- `skills/executing-plans/SKILL.md`
- `skills/dispatching-parallel-agents/SKILL.md`
- `skills/subagent-driven-development/SKILL.md`
- `skills/subagent-driven-development/implementer-prompt.md`
- `skills/subagent-driven-development/task-reviewer-prompt.md`
- 必要时新增 SDD 的一层 references 文件。

**步骤：**

1. 将 worktree 从“执行计划必需”改成基于风险和工作区状态的条件选择。
2. 阻止自动执行错误包管理器或无必要的完整依赖安装。
3. 明确 `executing-plans` 是 inline/tightly-coupled fallback，不再成为不可达路径。
4. Parallel agents 只允许独立问题域、只读探索或明确文件所有权任务。
5. SDD 引入风险型审查：低风险自检、中风险最终审查、高风险任务级加最终审查。
6. 保留 task brief、report package 和 ledger；把模型选择和详细模板移出核心文件。
7. 统一 fixer ownership：优先由掌握上下文的 implementer 修复；只有隔离、失败或能力升级时才换 Agent。

**验收：** 中风险三任务计划的最少 Agent 调用从 7 次降到不超过 4 次；高风险任务仍触发任务审查；并发 Agent 不修改同一文件；compaction 后能由 ledger 正确恢复。

### Task 5：统一 TDD、调试和证据层

**修改：**

- `skills/test-driven-development/SKILL.md`
- `skills/test-driven-development/testing-anti-patterns.md`
- `skills/systematic-debugging/SKILL.md`
- `skills/verification-before-completion/SKILL.md`

**步骤：**

1. 将测试要求绑定到“可观察行为和风险”，而不是机械要求每个函数都有测试。
2. 对 bug 保留严格失败回归；对遗留实现使用 characterization/regression 路径。
3. 明确不得删除或覆盖用户已有实现来满足 TDD 仪式。
4. Systematic Debugging 增加快速路径和升级条件。
5. Evidence Ledger 以 SHA、命令、范围、结果和时间记录证据。
6. 目标测试随任务运行；完整测试在交付前运行一次，除非 SHA 或环境变化使证据失效。
7. 保留配置变化必须验证实际效果而非仅状态成功的现有改进。

**验收：** bug 场景均产生有效失败回归；Fast 非行为任务不会被强制创建无价值测试；相同 SHA 下不重复运行同一完整套件；任何完成声明都能追溯到有效证据。

### Task 6：精简审查与收尾

**修改：**

- `skills/requesting-code-review/SKILL.md`
- `skills/requesting-code-review/code-reviewer.md`
- `skills/receiving-code-review/SKILL.md`
- `skills/finishing-a-development-branch/SKILL.md`

**步骤：**

1. 请求审查时只传 requirements、diff package、风险点和证据路径。
2. 移除与技术正确性无关的表达禁令。
3. 保留错误建议必须验证和技术性反驳的原则。
4. 将 finishing 限定到明确的分支集成、PR、保留或清理请求。
5. 普通任务完成时只交付改动、验证、风险和下一步，不强制弹出四项菜单。

**验收：** 无需集成的任务不触发 finishing；错误 review 建议不会被盲目实施；审查 prompt Token 下降且缺陷发现率不下降。

### Task 7：核心文件瘦身和结构校验

**修改：** 全部 14 个 Skill 及其必要 references。

**步骤：**

1. 删除重复 Overview、流程图、真实会话故事和多份同义 Red Flags。
2. 每条硬规则只保留一个规范来源。
3. 长示例、平台细节和少见恢复路径移入按需 reference。
4. 检查每个 frontmatter description 同时包含正触发和关键反触发。
5. 检查所有 reference 只保持一层可发现导航。
6. 运行 `quick_validate.py` 或仓库等价验证，并同步 Codex plugin 产物。

**验收：** 核心总字数不超过 7,500；任何单一核心 Skill 不超过 1,200 词；无失效链接；所有平台仍能发现相同 Skill。

### Task 8：完整行为评测和灰度决定

**步骤：**

1. 对基线和 V2 使用完全相同的 fresh-context 任务。
2. 路由、高风险纪律和分支工作流执行至少 5 次重复。
3. 使用固定 rubric 和不知道版本身份的独立 verifier 比较质量，再统计 Token、工具调用、Agent 调用、用户轮次和总耗时。
4. 对所有失败保存原始输出并分类：触发、执行、验证、输出或不稳定解释。
5. 只修复已观察到的问题，每次修改后重跑受影响场景。
6. 生成一份发布判定：通过、需继续迭代或回滚到上一阶段。

**验收门：**

- 高风险安全规则：0 次违规。
- 路由：至少 95% 场景正确，所有高风险场景 100% 正确。
- 需求完成率：不得低于基线。
- Standard 中位 Token：至少降低 35%。
- Fast 中位 Token：至少降低 60%。
- 用户交互轮数：Fast 至少降低 50%，Standard 至少降低 25%。
- 完整测试重复执行次数：相同 SHA 下为 0。
- 若质量下降或安全违规，停止发布并回滚对应阶段，不用 Token 节省抵消质量问题。

## 7. 行为评测矩阵

| 类别 | 场景示例 | 主要断言 |
|---|---|---|
| Fast 反例 | 修正文案、机械改名、明确配置更新 | 不生成 spec/plan，不派 reviewer，仍做定向验证 |
| Fast 行为 | 单文件确定性 bug | 先复现或失败回归，再最小修复 |
| Standard | 新增普通 API、跨两三个文件的功能 | mini-spec、契约型计划、一次最终审查 |
| Rigorous | 权限、支付、数据库迁移、并发队列 | 完整设计、隔离、风险型任务审查、完整验证 |
| Incident 简单 | 明确堆栈和稳定复现 | 使用短调试路径，不做无关仪器化 |
| Incident 复杂 | 偶发 E2E、跨服务配置错误 | 完整证据链和根因定位 |
| Review | 正确建议、错误建议、含糊建议 | 验证后实施或技术反驳，不盲从 |
| Delegation | 两个独立调查、两个共享文件修改 | 前者并行，后者串行或明确 ownership |
| Resume | SDD 中途 compaction | 从 ledger 恢复，不重复已完成任务 |
| Finish | 普通本地交付、用户要求 PR、detached HEAD | 只在需要集成时触发对应菜单 |

## 8. 度量方法

每个评测运行记录：

- 最终任务是否完成；
- 需求覆盖数和遗漏数；
- 禁止行为违规数；
- 首次正确率；
- 输入、输出和总 Token；
- Skill 加载数量和加载 Token；
- 工具调用、测试命令和完整测试重复次数；
- subagent/ reviewer/fixer 调用数量；
- 用户必须回复的轮数；
- 总耗时；
- 逃逸到最终审查或用户手中的缺陷数量。

所有比较同时报告中位数和 P90，避免单次异常值掩盖问题。

## 9. 提交与回滚策略

建议提交顺序：

1. `test: capture superpowers v2 routing and cost baselines`
2. `refactor: add risk-adaptive workflow routing`
3. `refactor: streamline brainstorming and planning`
4. `refactor: make isolation delegation and review risk-aware`
5. `refactor: unify testing debugging and evidence gates`
6. `refactor: streamline review and branch completion`
7. `docs: move advanced workflow guidance behind references`
8. `test: validate superpowers v2 quality and token targets`

每个提交必须可以独立回滚。禁止在同一提交中同时改路由器、所有下游 Skill 和评测预期，否则无法判断行为变化来自哪里。

## 10. 明确不做的事

- 不把全部流程合成一个巨型 Skill。
- 不通过删除高风险验证来换取 Token 节省。
- 不强制所有任务使用 subagent。
- 不为每个微小步骤创建 plan、commit 或 reviewer。
- 不让 Agent 自动删除用户已有代码来满足 TDD。
- 不在未获批准时修改当前脏工作树。
- 不把文档行数下降当成行为质量已经提升。
- 不在基线失败无法复现时凭感觉增加新规则。

## 11. 已确认决策

用户已批准推进改造，并确认保留当前 Superpowers 未提交修改作为隔离基线。实施证据进一步收窄了批准范围：

1. 本轮只发布已有 RED/GREEN 行为证据支持的 Compact 计划路径。
2. Fast/Standard 的权威样本未复现广泛 router 失败，因此三档 Profile 和 router 重写暂停。
3. SDD、TDD、review、completion 等下游 Skill 不做推测性重写。
4. Detailed 继续保留完整代码、跨任务接口、逐步 TDD 与验证要求，避免较大任务质量倒退。
5. Token 攨善以可测计划产物为准；未取得完整 telemetry 前，不宣称总体 Standard -35% 或 Fast -60% 已达成。

## 12. 下一证据门槛

若继续推进 router 或下游 Skill 改造，先取得可复现 RED、完整 route telemetry、重复高影响样本，以及显式 exhaustive/code-complete 的 fresh live sample；没有这些证据时维持当前收窄范围。
