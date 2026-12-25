import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import os from 'node:os'
import path from 'node:path'
import {
  MAX_IMPORT_BYTES,
  SUPPORTED_EXTENSIONS,
  UserError,
  chapterMeta,
  detectChapters,
  extensionOf,
  extractText,
  newId,
} from './lib/materials.js'
import {
  answerQuestion,
  buildLocalExam,
  citationsFromAnswer,
  extractJsonObject,
  generateDoc,
  generateExam,
  generatePlan,
  normalizeBlueprint,
  normalizeExam,
  normalizeExamEdit,
  normalizePlan,
  normalizeType,
  resolveBlocks,
  retrievePassages,
  scopeLabel,
} from './lib/engine.js'
import { chaptersFromAiOutline, extractAiOutline } from './lib/outline.js'

export const name = 'smart-course'
export const inject = ['webServer']

const API_BASE = '/api/smart-course'
const APP_VERSION = '2.1.0'
const MAX_BODY_BYTES = 32 * 1024 * 1024
const DEFAULT_DATA_DIR = path.join(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'data', 'dsh-smart-course')

class NoModelError extends Error {
  constructor(message = '当前没有可用的 AI 模型') {
    super(message)
    this.name = 'NoModelError'
  }
}

function nowIso() {
  return new Date().toISOString()
}

function emptyDb() {
  return { version: 2, settings: { ai: null }, courses: [] }
}

function normalizeDb(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return emptyDb()
  const db = emptyDb()
  db.settings = raw.settings && typeof raw.settings === 'object' ? raw.settings : { ai: null }
  db.courses = Array.isArray(raw.courses) ? raw.courses.filter((course) => course && typeof course === 'object' && course.id) : []
  for (const course of db.courses) {
    course.title = String(course.title || '未命名课程')
    course.subject = String(course.subject || '')
    course.mode = course.mode === 'teach' ? 'teach' : 'study'
    course.materials = Array.isArray(course.materials) ? course.materials : []
    course.plans = Array.isArray(course.plans) ? course.plans : []
    course.guides = Array.isArray(course.guides) ? course.guides : []
    course.exams = Array.isArray(course.exams) ? course.exams : []
    course.chats = Array.isArray(course.chats) ? course.chats : []
    course.progress = course.progress && typeof course.progress === 'object' ? course.progress : {}
    course.createdAt ||= nowIso()
    course.updatedAt ||= course.createdAt
  }
  return db
}

/** Local JSON store. Large textbook text lives in separate files so note autosave stays cheap. */
export class SmartCourseStore {
  constructor(directory) {
    this.directory = directory
    this.file = path.join(directory, 'db.json')
    this.materialDir = path.join(directory, 'materials')
    this.db = emptyDb()
    this.cache = new Map()
    this.writeChain = Promise.resolve()
    this.writeCounter = 0
    this.logger = null
  }

  async init(logger = null) {
    this.logger = logger
    await mkdir(this.materialDir, { recursive: true })
    try {
      const raw = await readFile(this.file, 'utf8')
      this.db = normalizeDb(JSON.parse(raw))
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        const backup = `${this.file}.unreadable-${Date.now()}`
        try {
          await rename(this.file, backup)
          this.logger?.warn?.(`[smart-course] 数据文件无法读取，已保留备份：${backup}`)
        } catch {
          // If the file cannot be moved, keep it untouched and fail loudly.
          throw error
        }
      }
      this.db = emptyDb()
      await this.save()
    }
    return this
  }

  materialPath(id) {
    if (!/^[A-Za-z0-9_-]+$/.test(String(id))) throw new UserError('教材标识无效。')
    return path.join(this.materialDir, `${id}.json`)
  }

  async getMaterial(id) {
    if (this.cache.has(id)) return this.cache.get(id)
    try {
      const raw = await readFile(this.materialPath(id), 'utf8')
      const material = JSON.parse(raw)
      this.cache.set(id, material)
      return material
    } catch (error) {
      if (error?.code === 'ENOENT') return null
      throw error
    }
  }

  async putMaterial(material) {
    const target = this.materialPath(material.id)
    const temp = `${target}.tmp-${process.pid}-${Date.now()}`
    await writeFile(temp, JSON.stringify(material), 'utf8')
    await rename(temp, target)
    this.cache.set(material.id, material)
  }

  async removeMaterial(id) {
    this.cache.delete(id)
    try {
      await unlink(this.materialPath(id))
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }
  }

  save() {
    const run = async () => {
      this.writeCounter += 1
      const temp = `${this.file}.tmp-${process.pid}-${this.writeCounter}`
      await writeFile(temp, JSON.stringify(this.db), 'utf8')
      await rename(temp, this.file)
    }
    const next = this.writeChain.catch(() => {}).then(run)
    this.writeChain = next
    return next
  }
}

function badRequest(message, code = 'BAD_REQUEST', status = 400) {
  return new UserError(message, code, status)
}

function outlineFailureReason(error) {
  const text = String(error?.message || error || '未知原因').replace(/\s+/g, ' ').trim()
  if (/timeout|timed out|超时/i.test(text)) return '请求超时'
  if (/token|length|context|too (?:large|long)|上限|长度/i.test(text)) return '模型的回答空间不足'
  return text.length > 80 ? `${text.slice(0, 80)}…` : text
}

function clampInt(value, min, max, fallback) {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.max(min, Math.min(max, Math.round(number)))
}

function textField(value, max, message, { required = false } = {}) {
  const text = String(value ?? '').replace(/\r\n?/g, '\n').trim()
  if (required && !text) throw badRequest(message)
  if (text.length > max) throw badRequest(`内容过长，最多 ${max} 个字符。`)
  return text
}

function findCourse(db, courseId) {
  const course = db.courses.find((entry) => entry.id === String(courseId || ''))
  if (!course) throw badRequest('找不到这门课程，可能已经被删除。', 'COURSE_NOT_FOUND', 404)
  return course
}

function findArtifact(course, kind, id) {
  const map = { plan: 'plans', guide: 'guides', lesson: 'guides', exam: 'exams' }
  const listName = map[kind]
  if (!listName) throw badRequest('不支持的内容类型。')
  const list = course[listName]
  const index = list.findIndex((entry) => entry.id === String(id || ''))
  if (index < 0) throw badRequest('找不到要操作的内容，可能已经被删除。', 'ARTIFACT_NOT_FOUND', 404)
  return { list, index, artifact: list[index], listName }
}

function allArtifacts(course) {
  return [...course.plans, ...course.guides, ...course.exams]
}

function touch(course) {
  course.updatedAt = nowIso()
}

async function readJsonBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new UserError('一次提交的内容过大。请减少同时导入的文件数量或分次提交。', 'PAYLOAD_TOO_LARGE', 413)
    chunks.push(chunk)
  }
  if (size === 0) return {}
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object')
    return parsed
  } catch {
    throw new UserError('请求格式无效。', 'BAD_JSON', 400)
  }
}

function sendJson(res, status, payload) {
  if (res.headersSent) return
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  res.end(JSON.stringify(payload))
}

function messagePreview(error, status) {
  if (status < 500) return error.message
  const detail = String(error?.message || '未知错误').replace(/\s+/g, ' ').slice(0, 240)
  return `处理请求时发生了意外：${detail}`
}

/** The host-side application. All methods operate on one local, single-user store. */
export class SmartCourseApp {
  constructor(ctx, config = {}) {
    this.ctx = ctx
    this.config = config || {}
    this.logger = ctx.logger ?? null
    this.dataDir = this.config.dataDir || process.env.DSH_SMART_COURSE_DATA_DIR || DEFAULT_DATA_DIR
    this.store = new SmartCourseStore(this.dataDir)
    this.aiCache = { at: 0, candidates: [] }
    // Some DSH routes (notably OpenCode-backed ones) require a routing
    // session id. These are one-shot calls, but sharing one opaque id for the
    // lifetime of this app keeps the route's conversation affinity stable.
    this.aiSessionId = `smartcourse_${randomUUID()}`
    this.ready = this.store.init(this.logger)
  }

  /** Build the API handler; exported separately for tests. */
  handler() {
    return (req, res) => {
      this.handle(req, res).catch((error) => {
        const status = Number(error?.status) || 500
        if (status >= 500) this.logger?.warn?.(`[smart-course] ${error?.stack || error}`)
        sendJson(res, status, { error: { message: messagePreview(error, status), code: error?.code || 'INTERNAL_ERROR' } })
      })
    }
  }

  async handle(req, res) {
    await this.ready
    const pathname = new URL(req.url || '/', 'http://smart-course.local').pathname
    let action = pathname.startsWith(API_BASE) ? pathname.slice(API_BASE.length) : pathname
    if (!action.startsWith('/')) action = `/${action}`
    if (action.length > 1) action = action.replace(/\/+$/, '')
    if (req.method === 'GET' && (action === '/state' || action === '/')) {
      sendJson(res, 200, await this.getState())
      return
    }
    if (req.method !== 'POST') throw badRequest('不支持的请求方法。', 'METHOD_NOT_ALLOWED', 405)
    const body = await readJsonBody(req)
    let payload
    switch (action) {
      case '/courses/create': payload = await this.createCourse(body); break
      case '/courses/update': payload = await this.updateCourse(body); break
      case '/courses/delete': payload = await this.deleteCourse(body); break
      case '/materials/import': payload = await this.importMaterial(body); break
      case '/materials/outline': payload = await this.reoutlineMaterial(body); break
      case '/materials/delete': payload = await this.deleteMaterial(body); break
      case '/materials/read': payload = await this.readMaterialChapter(body); break
      case '/plans/generate': payload = await this.generatePlanArtifact(body); break
      case '/guides/generate': payload = await this.generateGuideArtifact(body); break
      case '/exams/generate': payload = await this.generateExamArtifact(body); break
      case '/ask': payload = await this.ask(body); break
      case '/chats/clear': payload = await this.clearChat(body); break
      case '/artifacts/update': payload = await this.updateArtifact(body); break
      case '/artifacts/delete': payload = await this.deleteArtifact(body); break
      case '/notes/save': payload = await this.saveNotes(body); break
      case '/progress/set': payload = await this.setProgress(body); break
      case '/settings/ai': payload = await this.setAiSettings(body); break
      case '/settings/ai/refresh': payload = await this.refreshAiSettings(); break
      default: throw badRequest('接口不存在。', 'NOT_FOUND', 404)
    }
    sendJson(res, 200, payload)
  }

  invalidateAi() {
    this.aiCache = { at: 0, candidates: [] }
  }

  async refreshAiSettings() {
    this.invalidateAi()
    return { state: await this.getState() }
  }

  async refreshCandidates(force = false) {
    if (!force && Date.now() - this.aiCache.at < 10_000) return this.aiCache.candidates
    // `llm` is an optional Host service. `ctx.get()` reads it without
    // declaring a hard dependency, so the plugin still loads in offline
    // profiles and when the model service is not mounted.
    const llm = typeof this.ctx.get === 'function' ? this.ctx.get('llm') : undefined
    const candidates = []
    if (llm && typeof llm.listProviders === 'function' && typeof llm.listModels === 'function') {
      try {
        const providers = llm.listProviders()
        for (const provider of providers || []) {
          try {
            const models = await llm.listModels(provider.id)
            for (const model of models || []) {
              if (!model?.id) continue
              if (Array.isArray(model.inputModalities) && !model.inputModalities.includes('text')) continue
              if (candidates.some((entry) => entry.provider === provider.id && entry.model === model.id)) continue
              candidates.push({
                provider: provider.id,
                providerName: provider.name || provider.id,
                model: model.id,
                name: model.name || model.id,
                description: model.description || '',
              })
            }
          } catch (error) {
            this.logger?.debug?.(`[smart-course] 读取 ${provider.id} 的模型列表失败：${error?.message || error}`)
          }
        }
      } catch (error) {
        this.logger?.debug?.(`[smart-course] 读取 AI 路由失败：${error?.message || error}`)
      }
    }
    this.aiCache = { at: Date.now(), candidates }
    return candidates
  }

  async resolveAi() {
    const candidates = await this.refreshCandidates()
    if (candidates.length === 0) return null
    const saved = this.store.db.settings.ai
    if (saved?.provider && saved?.model) {
      return candidates.find((entry) => entry.provider === saved.provider && entry.model === saved.model) || candidates[0]
    }
    return candidates[0]
  }

  async aiStatus() {
    const candidates = await this.refreshCandidates()
    const selected = await this.resolveAi()
    const saved = this.store.db.settings.ai || null
    return {
      available: candidates.length > 0,
      selected: selected ? { provider: selected.provider, model: selected.model, name: selected.name, providerName: selected.providerName } : null,
      configured: saved,
      staleSelection: Boolean(saved && !candidates.some((entry) => entry.provider === saved.provider && entry.model === saved.model)),
      candidates,
      note: '生成时会自动带上所选教材范围；教材范围较小时回答更聚焦。',
    }
  }

  /**
   * Read the selected route's actual context window instead of assuming every
   * model can take a whole textbook. The budget leaves room for the response
   * and for the model's reasoning tokens.
   */
  async generationLimits() {
    let contextWindow = 128000
    let defaultMaxTokens = 0
    try {
      const ai = await this.resolveAi()
      const llm = typeof this.ctx.get === 'function' ? this.ctx.get('llm') : undefined
      if (ai && typeof llm?.resolveModel === 'function') {
        const info = await llm.resolveModel(ai.provider, ai.model)
        const context = Number(info?.context?.contextWindow)
        if (Number.isFinite(context) && context >= 2048) contextWindow = context
        const routeLimit = Number(info?.defaultMaxTokens)
        if (Number.isFinite(routeLimit) && routeLimit >= 512) defaultMaxTokens = routeLimit
      }
    } catch (error) {
      this.logger?.debug?.(`[smart-course] 读取模型上下文上限失败：${error?.message || error}`)
    }
    const contextCeiling = Math.max(1024, Math.floor(contextWindow * 0.45))
    return {
      contextWindow,
      sourceChars: Math.max(2000, Math.min(220000, Math.floor(contextWindow * 0.22))),
      maxTokens: Math.min(defaultMaxTokens || contextCeiling, contextCeiling),
    }
  }

  /** Compatible callAI adapter for the generation engine. */
  async callAI(request) {
    const ai = await this.resolveAi()
    if (!ai) throw new NoModelError('当前没有可用的 AI 模型，请先在设置中检查模型连接')
    const controller = new AbortController()
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, 300_000)
    let text = ''
    let finish = null
    try {
      const llm = typeof this.ctx.get === 'function' ? this.ctx.get('llm') : undefined
      if (typeof llm?.stream !== 'function') {
        throw new NoModelError('当前没有可用的 AI 模型，请先在设置中检查模型连接')
      }
      const stream = llm.stream({
        provider: ai.provider,
        model: ai.model,
        system: request.system,
        // DSH's request messages use typed content blocks, not a bare string.
        // A string here fails inside the LLM runtime before any request is sent.
        messages: [{ role: 'user', content: [{ type: 'text', text: request.user }] }],
        sessionId: this.aiSessionId,
        temperature: request.temperature,
        maxTokens: request.maxTokens,
        signal: controller.signal,
      })
      for await (const chunk of stream) {
        if (!chunk) continue
        if (chunk.type === 'text-delta') text += chunk.text
        else if (chunk.type === 'finish') finish = chunk.reason
      }
    } catch (error) {
      if (timedOut) throw new Error('AI 生成超时（300 秒）')
      throw error
    } finally {
      clearTimeout(timer)
    }
    if (finish?.kind === 'error') throw new Error(finish.failure?.message || 'AI 服务返回错误')
    if (finish?.kind === 'aborted') throw new Error('AI 请求已中止')
    if (finish?.kind === 'max-tokens') throw new Error('模型输出达到长度上限，内容可能不完整')
    if (!text.trim()) throw new Error('AI 模型没有返回内容')
    return { text, model: ai.name, provider: ai.providerName }
  }

  async getState() {
    const db = this.store.db
    return {
      app: { name: 'dsh-smart-course', version: APP_VERSION, supportsOcr: false, supportedExtensions: SUPPORTED_EXTENSIONS },
      settings: { ai: await this.aiStatus() },
      courses: db.courses,
    }
  }

  async createCourse(body) {
    const title = textField(body.title, 80, '请填写课程名称。', { required: true }) || '未命名课程'
    const subject = textField(body.subject, 40, '学科名称过长。')
    const mode = body.mode === 'teach' ? 'teach' : 'study'
    const now = nowIso()
    const course = {
      id: newId('course'),
      title,
      subject,
      mode,
      createdAt: now,
      updatedAt: now,
      materials: [],
      plans: [],
      guides: [],
      exams: [],
      chats: [],
      progress: {},
    }
    this.store.db.courses.unshift(course)
    await this.store.save()
    return { state: await this.getState(), courseId: course.id }
  }

  async updateCourse(body) {
    const course = findCourse(this.store.db, body.courseId ?? body.id)
    if (body.title !== undefined) course.title = textField(body.title, 80, '请填写课程名称。', { required: true })
    if (body.subject !== undefined) course.subject = textField(body.subject, 40, '学科名称过长。')
    if (body.mode !== undefined) {
      if (!['study', 'teach'].includes(body.mode)) throw badRequest('培养方向无效。')
      course.mode = body.mode
    }
    touch(course)
    await this.store.save()
    return { state: await this.getState() }
  }

  async deleteCourse(body) {
    const db = this.store.db
    const course = findCourse(db, body.courseId ?? body.id)
    db.courses = db.courses.filter((entry) => entry.id !== course.id)
    await this.store.save()
    for (const material of course.materials) {
      try {
        await this.store.removeMaterial(material.id)
      } catch (error) {
        this.logger?.warn?.(`[smart-course] 删除教材文件失败：${error?.message || error}`)
      }
    }
    return { state: await this.getState() }
  }

  async importMaterial(body) {
    const course = findCourse(this.store.db, body.courseId)
    const filename = path.basename(String(body.filename || '').replace(/\\/g, '/')).slice(0, 180)
    if (!filename) throw badRequest('缺少文件名。')
    let base64 = String(body.dataBase64 || '')
    const comma = base64.indexOf(',')
    if (base64.startsWith('data:') && comma >= 0) base64 = base64.slice(comma + 1)
    base64 = base64.replace(/\s+/g, '')
    if (!base64) throw badRequest('文件内容为空。')
    if (Math.ceil(base64.length * 3 / 4) > MAX_IMPORT_BYTES + 1024) throw badRequest('单个教材文件不能超过 20 MB。请按章节拆分后再导入。', 'TOO_LARGE', 413)
    let buffer
    try {
      buffer = Buffer.from(base64, 'base64')
    } catch {
      throw badRequest('文件内容编码无效。')
    }
    if (buffer.length === 0) throw badRequest('文件内容为空。')
    const ext = extensionOf(filename)
    const text = await extractText(buffer, filename)
    const useAI = body.useAI !== false
    let chapters
    let outlineSource = 'rules'
    let outlineModel = ''
    let outlineWarning = null
    const ai = useAI ? await this.resolveAi() : null
    if (useAI && ai) {
      try {
        const limits = await this.generationLimits()
        const ier = await extractAiOutline(text, (request) => this.callAI(request), { limits })
        chapters = chaptersFromAiOutline(text, ier.entries)
        outlineSource = 'ai'
        outlineModel = ai.name || ai.model || ''
        if (ier.unresolved > 0) outlineWarning = `AI 大纲中有 ${ier.unresolved} 个锚点未能在原文中定位，已按可确认的章节切分；建议检查章节目录。`
      } catch (error) {
        this.logger?.warn?.(`[smart-course] AI 章节识别失败，已回退到规则识别：${error?.message || error}`)
        chapters = detectChapters(text, filename)
        outlineWarning = `AI 识别章节没有成功（${outlineFailureReason(error)}），已自动使用规则识别；可在教材页重新尝试。`
      }
    } else {
      chapters = detectChapters(text, filename)
      if (useAI && !ai) outlineWarning = '尚未配置可用的 AI 模型，已使用规则识别章节；配置后可在教材页重新识别。'
    }
    if (chapters.length === 0) throw badRequest('没有从文件中识别出可学习的内容。')
    const normalizedChapters = chapters.map((chapter) => ({ id: chapter.id || newId('ch'), title: chapter.title, text: chapter.text }))
    const id = newId('mat')
    const title = textField(body.title || path.parse(filename).name || '未命名教材', 100, '教材名称过长。') || '未命名教材'
    const meta = normalizedChapters.map(chapterMeta)
    const totalChars = meta.reduce((sum, chapter) => sum + chapter.charCount, 0)
    const createdAt = nowIso()
    const materialMeta = {
      id,
      title,
      filename,
      format: ext,
      size: buffer.length,
      charCount: totalChars,
      estimatedMinutes: Math.max(1, Math.round(totalChars / 350)),
      chapterCount: meta.length,
      chapters: meta,
      outlineSource,
      outlineModel,
      outlineUpdatedAt: nowIso(),
      outlineWarning,
      createdAt,
    }
    // Keep the normalized source text for later outline re-extraction. Older
    // material files only have chapters; re-outline can rebuild text from them.
    await this.store.putMaterial({ id, title, filename, format: ext, createdAt, sourceText: text, outlineSource, outlineModel, outlineWarning, chapters: normalizedChapters })
    course.materials.push(materialMeta)
    touch(course)
    try {
      await this.store.save()
    } catch (error) {
      course.materials = course.materials.filter((entry) => entry.id !== id)
      await this.store.removeMaterial(id).catch(() => {})
      throw error
    }
    return { state: await this.getState(), materialId: id }
  }

  async reoutlineMaterial(body) {
    const course = findCourse(this.store.db, body.courseId)
    const materialId = String(body.materialId || body.id || '')
    const material = (course.materials || []).find((entry) => entry.id === materialId)
    if (!material) throw badRequest('这本教材已不在课程中，可能已被移除。', 'MATERIAL_NOT_FOUND', 404)
    const stored = await this.store.getMaterial(materialId)
    if (!stored) throw badRequest('找不到教材原文，可能需要重新导入。', 'MATERIAL_NOT_FOUND', 404)
    const source = typeof stored.sourceText === 'string' && stored.sourceText.trim()
      ? stored.sourceText
      : (stored.chapters || []).map((chapter) => `${chapter.title || ''}\n${chapter.text || ''}`).join('\n\n')
    const useAI = body.useAI !== false
    let chapters
    let sourceLabel = 'rules'
    let model = ''
    let warning = null
    if (useAI) {
      const ai = await this.resolveAi()
      if (!ai) throw badRequest('尚未配置可用的 AI 模型。请先在页头连接模型，再重新识别大纲；本次没有改动原章节。', 'NO_AI_MODEL', 409)
      try {
        const limits = await this.generationLimits()
        const ier = await extractAiOutline(source, (request) => this.callAI(request), { limits })
        chapters = chaptersFromAiOutline(source, ier.entries)
        sourceLabel = 'ai'
        model = ai.name || ai.model || ''
        if (ier.unresolved > 0) warning = `AI 大纲中有 ${ier.unresolved} 个锚点未能在原文中定位，已按可确认的章节切分；建议检查章节目录后重试。`
      } catch (error) {
        this.logger?.warn?.(`[smart-course] 重新识别教材大纲失败：${error?.message || error}`)
        throw badRequest(`AI 重新识别没有成功：${outlineFailureReason(error)}。原章节保持不变，请稍后重试。`, 'AI_OUTLINE_FAILED', 409)
      }
    } else {
      chapters = detectChapters(source, material.title)
    }
    if (chapters.length === 0) throw badRequest('没有识别出可学习的章节。原章节保持不变。', 'AI_OUTLINE_EMPTY', 409)
    const normalizedChapters = chapters.map((chapter) => ({ id: chapter.id || newId('ch'), title: chapter.title, text: chapter.text }))
    const meta = normalizedChapters.map(chapterMeta)
    const totalChars = meta.reduce((sum, chapter) => sum + chapter.charCount, 0)
    const oldStored = stored
    const oldMeta = { ...material }
    const updatedStored = { ...stored, sourceText: source, outlineSource: sourceLabel, outlineModel: model, outlineWarning: warning, chapters: normalizedChapters }
    await this.store.putMaterial(updatedStored)
    Object.assign(material, {
      chapterCount: meta.length,
      chapters: meta,
      charCount: totalChars,
      estimatedMinutes: Math.max(1, Math.round(totalChars / 350)),
      outlineSource: sourceLabel,
      outlineModel: model,
      outlineUpdatedAt: nowIso(),
      outlineWarning: warning,
    })
    touch(course)
    try {
      await this.store.save()
    } catch (error) {
      Object.assign(material, oldMeta)
      await this.store.putMaterial(oldStored).catch(() => {})
      throw error
    }
    return { state: await this.getState(), materialId, outlineSource: sourceLabel, outlineWarning: warning, chapterCount: meta.length }
  }

  async deleteMaterial(body) {
    const course = findCourse(this.store.db, body.courseId)
    const id = String(body.materialId || body.id || '')
    const material = course.materials.find((entry) => entry.id === id)
    if (!material) throw badRequest('找不到这本教材，可能已经被删除。', 'MATERIAL_NOT_FOUND', 404)
    course.materials = course.materials.filter((entry) => entry.id !== id)
    touch(course)
    await this.store.save()
    try {
      await this.store.removeMaterial(id)
    } catch (error) {
      this.logger?.warn?.(`[smart-course] 删除教材文件失败：${error?.message || error}`)
    }
    return { state: await this.getState() }
  }

  async generatePlanArtifact(body) {
    const course = findCourse(this.store.db, body.courseId)
    const sessions = Number(body.sessions)
    if (!Number.isInteger(sessions) || sessions < 1 || sessions > 12) throw badRequest('课次数需要是 1 到 12 之间的整数。')
    const durationMinutes = clampInt(body.durationMinutes, 15, 180, 45)
    const mode = body.mode === 'study' || body.mode === 'teach' ? body.mode : course.mode
    const existing = body.replaceId ? findArtifact(course, 'plan', body.replaceId).artifact : null
    const blocks = await resolveBlocks(course, body.scope, (id) => this.store.getMaterial(id))
    const label = scopeLabel(blocks)
    const spec = { courseTitle: course.title, mode, sessions, durationMinutes, scopeLabel: label }
    const limits = await this.generationLimits()
    const result = await generatePlan({ spec, blocks, callAI: (request) => this.callAI(request), limits })
    const now = nowIso()
    let old = null
    if (body.replaceId) old = findArtifact(course, 'plan', body.replaceId).artifact
    const artifact = {
      ...result.data,
      id: old?.id || newId('plan'),
      type: 'plan',
      scopeLabel: label,
      generator: result.generator,
      model: result.model || '',
      notice: result.notice || null,
      notes: old?.notes || '',
      edited: false,
      createdAt: old?.createdAt || now,
      updatedAt: now,
    }
    delete artifact.requestedSessions
    if (old) course.plans[course.plans.indexOf(old)] = artifact
    else course.plans.unshift(artifact)
    course.progress[artifact.id] = { done: false, updatedAt: now }
    touch(course)
    await this.store.save()
    return { state: await this.getState(), artifact }
  }

  async generateGuideArtifact(body) {
    const course = findCourse(this.store.db, body.courseId)
    if (!['guide', 'lesson'].includes(body.kind)) throw badRequest('文档类型无效。')
    const kind = body.kind
    const durationMinutes = clampInt(body.durationMinutes, 15, 180, 45)
    const instructions = textField(body.instructions, 500, '补充要求过长。')
    const existing = body.replaceId ? findArtifact(course, kind, body.replaceId).artifact : null
    const blocks = await resolveBlocks(course, body.scope, (id) => this.store.getMaterial(id))
    const label = scopeLabel(blocks)
    const spec = { kind, courseTitle: course.title, durationMinutes, instructions, scopeLabel: label }
    const limits = await this.generationLimits()
    const result = await generateDoc({ spec, blocks, callAI: (request) => this.callAI(request), limits })
    const now = nowIso()
    let old = null
    if (body.replaceId) old = findArtifact(course, kind, body.replaceId).artifact
    const artifact = {
      id: old?.id || newId(kind),
      type: kind,
      kind,
      title: `${course.title} · ${kind === 'lesson' ? '教案' : '学习讲义'}`.slice(0, 90),
      content: result.data.content,
      durationMinutes,
      scopeLabel: label,
      generator: result.generator,
      model: result.model || '',
      notice: result.notice || null,
      notes: old?.notes || '',
      edited: false,
      createdAt: old?.createdAt || now,
      updatedAt: now,
    }
    if (old) course.guides[course.guides.indexOf(old)] = artifact
    else course.guides.unshift(artifact)
    course.progress[artifact.id] = { done: false, updatedAt: now }
    touch(course)
    await this.store.save()
    return { state: await this.getState(), artifact }
  }

  async generateExamArtifact(body) {
    const course = findCourse(this.store.db, body.courseId)
    const blueprint = normalizeBlueprint(body.blueprint)
    const difficulty = ['basic', 'medium', 'advanced'].includes(body.difficulty) ? body.difficulty : 'medium'
    const durationMinutes = clampInt(body.durationMinutes, 15, 180, 60)
    const instructions = textField(body.instructions, 500, '补充要求过长。')
    const existing = body.replaceId ? findArtifact(course, 'exam', body.replaceId).artifact : null
    const blocks = await resolveBlocks(course, body.scope, (id) => this.store.getMaterial(id))
    const label = scopeLabel(blocks)
    const spec = { courseTitle: course.title, blueprint, difficulty, durationMinutes, instructions, scopeLabel: label }
    const limits = await this.generationLimits()
    const result = await generateExam({ spec, blocks, callAI: (request) => this.callAI(request), limits })
    const now = nowIso()
    let old = null
    if (body.replaceId) old = findArtifact(course, 'exam', body.replaceId).artifact
    const artifact = {
      ...result.data,
      id: old?.id || newId('exam'),
      type: 'exam',
      difficulty,
      scopeLabel: label,
      status: 'draft',
      generator: result.generator,
      model: result.model || '',
      notice: result.notice || null,
      notes: old?.notes || '',
      edited: false,
      createdAt: old?.createdAt || now,
      updatedAt: now,
    }
    if (old) course.exams[course.exams.indexOf(old)] = artifact
    else course.exams.unshift(artifact)
    course.progress[artifact.id] = { done: false, updatedAt: now }
    touch(course)
    await this.store.save()
    return { state: await this.getState(), artifact }
  }

  async ask(body) {
    const course = findCourse(this.store.db, body.courseId)
    const question = textField(body.question, 2000, '请输入问题。', { required: true })
    const mode = body.mode === 'general' ? 'general' : 'textbook'
    let blocks = []
    if (course.materials.length > 0 && (mode === 'textbook' || body.scope !== undefined)) {
      if (mode === 'textbook' && (!body.scope || body.scope.all !== true) && Array.isArray(body.scope?.items) && body.scope.items.length === 0) {
        throw badRequest('还没有选择教材范围，请先选择要参考的教材或章节。', 'SCOPE_EMPTY')
      }
      blocks = await resolveBlocks(course, body.scope, (id) => this.store.getMaterial(id))
    } else if (mode === 'textbook') {
      throw badRequest('还没有可以引用的教材，请先导入教材，或切换到通用问答。', 'NO_MATERIAL')
    }
    const userMessage = {
      id: newId('msg'),
      role: 'user',
      content: question,
      mode,
      scopeLabel: blocks.length > 0 ? scopeLabel(blocks) : '',
      createdAt: nowIso(),
    }
    course.chats.push(userMessage)
    if (course.chats.length > 200) course.chats.splice(0, course.chats.length - 200)
    touch(course)
    await this.store.save()

    const passages = retrievePassages(blocks, question, 4)
    const result = await answerQuestion({
      question,
      passages,
      mode,
      callAI: (request) => this.callAI(request),
    })
    const assistantMessage = {
      id: newId('msg'),
      role: 'assistant',
      content: result.answer,
      citations: result.citations || [],
      generator: result.generator,
      model: result.model || '',
      notice: result.notice || null,
      mode,
      scopeLabel: blocks.length > 0 ? scopeLabel(blocks) : '',
      createdAt: nowIso(),
    }
    course.chats.push(assistantMessage)
    if (course.chats.length > 200) course.chats.splice(0, course.chats.length - 200)
    touch(course)
    await this.store.save()
    return { state: await this.getState(), message: assistantMessage }
  }

  async readMaterialChapter(body) {
    const course = findCourse(this.store.db, body.courseId)
    const materialId = String(body.materialId || '')
    const material = (course.materials || []).find((entry) => entry.id === materialId)
    if (!material) throw badRequest('这本教材已不在课程中，可能已被移除。', 'MATERIAL_NOT_FOUND', 404)
    const stored = await this.store.getMaterial(materialId)
    if (!stored) throw badRequest('找不到教材原文，可能已被移除。', 'MATERIAL_NOT_FOUND', 404)
    const chapter = (stored.chapters || []).find((entry) => entry.id === String(body.chapterId || ''))
    if (!chapter) throw badRequest('找不到这个章节，教材可能已重新导入。', 'CHAPTER_NOT_FOUND', 404)
    return {
      material: { id: material.id, title: material.title },
      chapter: { id: chapter.id, title: chapter.title, text: chapter.text },
    }
  }

  async clearChat(body) {
    const course = findCourse(this.store.db, body.courseId)
    course.chats = []
    touch(course)
    await this.store.save()
    return { state: await this.getState() }
  }

  async updateArtifact(body) {
    const course = findCourse(this.store.db, body.courseId)
    const { artifact, list, index, listName } = findArtifact(course, body.kind, body.id)
    const patch = body.patch && typeof body.patch === 'object' ? body.patch : {}
    const now = nowIso()
    let updated = artifact
    if (listName === 'plans') {
      const sessions = Array.isArray(patch.sessions) ? patch.sessions : artifact.sessions
      const normalized = normalizePlan({
        title: patch.title ?? artifact.title,
        overview: patch.overview ?? artifact.overview,
        sessions,
      }, { mode: artifact.mode, courseTitle: course.title, durationMinutes: artifact.sessions?.[0]?.durationMinutes || 45 })
      updated = {
        ...artifact,
        ...normalized,
        id: artifact.id,
        type: 'plan',
        scopeLabel: artifact.scopeLabel,
        generator: artifact.generator,
        model: artifact.model,
        notice: artifact.notice,
        notes: artifact.notes || '',
        createdAt: artifact.createdAt,
        updatedAt: now,
        edited: true,
      }
    } else if (listName === 'guides') {
      const title = patch.title !== undefined ? textField(patch.title, 90, '标题过长。', { required: true }) : artifact.title
      let content = artifact.content
      let changed = false
      if (patch.content !== undefined) {
        content = String(patch.content ?? '').replace(/\r\n?/g, '\n').trim()
        if (!content) throw badRequest('正文不能为空。')
        if (content.length > 200000) throw badRequest('正文过长，最多 200000 个字符。')
        changed = content !== artifact.content
      }
      if (title !== artifact.title) changed = true
      updated = { ...artifact, title, content, updatedAt: now, edited: Boolean(artifact.edited || changed) }
    } else {
      const contentKeys = ['title', 'instructions', 'durationMinutes', 'sections']
      const hasContentPatch = contentKeys.some((key) => patch[key] !== undefined)
      if (hasContentPatch) {
        const normalized = normalizeExamEdit({
          title: patch.title ?? artifact.title,
          instructions: patch.instructions ?? artifact.instructions,
          durationMinutes: patch.durationMinutes ?? artifact.durationMinutes,
          sections: patch.sections ?? artifact.sections,
        }, artifact)
        updated = {
          ...artifact,
          ...normalized,
          id: artifact.id,
          type: 'exam',
          difficulty: artifact.difficulty,
          scopeLabel: artifact.scopeLabel,
          status: 'draft',
          generator: artifact.generator,
          model: artifact.model,
          notice: artifact.notice,
          notes: artifact.notes || '',
          createdAt: artifact.createdAt,
          updatedAt: now,
          edited: true,
        }
        course.progress[artifact.id] = { done: false, updatedAt: now }
      } else if (patch.status !== undefined) {
        if (!['draft', 'final'].includes(patch.status)) throw badRequest('试卷状态无效。')
        updated = { ...artifact, status: patch.status, updatedAt: now }
      }
    }
    list[index] = updated
    touch(course)
    await this.store.save()
    return { state: await this.getState(), artifact: updated }
  }

  async deleteArtifact(body) {
    const course = findCourse(this.store.db, body.courseId)
    const { list, index, artifact } = findArtifact(course, body.kind, body.id)
    list.splice(index, 1)
    delete course.progress[artifact.id]
    touch(course)
    await this.store.save()
    return { state: await this.getState() }
  }

  async saveNotes(body) {
    const course = findCourse(this.store.db, body.courseId)
    const id = String(body.id || '')
    const artifact = allArtifacts(course).find((entry) => entry.id === id)
    if (!artifact) throw badRequest('找不到要保存笔记的内容，可能已经被删除。', 'ARTIFACT_NOT_FOUND', 404)
    const notes = String(body.notes ?? '').replace(/\r\n?/g, '\n')
    if (notes.length > 50000) throw badRequest('笔记过长，最多 50000 个字符。')
    if ((artifact.notes || '') !== notes) {
      artifact.notes = notes
      artifact.updatedAt = nowIso()
      touch(course)
      await this.store.save()
    }
    return { state: await this.getState() }
  }

  async setProgress(body) {
    const course = findCourse(this.store.db, body.courseId)
    const id = String(body.id || '')
    const artifact = allArtifacts(course).find((entry) => entry.id === id)
    if (!artifact) throw badRequest('找不到要标记的内容，可能已经被删除。', 'ARTIFACT_NOT_FOUND', 404)
    const now = nowIso()
    course.progress[id] = { done: Boolean(body.done), updatedAt: now }
    touch(course)
    await this.store.save()
    return { state: await this.getState() }
  }

  async setAiSettings(body) {
    const provider = body.provider ? String(body.provider) : ''
    const model = body.model ? String(body.model) : ''
    if (!provider || !model) {
      this.store.db.settings.ai = null
      this.invalidateAi()
      await this.store.save()
      return { state: await this.getState() }
    }
    this.invalidateAi()
    const candidates = await this.refreshCandidates(true)
    if (!candidates.some((entry) => entry.provider === provider && entry.model === model)) {
      throw badRequest('这个模型当前不可用，请刷新模型列表后重新选择。', 'MODEL_NOT_AVAILABLE', 409)
    }
    this.store.db.settings.ai = { provider, model }
    await this.store.save()
    return { state: await this.getState() }
  }
}

export function apply(ctx, config) {
  const app = new SmartCourseApp(ctx, config)
  const handler = app.handler()
  ctx.effect(() => {
    const dispose = ctx.webServer.register({
      kind: 'prefix',
      path: API_BASE,
      auth: 'required',
      handler,
    })
    return () => dispose()
  })
}
