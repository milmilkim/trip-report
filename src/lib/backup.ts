import type {User} from 'firebase/auth'
import {copy} from '../copy'
import {driveToken} from './auth'
import {backupTabs} from './sheet'
import {shareSheet, writeSheet} from './sheetsApi'
import {fetchBlocks, fetchNotes, saveSheet, type Trip} from './trips'

// 누른 사람의 드라이브에 있는 본인 시트를 지금 내용으로 덮어쓴다. 없으면 만든다.
// drive.file 범위는 그 사용자가 이 앱으로 만든 파일에만 닿아서 시트를 동행마다 따로 둔다
export async function backupTrip(trip: Trip, user: User): Promise<void> {
  const token = await driveToken(user)
  const [blocks, notes] = await Promise.all([fetchBlocks(trip.id), fetchNotes(trip.id)])
  const id = await writeSheet(token, trip.sheets?.[user.uid]?.id, copy.sheet.fileName(trip.title), backupTabs(trip, blocks, notes))
  await saveSheet(trip.id, user.uid, {id, at: new Date().toISOString()})
  // 공유가 실패해도 백업은 끝난 것이다. 본인은 링크를 열 수 있다
  await shareSheet(
    token,
    id,
    trip.members.filter(email => email !== user.email),
  ).catch(console.error)
}
