type Node = {type?: string; text?: string; src?: string; children?: Node[]}

// 메모 카드에 보일 글과 첫 이미지를 Lexical 직렬화 상태에서 뽑는다
export function notePreview(content: string): {text: string; image: string | undefined} {
  let root: Node | undefined
  try {
    root = JSON.parse(content).root
  } catch {
    root = undefined
  }

  let image: string | undefined
  const textOf = (node: Node): string => {
    if (node.type === 'image') image ??= node.src
    return node.text ?? (node.children ?? []).map(textOf).join('')
  }
  const text = (root?.children ?? [])
    .map(textOf)
    .filter(line => line !== '')
    .join('\n')
  return {text, image}
}
