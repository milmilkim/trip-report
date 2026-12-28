import {useState} from 'react'
import {DropdownMenu, type DropdownMenuOption} from '@astryxdesign/core/DropdownMenu'
import {useToast} from '@astryxdesign/core/Toast'
import {copy} from '../copy'
import {useAuth} from '../lib/auth'
import {backupTrip} from '../lib/backup'
import {sheetUrl} from '../lib/sheetsApi'
import {formatStamp} from '../lib/time'
import type {Trip} from '../lib/trips'

export function SheetMenu({trip}: {trip: Trip}) {
  const {user} = useAuth()
  const showToast = useToast()
  const [isBackingUp, setIsBackingUp] = useState(false)

  async function backup() {
    if (!user) return
    setIsBackingUp(true)
    try {
      await backupTrip(trip, user)
      showToast({body: copy.sheet.done, uniqueID: 'sheet-backup'})
    } catch (err) {
      console.error(err)
      showToast({body: copy.sheet.failed, type: 'error', uniqueID: 'sheet-backup'})
    } finally {
      setIsBackingUp(false)
    }
  }

  const sheets = Object.entries(trip.sheets ?? {}).sort(([, a], [, b]) => b.at.localeCompare(a.at))
  const items: DropdownMenuOption[] = [
    {label: copy.sheet.backup, icon: 'upload', onClick: backup, isDisabled: isBackingUp},
    ...(sheets.length > 0 ? [{type: 'divider' as const}] : []),
    ...sheets.map(([uid, sheet]) => {
      const profile = trip.profiles?.[uid]
      return {
        id: uid,
        label: copy.sheet.item(profile?.name || profile?.email || '', formatStamp(sheet.at)),
        icon: 'externalLink' as const,
        href: sheetUrl(sheet.id),
        target: '_blank' as const,
      }
    }),
  ]

  return <DropdownMenu button={{label: copy.sheet.list, isLoading: isBackingUp}} items={items} alignment="end" />
}
