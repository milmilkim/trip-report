// 프리셋에는 파일 크기 제한을 걸 수 없어서(Cloudinary 문서) 여기서 막는다
const MAX_BYTES = 10 * 1024 * 1024

const env = () => ({
  cloud: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined,
  preset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined,
})

export function canUpload(): boolean {
  const {cloud, preset} = env()
  return Boolean(cloud && preset)
}

// 서명 없는 업로드. 형식: https://cloudinary.com/documentation/upload_images#unsigned_upload
export type UploadedImage = {url: string; publicId: string}

export async function uploadImage(file: File): Promise<UploadedImage> {
  const {cloud, preset} = env()
  if (!cloud || !preset) throw new Error('Cloudinary env is not set')
  if (!file.type.startsWith('image/')) throw new Error('Not an image')
  if (file.size > MAX_BYTES) throw new Error('Image is larger than 10MB')

  const body = new FormData()
  body.append('file', file)
  body.append('upload_preset', preset)
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {method: 'POST', body})
  const json = await response.json()
  if (!response.ok) throw new Error(json.error?.message ?? `Upload failed (${response.status})`)
  // public_id는 나중에 Cloudinary에서 파일을 찾아 지울 때 필요하다
  return {url: json.secure_url, publicId: json.public_id}
}
