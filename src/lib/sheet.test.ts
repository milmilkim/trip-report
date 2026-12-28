import {describe, expect, it} from 'vitest'
import {backupTabs, noteRows, timetableGrid} from './sheet'
import type {Block} from './time'

const trip = {startDate: '2027-02-03', endDate: '2027-02-05', slotMinTime: '07:00', slotMaxTime: '24:00'}
const block = (patch: Partial<Block>): Block => ({
  id: 'b',
  start: '2027-02-03T09:00',
  end: '2027-02-03T10:30',
  text: '출국',
  memo: '',
  color: '',
  ...patch,
})
const texts = (rows: {v: string}[][]) => rows.map(row => row.map(cell => cell.v))

describe('timetableGrid', () => {
  it('첫 행은 날짜, 첫 열은 30분 단위 시각이다', () => {
    const {rows} = timetableGrid(trip, [])
    expect(texts(rows)[0]).toEqual(['', '2/3 (수)', '2/4 (목)', '2/5 (금)'])
    expect(rows).toHaveLength(1 + 34)
    expect(rows[1][0].v).toBe('7:00')
    expect(rows[2][0].v).toBe('7:30')
    expect(rows[34][0].v).toBe('23:30')
    expect(rows.every(row => row.length === 4)).toBe(true)
  })

  it('자정을 넘는 표시 시간은 0시부터 다시 센다', () => {
    const {rows} = timetableGrid({...trip, slotMinTime: '22:00', slotMaxTime: '26:00'}, [])
    expect(rows.slice(1).map(row => row[0].v)).toEqual(['22:00', '22:30', '23:00', '23:30', '0:00', '0:30', '1:00', '1:30'])
  })

  it('블록은 날짜 열의 시작 칸에 글과 색을 넣고 길이만큼 병합한다', () => {
    const {rows, merges} = timetableGrid(trip, [block({start: '2027-02-04T09:00', end: '2027-02-04T10:30', color: 'purple'})])
    expect(rows[5][2]).toEqual({v: '출국', bg: '#f7d5ff'})
    expect(merges).toEqual([{row: 5, col: 2, rows: 3, cols: 1}])
  })

  it('30분짜리 블록은 병합하지 않는다', () => {
    const {rows, merges} = timetableGrid(trip, [block({end: '2027-02-03T09:30'})])
    expect(rows[5][1].v).toBe('출국')
    expect(merges).toEqual([])
  })

  it('30분 단위가 아닌 시각은 걸친 칸을 모두 덮는다', () => {
    const flight = block({kind: 'flight', start: '2027-02-03T10:20', end: '2027-02-03T13:10', from: 'ICN', to: 'CTS', airline: '진에어', flightNo: 'LJ301'})
    const {rows, merges} = timetableGrid(trip, [flight])
    expect(rows[7][1]).toEqual({v: '10:20 ICN → 13:10 CTS\n진에어 LJ301', bg: '#9ae2f4'})
    expect(merges).toEqual([{row: 7, col: 1, rows: 7, cols: 1}])
  })

  it('겹치는 블록은 그 날짜의 열을 나누고 날짜 칸을 병합한다', () => {
    const {rows, merges} = timetableGrid(trip, [
      block({id: 'a', text: 'A', start: '2027-02-03T09:00', end: '2027-02-03T11:00'}),
      block({id: 'b', text: 'B', start: '2027-02-03T10:00', end: '2027-02-03T10:30'}),
      block({id: 'c', text: 'C', start: '2027-02-03T11:00', end: '2027-02-03T11:30'}),
    ])
    expect(texts(rows)[0]).toEqual(['', '2/3 (수)', '', '2/4 (목)', '2/5 (금)'])
    expect(rows[5][1].v).toBe('A')
    expect(rows[7][2].v).toBe('B')
    expect(rows[9][1].v).toBe('C')
    expect(merges).toEqual([
      {row: 0, col: 1, rows: 1, cols: 2},
      {row: 5, col: 1, rows: 4, cols: 1},
    ])
  })

  it('표시 시간 밖으로 나간 부분은 잘라내고 완전히 밖이면 그리지 않는다', () => {
    const {rows, merges} = timetableGrid(trip, [
      block({id: 'a', text: '이른', start: '2027-02-03T06:00', end: '2027-02-03T08:00'}),
      block({id: 'b', text: '새벽', start: '2027-02-04T02:00', end: '2027-02-04T03:00'}),
      block({id: 'c', text: '기간 밖', start: '2027-02-10T09:00', end: '2027-02-10T10:00'}),
    ])
    expect(rows[1][1].v).toBe('이른')
    expect(merges).toEqual([{row: 1, col: 1, rows: 2, cols: 1}])
    expect(texts(rows).flat().filter(v => v === '새벽' || v === '기간 밖')).toEqual([])
  })

  it('자정 넘은 새벽 블록은 전날 열에 그린다', () => {
    const {rows} = timetableGrid({...trip, slotMaxTime: '26:00'}, [block({text: '야식', start: '2027-02-04T00:30', end: '2027-02-04T01:00'})])
    expect(rows[1 + 35][1].v).toBe('야식')
  })

  it('날짜를 넘는 블록은 날짜마다 나눠 그린다', () => {
    const {rows} = timetableGrid(trip, [block({text: '밤비행', start: '2027-02-03T23:00', end: '2027-02-04T08:00'})])
    expect(rows[33][1].v).toBe('밤비행')
    expect(rows[1][2].v).toBe('밤비행')
  })

  it('숙박은 체크인과 체크아웃 시각에 30분짜리 표시로 그린다', () => {
    const {rows, merges} = timetableGrid(trip, [block({kind: 'stay', text: '호텔', start: '2027-02-03T15:00', end: '2027-02-05T11:00'})])
    expect(rows[17][1]).toEqual({v: '체크인 호텔', bg: '#ffc4be'})
    expect(rows[8][3]).toEqual({v: '체크아웃 호텔', bg: '#ffc4be'})
    expect(merges).toEqual([])
  })
})

describe('noteRows', () => {
  const doc = (...children: unknown[]) => JSON.stringify({root: {type: 'root', children}})
  const text = (t: string, format = 0) => ({type: 'text', text: t, format})
  const p = (...children: unknown[]) => ({type: 'paragraph', children})

  it('문단마다 한 행으로 옮기고 빈 문단은 뺀다', () => {
    expect(noteRows(doc(p(text('첫 줄')), p(), {type: 'heading', children: [text('제목')]}))).toEqual([['첫 줄'], ['제목']])
  })

  it('취소선은 물결표로 감싼다', () => {
    expect(noteRows(doc(p(text('환전', 4), text(' 하기'))))).toEqual([['~~환전~~ 하기']])
  })

  it('목록은 항목마다 한 행이고 체크 항목은 상태를 적는다', () => {
    const item = (t: string, extra = {}) => ({type: 'listitem', children: [text(t)], ...extra})
    expect(
      noteRows(
        doc(
          {type: 'list', listType: 'bullet', children: [item('가'), item('나')]},
          {type: 'list', listType: 'number', children: [item('하나', {value: 1}), item('둘', {value: 2})]},
          {type: 'list', listType: 'check', children: [item('여권', {checked: true}), item('유심')]},
        ),
      ),
    ).toEqual([['- 가'], ['- 나'], ['1. 하나'], ['2. 둘'], ['☑ 여권'], ['☐ 유심']])
  })

  it('표는 칸을 그대로 옮긴다', () => {
    const cell = (t: string) => ({type: 'tablecell', children: [p(text(t))]})
    const row = (...cells: string[]) => ({type: 'tablerow', children: cells.map(cell)})
    expect(noteRows(doc({type: 'table', children: [row('항목', '가격'), row('유심', '9000')]}))).toEqual([
      ['항목', '가격'],
      ['유심', '9000'],
    ])
  })

  it('링크는 주소를, 이미지는 주소만 적는다', () => {
    const link = {type: 'link', url: 'https://a.example/x', children: [text('지도')]}
    const auto = {type: 'autolink', url: 'https://b.example', children: [text('https://b.example')]}
    expect(noteRows(doc(p(link, text(' '), auto), {type: 'image', src: 'https://img.example/1.png'}))).toEqual([
      ['지도 (https://a.example/x) https://b.example'],
      ['https://img.example/1.png'],
    ])
  })

  it('빈 내용이나 깨진 내용은 빈 목록', () => {
    expect(noteRows('')).toEqual([])
    expect(noteRows('{')).toEqual([])
  })
})

describe('backupTabs', () => {
  const blocks = [
    block({id: '2', text: '점심', start: '2027-02-03T12:00', end: '2027-02-03T13:00', memo: '예약함', place: '스스키노', color: 'orange', sticker: 'sushi', images: ['https://img.example/a.png', 'https://img.example/b.png']}),
    block({id: '1', text: '출국', start: '2027-02-03T09:00', end: '2027-02-03T10:30'}),
    block({id: '3', kind: 'flight', direction: 'out', start: '2027-02-03T10:20', end: '2027-02-03T13:10', from: 'ICN', to: 'CTS', airline: '진에어', flightNo: 'LJ301', memo: '수하물 15kg', text: ''}),
    block({id: '4', kind: 'stay', text: '호텔', start: '2027-02-03T15:00', end: '2027-02-05T11:00', place: '오도리'}),
  ]
  const notes = [
    {id: 'n1', title: '준비물', content: JSON.stringify({root: {children: [{type: 'paragraph', children: [{type: 'text', text: '여권'}]}]}}), place: '집'},
    {id: 'n2', title: '', content: ''},
  ]
  const tabs = backupTabs(trip, blocks, notes)

  it('타임테이블, 일정, 항공, 숙박, 메모 탭을 만든다', () => {
    expect(tabs.map(tab => tab.title)).toEqual(['타임테이블', '일정', '항공', '숙박', '메모'])
    expect(tabs[0]).toMatchObject({frozenRows: 1, frozenCols: 1})
  })

  it('일정 탭은 일반 블록만 시작 순으로 적는다', () => {
    expect(tabs[1].rows[0].every(cell => cell.bold)).toBe(true)
    expect(texts(tabs[1].rows)).toEqual([
      ['시작', '끝', '내용', '메모', '장소', '색', '스티커', '이미지'],
      ['2027-02-03 09:00', '2027-02-03 10:30', '출국', '', '', '', '', ''],
      ['2027-02-03 12:00', '2027-02-03 13:00', '점심', '예약함', '스스키노', 'orange', 'sushi', 'https://img.example/a.png\nhttps://img.example/b.png'],
    ])
  })

  it('항공 탭과 숙박 탭', () => {
    expect(texts(tabs[2].rows)).toEqual([
      ['구분', '출발', '출발 공항', '도착', '도착 공항', '항공사', '편명', '메모', '이미지'],
      ['가는편', '2027-02-03 10:20', 'ICN', '2027-02-03 13:10', 'CTS', '진에어', 'LJ301', '수하물 15kg', ''],
    ])
    expect(texts(tabs[3].rows)).toEqual([
      ['이름', '체크인', '체크아웃', '장소', '메모', '이미지'],
      ['호텔', '2027-02-03 15:00', '2027-02-05 11:00', '오도리', '', ''],
    ])
  })

  it('메모 탭은 문서마다 제목, 장소, 내용 순으로 적고 한 행을 띄운다', () => {
    expect(tabs[4].rows[0][0]).toEqual({v: '준비물', bold: true})
    expect(texts(tabs[4].rows)).toEqual([['준비물'], ['장소: 집'], ['여권'], [''], ['제목 없음']])
  })
})
