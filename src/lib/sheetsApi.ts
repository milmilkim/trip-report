import type {Cell, SheetTab} from './sheet'

const SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets'

export const sheetUrl = (id: string) => `https://docs.google.com/spreadsheets/d/${id}`

function cellData(cell: Cell): object {
  if (!cell.v && !cell.bg) return {}
  const [red, green, blue] = cell.bg ? [1, 3, 5].map(i => parseInt(cell.bg!.slice(i, i + 2), 16) / 255) : []
  return {
    userEnteredValue: {stringValue: cell.v},
    userEnteredFormat: {
      wrapStrategy: 'WRAP',
      verticalAlignment: 'TOP',
      ...(cell.bold && {textFormat: {bold: true}}),
      ...(cell.bg && {backgroundColorStyle: {rgbColor: {red, green, blue}}}),
    },
  }
}

// 시트를 통째로 다시 쓰는 batchUpdate 요청 목록. 한 요청이라도 유효하지 않으면 전부 적용되지 않는다.
// 스프레드시트에는 시트가 하나는 남아 있어야 하고 이름이 겹칠 수 있어서, 기존 시트의 이름을 비켜 두고 새 시트를 만든 뒤에 지운다
export function rewriteRequests(title: string, tabs: SheetTab[], oldSheetIds: number[]): object[] {
  const freeIds: number[] = []
  for (let id = 0; freeIds.length < tabs.length; id++) if (!oldSheetIds.includes(id)) freeIds.push(id)

  return [
    {updateSpreadsheetProperties: {properties: {title}, fields: 'title'}},
    ...oldSheetIds.map(sheetId => ({
      updateSheetProperties: {properties: {sheetId, title: `old-${sheetId}`}, fields: 'title'},
    })),
    ...tabs.flatMap((tab, index) => {
      const sheetId = freeIds[index]
      const columns = Math.max(...tab.rows.map(row => row.length), 0)
      return [
        {
          addSheet: {
            properties: {
              sheetId,
              title: tab.title,
              index,
              gridProperties: {
                // 모든 행이나 열을 고정할 수는 없다
                rowCount: Math.max(tab.rows.length, tab.frozenRows + 1),
                columnCount: Math.max(columns, tab.frozenCols + 1),
                frozenRowCount: tab.frozenRows,
                frozenColumnCount: tab.frozenCols,
              },
            },
          },
        },
        ...(tab.rows.length > 0
          ? [
              {
                updateCells: {
                  start: {sheetId, rowIndex: 0, columnIndex: 0},
                  rows: tab.rows.map(row => ({values: row.map(cellData)})),
                  fields: 'userEnteredValue,userEnteredFormat',
                },
              },
            ]
          : []),
        ...tab.merges.map(merge => ({
          mergeCells: {
            range: {
              sheetId,
              startRowIndex: merge.row,
              endRowIndex: merge.row + merge.rows,
              startColumnIndex: merge.col,
              endColumnIndex: merge.col + merge.cols,
            },
            mergeType: 'MERGE_ALL',
          },
        })),
      ]
    }),
    ...oldSheetIds.map(sheetId => ({deleteSheet: {sheetId}})),
  ]
}

class GoogleApiError extends Error {
  status: number
  constructor(status: number, body: string) {
    super(`Google API ${status}: ${body}`)
    this.status = status
  }
}

async function call<T>(token: string, url: string, body?: object): Promise<T> {
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: {Authorization: `Bearer ${token}`, 'Content-Type': 'application/json'},
    body: body && JSON.stringify(body),
  })
  if (!res.ok) throw new GoogleApiError(res.status, await res.text())
  return res.json()
}

type SheetList = {spreadsheetId: string; sheets?: {properties: {sheetId: number}}[]}

// drive.file 범위의 토큰으로 부른다. 그 사용자가 이 앱으로 만든 시트에만 닿는다
export async function writeSheet(
  token: string,
  spreadsheetId: string | undefined,
  title: string,
  tabs: SheetTab[],
): Promise<string> {
  let id = spreadsheetId
  let current: SheetList | undefined
  if (id) {
    current = await call<SheetList>(token, `${SHEETS}/${id}?fields=sheets.properties.sheetId`).catch(err => {
      // 드라이브에서 지웠거나 앱의 접근을 끊은 시트는 버리고 새로 만든다
      if (err instanceof GoogleApiError && (err.status === 404 || err.status === 403)) return undefined
      throw err
    })
  }
  if (!current) {
    current = await call<SheetList>(token, SHEETS, {properties: {title}})
    id = current.spreadsheetId
  }
  const oldSheetIds = (current.sheets ?? []).map(sheet => sheet.properties.sheetId)
  await call(token, `${SHEETS}/${id}:batchUpdate`, {requests: rewriteRequests(title, tabs, oldSheetIds)})
  return id!
}

const DRIVE = 'https://www.googleapis.com/drive/v3/files'

// 여정의 다른 동행이 시트 링크를 열 수 있게 보기 권한을 준다.
// 같은 파일의 권한을 동시에 바꾸면 마지막 것만 남으므로 한 명씩 차례로 보낸다
// ponytail: 여정에서 뺀 동행의 보기 권한은 거두지 않는다. 필요해지면 목록에 남은 이메일을 permissions.delete로 지운다
export async function shareSheet(token: string, spreadsheetId: string, emails: string[]): Promise<void> {
  const url = `${DRIVE}/${spreadsheetId}/permissions`
  const {permissions = []} = await call<{permissions?: {emailAddress?: string}[]}>(
    token,
    `${url}?fields=permissions(emailAddress)&pageSize=100`,
  )
  const shared = new Set(permissions.map(permission => permission.emailAddress?.toLowerCase()))
  let failure: unknown
  for (const emailAddress of emails) {
    if (shared.has(emailAddress.toLowerCase())) continue
    await call(token, `${url}?sendNotificationEmail=false`, {type: 'user', role: 'reader', emailAddress}).catch(err => {
      failure = err
    })
  }
  if (failure) throw failure
}
