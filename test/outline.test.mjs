import test from 'node:test'
import assert from 'node:assert/strict'
import { detectChapters } from '../lib/materials.js'
import { chaptersFromAiOutline, extractAiOutline } from '../lib/outline.js'

function tocBlock(prefix, start) {
  return Array.from({ length: 6 }, (_, index) => `内容${prefix}${index + 1}\n${start + index}`).join('\n')
}

test('规则切章会丢弃长目录、过滤测量值标题并合并重复页眉', () => {
  const text = [
    '目录',
    '第一章',
    tocBlock('甲', 2),
    '第二章',
    tocBlock('乙', 38),
    '第一章',
    '有理数',
    '在小学，我们从日常生活出发，学习了自然数、小数和分数。',
    '第一章',
    '同一章翻到下一页，页眉重复出现，正文继续说明数轴。',
    '第二章',
    '整式',
    '用字母表示数，能让数量关系更加简洁清楚。',
    '8.5 cm',
    '这个测量值只是正文，不应该成为一章。',
    '50.7 49.2 49.4 50.9 50.4',
    '选项数据也不是章节标题。',
    '第二章',
    '更多关于整式的内容，仍然属于同一章。',
  ].join('\n')
  const chapters = detectChapters(text, '数学.pdf')
  assert.deepEqual(chapters.map((chapter) => chapter.title), ['第一章 有理数', '第二章 整式'])
  assert.match(chapters[0].text, /在小学[\s\S]*数轴/)
  assert.match(chapters[1].text, /8\.5 cm[\s\S]*仍然属于同一章/)
  assert.equal(chapters.some((chapter) => /内容甲/.test(chapter.text)), false)
  assert.equal(chapters.some((chapter) => /^50\.7/.test(chapter.title)), false)
})

test('AI 大纲只接受能在原文定位的锚点，去重后按位置排序并生成可读章节', async () => {
  const source = [
    '封面和前言说明。',
    '第一章 认识函数',
    '集合是确定对象的总体。函数描述两个集合之间的对应关系。',
    '定义域是自变量的取值范围，值域是因变量的取值范围。',
    '第二章 极限',
    '当自变量无限趋近于某一点时，函数值无限趋近于一个常数，这个常数叫作函数的极限。',
    '极限描述的是变化趋势，而不是这一点的函数值。',
  ].join('\n')
  const directories = []
  const result = await extractAiOutline(source, async (request) => {
    directories.push(request)
    return {
      text: JSON.stringify({
        chapters: [
          { title: '第二章 极限', anchor: '当自变量无限趋近于某一点时，函数值无限趋近于一个常数' },
          { title: '第一章 认识函数', anchor: '集合是确定对象的总体。函数描述两个集合之间的对应关系。' },
          { title: '第一章 认识函数', anchor: '集合是确定对象的总体。函数描述两个集合之间的对应关系。' },
          { title: '幽灵章节', anchor: '这段文字从来没有出现在教材原文里面，因此不能采信' },
        ],
      }),
    }
  }, { limits: { sourceChars: 100_000, maxTokens: 4000 } })

  assert.equal(directories.length, 1)
  assert.match(directories[0].system, /严谨的教材结构编辑/)
  assert.match(directories[0].system, /综合与实践/)
  assert.match(directories[0].user, /PDF 每一页都可能重复章名/)
  assert.deepEqual(result.entries.map((entry) => entry.title), ['第一章 认识函数', '第二章 极限'])
  assert.equal(result.unresolved, 1)

  const chapters = chaptersFromAiOutline(source, result.entries)
  assert.deepEqual(chapters.map((chapter) => chapter.title), ['第一章 认识函数', '第二章 极限'])
  assert.ok(chapters[0].text.startsWith('集合是确定对象的总体'))
  assert.ok(!chapters[0].text.includes('第一章 认识函数'))
  assert.ok(chapters[1].text.startsWith('当自变量无限趋近于某一点时'))
  assert.ok(chapters[1].text.includes('而不是这一点的函数值'))
})

test('AI 返回的锚点全都不在原文时不会生成虚假的章节', async () => {
  await assert.rejects(
    () => extractAiOutline('第一章 集合\n集合是确定对象的总体。', async () => ({
      text: JSON.stringify({ chapters: [{ title: '第一章 集合', anchor: '完全不存在于原文里的锚点文本内容' }] }),
    })),
    /未能在教材原文中准确定位/,
  )
})

test('AI 大纲能匹配 PDF 提取产生的空格、换行与全角标点', async () => {
  const source = [
    '第 一 章  有 理 数',
    '在 小 学 ， 我 们 从 日 常 生 活 出 发 ，',
    '学 习 了 自 然 数 和 分 数 。',
    '第 二 章  有 理 数 的 运 算',
    '在 第 一 章 中 ， 我 们 把 数 的 范 围 扩 大 了 。',
  ].join('\n')
  const result = await extractAiOutline(source, async () => ({
    text: JSON.stringify({ chapters: [
      { title: '第二章 有理数的运算', anchor: '在第一章中，我们把数的范围扩大了。' },
      { title: '第一章 有理数', anchor: '在小学，我们从日常生活出发，学习了自然数和分数。' },
    ] }),
  }))
  assert.deepEqual(result.entries.map((entry) => entry.title), ['第一章 有理数', '第二章 有理数的运算'])
  const chapters = chaptersFromAiOutline(source, result.entries)
  assert.deepEqual(chapters.map((chapter) => chapter.title), ['第一章 有理数', '第二章 有理数的运算'])
  assert.ok(chapters[0].text.startsWith('在 小 学'))
  assert.ok(chapters[1].text.startsWith('在 第 一 章'))
  assert.ok(!chapters[0].text.includes('第 二 章'))
})
