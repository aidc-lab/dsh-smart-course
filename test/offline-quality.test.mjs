import test from 'node:test'
import assert from 'node:assert/strict'
import { extractStudyUnits, buildLocalExam, buildLocalGuide } from '../lib/engine.js'

const blocks = [{
  materialId: 'm1', materialTitle: '数学基础', chapterId: 'c1', chapterTitle: '第一章 函数与导数', charCount: 300,
  text: [
    '一元函数是只有一个自变量的函数。',
    '一次函数是最简单的多项式函数，指数函数是底数为常数的函数。',
    '对数函数是指数函数的反函数。',
    '有理数是可以写成分数的数，不等式是用不等号表示大小关系的式子。',
    '最值是函数在给定范围内取得的最大值或最小值。',
    '极值点可能是导数为零的点。',
    '凹凸性发生改变的点可能是拐点。',
    '这时极限刻画的是变化趋势，而不是某一项的具体数值。',
    '函数是描述变量之间依赖关系的基本工具，曲线是函数的图像。',
  ].join('\n'),
}]

test('离线术语抽取保留真实概念并过滤连词与语气碎片', () => {
  const terms = extractStudyUnits(blocks).terms.map((unit) => unit.term)
  for (const expected of ['一元函数', '一次函数', '指数函数', '对数函数', '有理数', '不等式', '最值', '极值点', '拐点', '变化趋势', '函数', '曲线']) {
    assert.ok(terms.includes(expected), `缺少术语 ${expected}：${terms.join('、')}`)
  }
  for (const garbage of ['而不', '极值点可能', '凹凸性发生改变的点可能', '而不是']) {
    assert.ok(!terms.includes(garbage), `不应抽出碎片 ${garbage}`)
  }
  assert.ok(!terms.some((term) => /可能$|而是$|而不$/.test(term)), terms.join('、'))
})

test('离线讲义与试卷只使用清洗后的概念和教材原文', () => {
  const guideBlocks = [{ ...blocks[0], text: '一元函数是只有一个自变量的函数。\n极值点可能是导数为零的点。\n凹凸性发生改变的点可能是拐点。' }]
  const guide = buildLocalGuide({}, guideBlocks)
  assert.match(guide, /### 拐点/)
  assert.doesNotMatch(guide, /“而不”|### 而不|而可能/)
  const spec = {
    courseTitle: '数学基础',
    durationMinutes: 45,
    blueprint: [
      { type: 'fill', count: 3, score: 5 },
      { type: 'short', count: 2, score: 10 },
      { type: 'essay', count: 1, score: 20 },
    ],
  }
  const exam = buildLocalExam(spec, blocks)
  assert.equal(exam.instructions.includes('未调用 AI'), true)
  assert.ok(exam.sections.length >= 2)
  const questions = exam.sections.flatMap((section) => section.questions)
  assert.ok(questions.length >= 4)
  for (const question of questions) {
    assert.ok(question.answer && question.explanation.includes('教材出处'))
    assert.doesNotMatch(question.stem, /而不|极值点可能/)
    if (question.type === 'fill') assert.ok(question.stem.includes('＿＿＿＿＿＿'))
  }
})
