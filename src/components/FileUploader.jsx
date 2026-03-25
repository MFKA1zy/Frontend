import { useState } from 'react'
import { parseFile } from '../utils/parseFile'

function FileUploader({
  fileName,
  rowCount,
  errorMessage,
  onDataLoaded,
  onError,
}) {
  const [isDragActive, setIsDragActive] = useState(false)

  const processFile = async (file) => {
    if (!file) return

    try {
      const parsedData = await parseFile(file)
      onDataLoaded(parsedData, file.name)
    } catch (error) {
      console.error(error)
      onError(error.message || 'Ошибка при загрузке файла')
    }
  }

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0]
    await processFile(file)
  }

  const handleDragOver = (event) => {
    event.preventDefault()
    setIsDragActive(true)
  }

  const handleDragLeave = (event) => {
    event.preventDefault()
    setIsDragActive(false)
  }

  const handleDrop = async (event) => {
    event.preventDefault()
    setIsDragActive(false)
    const file = event.dataTransfer?.files?.[0]
    await processFile(file)
  }

  return (
    <section className="panel uploader-panel">
      <div className="panel-heading">
        <p className="panel-kicker">Источник данных</p>
        <h3>Загрузка файла</h3>
      </div>

      <label
        className={`uploader-dropzone${isDragActive ? ' is-drag-active' : ''}`}
        htmlFor="data-file"
        onDragOver={handleDragOver}
        onDragEnter={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <span className="upload-icon" aria-hidden="true">
          ↑
        </span>
        <span className="upload-title">Перетащите файл сюда</span>
        <span className="upload-copy">или выберите его вручную кнопкой ниже</span>
        <span className="upload-formats">
          Поддерживаются форматы: CSV, JSON, XLSX, XLS
        </span>
      </label>

      <label className="upload-button-wrap" htmlFor="data-file">
        <span className="upload-button">Выбрать файл</span>
        <input
          className="uploader-input"
          id="data-file"
          type="file"
          accept=".csv,.json,.xlsx,.xls"
          onChange={handleFileChange}
        />
      </label>

      <div className="uploader-meta">
        <div>
          <span>Текущий файл</span>
          <strong>{fileName || 'Файл не выбран'}</strong>
        </div>
        <div>
          <span>Загружено строк</span>
          <strong>{rowCount}</strong>
        </div>
      </div>

      {errorMessage ? <p className="error-text">{errorMessage}</p> : null}
    </section>
  )
}

export default FileUploader
