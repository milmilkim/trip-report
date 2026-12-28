import {useImperativeAlertDialog} from '@astryxdesign/core/AlertDialog'
import {copy} from '../copy'

// 삭제를 누르면 바로 지우지 않고 한 번 묻는다. confirmElement를 화면에 그려 두어야 창이 뜬다
export function useConfirmDelete() {
  const alert = useImperativeAlertDialog()

  function confirmDelete(onDelete: () => void) {
    alert.show({
      title: copy.confirm.title,
      description: copy.confirm.body,
      actionLabel: copy.block.remove,
      cancelLabel: copy.block.cancel,
      onAction: () => {
        alert.hide()
        onDelete()
      },
    })
  }

  return {confirmDelete, confirmElement: alert.element}
}

export type ConfirmDelete = ReturnType<typeof useConfirmDelete>['confirmDelete']
