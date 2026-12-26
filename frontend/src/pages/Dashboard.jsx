import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import {
  getDashboard,
  getUserMedia,
  uploadProfileImage,
  uploadVideo,
} from '../services/api'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp']
const MAX_IMAGE_BYTES = 2 * 1024 * 1024 // 2 MB

const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm']
const ALLOWED_VIDEO_EXTENSIONS = ['.mp4', '.webm']
const MAX_VIDEO_BYTES = 10 * 1024 * 1024 // 10 MB

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')
}

function formatDate(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function validateSelectedFile(file) {
  const lowerName = (file.name || '').toLowerCase()
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext),
  )

  if (!ALLOWED_TYPES.includes(file.type) || !hasAllowedExt) {
    return 'Only JPG, PNG, and WEBP images are allowed.'
  }

  if (file.size === 0) {
    return 'Selected file is empty.'
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image size must be 2 MB or smaller.'
  }

  return ''
}

function validateSelectedVideo(file) {
  const lowerName = (file.name || '').toLowerCase()
  const hasAllowedExt = ALLOWED_VIDEO_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext),
  )

  if (!ALLOWED_VIDEO_TYPES.includes(file.type) || !hasAllowedExt) {
    return 'Only MP4 and WEBM videos are allowed.'
  }

  if (file.size === 0) {
    return 'Selected file is empty.'
  }

  if (file.size > MAX_VIDEO_BYTES) {
    return 'Video size must be 10 MB or smaller.'
  }

  return ''
}

function Dashboard() {
  const { logout, setUser } = useAuth()
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
  const videoInputRef = useRef(null)

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [uploadSuccess, setUploadSuccess] = useState('')
  const [uploading, setUploading] = useState(false)
  const [failedImageUrl, setFailedImageUrl] = useState('')

  const [videos, setVideos] = useState([])
  const [selectedVideo, setSelectedVideo] = useState(null)
  const [videoError, setVideoError] = useState('')
  const [videoSuccess, setVideoSuccess] = useState('')
  const [uploadingVideo, setUploadingVideo] = useState(false)

  useEffect(() => {
    let active = true

    Promise.all([getDashboard(), getUserMedia()])
      .then(([dashboardData, mediaList]) => {
        if (!active) return
        setData(dashboardData)
        setVideos(mediaList)
      })
      .catch((err) => {
        if (!active) return
        if (err.status === 401) {
          logout().finally(() => navigate('/login', { replace: true }))
          return
        }
        setError(err.message || 'Failed to load dashboard data.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [logout, navigate])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const clearSelection = () => {
    setSelectedFile(null)
    setPreviewUrl('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]
    setUploadSuccess('')
    setUploadError('')

    if (!file) {
      clearSelection()
      return
    }

    const validationMessage = validateSelectedFile(file)
    if (validationMessage) {
      clearSelection()
      setUploadError(validationMessage)
      return
    }

    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    setUploading(true)
    setUploadError('')
    setUploadSuccess('')

    try {
      const updatedUser = await uploadProfileImage(selectedFile)
      setUser(updatedUser)
      setFailedImageUrl('')
      setData((prev) =>
        prev
          ? {
              ...prev,
              user: updatedUser,
              summary: {
                ...prev.summary,
                profile_image_status: 'Uploaded',
              },
            }
          : prev,
      )
      clearSelection()
      setUploadSuccess('Profile image updated successfully.')
    } catch (err) {
      if (err.status === 401) {
        await logout()
        navigate('/login', { replace: true })
        return
      }
      setUploadError(
        err.message || 'Failed to upload image. Please try again.',
      )
    } finally {
      setUploading(false)
    }
  }

  const clearVideoSelection = () => {
    setSelectedVideo(null)
    if (videoInputRef.current) {
      videoInputRef.current.value = ''
    }
  }

  const handleVideoChange = (event) => {
    const file = event.target.files?.[0]
    setVideoSuccess('')
    setVideoError('')

    if (!file) {
      clearVideoSelection()
      return
    }

    const validationMessage = validateSelectedVideo(file)
    if (validationMessage) {
      clearVideoSelection()
      setVideoError(validationMessage)
      return
    }

    setSelectedVideo(file)
  }

  const handleVideoUpload = async () => {
    if (!selectedVideo) return

    setUploadingVideo(true)
    setVideoError('')
    setVideoSuccess('')

    try {
      const createdMedia = await uploadVideo(selectedVideo)
      setVideos((prev) => [createdMedia, ...prev])
      clearVideoSelection()
      setVideoSuccess('Video uploaded successfully.')
    } catch (err) {
      if (err.status === 401) {
        await logout()
        navigate('/login', { replace: true })
        return
      }
      setVideoError(err.message || 'Failed to upload video. Please try again.')
    } finally {
      setUploadingVideo(false)
    }
  }

  const handleRetry = async () => {
    setLoading(true)
    setError('')
    try {
      const [dashboardData, mediaList] = await Promise.all([
        getDashboard(),
        getUserMedia(),
      ])
      setData(dashboardData)
      setVideos(mediaList)
    } catch (err) {
      if (err.status === 401) {
        await logout()
        navigate('/login', { replace: true })
        return
      }
      setError(err.message || 'Failed to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } finally {
      setLoggingOut(false)
    }
  }

  if (loading) {
    return (
      <main className="page">
        <section className="card card-wide" aria-live="polite">
          <div className="status-panel status-loading" role="status">
            <p className="status-title">Loading dashboard…</p>
            <p className="status-detail">Fetching your protected account data.</p>
          </div>
        </section>
      </main>
    )
  }

  if (error) {
    return (
      <main className="page">
        <section className="card card-wide" aria-live="polite">
          <header className="header">
            <h1>Dashboard</h1>
          </header>
          <div className="status-panel status-error" role="alert">
            <p className="status-title">Unable to load dashboard</p>
            <p className="status-detail">{error}</p>
          </div>
          <button
            type="button"
            className="primary-button"
            onClick={handleRetry}
          >
            Try Again
          </button>
        </section>
      </main>
    )
  }

  const { message, user, summary } = data
  const activeImageUrl =
    user.profile_image && user.profile_image !== failedImageUrl
      ? user.profile_image
      : ''

  return (
    <main className="page">
      <section className="card card-wide">
        <header className="dashboard-header">
          <div className="profile-block">
            <div className="avatar">
              {activeImageUrl ? (
                <img
                  src={activeImageUrl}
                  alt={`${user.name}'s profile`}
                  className="avatar-image"
                  onError={() => setFailedImageUrl(user.profile_image)}
                />
              ) : (
                <span aria-hidden="true">{getInitials(user.name)}</span>
              )}
            </div>
            <div>
              <h1>{message}</h1>
              <p className="subtitle">{user.email}</p>
            </div>
          </div>

          <button
            type="button"
            className="secondary-button"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut ? 'Logging Out…' : 'Log Out'}
          </button>
        </header>

        <section className="upload-section" aria-labelledby="upload-heading">
          <div className="upload-header">
            <h2 id="upload-heading">Profile Photo</h2>
            <p className="field-hint">JPG, PNG, or WEBP · max 2 MB</p>
          </div>

          {uploadError && (
            <div className="status-panel status-error" role="alert">
              <p className="status-detail">{uploadError}</p>
            </div>
          )}

          {uploadSuccess && (
            <div className="status-panel status-connected" role="status">
              <p className="status-detail">{uploadSuccess}</p>
            </div>
          )}

          <div className="upload-controls">
            <input
              ref={fileInputRef}
              id="profile-image-input"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={uploading}
              className="file-input-hidden"
            />
            <label
              htmlFor="profile-image-input"
              className={`secondary-button file-picker-label${uploading ? ' disabled' : ''}`}
            >
              {selectedFile ? 'Choose Different Image' : 'Choose Image'}
            </label>

            {selectedFile && (
              <div className="upload-preview-row">
                <img
                  src={previewUrl}
                  alt="Selected preview"
                  className="upload-preview"
                />
                <div className="upload-meta">
                  <p className="upload-filename">{selectedFile.name}</p>
                  <p className="field-hint">
                    {formatFileSize(selectedFile.size)}
                  </p>
                </div>
                <div className="upload-actions">
                  <button
                    type="button"
                    className="primary-button upload-submit-button"
                    onClick={handleUpload}
                    disabled={uploading}
                  >
                    {uploading ? 'Uploading…' : 'Upload Photo'}
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => {
                      clearSelection()
                      setUploadError('')
                    }}
                    disabled={uploading}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="upload-section" aria-labelledby="videos-heading">
          <div className="upload-header">
            <h2 id="videos-heading">Videos</h2>
            <p className="field-hint">MP4 or WEBM · max 10 MB</p>
          </div>

          {videoError && (
            <div className="status-panel status-error" role="alert">
              <p className="status-detail">{videoError}</p>
            </div>
          )}

          {videoSuccess && (
            <div className="status-panel status-connected" role="status">
              <p className="status-detail">{videoSuccess}</p>
            </div>
          )}

          <div className="upload-controls">
            <input
              ref={videoInputRef}
              id="video-upload-input"
              type="file"
              accept=".mp4,.webm,video/mp4,video/webm"
              onChange={handleVideoChange}
              disabled={uploadingVideo}
              className="file-input-hidden"
            />
            <label
              htmlFor="video-upload-input"
              className={`secondary-button file-picker-label${uploadingVideo ? ' disabled' : ''}`}
            >
              {selectedVideo ? 'Choose Different Video' : 'Choose Video'}
            </label>

            {selectedVideo && (
              <div className="upload-preview-row">
                <div className="upload-meta">
                  <p className="upload-filename">{selectedVideo.name}</p>
                  <p className="field-hint">
                    {formatFileSize(selectedVideo.size)}
                  </p>
                </div>
                <div className="upload-actions">
                  <button
                    type="button"
                    className="primary-button upload-submit-button"
                    onClick={handleVideoUpload}
                    disabled={uploadingVideo}
                  >
                    {uploadingVideo ? 'Uploading…' : 'Upload Video'}
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => {
                      clearVideoSelection()
                      setVideoError('')
                    }}
                    disabled={uploadingVideo}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {videos.length === 0 ? (
            <p className="empty-state">No videos uploaded yet.</p>
          ) : (
            <div className="video-grid">
              {videos.map((video) => (
                <article key={video.id} className="video-card">
                  <video
                    src={video.url}
                    controls
                    preload="metadata"
                    className="video-player"
                  />
                  <div className="video-meta">
                    <p className="upload-filename">{video.original_filename}</p>
                    <p className="field-hint">{formatDate(video.created_at)}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="info-grid">
          <div className="info-item">
            <span className="info-label">Account Status</span>
            <span className="info-value">{summary.account_status}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Authentication</span>
            <span className="info-value">{summary.auth_method}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Profile Image</span>
            <span className="info-value">{summary.profile_image_status}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Member Since</span>
            <span className="info-value">{formatDate(user.created_at)}</span>
          </div>
        </div>
      </section>
    </main>
  )
}

export default Dashboard
