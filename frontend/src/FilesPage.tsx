import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Download, FileText, Trash2, UploadCloud } from 'lucide-react'
import AppShell from './components/AppShell'
import { CardListSkeleton, Spinner } from './components/Loaders'
import { formatDate } from './dates'
import {
  deleteManagedFile,
  getManagedFile,
  listManagedFiles,
  storeManagedFiles,
  type ManagedFile,
} from './files'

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
  return formatDate(value.slice(0, 10))
}

function FilesPage() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<ManagedFile[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [busyFileId, setBusyFileId] = useState<string | null>(null)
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
          setNotice(
            'Unable to load files from this browser. Check browser storage availability.',
          )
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
      setNotice(
        'Unable to upload files to this browser. Check available storage and try again.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDownload(file: ManagedFile) {
    setBusyFileId(file.id)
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
    } finally {
      setBusyFileId(null)
    }
  }

  async function handleDelete(file: ManagedFile) {
    if (!window.confirm(`Delete "${file.name}" from this browser?`)) {
      return
    }

    setBusyFileId(file.id)
    try {
      await deleteManagedFile(file.id)
      setFiles((currentFiles) =>
        currentFiles.filter((savedFile) => savedFile.id !== file.id),
      )
      setNotice('File deleted.')
    } catch {
      setNotice('Unable to delete this file from browser storage.')
    } finally {
      setBusyFileId(null)
    }
  }

  const visibleFiles = files.filter((f) =>
    f.name.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  )

  return (
    <AppShell
      isSyncing={isLoading || isSaving || busyFileId !== null}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search documents by filename..."
      searchQuery={searchQuery}
    >
      <div className="space-y-4 lg:space-y-5">
        <section className="rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6">
          <p className="text-[11px] font-bold tracking-[0.14em] text-[#232E32]/45 uppercase">
            Document Management
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#232E32] sm:text-[28px]">
            Documents & Files
          </h1>
          <p className="mt-1 text-sm text-[#232E32]/60">
            Upload, download, and manage invoices, booking references, and verification files in browser storage.
          </p>
        </section>

        <section className="rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6">
          <form
            onSubmit={handleUpload}
            className="flex flex-col gap-4 rounded-2xl border border-dashed border-[#1B47DB]/30 bg-[#94B5E3]/10 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#1B47DB]/12 text-[#1B47DB]">
                <UploadCloud className="h-5 w-5" />
              </div>
              <div>
                <label
                  htmlFor="fileUpload"
                  className="block text-sm font-bold text-[#232E32]"
                >
                  Choose one or more files
                </label>
                <input
                  id="fileUpload"
                  multiple
                  onChange={(event) => {
                    setSelectedFiles(Array.from(event.target.files ?? []))
                    setNotice('')
                  }}
                  ref={inputRef}
                  type="file"
                  className="mt-1.5 block text-xs text-[#232E32]/70 file:mr-3 file:rounded-full file:border-0 file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#1B47DB] hover:file:bg-[#EBEBEC]"
                />
              </div>
            </div>

            <button
              disabled={isSaving}
              type="submit"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#1B47DB] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1539B5] disabled:opacity-50"
            >
              {isSaving && <Spinner className="h-3.5 w-3.5" />}
              {isSaving ? 'Uploading…' : 'Upload files'}
            </button>
          </form>

          {notice && (
            <p
              aria-live="polite"
              role="status"
              className="mt-4 rounded-xl bg-[#94B5E3]/25 px-3.5 py-2.5 text-xs font-semibold text-[#1B47DB]"
            >
              {notice}
            </p>
          )}

          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#232E32]">
                Uploaded files
              </h2>
              <span className="rounded-full bg-[#EBEBEC] px-3 py-1 text-xs font-semibold text-[#232E32]">
                {visibleFiles.length}{' '}
                {visibleFiles.length === 1 ? 'file' : 'files'}
              </span>
            </div>

            {isLoading ? (
              <CardListSkeleton
                columnsClass="grid-cols-1"
                count={3}
                label="Loading files…"
              />
            ) : visibleFiles.length > 0 ? (
              <ul className="divide-y divide-[#232E32]/8 rounded-2xl border border-[#232E32]/8">
                {visibleFiles.map((file) => (
                  <li
                    key={file.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-[#EBEBEC]/30"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBEBEC] text-[#1B47DB]">
                        <FileText className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#232E32]">
                          {file.name}
                        </p>
                        <p className="text-xs text-[#232E32]/55">
                          {formatFileSize(file.size)} ·{' '}
                          {formatUploadedDate(file.uploadedAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyFileId === file.id}
                        onClick={() => void handleDownload(file)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#232E32]/12 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#232E32] hover:border-[#1B47DB] hover:text-[#1B47DB] disabled:opacity-50"
                      >
                        {busyFileId === file.id ? (
                          <Spinner className="h-3.5 w-3.5" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        Download
                      </button>
                      <button
                        type="button"
                        disabled={busyFileId === file.id}
                        onClick={() => void handleDelete(file)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#B26552]/25 bg-[#B26552]/10 px-3.5 py-1.5 text-xs font-semibold text-[#B26552] hover:bg-[#B26552]/20 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#232E32]/15 py-10 text-center">
                <p className="text-sm font-semibold text-[#232E32]">
                  No files uploaded yet.
                </p>
              </div>
            )}
          </div>

          <p className="mt-4 text-xs text-[#232E32]/45">
            File contents are stored locally in this browser, not uploaded to a server.
          </p>
        </section>
      </div>
    </AppShell>
  )
}

export default FilesPage
