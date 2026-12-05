import { Move, Scan, ZoomIn } from 'lucide-react'
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'

const OUTPUT_SIZE = 512

export interface AvatarCropEditorHandle {
  createFile: () => Promise<File>
}

interface AvatarCropEditorProps {
  file: File
}

function drawCroppedImage(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  zoom: number,
  positionX: number,
  positionY: number,
) {
  const context = canvas.getContext('2d')
  if (!context) return

  const baseScale = Math.max(OUTPUT_SIZE / image.naturalWidth, OUTPUT_SIZE / image.naturalHeight)
  const sourceSize = OUTPUT_SIZE / (baseScale * zoom)
  const sourceX = (image.naturalWidth - sourceSize) * (positionX / 100)
  const sourceY = (image.naturalHeight - sourceSize) * (positionY / 100)

  context.clearRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE)
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE)
  context.drawImage(
    image,
    Math.max(0, sourceX),
    Math.max(0, sourceY),
    Math.min(sourceSize, image.naturalWidth),
    Math.min(sourceSize, image.naturalHeight),
    0,
    0,
    OUTPUT_SIZE,
    OUTPUT_SIZE,
  )
}

export const AvatarCropEditor = forwardRef<AvatarCropEditorHandle, AvatarCropEditorProps>(
  function AvatarCropEditor({ file }, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const imageRef = useRef<HTMLImageElement | null>(null)
    const [imageUrl, setImageUrl] = useState('')
    const [imageReady, setImageReady] = useState(false)
    const [zoom, setZoom] = useState(1)
    const [positionX, setPositionX] = useState(50)
    const [positionY, setPositionY] = useState(50)

    useEffect(() => {
      const nextUrl = URL.createObjectURL(file)
      setImageUrl(nextUrl)
      setImageReady(false)
      setZoom(1)
      setPositionX(50)
      setPositionY(50)
      return () => URL.revokeObjectURL(nextUrl)
    }, [file])

    useEffect(() => {
      const canvas = canvasRef.current
      const image = imageRef.current
      if (canvas && image && imageReady) {
        drawCroppedImage(canvas, image, zoom, positionX, positionY)
      }
    }, [imageReady, positionX, positionY, zoom])

    useImperativeHandle(ref, () => ({
      createFile: () => new Promise<File>((resolve, reject) => {
        const canvas = canvasRef.current
        if (!canvas || !imageReady) {
          reject(new Error('Изображение ещё не готово к сохранению.'))
          return
        }
        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error('Не удалось подготовить изображение.'))
            return
          }
          const baseName = file.name.replace(/\.[^.]+$/, '') || 'avatar'
          resolve(new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }))
        }, 'image/jpeg', 0.9)
      }),
    }), [file.name, imageReady])

    return (
      <div className="avatar-crop-editor">
        <div className="avatar-crop-preview">
          <canvas ref={canvasRef} width={OUTPUT_SIZE} height={OUTPUT_SIZE} aria-label="Предпросмотр кадрированного аватара" />
          {!imageReady && <span>Готовим изображение...</span>}
        </div>
        {imageUrl && (
          <img
            className="visually-hidden"
            ref={imageRef}
            src={imageUrl}
            alt=""
            onLoad={() => setImageReady(true)}
          />
        )}
        <div className="avatar-crop-controls">
          <label>
            <span><ZoomIn size={15} /> Масштаб</span>
            <input type="range" min="1" max="3" step="0.05" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} />
          </label>
          <label>
            <span><Move size={15} /> По горизонтали</span>
            <input type="range" min="0" max="100" value={positionX} onChange={(event) => setPositionX(Number(event.target.value))} />
          </label>
          <label>
            <span><Scan size={15} /> По вертикали</span>
            <input type="range" min="0" max="100" value={positionY} onChange={(event) => setPositionY(Number(event.target.value))} />
          </label>
          <small>{file.name} · {(file.size / 1024 / 1024).toFixed(2)} МБ</small>
        </div>
      </div>
    )
  },
)
