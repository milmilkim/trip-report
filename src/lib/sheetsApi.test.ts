import {afterEach, describe, expect, it, vi} from 'vitest'
import {rewriteRequests, shareSheet, writeSheet} from './sheetsApi'
import type {SheetTab} from './sheet'

const tabs: SheetTab[] = [
  {
    title: '타임테이블',
    rows: [
      [{v: ''}, {v: '2/3 (수)', bold: true}],
      [{v: '7:00'}, {v: '출국', bg: '#ff8000'}],
      [{v: '7:30'}, {v: ''}],
    ],
    merges: [{row: 1, col: 1, rows: 2, cols: 1}],
    frozenRows: 1,
    frozenCols: 1,
  },
  {title: '메모', rows: [], merges: [], frozenRows: 0, frozenCols: 0},
]

describe('rewriteRequests', () => {
  const requests = rewriteRequests('삿포로 출장보고서', tabs, [0, 1, 7])
  const of = (kind: string) => requests.filter(r => kind in r).map(r => (r as Record<string, unknown>)[kind])

  it('기존 시트는 이름을 비켜 두었다가 새 시트를 만든 뒤에 지운다', () => {
    expect(requests.map(r => Object.keys(r)[0])).toEqual([
      'updateSpreadsheetProperties',
      'updateSheetProperties',
      'updateSheetProperties',
      'updateSheetProperties',
      'addSheet',
      'updateCells',
      'mergeCells',
      'addSheet',
      'deleteSheet',
      'deleteSheet',
      'deleteSheet',
    ])
    expect(of('deleteSheet')).toEqual([{sheetId: 0}, {sheetId: 1}, {sheetId: 7}])
  })

  it('새 시트 번호는 기존 번호와 겹치지 않는다', () => {
    expect(of('addSheet')).toEqual([
      {properties: {sheetId: 2, title: '타임테이블', index: 0, gridProperties: {rowCount: 3, columnCount: 2, frozenRowCount: 1, frozenColumnCount: 1}}},
      {properties: {sheetId: 3, title: '메모', index: 1, gridProperties: {rowCount: 1, columnCount: 1, frozenRowCount: 0, frozenColumnCount: 0}}},
    ])
  })

  it('칸의 글은 문자열로, 배경색은 0과 1 사이 값으로 적는다', () => {
    const [cells] = of('updateCells') as {start: unknown; fields: string; rows: {values: unknown[]}[]}[]
    expect(cells.start).toEqual({sheetId: 2, rowIndex: 0, columnIndex: 0})
    expect(cells.fields).toBe('userEnteredValue,userEnteredFormat')
    expect(cells.rows[0].values).toEqual([
      {},
      {userEnteredValue: {stringValue: '2/3 (수)'}, userEnteredFormat: {wrapStrategy: 'WRAP', verticalAlignment: 'TOP', textFormat: {bold: true}}},
    ])
    expect(cells.rows[1].values[1]).toEqual({
      userEnteredValue: {stringValue: '출국'},
      userEnteredFormat: {wrapStrategy: 'WRAP', verticalAlignment: 'TOP', backgroundColorStyle: {rgbColor: {red: 1, green: 128 / 255, blue: 0}}},
    })
  })

  it('병합 범위의 끝은 포함하지 않는 인덱스다', () => {
    expect(of('mergeCells')).toEqual([
      {range: {sheetId: 2, startRowIndex: 1, endRowIndex: 3, startColumnIndex: 1, endColumnIndex: 2}, mergeType: 'MERGE_ALL'},
    ])
  })

  it('전부 고정 행이 되지 않게 한 행을 남긴다', () => {
    const [add] = rewriteRequests('t', [{title: '일정', rows: [[{v: '시작', bold: true}]], merges: [], frozenRows: 1, frozenCols: 0}], [0])
      .filter(r => 'addSheet' in r)
      .map(r => (r as {addSheet: {properties: {gridProperties: unknown}}}).addSheet.properties.gridProperties)
    expect(add).toMatchObject({rowCount: 2, frozenRowCount: 1})
  })
})

afterEach(() => vi.unstubAllGlobals())

function stubFetch(handler: (url: string, init?: RequestInit) => {status?: number; body?: unknown}) {
  const calls: {url: string; method: string; body: unknown; auth: string | null}[] = []
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    calls.push({
      url,
      method: init?.method ?? 'GET',
      body: init?.body ? JSON.parse(init.body as string) : undefined,
      auth: new Headers(init?.headers).get('Authorization'),
    })
    const {status = 200, body = {}} = handler(url, init)
    return new Response(JSON.stringify(body), {status})
  })
  return calls
}

describe('writeSheet', () => {
  it('시트가 없으면 새로 만들고 내용을 쓴다', async () => {
    const calls = stubFetch(url =>
      url.endsWith('/spreadsheets') ? {body: {spreadsheetId: 'new1', sheets: [{properties: {sheetId: 0}}]}} : {},
    )
    expect(await writeSheet('tok', undefined, '삿포로 출장보고서', tabs)).toBe('new1')
    expect(calls.map(c => `${c.method} ${c.url}`)).toEqual([
      'POST https://sheets.googleapis.com/v4/spreadsheets',
      'POST https://sheets.googleapis.com/v4/spreadsheets/new1:batchUpdate',
    ])
    expect(calls[0].body).toEqual({properties: {title: '삿포로 출장보고서'}})
    expect(calls.every(c => c.auth === 'Bearer tok')).toBe(true)
    expect((calls[1].body as {requests: object[]}).requests.at(-1)).toEqual({deleteSheet: {sheetId: 0}})
  })

  it('이미 있는 시트는 그 시트를 덮어쓴다', async () => {
    const calls = stubFetch(url => (url.includes('fields=') ? {body: {sheets: [{properties: {sheetId: 5}}]}} : {}))
    expect(await writeSheet('tok', 'old1', 't', tabs)).toBe('old1')
    expect(calls.map(c => `${c.method} ${c.url}`)).toEqual([
      'GET https://sheets.googleapis.com/v4/spreadsheets/old1?fields=sheets.properties.sheetId',
      'POST https://sheets.googleapis.com/v4/spreadsheets/old1:batchUpdate',
    ])
  })

  it('지워졌거나 권한이 없어진 시트면 새로 만든다', async () => {
    stubFetch(url => {
      if (url.includes('gone')) return {status: 404}
      return url.endsWith('/spreadsheets') ? {body: {spreadsheetId: 'new2', sheets: [{properties: {sheetId: 0}}]}} : {}
    })
    expect(await writeSheet('tok', 'gone', 't', tabs)).toBe('new2')
  })

  it('쓰기가 실패하면 던진다', async () => {
    stubFetch(url => (url.endsWith(':batchUpdate') ? {status: 403, body: {error: {message: 'disabled'}}} : {body: {sheets: []}}))
    await expect(writeSheet('tok', 'old1', 't', tabs)).rejects.toThrow('403')
  })
})

describe('shareSheet', () => {
  const PERMISSIONS = 'https://www.googleapis.com/drive/v3/files/s1/permissions'

  it('아직 공유되지 않은 동행에게만 알림 메일 없이 보기 권한을 준다', async () => {
    const calls = stubFetch((_, init) => (init?.method === 'POST' ? {} : {body: {permissions: [{emailAddress: 'Alice@x.com'}, {}]}}))
    await shareSheet('tok', 's1', ['alice@x.com', 'bob@x.com', 'carol@x.com'])
    expect(calls.map(c => `${c.method} ${c.url}`)).toEqual([
      `GET ${PERMISSIONS}?fields=permissions(emailAddress)&pageSize=100`,
      `POST ${PERMISSIONS}?sendNotificationEmail=false`,
      `POST ${PERMISSIONS}?sendNotificationEmail=false`,
    ])
    expect(calls.slice(1).map(c => c.body)).toEqual([
      {type: 'user', role: 'reader', emailAddress: 'bob@x.com'},
      {type: 'user', role: 'reader', emailAddress: 'carol@x.com'},
    ])
  })

  it('한 사람에게 실패해도 나머지에게는 공유하고 끝에 던진다', async () => {
    const calls = stubFetch((_, init) => {
      if (init?.method !== 'POST') return {body: {}}
      return (init.body as string).includes('bob') ? {status: 400} : {}
    })
    await expect(shareSheet('tok', 's1', ['bob@x.com', 'carol@x.com'])).rejects.toThrow('400')
    expect(calls).toHaveLength(3)
  })
})
