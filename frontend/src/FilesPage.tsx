import { useEffect, useRef, useState, type FormEvent } from 'react'
import AgentHeader from './AgentHeader'
import {
  deleteManagedFile,
  getManagedFile,
  listManagedFiles,
  storeManagedFiles,
  type ManagedFile,
} from './files'
import './AgentsPage.css'

function formatFileSize(size: number) {
  if (size < 1024) {
    return `${size} B`
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`
  }
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

function formatUploadedDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function FilesPage() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<ManagedFile[]>([])
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let isActive = true
    listManagedFiles()
      .then((savedFiles) => {
        if (isActive) {
          setFiles(savedFiles)
        }
      })
      .catch(() => {
        if (isActive) {
          setNotice('Unable to load files from this browser. Check browser storage availability.')
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false)
        }
      })

    return () => {
      isActive = false
    }
  }, [])

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (selectedFiles.length === 0) {
      setNotice('Choose at least one file to upload.')
      return
    }

    setIsSaving(true)
    setNotice('')
    try {
      await storeManagedFiles(selectedFiles)
      const savedFiles = await listManagedFiles()
      setFiles(savedFiles)
      setSelectedFiles([])
      if (inputRef.current) {
        inputRef.current.value = ''
      }
      setNotice('Files uploaded successfully.')
    } catch {
      setNotice('Unable to upload files to this browser. Check available storage and try again.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDownload(file: ManagedFile) {
    try {
      const storedFile = await getManagedFile(file.id)
      if (!storedFile) {
        setNotice('This file is no longer available in browser storage.')
        return
      }

      const objectUrl = URL.createObjectURL(storedFile.blob)
      const downloadLink = document.createElement('a')
      downloadLink.href = objectUrl
      downloadLink.download = storedFile.name
      document.body.append(downloadLink)
      downloadLink.click()
      downloadLink.remove()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    } catch {
      setNotice('Unable to download this file from browser storage.')
    }
  }

  async function handleDelete(file: ManagedFile) {
    if (!window.confirm(`Delete "${file.name}" from this browser?`)) {
      return
    }

    try {
      await deleteManagedFile(file.id)
      setFiles((currentFiles) => currentFiles.filter((savedFile) => savedFile.id !== file.id))
      setNotice('File deleted.')
    } catch {
      setNotice('Unable to delete this file from browser storage.')
    }
  }

  return (
    <main className="agents-page">
      <AgentHeader />

      <div className="agents-content">
        <section aria-labelledby="files-page-title" className="agents-welcome">
          <div>
            <p className="agents-eyebrow">DOCUMENT MANAGEMENT</p>
            <h1 id="files-page-title">Files</h1>
            <p>Upload, download, and manage files in this browser.</p>
          </div>
        </section>

        <section aria-labelledby="files-upload-title" className="expense-panel">
          <div className="expense-panel-heading">
            <div>
              <p className="agents-eyebrow">BROWSER STORAGE</p>
              <h2 id="files-upload-title">Upload files</h2>
            </div>
          </div>

          <form className="file-upload-form" onSubmit={handleUpload}>
            <div className="file-picker-field">
              <label htmlFor="fileUpload">Choose one or more files</label>
              <input
                id="fileUpload"
                multiple
                onChange={(event) => {
                  setSelectedFiles(Array.from(event.target.files ?? []))
                  setNotice('')
                }}
                ref={inputRef}
                type="file"
              />
            </div>
            <button className="record-save-button" disabled={isSaving} type="submit">
              {isSaving ? 'Uploading…' : 'Upload files'}
            </button>
          </form>

          {notice && <p aria-live="polite" className="file-page-notice" role="status">{notice}</p>}

          <div aria-labelledby="uploaded-files-title" className="file-list-section">
            <div className="file-list-heading">
              <h2 id="uploaded-files-title">Uploaded files</h2>
              <span>{files.length} {files.length === 1 ? 'file' : 'files'}</span>
            </div>

            {isLoading ? (
              <p className="file-empty-state">Loading files…</p>
            ) : files.length > 0 ? (
              <ul className="managed-file-list">
                {files.map((file) => (
                  <li className="managed-file-item" key={file.id}>
                    <div className="managed-file-info">
                      <strong>{file.name}</strong>
                      <span>
                        {formatFileSize(file.size)} · {formatUploadedDate(file.uploadedAt)}
                      </span>
                    </div>
                    <div className="managed-file-actions">
                      <button onClick={() => void handleDownload(file)} type="button">Download</button>
                      <button onClick={() => void handleDelete(file)} type="button">Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="file-empty-state">No files uploaded yet.</p>
            )}
          </div>
          <p className="expense-storage-note">File contents are stored locally in this browser, not uploaded to a server.</p>
        </section>
      </div>
    </main>
  )
}

export default FilesPage
