import { useCallback, useEffect, useRef, useState } from 'react'

const MAX_CAPTURES = 20

/**
 * Webcam preview + frame capture helpers.
 */
export function useWebcam() {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [permission, setPermission] = useState('idle')
  const [error, setError] = useState('')

  const stopWebcam = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  const startWebcam = useCallback(async () => {
    setError('')

    if (!navigator.mediaDevices?.getUserMedia) {
      setPermission('denied')
      setError('Webcam access is not supported in this browser.')
      throw new Error('Webcam access is not supported in this browser.')
    }

    try {
      stopWebcam()
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      })

      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => {})
      }

      setPermission('granted')
      return stream
    } catch (err) {
      setPermission('denied')
      const message =
        err?.name === 'NotAllowedError'
          ? 'Webcam permission was denied. Allow camera access to capture reactions.'
          : err?.message || 'Could not access the webcam.'
      setError(message)
      throw new Error(message)
    }
  }, [stopWebcam])

  const captureFrame = useCallback(() => {
    const video = videoRef.current
    if (!video || video.readyState < 2) return null

    const width = video.videoWidth || 640
    const height = video.videoHeight || 480
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    ctx.drawImage(video, 0, 0, width, height)
    return canvas.toDataURL('image/jpeg', 0.7)
  }, [])

  useEffect(() => () => stopWebcam(), [stopWebcam])

  return {
    videoRef,
    permission,
    error,
    startWebcam,
    stopWebcam,
    captureFrame,
    maxCaptures: MAX_CAPTURES,
  }
}
