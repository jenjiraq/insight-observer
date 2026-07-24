import { useCallback, useEffect, useRef, useState } from 'react'
import Header from './components/Header'
import YouTubeSetup from './components/YouTubeSetup'
import VideoMetadata from './components/VideoMetadata'
import ObservationWorkspace from './components/ObservationWorkspace'
import VisualEvaluation from './components/VisualEvaluation'
import Interview from './components/Interview'
import FinalReport from './components/FinalReport'
import { useWebcam } from './hooks/useWebcam'
import {
  fetchVideoMetadata,
  analyzeReactions,
  sendInterviewMessage,
  generateReport,
} from './services/api'
import { extractYouTubeVideoId } from './utils/youtube'
import './App.css'

const MAX_CAPTURES = 20
const YT_PLAYING = 1
const YT_ENDED = 0

function App() {
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [validationMessage, setValidationMessage] = useState('')
  const [isLoadingVideo, setIsLoadingVideo] = useState(false)
  const [metadataStatus, setMetadataStatus] = useState('idle')
  const [metadata, setMetadata] = useState(null)
  const [metadataError, setMetadataError] = useState('')

  const [isObserving, setIsObserving] = useState(false)
  const [captures, setCaptures] = useState([])
  const [observationMessage, setObservationMessage] = useState('')

  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState(null)
  const [analysisError, setAnalysisError] = useState('')

  const [isInterviewActive, setIsInterviewActive] = useState(false)
  const [interviewDraft, setInterviewDraft] = useState('')
  const [messages, setMessages] = useState([])
  const [isInterviewSending, setIsInterviewSending] = useState(false)
  const [interviewError, setInterviewError] = useState('')

  const [report, setReport] = useState(null)
  const [isGeneratingReport, setIsGeneratingReport] = useState(false)
  const [reportError, setReportError] = useState('')

  const playerRef = useRef(null)
  const captureTimerRef = useRef(null)
  const isObservingRef = useRef(false)
  const capturesRef = useRef([])
  const analysisStartedRef = useRef(false)
  const isAnalyzingRef = useRef(false)
  const metadataRef = useRef(null)

  const {
    videoRef: webcamVideoRef,
    permission: webcamPermission,
    error: webcamError,
    startWebcam,
    stopWebcam,
    captureFrame,
  } = useWebcam()

  useEffect(() => {
    isObservingRef.current = isObserving
  }, [isObserving])

  useEffect(() => {
    capturesRef.current = captures
  }, [captures])

  useEffect(() => {
    metadataRef.current = metadata
  }, [metadata])

  const clearCaptureTimer = useCallback(() => {
    if (captureTimerRef.current) {
      window.clearInterval(captureTimerRef.current)
      captureTimerRef.current = null
    }
  }, [])

  const resetSessionForNewVideo = useCallback(() => {
    clearCaptureTimer()
    setIsObserving(false)
    setCaptures([])
    capturesRef.current = []
    analysisStartedRef.current = false
    setAnalysis(null)
    setAnalysisError('')
    setObservationMessage('')
    setIsInterviewActive(false)
    setMessages([])
    setInterviewDraft('')
    setInterviewError('')
    setReport(null)
    setReportError('')
    stopWebcam()
    playerRef.current = null
  }, [clearCaptureTimer, stopWebcam])

  const takeCapture = useCallback(() => {
    if (!isObservingRef.current) return
    if (capturesRef.current.length >= MAX_CAPTURES) {
      clearCaptureTimer()
      setObservationMessage(`Reached the maximum of ${MAX_CAPTURES} captured images.`)
      return
    }

    const player = playerRef.current
    const dataUrl = captureFrame()
    if (!dataUrl) return

    let timestampSeconds = 0
    try {
      timestampSeconds = Math.floor(player?.getCurrentTime?.() || 0)
    } catch {
      timestampSeconds = 0
    }

    setCaptures((current) => {
      if (current.length >= MAX_CAPTURES) return current
      const next = [...current, { dataUrl, timestampSeconds }]
      capturesRef.current = next
      return next
    })
  }, [captureFrame, clearCaptureTimer])

  const startCaptureLoop = useCallback(() => {
    clearCaptureTimer()

    const duration = Number(metadataRef.current?.durationSeconds) || 0
    // Spread captures across the video, but never slower than every 3s or faster than 1.5s
    const intervalMs = duration
      ? Math.min(8000, Math.max(1500, Math.floor((duration * 1000) / MAX_CAPTURES)))
      : 4000

    // Capture one immediately when playing starts
    takeCapture()
    captureTimerRef.current = window.setInterval(takeCapture, intervalMs)
  }, [clearCaptureTimer, takeCapture])

  const runAnalysis = useCallback(
    async (sourceCaptures) => {
      const images = sourceCaptures || capturesRef.current
      const video = metadataRef.current

      if (!video) {
        setAnalysisError('Load a video before running visual analysis.')
        return
      }

      if (!images.length) {
        setAnalysisError('No webcam images were captured. Start observation while the video plays.')
        return
      }

      if (isAnalyzingRef.current) return

      analysisStartedRef.current = true
      isAnalyzingRef.current = true
      setIsAnalyzing(true)
      setAnalysisError('')
      setObservationMessage('Analyzing captured reactions with OpenAI…')

      try {
        const result = await analyzeReactions({
          images,
          video: {
            title: video.title,
            description: video.description,
            transcript: video.transcript,
            durationSeconds: video.durationSeconds,
          },
        })
        setAnalysis(result)
        setObservationMessage('Visual evaluation complete. You can start the interview.')
      } catch (error) {
        analysisStartedRef.current = false
        setAnalysisError(error.message || 'Visual analysis failed.')
        setObservationMessage('')
      } finally {
        isAnalyzingRef.current = false
        setIsAnalyzing(false)
      }
    },
    [],
  )

  const handleLoadVideo = async () => {
    const trimmed = youtubeUrl.trim()

    if (!trimmed) {
      setValidationMessage('Please enter a YouTube URL.')
      setMetadataStatus('idle')
      setMetadata(null)
      return
    }

    if (!extractYouTubeVideoId(trimmed)) {
      setValidationMessage('Invalid YouTube URL. Use a youtube.com or youtu.be link.')
      setMetadataStatus('error')
      setMetadataError('Invalid YouTube URL format.')
      setMetadata(null)
      return
    }

    resetSessionForNewVideo()
    setValidationMessage('Fetching title, duration, description, and transcript…')
    setIsLoadingVideo(true)
    setMetadataStatus('loading')
    setMetadataError('')

    try {
      const data = await fetchVideoMetadata(trimmed)
      setMetadata(data)
      metadataRef.current = data
      setMetadataStatus('ready')
      setValidationMessage(
        data.transcriptAvailable
          ? 'Video loaded successfully.'
          : 'Video loaded, but no transcript/captions were available.',
      )
    } catch (error) {
      setMetadata(null)
      setMetadataStatus('error')
      setMetadataError(error.message || 'Failed to load video metadata.')
      setValidationMessage(error.message || 'Failed to load video metadata.')
    } finally {
      setIsLoadingVideo(false)
    }
  }

  const handleStartObservation = async () => {
    if (!metadata?.videoId) {
      setObservationMessage('Load a YouTube video first.')
      return
    }

    try {
      await startWebcam()
      setIsObserving(true)
      isObservingRef.current = true
      setObservationMessage(
        'Observation started. Play the YouTube video — reaction images will be captured automatically (max 20).',
      )

      // If already playing, begin capturing now
      try {
        const state = playerRef.current?.getPlayerState?.()
        if (state === YT_PLAYING) {
          startCaptureLoop()
        }
      } catch {
        // Player may not be ready yet
      }
    } catch (error) {
      setIsObserving(false)
      setObservationMessage(error.message || webcamError || 'Webcam permission denied.')
    }
  }

  const handleStopObservation = () => {
    clearCaptureTimer()
    setIsObserving(false)
    isObservingRef.current = false
    setObservationMessage(
      `Observation stopped. Captured ${capturesRef.current.length} / ${MAX_CAPTURES} images.`,
    )
  }

  const handlePlayerReady = (event) => {
    playerRef.current = event.target
  }

  const handlePlayerStateChange = (event) => {
    const state = event.data

    if (state === YT_PLAYING && isObservingRef.current) {
      startCaptureLoop()
    }

    if (state !== YT_PLAYING) {
      clearCaptureTimer()
    }

    if (state === YT_ENDED) {
      clearCaptureTimer()
      setIsObserving(false)
      isObservingRef.current = false

      if (!analysisStartedRef.current) {
        runAnalysis(capturesRef.current)
      }
    }
  }

  const handleStartInterview = async () => {
    if (!analysis || !metadata) return

    setIsInterviewActive(true)
    setInterviewError('')
    setReport(null)
    setReportError('')
    setIsInterviewSending(true)
    setMessages([])

    try {
      const result = await sendInterviewMessage({
        start: true,
        messages: [],
        video: metadata,
        visualEvaluation: analysis,
      })

      setMessages([
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: result.reply,
        },
      ])
    } catch (error) {
      setInterviewError(error.message || 'Failed to start interview.')
      setIsInterviewActive(false)
    } finally {
      setIsInterviewSending(false)
    }
  }

  const handleSendMessage = async () => {
    const text = interviewDraft.trim()
    if (!text || !isInterviewActive || isInterviewSending) return

    const userMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
    }

    const nextMessages = [...messages, userMessage]
    setMessages(nextMessages)
    setInterviewDraft('')
    setIsInterviewSending(true)
    setInterviewError('')

    try {
      const result = await sendInterviewMessage({
        start: false,
        messages: nextMessages,
        video: metadata,
        visualEvaluation: analysis,
      })

      setMessages((current) => [
        ...current,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: result.reply,
        },
      ])
    } catch (error) {
      setInterviewError(error.message || 'Failed to send message.')
    } finally {
      setIsInterviewSending(false)
    }
  }

  const handleEndInterview = async () => {
    if (!metadata || !analysis) return

    setIsInterviewActive(false)
    setInterviewDraft('')
    setIsGeneratingReport(true)
    setReportError('')
    setReport(null)

    try {
      const result = await generateReport({
        video: metadata,
        visualEvaluation: analysis,
        chatHistory: messages,
      })
      setReport(result)
    } catch (error) {
      setReportError(error.message || 'Failed to generate final report.')
    } finally {
      setIsGeneratingReport(false)
    }
  }

  useEffect(() => () => clearCaptureTimer(), [clearCaptureTimer])

  return (
    <div className="app-shell">
      <Header />

      <YouTubeSetup
        youtubeUrl={youtubeUrl}
        onUrlChange={setYoutubeUrl}
        onLoadVideo={handleLoadVideo}
        validationMessage={validationMessage}
        isLoading={isLoadingVideo}
      />

      <VideoMetadata
        metadata={metadata}
        status={metadataStatus}
        errorMessage={metadataError}
      />

      <ObservationWorkspace
        videoId={metadata?.videoId}
        onPlayerReady={handlePlayerReady}
        onPlayerStateChange={handlePlayerStateChange}
        webcamVideoRef={webcamVideoRef}
        isObserving={isObserving}
        webcamPermission={webcamPermission}
        webcamError={webcamError}
        capturedCount={captures.length}
        maxCaptures={MAX_CAPTURES}
        onStart={handleStartObservation}
        onStop={handleStopObservation}
        statusMessage={observationMessage}
      />

      <VisualEvaluation
        analysis={analysis}
        captures={captures}
        isAnalyzing={isAnalyzing}
        error={analysisError}
        onAnalyze={() => runAnalysis()}
        canAnalyze={captures.length > 0 && Boolean(metadata)}
        showStartInterview={Boolean(analysis)}
        onStartInterview={handleStartInterview}
        interviewDisabled={isInterviewActive || isInterviewSending}
      />

      <Interview
        messages={messages}
        draft={interviewDraft}
        onDraftChange={setInterviewDraft}
        onSend={handleSendMessage}
        onEnd={handleEndInterview}
        isActive={isInterviewActive}
        isSending={isInterviewSending}
        error={interviewError}
        canStart={Boolean(analysis)}
      />

      <FinalReport
        report={report}
        video={metadata}
        analysis={analysis}
        captures={captures}
        chatHistory={messages}
        isGenerating={isGeneratingReport}
        error={reportError}
      />
    </div>
  )
}

export default App
