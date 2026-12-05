export type ManagedFile = {
  id: string
  name: string
  type: string
  size: number
  uploadedAt: string
}

export type StoredFile = ManagedFile & {
  blob: Blob
}

const databaseName = 'train-info-files'
const objectStoreName = 'files'

function openFilesDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('File storage is not available in this browser.'))
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1)

    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(objectStoreName)) {
        request.result.createObjectStore(objectStoreName, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Unable to open browser file storage.'))
    request.onblocked = () => reject(new Error('Browser file storage is blocked by another tab.'))
  })
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Browser file request failed.'))
  })
}

function transactionComplete(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error ?? new Error('Browser file transaction failed.'))
    transaction.onabort = () => reject(transaction.error ?? new Error('Browser file transaction was aborted.'))
  })
}

export async function listManagedFiles(): Promise<ManagedFile[]> {
  const database = await openFilesDatabase()
  try {
    const transaction = database.transaction(objectStoreName, 'readonly')
    const request = transaction.objectStore(objectStoreName).getAll()
    const [storedFiles] = await Promise.all([
      requestResult<StoredFile[]>(request),
      transactionComplete(transaction),
    ])

    return storedFiles
      .map(({ blob, ...metadata }) => {
        void blob
        return metadata
      })
      .sort((left, right) => right.uploadedAt.localeCompare(left.uploadedAt))
  } finally {
    database.close()
  }
}

export async function storeManagedFiles(files: File[]): Promise<void> {
  const database = await openFilesDatabase()
  try {
    const transaction = database.transaction(objectStoreName, 'readwrite')
    const objectStore = transaction.objectStore(objectStoreName)

    for (const file of files) {
      const storedFile: StoredFile = {
        id: crypto.randomUUID(),
        name: file.name,
        type: file.type || 'application/octet-stream',
        size: file.size,
        uploadedAt: new Date().toISOString(),
        blob: file,
      }
      objectStore.put(storedFile)
    }

    await transactionComplete(transaction)
  } finally {
    database.close()
  }
}

export async function getManagedFile(id: string): Promise<StoredFile | undefined> {
  const database = await openFilesDatabase()
  try {
    const transaction = database.transaction(objectStoreName, 'readonly')
    const request = transaction.objectStore(objectStoreName).get(id)
    const [file] = await Promise.all([
      requestResult<StoredFile | undefined>(request),
      transactionComplete(transaction),
    ])
    return file
  } finally {
    database.close()
  }
}

export async function deleteManagedFile(id: string): Promise<void> {
  const database = await openFilesDatabase()
  try {
    const transaction = database.transaction(objectStoreName, 'readwrite')
    transaction.objectStore(objectStoreName).delete(id)
    await transactionComplete(transaction)
  } finally {
    database.close()
  }
}
