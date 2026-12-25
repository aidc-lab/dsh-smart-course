import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSourceText, buildExamRequest, buildPlanRequest, buildDocRequest } from '../lib/engine.js'

const chapterBlocks = Array.from({ length: 196 }, (_, index) => ({
  materialId: 'm1',
  materialTitle: '数学 人教版 七年级 上册',
  chapterId: `c${index + 1}`,
  chapterTitle: `第 ${index + 1} 节`,
  text: `第${index + 1}节开头：` + '教材正文内容。'.repeat(90) + `【第${index + 1}节结尾】`,
}))

const examSpec = {
  courseTitle: '七年级数学',
  difficulty: 'medium',
  durationMinutes: 45,
  instructions: '',
  blueprint: [
    { type: 'single', count: 10, score: 4 },
    { type: 'multiple', count: 2, score: 5 },
    { type: 'fill', count: 3, score: 5 },
    { type: 'short', count: 3, score: 5 },
    { type: 'essay', count: 1, score: 20 },
  ],
}

test('整本教材进入出卷上下文，长答案不再被旧的小输出预算截断', () => {
  const limits = { sourceChars: 220000, maxTokens: 450000 }
  const request = buildExamRequest({ spec: examSpec, blocks: chapterBlocks, limits })
  assert.ok(request.user.includes('【第1节结尾】'))
  assert.ok(request.user.includes('【第98节结尾】'))
  assert.ok(request.user.includes('【第196节结尾】'))
  assert.doesNotMatch(request.user, /本节后文因篇幅略去/)
  assert.ok(request.user.length > 100000)
  assert.ok(request.maxTokens >= 30000, `19 题只给了 ${request.maxTokens} 输出 token`)
  assert.match(request.system, /共 19 题/)
})

test('规划、教案与讲义按上下文获得足够的原文和输出预算', () => {
  const limits = { sourceChars: 220000, maxTokens: 450000 }
  const plan = buildPlanRequest({ spec: { sessions: 6, durationMinutes: 45, mode: 'teach', courseTitle: '七年级数学' }, blocks: chapterBlocks, limits })
  const lesson = buildDocRequest({ spec: { kind: 'lesson', durationMinutes: 45, courseTitle: '七年级数学', instructions: '' }, blocks: chapterBlocks, limits })
  const guide = buildDocRequest({ spec: { kind: 'guide', durationMinutes: 45, courseTitle: '七年级数学', instructions: '' }, blocks: chapterBlocks, limits })
  assert.ok(plan.user.includes('【第196节结尾】'))
  assert.ok(plan.maxTokens >= 20000)
  assert.ok(lesson.maxTokens >= 15000)
  assert.ok(guide.maxTokens >= 15000)
})

test('上下文较小的模型会被限制在健康预算内，超出时会明确说明是节选', () => {
  const limits = { sourceChars: 5000, maxTokens: 3072 }
  const request = buildExamRequest({ spec: examSpec, blocks: chapterBlocks, limits })
  assert.equal(request.maxTokens, 3072)
  assert.match(request.user, /因所选教材较长.*节选/)
  assert.ok(request.user.length < 20000)
})

test('篇幅分配会优先保留短章节全文，把剩余预算留给长章节', () => {
  const source = buildSourceText([
    { materialTitle: '书', chapterTitle: '短章', text: '短章完整原文。' },
    { materialTitle: '书', chapterTitle: '长章', text: '长'.repeat(600) },
  ], 500)
  assert.ok(source.includes('短章完整原文。'))
  assert.ok(source.includes('本节后文因篇幅略去'))
  assert.ok(source.length < 700)
})
