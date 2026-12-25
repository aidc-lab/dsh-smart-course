import { randomUUID } from 'node:crypto'
import path from 'node:path'
import mammoth from 'mammoth'
// The package root of pdf-parse@1 runs a demo when it believes it is the main
// module, which is true under native ESM. Import its library entry directly.
import pdfParse from 'pdf-parse/lib/pdf-parse.js'

export class UserError extends Error {
  constructor(message, code = 'BAD_REQUEST', status = 400) {
    super(message)
    this.name = 'UserError'
    this.code = code
    this.status = status
  }
}

export const MAX_IMPORT_BYTES = 20 * 1024 * 1024
export const MAX_TEXT_CHARS = 4_000_000
export const SUPPORTED_EXTENSIONS = ['pdf', 'docx', 'txt', 'md', 'markdown']
const SUPPORTED_LABEL = 'PDF、DOCX、TXT、Markdown'

export function newId(prefix = 'id') {
  return `${prefix}_${randomUUID().slice(0, 8)}`
}

export function extensionOf(filename) {
  const base = path.basename(String(filename || '')).toLowerCase()
  const dot = base.lastIndexOf('.')
  return dot > 0 ? base.slice(dot + 1) : ''
}

export function normalizeText(value) {
  return String(value ?? '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .replace(/\u0000/g, '')
    .replace(/[\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+\n/g, '\n\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function decodePlainText(buffer) {
  if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe) {
    return new TextDecoder('utf-16le').decode(buffer.subarray(2))
  }
  if (buffer.length >= 2 && buffer[0] === 0xfe && buffer[1] === 0xff) {
    return new TextDecoder('utf-16be').decode(buffer.subarray(2))
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer)
  } catch {
    try {
      return new TextDecoder('gb18030', { fatal: true }).decode(buffer)
    } catch {
      throw new UserError('这个文本文件无法按 UTF-8 或 GB18030 解码，请另存为 UTF-8 文本后重试。')
    }
  }
}

/** Extract readable text without retaining the original binary. */
export async function extractText(buffer, filename) {
  const ext = extensionOf(filename)
  if (!SUPPORTED_EXTENSIONS.includes(ext)) {
    throw new UserError(`暂不支持 .${ext || '未知'} 文件。当前支持 ${SUPPORTED_LABEL}；扫描版 PDF 暂不支持 OCR。`)
  }
  if (!buffer || buffer.length === 0) throw new UserError('文件是空的，请重新选择。')
  if (buffer.length > MAX_IMPORT_BYTES) {
    throw new UserError(`「${path.basename(filename)}」超过 20 MB。请按章节拆分教材后再导入。`)
  }

  let raw = ''
  try {
    if (ext === 'pdf') {
      if (!buffer.subarray(0, 5).toString('latin1').startsWith('%PDF')) {
        throw new UserError('文件内容不是有效的 PDF，请确认文件没有损坏。')
      }
      const parsed = await pdfParse(buffer)
      raw = parsed?.text ?? ''
      if (normalizeText(raw).length < 20) {
        throw new UserError('这份 PDF 没有可提取的文字（可能是扫描件）。当前版本暂不支持 OCR，请导入带文字层的 PDF 或 DOCX。')
      }
    } else if (ext === 'docx') {
      if (buffer.subarray(0, 2).toString('latin1') !== 'PK') {
        throw new UserError('文件内容不是有效的 DOCX。旧版 .doc 请先另存为 .docx 或 PDF。')
      }
      const parsed = await mammoth.extractRawText({ buffer })
      raw = parsed?.value ?? ''
      if (normalizeText(raw).length < 10) throw new UserError('这份 DOCX 中没有可读取的文字。')
    } else {
      const decoded = decodePlainText(buffer)
      if (decoded.includes('\u0000')) throw new UserError('这看起来是二进制文件，不是纯文本。请导入 PDF、DOCX、TXT 或 Markdown。')
      raw = decoded
    }
  } catch (error) {
    if (error instanceof UserError) throw error
    const detail = String(error?.message || error || '').slice(0, 180)
    throw new UserError(`无法解析「${path.basename(filename)}」：${detail || '文件可能已损坏或加密。'}`)
  }

  let text = normalizeText(raw)
  if (text.length > MAX_TEXT_CHARS) {
    throw new UserError(`「${path.basename(filename)}」提取出的文字超过 ${MAX_TEXT_CHARS.toLocaleString()} 字。请按章节拆分后再导入。`)
  }
  if (!text) throw new UserError(`「${path.basename(filename)}」中没有可用的文字内容。`)
  return text
}

function isTocLikeLine(line) {
  return /(?:\.{2,}|…{2,}|·{2,})\s*\d+\s*$/.test(line)
}

function cleanHeadingTitle(line) {
  return line
    .replace(/^#{1,6}\s+/, '')
    .replace(/\s+#+\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function plausibleNumericHeading(rest) {
  const text = String(rest || '').trim()
  if (!/[\p{L}]/u.test(text)) return false
  // Rows such as "8.5 cm" or "50.7 49.2 49.4 50.9 50.4" are measurements or
  // option shuffles, not headings. Require a word-like phrase instead.
  if (/^(?:mm|cm|dm|km|m|kg|g|mg|ml|l|s|min|h|℃|°c|%|px|pt)(?=$|[\s\d.,/／²³])/i.test(text)) return false
  if (/^[\d\s.,，、+\-×÷=/%°℃]+$/.test(text)) return false
  // A trailing page number or dotted leader is a table-of-contents row, not a
  // section heading ("1.1 正数和负数 2", "1.1 正数和负数 …… 2").
  if (/(?:\.{2,}|…{2,}|·{2,}|-{3,}|—{2,})\s*[0-9０-９]{1,4}\s*$/.test(text)) return false
  if (/\s[0-9０-９]{1,4}\s*$/.test(text)) return false
  if (!/[\u3400-\u9fff]/.test(text) && text.replace(/[^a-z]/gi, '').length < 4) return false
  return true
}

function matchHeading(rawLine) {
  const raw = rawLine.trim()
  if (!raw || raw.length > 72) return null
  if (isTocLikeLine(raw)) return null
  if (/^#{1,4}\s+/.test(raw)) {
    const title = cleanHeadingTitle(raw)
    if (!title || title.length > 60 || /^(目录|contents|目\s*录)$/i.test(title)) return null
    if (/[。！？；]/.test(title) && title.length > 30) return null
    const depth = (raw.match(/^#+/) || ['#'])[0].length
    return { level: depth === 1 ? 1 : 2, title }
  }
  // A table-of-contents row often ends in a page number after a wide gap.
  if (/\s{2,}\d{1,4}\s*$/.test(rawLine)) return null
  const line = raw.replace(/\s+/g, ' ')
  if (/^(目录|contents|目\s*录)$/i.test(line)) return null
  const cn = line.match(/^第\s*[零〇一二两三四五六七八九十百千万\d]+\s*(章|编|单元|篇|部分|讲|课|节|回)(?:\s*[:：、.．\-—]?\s*.*)?$/)
  if (cn && !/[。！？；]/.test(line)) {
    return { level: cn[1] === '节' ? 2 : 1, title: line }
  }
  const en = line.match(/^(chapter|unit|part|lecture|lesson|module|section)\s+[0-9ivxlcdm]+(?:\s*[:.\-–—]?\s*.{0,50})?$/i)
  if (en && !/[.!?;]$/.test(line)) {
    return { level: /^section$/i.test(en[1]) ? 2 : 1, title: line }
  }
  const numeric = line.match(/^(\d{1,2}(?:\.\d{1,2}){1,3})\s*[、.．]?\s+(\S.{1,56})$/)
  if (numeric && !/[。！？；]/.test(line) && plausibleNumericHeading(numeric[2])) {
    return { level: numeric[1].split('.').length === 2 ? 1 : 2, title: line }
  }
  return null
}

function splitLongParagraph(paragraph, target) {
  const text = paragraph.trim()
  if (text.length <= target * 1.5) return [text]
  const sentences = text.match(/[^。！？!?；;\n]+[。！？!?；;]?/g) || [text]
  const pieces = []
  let current = ''
  for (const sentence of sentences) {
    if (current && current.length + sentence.length > target) {
      pieces.push(current.trim())
      current = ''
    }
    if (sentence.length > target * 1.6) {
      if (current) pieces.push(current.trim())
      current = ''
      for (let i = 0; i < sentence.length; i += target) pieces.push(sentence.slice(i, i + target).trim())
    } else {
      current += sentence
    }
  }
  if (current.trim()) pieces.push(current.trim())
  return pieces.filter(Boolean)
}

function snippetTitle(text, index) {
  const firstLine = text.split('\n').map((line) => line.trim()).find(Boolean) || ''
  const snippet = firstLine
    .replace(/^第\s*[零〇一二两三四五六七八九十百千万\d]+\s*[章节部分单元讲课回]\s*/, '')
    .replace(/\s+/g, ' ')
    .slice(0, 16)
  return snippet ? `第 ${index + 1} 部分 · ${snippet}${firstLine.length > 16 ? '…' : ''}` : `第 ${index + 1} 部分`
}

function fallbackChunks(text, target = 1600) {
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  const units = []
  for (const paragraph of paragraphs) units.push(...splitLongParagraph(paragraph, target))
  if (units.length === 0) return [text]
  // Join very short neighbouring paragraphs so a chapter is not one line long.
  const chunks = []
  let current = ''
  let currentFirst = ''
  for (const unit of units) {
    if (current && current.length >= 350 && current.length + unit.length > target) {
      chunks.push(current.trim())
      current = ''
    }
    if (!current) currentFirst = unit
    current += (current ? '\n\n' : '') + unit
  }
  if (current.trim()) chunks.push(current.trim())
  return chunks.map((chunk, index) => ({ title: snippetTitle(chunk, index), text: chunk }))
}

function isTocBody(text) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  if (lines.length === 0) return true
  if (lines.length > 14) return false
  return lines.every((line) => isTocLikeLine(line) || /^\d{1,4}$/.test(line) || /^#{0,6}\s*目\s*录\s*$/i.test(line) || /^#+\s+/.test(line) || Boolean(matchHeading(line)))
}

/**
 * A full book TOC often spans more than 14 lines and includes section labels
 * without dotted leaders. It is still clearly distinguishable from prose:
 * mostly page numbers / numbered section labels and almost no sentences.
 */
function looksLikeTocContent(text) {
  if (text.length > 900) return false
  const lines = text.split('\n').map((line) => line.trim()).filter(Boolean)
  if (lines.length < 8 || lines.length > 40) return false
  const pageNumbers = lines.filter((line) => /^[\d０-９]{1,4}$/.test(line)).length
  const numberedSections = lines.filter((line) => /^[\d０-９]{1,2}\s*[.．]\s*[\d０-９]{1,2}\s+[^\n。！？]{2,32}$/.test(line)).length
  const prose = lines.filter((line) => line.length > 36 || /[。！？!?；;]/.test(line)).length
  return pageNumbers >= 4 && pageNumbers + numberedSections >= Math.floor(lines.length * 0.3) && prose <= 2
}

function chapterTitleKey(title) {
  return String(title || '').replace(/\s+/g, '').replace(/^#+/, '').toLowerCase()
}

function enrichOrdinalTitle(title, body) {
  const bare = title.match(/^第\s*[零〇一二两三四五六七八九十百千万\d]+\s*(章|编|单元|篇|部分|讲|课)$/)
  if (!bare) return title
  const firstLine = String(body || '').split('\n').map((line) => line.trim()).find(Boolean) || ''
  if (!firstLine || firstLine.length > 28) return title
  if (/[。！？；，、]/.test(firstLine) || /^[\d０-９]+$/.test(firstLine)) return title
  if (!/[\p{L}]/u.test(firstLine)) return title
  return `${title} ${firstLine}`.replace(/\s+/g, ' ').slice(0, 90)
}

/**
 * Split extracted text into editable study units. Real chapter headings are
 * preferred; documents without usable headings are split at paragraph bounds.
 */
export function detectChapters(rawText, fallbackTitle = '教材') {
  const text = normalizeText(rawText)
  if (!text) return []
  const lines = text.split('\n')
  const found = []
  for (let index = 0; index < lines.length; index += 1) {
    const heading = matchHeading(lines[index])
    if (heading) found.push({ ...heading, line: index, rawTitle: heading.title })
  }
  const topLevel = found.filter((h) => h.level === 1)
  let selected = topLevel.length > 0 ? topLevel : found.filter((h) => h.level === 2)
  if (selected.length === 0) selected = found
  // Headings nested under the same chapter title (e.g. repeated running heads)
  // are kept as content; consecutive duplicates are collapsed below.
  const sections = []
  const firstIndex = selected.length ? selected[0].line : lines.length
  const preface = lines.slice(0, firstIndex).join('\n').trim()
  if (preface && normalizeText(preface).length > 80 && !isTocBody(preface) && found.length > 0) {
    sections.push({ title: '导读', text: preface, rawTitle: null })
  }
  for (let i = 0; i < selected.length; i += 1) {
    const start = selected[i].line + 1
    const end = i + 1 < selected.length ? selected[i + 1].line : lines.length
    const body = lines.slice(start, end).join('\n').trim()
    sections.push({
      title: selected[i].title,
      rawTitle: selected[i].rawTitle || selected[i].title,
      text: body,
    })
  }

  // Remove table-of-contents echoes: an empty/toc-only entry followed later by
  // the same heading with actual prose is not a chapter.
  const filtered = []
  for (let i = 0; i < sections.length; i += 1) {
    const section = sections[i]
    if (!section.rawTitle) {
      filtered.push(section)
      continue
    }
    const key = section.rawTitle.replace(/\s+/g, '').toLowerCase()
    const laterReal = sections.slice(i + 1).some((other) => other.rawTitle && other.rawTitle.replace(/\s+/g, '').toLowerCase() === key && other.text && !isTocBody(other.text))
    if (laterReal && (section.text.length < 8 || isTocBody(section.text) || looksLikeTocContent(section.text))) continue
    if (!section.text && sections.length > 1) continue
    filtered.push(section)
  }

  // Every PDF page repeats the running chapter title. Once page headers have
  // been identified as headings, consecutive sections with the same heading
  // are one chapter, not thirty chapters.
  const merged = []
  for (const section of filtered) {
    if (!section.text.trim()) continue
    const key = section.rawTitle ? chapterTitleKey(section.rawTitle) : ''
    const last = merged[merged.length - 1]
    if (last && key && last.key === key) last.text += `\n\n${section.text.trim()}`
    else merged.push({ ...section, key, text: section.text.trim() })
  }
  for (const section of merged) {
    if (section.rawTitle) section.title = enrichOrdinalTitle(section.title, section.text)
  }

  const usable = merged.filter((section) => section.text.trim().length > 0)
  if (usable.length === 0) {
    return fallbackChunks(text)
  }
  // A single accidental heading with nothing else is not an outline: if one
  // "chapter" holds a huge book-like document, prefer paragraph chunks.
  if (usable.length === 1 && usable[0].text.length > 12000) {
    const chunks = fallbackChunks(usable[0].text)
    if (chunks.length > 1) return chunks
  }
  return usable.map((section, index) => ({
    id: newId('ch'),
    title: normalizeText(section.title).slice(0, 90) || `第 ${index + 1} 部分`,
    text: normalizeText(section.text),
  }))
}

export function chapterMeta(chapter) {
  const chars = chapter.text.replace(/\s+/g, '').length
  return {
    id: chapter.id,
    title: chapter.title,
    charCount: chars,
    estimatedMinutes: Math.max(1, Math.round(chars / 350)),
  }
}
