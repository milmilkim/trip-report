import {copy} from '../copy'
import {DAY_MS, dayCount, flightTitle, formatDay, formatTime, slotMinutes, utcDay, type Block} from './time'
import type {Note, Trip} from './trips'

export type Cell = {v: string; bg?: string; bold?: boolean}
export type Merge = {row: number; col: number; rows: number; cols: number}
export type SheetTab = {title: string; rows: Cell[][]; merges: Merge[]; frozenRows: number; frozenCols: number}

type TripRange = Pick<Trip, 'startDate' | 'endDate' | 'slotMinTime' | 'slotMaxTime'>

// 시트에는 CSS 변수를 쓸 수 없어서 테마(trip.css)의 밝은 쪽 배경색 값을 그대로 적는다
const HEX = {
  purple: '#f7d5ff',
  blue: '#b9d7ff',
  orange: '#ffc7a1',
  green: '#bce0bb',
  pink: '#ffc0d7',
  yellow: '#fae19e',
  teal: '#a9e2d6',
  gray: '#e2e2e2',
  cyan: '#9ae2f4',
  red: '#ffc4be',
}

const SLOT = 30
const minutes = (at: string) => Date.parse(`${at}:00Z`) / 60_000
const pad = (n: number) => String(n).padStart(2, '0')
const blank = (n: number): Cell[] => Array.from({length: n}, () => ({v: ''}))

type Mark = {start: number; end: number; v: string; bg?: string}

function marksOf(block: Block): Mark[] {
  const start = minutes(block.start)
  const end = minutes(block.end)
  if (block.kind === 'stay') {
    return [
      {start, end: start + SLOT, v: `${copy.stay.checkIn} ${block.text}`, bg: HEX.red},
      {start: end - SLOT, end, v: `${copy.stay.checkOut} ${block.text}`, bg: HEX.red},
    ]
  }
  if (block.kind === 'flight') return [{start, end, v: flightTitle(block), bg: HEX.cyan}]
  return [{start, end, v: block.text, bg: block.color ? HEX[block.color] : undefined}]
}

// 원래 쓰던 시트 모양대로 첫 행은 날짜, 첫 열은 30분 단위 시각, 블록은 병합한 칸으로 만든다.
// 시트의 병합 칸은 겹칠 수 없어서 같은 날 겹치는 블록이 있으면 그 날짜의 열을 나눈다
export function timetableGrid(trip: TripRange, blocks: Block[]): {rows: Cell[][]; merges: Merge[]} {
  const min = slotMinutes(trip.slotMinTime)
  const slots = (slotMinutes(trip.slotMaxTime) - min) / SLOT
  const marks = blocks.flatMap(marksOf)
  const header: Cell[] = [{v: ''}]
  const body: Cell[][] = Array.from({length: slots}, (_, i) => {
    const at = min + i * SLOT
    return [{v: formatTime(`${pad(Math.floor(at / 60) % 24)}:${pad(at % 60)}`)}]
  })
  const merges: Merge[] = []

  for (let day = 0; day < dayCount(trip.startDate, trip.endDate); day++) {
    const dayMs = utcDay(trip.startDate) + day * DAY_MS
    const columnStart = dayMs / 60_000 + min
    const laneEnds: number[] = []
    const placed = marks
      .map(mark => ({
        ...mark,
        from: Math.max(Math.floor((mark.start - columnStart) / SLOT), 0),
        to: Math.min(Math.ceil((mark.end - columnStart) / SLOT), slots),
      }))
      .filter(mark => mark.from < mark.to)
      .sort((a, b) => a.from - b.from || b.to - a.to)
      .map(mark => {
        const free = laneEnds.findIndex(end => end <= mark.from)
        const lane = free < 0 ? laneEnds.length : free
        laneEnds[lane] = mark.to
        return {...mark, lane}
      })

    const lanes = Math.max(laneEnds.length, 1)
    const col = header.length
    header.push({v: formatDay(new Date(dayMs).toISOString().slice(0, 10)), bold: true}, ...blank(lanes - 1))
    for (const row of body) row.push(...blank(lanes))
    if (lanes > 1) merges.push({row: 0, col, rows: 1, cols: lanes})
    for (const mark of placed) {
      body[mark.from][col + mark.lane] = {v: mark.v, bg: mark.bg}
      if (mark.to - mark.from > 1) merges.push({row: mark.from + 1, col: col + mark.lane, rows: mark.to - mark.from, cols: 1})
    }
  }
  return {rows: [header, ...body], merges}
}

type Node = {
  type?: string
  text?: string
  format?: number | string
  src?: string
  url?: string
  listType?: string
  checked?: boolean
  value?: number
  children?: Node[]
}

const STRIKETHROUGH = 4
const BLOCK_TYPES = ['paragraph', 'heading', 'quote', 'code', 'list', 'table']

function inlineText(node: Node): string {
  if (node.type === 'linebreak') return '\n'
  if (node.type === 'image') return node.src ?? ''
  if (node.text !== undefined) {
    return typeof node.format === 'number' && node.format & STRIKETHROUGH ? `~~${node.text}~~` : node.text
  }
  const text = (node.children ?? []).map(inlineText).join('')
  return node.url && node.url !== text ? `${text} (${node.url})` : text
}

function bullet(list: Node, item: Node, index: number): string {
  if (list.listType === 'check') return item.checked ? '☑ ' : '☐ '
  return list.listType === 'number' ? `${item.value ?? index + 1}. ` : '- '
}

function nodeRows(node: Node): string[][] {
  const children = node.children ?? []
  if (node.type === 'table') {
    return children.map(row =>
      (row.children ?? []).map(cell =>
        nodeRows(cell)
          .map(line => line.join(' '))
          .join('\n'),
      ),
    )
  }
  if (node.type === 'list') {
    return children.flatMap((item, i) =>
      item.children?.some(child => child.type === 'list') ? nodeRows(item) : [[bullet(node, item, i) + inlineText(item)]],
    )
  }
  if (children.some(child => BLOCK_TYPES.includes(child.type ?? ''))) return children.flatMap(nodeRows)
  const text = inlineText(node)
  return text ? [[text]] : []
}

// 메모(Lexical 직렬화 상태)를 시트 행으로 옮긴다. 문단과 목록 항목은 한 행, 표는 칸 그대로
export function noteRows(content: string): string[][] {
  try {
    return nodeRows(JSON.parse(content).root)
  } catch {
    return []
  }
}

const dateTime = (at: string) => at.replace('T', ' ')
const imageList = (block: Block) => (block.images ?? []).join('\n')

function table(title: string, header: string[], body: string[][]): SheetTab {
  return {
    title,
    rows: [header.map(v => ({v, bold: true})), ...body.map(row => row.map(v => ({v})))],
    merges: [],
    frozenRows: 1,
    frozenCols: 0,
  }
}

export function backupTabs(
  trip: TripRange,
  blocks: Block[],
  notes: Pick<Note, 'title' | 'content' | 'place'>[],
): SheetTab[] {
  const sorted = [...blocks].sort((a, b) => a.start.localeCompare(b.start))
  const {block: b, flight: f, stay: s, fields, sheet} = copy

  const noteCells = notes.flatMap((note, i): Cell[][] => [
    ...(i > 0 ? [[{v: ''}]] : []),
    [{v: note.title || copy.notes.untitled, bold: true}],
    ...(note.place ? [[{v: `${fields.place}: ${note.place}`}]] : []),
    ...noteRows(note.content).map(row => row.map(v => ({v}))),
  ])

  return [
    {title: copy.trip.tabTimetable, ...timetableGrid(trip, blocks), frozenRows: 1, frozenCols: 1},
    table(
      sheet.tabBlocks,
      [b.start, b.end, b.text, b.memo, fields.place, sheet.color, copy.sticker.label, copy.image.label],
      sorted
        .filter(block => !block.kind)
        .map(block => [
          dateTime(block.start),
          dateTime(block.end),
          block.text,
          block.memo,
          block.place ?? '',
          block.color,
          block.sticker ?? '',
          imageList(block),
        ]),
    ),
    table(
      copy.trip.tabFlights,
      [
        f.direction,
        f.depart,
        `${f.depart} ${f.airport}`,
        f.arrive,
        `${f.arrive} ${f.airport}`,
        f.airline,
        f.flightNo,
        b.memo,
        copy.image.label,
      ],
      sorted
        .filter(block => block.kind === 'flight')
        .map(block => [
          block.direction === 'back' ? f.back : f.out,
          dateTime(block.start),
          block.from ?? '',
          dateTime(block.end),
          block.to ?? '',
          block.airline ?? '',
          block.flightNo ?? '',
          block.memo,
          imageList(block),
        ]),
    ),
    table(
      copy.trip.tabStays,
      [fields.title, s.checkIn, s.checkOut, fields.place, b.memo, copy.image.label],
      sorted
        .filter(block => block.kind === 'stay')
        .map(block => [block.text, dateTime(block.start), dateTime(block.end), block.place ?? '', block.memo, imageList(block)]),
    ),
    {title: copy.trip.tabNotes, rows: noteCells, merges: [], frozenRows: 0, frozenCols: 0},
  ]
}
