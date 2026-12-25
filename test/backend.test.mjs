import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { SmartCourseApp } from '../index.js'

const API = '/api/smart-course'
const BOOK = [
  '目录',
  '第一章 集合与函数',
  '第二章 极限',
  '第一章 集合与函数',
  '集合是确定对象的总体。函数描述两个集合之间的对应关系。',
  '设 A 与 B 为非空集合，若对 A 中每一个元素 x，按照某种法则 f，B 中都有唯一确定的元素 y 与之对应，则称 f 为从 A 到 B 的函数。记作 y = f(x)。',
  '函数的定义域是自变量 x 的取值范围，值域是因变量 y 的取值范围。判断两个函数是否相同，要看定义域和对应法则是否都相同。',
  '例 1：已知 f(x) = 2x + 1，求 f(3)。解：将 x = 3 代入，得 f(3) = 2 × 3 + 1 = 7。',
  '练习：已知 f(x) = x²，求 f(4)。',
  '第二章 极限',
  '当自变量 x 无限趋近于 a 时，函数值 f(x) 无限趋近于常数 L，则称 L 为函数在 a 处的极限。',
  '极限描述了函数在某一点附近的变化趋势，而不是该点本身的取值。',
  '例 2：求极限 lim(x→2) (x + 1)。解：代入得 3。',
  '练习：求极限 lim(x→1) (2x + 3)。',
].join('\n\n')

async function boot(options = {}) {
  const dataDir = options.dataDir || await mkdtemp(path.join(os.tmpdir(), 'smart-course-test-'))
  const calls = []
  const llm = options.llm === undefined ? undefined : {
    listProviders: () => [{ id: 'mock', name: '模拟模型' }],
    listModels: async () => [{ id: 'mock-text', name: 'Mock Text', inputModalities: ['text'] }],
    resolveModel: options.resolveModel || (async () => ({ context: { contextWindow: 1_000_000 } })),
    stream: (request) => {
      // Mirror the installed LLM runtime's typed-message contract. Passing a
      // bare string content fails there before a provider request is sent.
      const content = request.messages?.[0]?.content
      if (!Array.isArray(content) || typeof content.some !== 'function') {
        throw new TypeError('content.some is not a function')
      }
      if (!content.some((block) => block.type === 'text' && typeof block.text === 'string')) {
        throw new TypeError('request message has no text block')
      }
      // OpenCode-backed routes reject requests without this routing metadata.
      if (typeof request.sessionId !== 'string' || !request.sessionId) {
        throw new TypeError('400: {"type":"MissingSessionID","message":"Request is missing x-opencode-session"}')
      }
      calls.push(request)
      const text = options.reply ? options.reply(request) : ''
      return (async function* () {
        if (text) yield { type: 'text-delta', text }
        yield { type: 'finish', reason: { kind: 'stop' } }
      })()
    },
  }
  // Cordis guards direct service properties unless the plugin declares
  // `inject`. Production code must read the optional LLM service via `ctx.get`.
  const ctx = {
    logger: null,
    get: (name) => name === 'llm' ? llm : undefined,
  }
  Object.defineProperty(ctx, 'llm', {
    get() { throw new Error('cannot get property "llm" without inject') },
  })
  const app = new SmartCourseApp(ctx, { dataDir })
  const handler = app.handler()
  const request = (url, method = 'POST', body) => new Promise((resolve, reject) => {
    const req = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))])
    req.url = url
    req.method = method
    let status = 0
    let headers = {}
    const timer = setTimeout(() => reject(new Error(`timeout ${method} ${url}`)), 5000)
    const res = {
      get headersSent() { return status !== 0 },
      writeHead(code, responseHeaders) { status = code; headers = responseHeaders },
      end(raw) { clearTimeout(timer); resolve({ status, headers, body: raw ? JSON.parse(raw) : undefined }) },
    }
    handler(req, res)
  })
  const call = async (action, body = {}, method = action === '/state' ? 'GET' : 'POST') => {
    const response = await request(`${API}${action}`, method, method === 'GET' ? undefined : body)
    return response
  }
  const ok = async (action, body) => {
    const response = await call(action, body)
    assert.equal(response.status, 200, `${action}: ${JSON.stringify(response.body)}`)
    return response.body
  }
  return { app, dataDir, calls, call, ok, cleanup: () => rm(dataDir, { recursive: true, force: true }) }
}

test('健康状态、课程 CRUD 与重启持久化', async () => {
  const server = await boot()
  try {
    const initial = await server.ok('/state')
    assert.equal(initial.courses.length, 0)
    assert.equal(initial.settings.ai.available, false)
    assert.deepEqual(initial.app.supportedExtensions, ['pdf', 'docx', 'txt', 'md', 'markdown'])
    const created = await server.ok('/courses/create', { title: '高等数学', subject: '数学', mode: 'study' })
    const id = created.courseId
    assert.equal(created.state.courses[0].mode, 'study')
    assert.equal((await server.call('/courses/create', { title: ' ', mode: 'study' })).status, 400)
    const updated = await server.ok('/courses/update', { courseId: id, title: '微积分基础', subject: '数学', mode: 'teach' })
    assert.equal(updated.state.courses[0].mode, 'teach')
    assert.equal(updated.state.courses[0].title, '微积分基础')
    await server.app.store.writeChain
    const saved = JSON.parse(await readFile(path.join(server.dataDir, 'db.json'), 'utf8'))
    assert.equal(saved.courses[0].title, '微积分基础')
    const changed = await server.ok('/settings/ai', { provider: '', model: '' })
    assert.equal(changed.state.settings.ai.configured, null)
  } finally { await server.cleanup() }
})

test('教材导入、章节识别、阅读、多范围生成、修改、进度与删除', async () => {
  const server = await boot()
  try {
    const courseId = (await server.ok('/courses/create', { title: '高等数学', subject: '数学', mode: 'study' })).courseId
    const encoded = Buffer.from(BOOK, 'utf8').toString('base64')
    const imported = await server.ok('/materials/import', { courseId, filename: '高等数学.txt', dataBase64: encoded })
    const course = imported.state.courses[0]
    assert.equal(course.materials.length, 1)
    const material = course.materials[0]
    assert.equal(material.format, 'txt')
    assert.ok(material.chapterCount >= 2)
    assert.equal(material.chapters[0].title, '第一章 集合与函数')
    assert.ok(material.chapters[0].charCount > 40)
    const materialId = imported.materialId
    const chapterId = material.chapters[0].id
    const read = await server.ok('/materials/read', { courseId, materialId, chapterId })
    assert.match(read.chapter.text, /定义域/)
    assert.equal(read.material.title, '高等数学')

    // 范围选择：只选择第一章，生成结果应带范围标签；本地降级仍有提示。
    const scope = { items: [{ materialId, chapterId }] }
    const plan = await server.ok('/plans/generate', { courseId, scope, sessions: 2, durationMinutes: 40, mode: 'teach' })
    const planArtifact = plan.artifact
    assert.equal(planArtifact.type, 'plan')
    assert.equal(planArtifact.mode, 'teach')
    assert.equal(planArtifact.generator, 'local')
    assert.match(planArtifact.notice, /没有可用的 AI 模型/)
    assert.ok(planArtifact.sessions.length >= 1)
    assert.match(planArtifact.scopeLabel, /第一章 集合与函数/)
    assert.ok(!planArtifact.scopeLabel.includes('第二章'))

    const guide = await server.ok('/guides/generate', { courseId, kind: 'lesson', scope, durationMinutes: 45, instructions: '强调函数定义' })
    assert.equal(guide.artifact.kind, 'lesson')
    assert.ok(guide.artifact.content.length > 100)
    assert.equal(guide.artifact.generator, 'local')
    const doc = await server.ok('/guides/generate', { courseId, kind: 'guide', scope, durationMinutes: 30, instructions: '' })
    assert.equal(doc.artifact.kind, 'guide')

    const unsupported = await server.call('/exams/generate', { courseId, scope, blueprint: [{ type: 'single', count: 2, score: 3 }], difficulty: 'basic', durationMinutes: 30, instructions: '' })
    assert.equal(unsupported.status, 409)
    assert.match(unsupported.body.error.message, /只支持填空题、简答题和论述题/)
    const blueprint = [{ type: 'fill', count: 2, score: 3 }, { type: 'short', count: 1, score: 2 }, { type: 'essay', count: 1, score: 4 }]
    const exam = await server.ok('/exams/generate', { courseId, scope, blueprint, difficulty: 'basic', durationMinutes: 50, instructions: '覆盖函数概念' })
    const examArtifact = exam.artifact
    assert.equal(examArtifact.type, 'exam')
    assert.equal(examArtifact.status, 'draft')
    assert.ok(examArtifact.sections.length >= 3)
    assert.ok(examArtifact.sections.some((section) => section.type === 'fill'))
    assert.ok(examArtifact.questionCount >= 3)
    assert.equal(examArtifact.generator, 'local')

    // 人工编辑：改标题、改一道题分值、删题，不应被生成蓝图裁掉。
    const edits = structuredClone(examArtifact.sections)
    edits[0].questions[0].stem = '（已编辑）函数的定义域指什么？'
    edits[0].questions[0].score = 6
    edits.pop()
    const editPayload = { title: '第一章过关卷', instructions: '闭卷。', durationMinutes: 60, sections: edits }
    const edited = await server.ok('/artifacts/update', { courseId, kind: 'exam', id: examArtifact.id, patch: editPayload })
    assert.equal(edited.artifact.title, '第一章过关卷')
    assert.equal(edited.artifact.questionCount, edits.flatMap((s) => s.questions).length)
    assert.equal(edited.artifact.edited, true)
    const savedQuestion = edited.artifact.sections.flatMap((s) => s.questions)[0]
    assert.equal(savedQuestion.stem, '（已编辑）函数的定义域指什么？')
    assert.equal(savedQuestion.score, 6)
    const finalized = await server.ok('/artifacts/update', { courseId, kind: 'exam', id: examArtifact.id, patch: { status: 'final' } })
    assert.equal(finalized.artifact.status, 'final')
    assert.equal(finalized.artifact.title, '第一章过关卷')
    const badExam = await server.call('/artifacts/update', { courseId, kind: 'exam', id: examArtifact.id, patch: { sections: [] } })
    assert.equal(badExam.status, 400)

    // 教案编辑与规划编辑（保留 id/范围/笔记）。
    await server.ok('/notes/save', { courseId, id: planArtifact.id, notes: '备课备注' })
    const planEdit = await server.ok('/artifacts/update', { courseId, kind: 'plan', id: planArtifact.id, patch: { title: '新学期规划', overview: '调整后的概览', sessions: planArtifact.sessions } })
    assert.equal(planEdit.artifact.title, '新学期规划')
    assert.equal(planEdit.artifact.notes, '备课备注')
    assert.equal(planEdit.artifact.scopeLabel, planArtifact.scopeLabel)
    const guideEdit = await server.ok('/artifacts/update', { courseId, kind: 'guide', id: guide.artifact.id, patch: { title: '修改后的教案', content: '# 修改后的正文\n\n请见教材。' } })
    assert.equal(guideEdit.artifact.title, '修改后的教案')
    assert.equal(guideEdit.artifact.edited, true)

    const done = await server.ok('/progress/set', { courseId, id: examArtifact.id, done: true })
    assert.equal(done.state.courses[0].progress[examArtifact.id].done, true)
    const notes = await server.ok('/notes/save', { courseId, id: examArtifact.id, notes: '考前再看' })
    assert.equal(notes.state.courses[0].exams[0].notes, '考前再看')

    // 删除教材后，旧范围生成应给出可操作的过期范围错误。
    await server.ok('/materials/delete', { courseId, materialId })
    const stale = await server.call('/plans/generate', { courseId, scope, sessions: 2, durationMinutes: 40 })
    assert.equal(stale.status, 400)
    assert.match(stale.body.error.message, /重新选择范围/)
    const second = await server.ok('/materials/import', { courseId, filename: '新教材.md', dataBase64: Buffer.from('# 第一章 导数\n\n导数刻画瞬时变化率。\n\n例：求 y=x² 的导数。\n\n# 第二章 积分\n\n积分刻画累积量。', 'utf8').toString('base64') })
    assert.equal(second.state.courses[0].materials.length, 1)
    const reread = await server.call('/materials/read', { courseId, materialId: materialId, chapterId })
    assert.equal(reread.status, 404)
  } finally { await server.cleanup() }
})

test('基于所选教材范围答疑：引用、清理、问答错误处理与通用模式', async () => {
  const server = await boot()
  try {
    const courseId = (await server.ok('/courses/create', { title: '数学答疑', subject: '数学', mode: 'study' })).courseId
    const noMaterial = await server.call('/ask', { courseId, question: '什么是函数？', mode: 'textbook' })
    assert.equal(noMaterial.status, 400)
    const general = await server.ok('/ask', { courseId, question: '给我一个复习建议', mode: 'general' })
    assert.equal(general.message.role, 'assistant')
    assert.ok(general.message.content.length > 0)
    assert.equal(general.message.generator, 'local')
    assert.match(general.message.content, /开放提问暂时无法生成回答/)
    assert.match(general.message.content, /配置 AI 模型/)
    assert.doesNotMatch(general.message.content, /所选教材范围内/)
    const noScope = await server.call('/ask', { courseId, question: '什么是函数？', mode: 'textbook' })
    assert.equal(noScope.status, 400)
    const imported = await server.ok('/materials/import', { courseId, filename: '函数.txt', dataBase64: Buffer.from(BOOK, 'utf8').toString('base64') })
    const material = imported.state.courses[0].materials[0]
    const scope = { items: [{ materialId: material.id, chapterId: material.chapters[0].id }] }
    const empty = await server.call('/ask', { courseId, question: '什么是函数？', mode: 'textbook', scope: { items: [] } })
    assert.equal(empty.status, 400)
    const answer = await server.ok('/ask', { courseId, question: '函数的定义域和值域是什么？', mode: 'textbook', scope })
    assert.equal(answer.message.role, 'assistant')
    assert.equal(answer.message.generator, 'local')
    assert.ok(answer.message.citations.length >= 1)
    assert.match(answer.message.citations[0].quote, /.+/)
    assert.ok(answer.message.citations[0].materialTitle)
    assert.ok(answer.state.courses[0].chats.length >= 4)
    const cleared = await server.ok('/chats/clear', { courseId })
    assert.equal(cleared.state.courses[0].chats.length, 0)
    const badQuestion = await server.call('/ask', { courseId, question: ' ', mode: 'general' })
    assert.equal(badQuestion.status, 400)
  } finally { await server.cleanup() }
})

test('使用已配置的 AI 路由生成可解析试卷，并校验模型选择', async () => {
  const reply = (request) => {
    const prompt = request.messages[0].content.map((block) => block.text || '').join('\n')
    if (request.system?.includes('严谨的教材结构编辑')) {
      return JSON.stringify({ chapters: [
        { title: '第一章 集合与函数', anchor: '集合是确定对象的总体。函数描述两个集合之间的对应关系。' },
        { title: '第二章 极限', anchor: '当自变量 x 无限趋近于 a 时，函数值 f(x) 无限趋近于常数 L，则称 L 为函数在 a 处的极限。' },
      ] })
    }
    return JSON.stringify({
      title: '函数小测',
      instructions: '注意审题。',
      sections: [
        { type: 'single', questions: [{ type: 'single', stem: 'f(x)=2x+1，f(3) 等于？', options: ['A. 6', 'B. 7', 'C. 8'], answer: 'B', score: 99, explanation: '代入计算。' }, { type: 'single', stem: '集合 A={1,2} 的子集个数？', options: ['A. 2', 'B. 3', 'C. 4', 'D. 5'], answer: 'C', score: 99 }] },
        { type: 'short', questions: [{ type: 'short', stem: '说明函数定义域的含义。', answer: '自变量的取值范围。', score: 1 }] },
      ],
    })
  }
  const server = await boot({ llm: true, reply })
  try {
    const courseId = (await server.ok('/courses/create', { title: '函数测试', mode: 'study' })).courseId
    const state = await server.ok('/state')
    assert.equal(state.settings.ai.available, true)
    assert.equal(state.settings.ai.selected.model, 'mock-text')
    const invalid = await server.call('/settings/ai', { provider: 'mock', model: 'not-exist' })
    assert.equal(invalid.status, 409)
    const selected = await server.ok('/settings/ai', { provider: 'mock', model: 'mock-text' })
    assert.equal(selected.state.settings.ai.configured.model, 'mock-text')
    const imported = await server.ok('/materials/import', { courseId, filename: '函数.txt', dataBase64: Buffer.from(BOOK, 'utf8').toString('base64') })
    const material = imported.state.courses[0].materials[0]
    assert.equal(material.outlineSource, 'ai')
    assert.equal(material.chapters.length, 2)
    assert.equal(material.chapters[0].title, '第一章 集合与函数')
    const firstChapter = await server.ok('/materials/read', { courseId, materialId: material.id, chapterId: material.chapters[0].id })
    assert.equal(firstChapter.chapter.text.includes('函数描述两个集合之间的对应关系'), true)
    const scope = { items: [{ materialId: material.id, chapterId: material.chapters[0].id }] }
    const exam = await server.ok('/exams/generate', { courseId, scope, blueprint: [{ type: 'single', count: 2, score: 3 }, { type: 'short', count: 1, score: 4 }], difficulty: 'advanced', durationMinutes: 40, instructions: '' })
    assert.equal(exam.artifact.generator, 'ai')
    assert.equal(exam.artifact.questionCount, 3)
    assert.equal(exam.artifact.totalScore, 10)
    assert.deepEqual(exam.artifact.sections.map((s) => s.questions.map((q) => q.score)), [[3, 3], [4]])
    assert.equal(exam.artifact.sections[0].questions[0].answer, 'B')
    assert.equal(server.calls.length, 2)
    assert.equal(server.calls[0].model, 'mock-text')
    assert.equal(server.calls[1].model, 'mock-text')
    assert.equal(server.calls[1].maxTokens, 20000)
    const prompt = server.calls[1].messages[0].content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('\n')
    assert.match(prompt, /集合/)
    assert.ok(!prompt.includes('第二章'))
  } finally { await server.cleanup() }
})

test('AI 可以重新识别已有教材的大纲，失败时原章节保持不变', async () => {
  let mode = 'ai'
  const reply = (request) => {
    assert.match(request.system, /严谨的教材结构编辑/)
    if (mode === 'bad') return JSON.stringify({ chapters: [{ title: '错误锚点', anchor: '这段原文完全不存在，不能用来切分章节内容' }] })
    return JSON.stringify({ chapters: [
      { title: '第一章 集合与函数', anchor: '集合是确定对象的总体。函数描述两个集合之间的对应关系。' },
      { title: '函数的定义域', anchor: '函数的定义域是自变量 x 的取值范围，值域是因变量 y 的取值范围。' },
      { title: '第二章 极限', anchor: '当自变量 x 无限趋近于 a 时，函数值 f(x) 无限趋近于常数 L，则称 L 为函数在 a 处的极限。' },
    ] })
  }
  const server = await boot({ llm: true, reply })
  try {
    const courseId = (await server.ok('/courses/create', { title: '重识别测试', mode: 'study' })).courseId
    const imported = await server.ok('/materials/import', { courseId, filename: '函数.txt', useAI: false, dataBase64: Buffer.from(BOOK, 'utf8').toString('base64') })
    const before = imported.state.courses[0].materials[0]
    assert.equal(before.outlineSource, 'rules')
    assert.equal(before.chapters.length, 2)
    const oldIds = before.chapters.map((chapter) => chapter.id)

    const reoutlined = await server.ok('/materials/outline', { courseId, materialId: before.id })
    assert.equal(reoutlined.outlineSource, 'ai')
    assert.equal(reoutlined.chapterCount, 3)
    const after = reoutlined.state.courses[0].materials[0]
    assert.equal(after.outlineSource, 'ai')
    assert.equal(after.chapters.length, 3)
    assert.deepEqual(after.chapters.map((chapter) => chapter.title), ['第一章 集合与函数', '函数的定义域', '第二章 极限'])
    assert.equal(after.chapters.some((chapter) => oldIds.includes(chapter.id)), false)
    const third = await server.ok('/materials/read', { courseId, materialId: before.id, chapterId: after.chapters[2].id })
    assert.match(third.chapter.text, /^当自变量 x 无限趋近于 a 时/)
    assert.ok(third.chapter.text.includes('练习：求极限'))

    mode = 'bad'
    const failed = await server.call('/materials/outline', { courseId, materialId: before.id })
    assert.equal(failed.status, 409)
    assert.match(failed.body.error.message, /原章节保持不变/)
    const unchanged = await server.ok('/state')
    const material = unchanged.courses[0].materials[0]
    assert.deepEqual(material.chapters.map((chapter) => chapter.id), after.chapters.map((chapter) => chapter.id))
    assert.equal(material.outlineSource, 'ai')
  } finally { await server.cleanup() }
})

test('没有可用模型时请求 AI 重识别会明确失败，且不破坏旧大纲', async () => {
  const server = await boot()
  try {
    const courseId = (await server.ok('/courses/create', { title: '无模型', mode: 'study' })).courseId
    const imported = await server.ok('/materials/import', { courseId, filename: '函数.txt', dataBase64: Buffer.from(BOOK, 'utf8').toString('base64') })
    const material = imported.state.courses[0].materials[0]
    const beforeIds = material.chapters.map((chapter) => chapter.id)
    const failed = await server.call('/materials/outline', { courseId, materialId: material.id })
    assert.equal(failed.status, 409)
    assert.match(failed.body.error.message, /尚未配置可用的 AI 模型/)
    const unchanged = await server.ok('/state')
    assert.deepEqual(unchanged.courses[0].materials[0].chapters.map((chapter) => chapter.id), beforeIds)
  } finally { await server.cleanup() }
})

test('生成预算跟随所选模型的上下文窗口，较小上下文也不会被高输出上限撑爆', async () => {
  const reply = () => JSON.stringify({
    title: '小测',
    instructions: '闭卷。',
    sections: [{ type: 'single', questions: [
      { type: 'single', stem: 'f(x)=2x，f(2)=?', options: ['A. 2', 'B. 4', 'C. 6', 'D. 8'], answer: 'B', explanation: '代入。' },
      { type: 'single', stem: '集合 {1,2} 有几个子集？', options: ['A. 2', 'B. 3', 'C. 4', 'D. 5'], answer: 'C', explanation: '2²=4。' },
    ] }],
  })
  const server = await boot({ llm: true, reply, resolveModel: async () => ({ context: { contextWindow: 16000 } }) })
  try {
    const limits = await server.app.generationLimits()
    assert.equal(limits.contextWindow, 16000)
    assert.equal(limits.sourceChars, 3520)
    assert.equal(limits.maxTokens, 7200)
    const courseId = (await server.ok('/courses/create', { title: '小上下文', mode: 'study' })).courseId
    const imported = await server.ok('/materials/import', { courseId, filename: '函数.txt', dataBase64: Buffer.from(BOOK, 'utf8').toString('base64'), useAI: false })
    const material = imported.state.courses[0].materials[0]
    const scope = { items: [{ materialId: material.id, chapterId: material.chapters[0].id }] }
    await server.ok('/exams/generate', { courseId, scope, blueprint: [{ type: 'single', count: 2, score: 5 }], difficulty: 'basic', durationMinutes: 30, instructions: '' })
    assert.equal(server.calls[0].maxTokens, 7200)
    assert.ok(server.calls[0].messages[0].content[0].text.length < 10000)
  } finally { await server.cleanup() }
})
