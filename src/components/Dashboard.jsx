import { useMemo, useRef, useState } from 'react'
import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import Plotly from 'plotly.js/dist/plotly'
import FileUploader from './FileUploader'
import DataTable from './DataTable'
import ChartPanel from './ChartPanel'
import StatsPanel from './StatsPanel'
import {
  applyFilterAndSort,
  getCategoricalColumns,
  getColumnType,
  getNumericColumns,
  normalizeData,
} from '../utils/dataHelpers'

const EMPTY_FILTER = {
  column: '',
  operator: 'contains',
  value: '',
}

const CHART_TYPE_OPTIONS = [
  { value: 'scatter', label: 'Точечный' },
  { value: 'line', label: 'Линейный' },
  { value: 'bar', label: 'Столбчатый' },
  { value: 'histogram', label: 'Гистограмма' },
  { value: 'box', label: 'Ящик с усами' },
  { value: 'heatmap', label: 'Тепловая карта' },
]

const AGGREGATION_OPTIONS = [
  { value: 'none', label: 'Без агрегации' },
  { value: 'avg', label: 'Среднее по X' },
  { value: 'sum', label: 'Сумма по X' },
  { value: 'count', label: 'Количество по X' },
  { value: 'min', label: 'Минимум по X' },
  { value: 'max', label: 'Максимум по X' },
]

function Dashboard({ datasets, loadDemoDataset, onLogout, user }) {
  const [rawData, setRawData] = useState([])
  const [columns, setColumns] = useState([])
  const [xColumn, setXColumn] = useState('')
  const [yColumn, setYColumn] = useState('')
  const [zColumn, setZColumn] = useState('')
  const [chartType, setChartType] = useState('scatter')
  const [colorColumn, setColorColumn] = useState('')
  const [aggregation, setAggregation] = useState('none')
  const [markerSize, setMarkerSize] = useState(9)
  const [maxPoints, setMaxPoints] = useState(2000)
  const [filter, setFilter] = useState(EMPTY_FILTER)
  const [sortColumn, setSortColumn] = useState('')
  const [sortDirection, setSortDirection] = useState('asc')
  const [fileName, setFileName] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [selectedDatasetId, setSelectedDatasetId] = useState('')
  const [datasetStatus, setDatasetStatus] = useState('')
  const [datasetError, setDatasetError] = useState('')
  const [datasetLoading, setDatasetLoading] = useState(false)

  const chartRef = useRef(null)
  const reportRef = useRef(null)
  const plotInstanceRef = useRef(null)

  const numericColumns = useMemo(
    () => getNumericColumns(rawData, columns),
    [rawData, columns],
  )

  const categoricalColumns = useMemo(
    () => getCategoricalColumns(rawData, columns),
    [rawData, columns],
  )

  const filteredData = useMemo(
    () => applyFilterAndSort(rawData, filter, sortColumn, sortDirection),
    [rawData, filter, sortColumn, sortDirection],
  )

  const activeFilterType = useMemo(
    () => getColumnType(rawData, filter.column),
    [rawData, filter.column],
  )

  const handleDataLoaded = (loadedData, nextFileName = '') => {
    const normalizedData = normalizeData(loadedData)
    const nextColumns = normalizedData.length ? Object.keys(normalizedData[0]) : []
    const nextNumericColumns = getNumericColumns(normalizedData, nextColumns)

    setRawData(normalizedData)
    setColumns(nextColumns)
    setFileName(nextFileName)
    setErrorMessage('')
    setDatasetError('')
    setDatasetStatus(nextFileName ? `Загружен набор: ${nextFileName}` : '')
    setFilter({
      column: nextColumns[0] || '',
      operator: getColumnType(normalizedData, nextColumns[0]) === 'number' ? '>' : 'contains',
      value: '',
    })
    setSortColumn(nextColumns[0] || '')
    setSortDirection('asc')
    setXColumn(nextColumns[0] || '')
    setYColumn(nextNumericColumns[0] || nextColumns[1] || nextColumns[0] || '')
    setZColumn(nextNumericColumns[1] || nextNumericColumns[0] || '')
    setColorColumn('')
    setAggregation('none')
  }

  const handleLoadError = (message) => {
    setErrorMessage(message)
  }

  const handleFilterColumnChange = (column) => {
    setFilter({
      column,
      operator: getColumnType(rawData, column) === 'number' ? '>' : 'contains',
      value: '',
    })
  }

  const handleDemoLoad = async () => {
    const selectedDataset = datasets.find(
      (dataset) => String(dataset.id) === String(selectedDatasetId),
    )

    if (!selectedDataset) {
      setDatasetError('Сначала выберите тестовый набор.')
      setDatasetStatus('')
      return
    }

    setDatasetLoading(true)
    setDatasetError('')
    setDatasetStatus('')

    try {
      const dataset = await loadDemoDataset(selectedDataset)
      handleDataLoaded(dataset.data, dataset.title)
      setDatasetStatus(`Тестовый набор "${dataset.title}" загружен.`)
    } catch (error) {
      setDatasetError(error.message)
    } finally {
      setDatasetLoading(false)
    }
  }

  const exportChartToPng = async () => {
    if (!chartRef.current) {
      return
    }

    const canvas = await html2canvas(chartRef.current, {
      backgroundColor: '#f7f1e8',
      scale: 2,
    })

    const link = document.createElement('a')
    link.download = `${fileName || 'chart'}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  const exportReportToPdf = async () => {
    if (!reportRef.current) {
      return
    }

    const canvas = await html2canvas(reportRef.current, {
      backgroundColor: '#f7f1e8',
      scale: 2,
    })

    const imageData = canvas.toDataURL('image/png')
    const pdf = new jsPDF({
      orientation: canvas.width > canvas.height ? 'landscape' : 'portrait',
      unit: 'px',
      format: [canvas.width, canvas.height],
    })

    pdf.addImage(imageData, 'PNG', 0, 0, canvas.width, canvas.height)
    pdf.save(`${fileName || 'report'}.pdf`)
  }

  const exportChartToSvg = async () => {
    if (!plotInstanceRef.current) {
      return
    }

    await Plotly.downloadImage(plotInstanceRef.current, {
      format: 'svg',
      filename: fileName || 'chart',
    })
  }

  const filterOperators =
    activeFilterType === 'number'
      ? [
          { value: '>', label: '>' },
          { value: '>=', label: '>=' },
          { value: '<', label: '<' },
          { value: '<=', label: '<=' },
          { value: '=', label: '=' },
        ]
      : [
          { value: 'contains', label: 'Содержит' },
          { value: 'equals', label: 'Совпадает' },
          { value: 'startsWith', label: 'Начинается с' },
        ]

  return (
    <div className="app">
      <div className="app-background" />

      <header className="hero">
        <div>
          <p className="eyebrow">Рабочая панель анализа</p>
          <h1>Визуализатор научных данных</h1>
          <p className="hero-copy">
            Загружайте собственные таблицы или выбирайте демонстрационные наборы,
            которые администратор добавил через Django admin. Все данные и API
            доступны только после авторизации.
          </p>
          <div className="hero-actions">
            <div className="user-pill">Пользователь: {user.username}</div>
            <button className="ghost-button logout-button" type="button" onClick={onLogout}>
              Выйти
            </button>
          </div>
        </div>

        <div className="hero-metrics">
          <div className="metric-card">
            <span>Строк после обработки</span>
            <strong>{filteredData.length}</strong>
            <small>{rawData.length ? `из ${rawData.length} загруженных` : 'данные ещё не загружены'}</small>
          </div>
          <div className="metric-card">
            <span>Найдено колонок</span>
            <strong>{columns.length}</strong>
            <small>{fileName || 'файл не выбран'}</small>
          </div>
          <div className="metric-card">
            <span>Числовые поля</span>
            <strong>{numericColumns.length}</strong>
            <small>{yColumn ? `ось Y: ${yColumn}` : 'ось Y пока не выбрана'}</small>
          </div>
          <div className="metric-card">
            <span>Тестовые наборы</span>
            <strong>{datasets.length}</strong>
            <small>доступно из админки</small>
          </div>
        </div>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <section className="panel control-panel">
            <div className="panel-heading">
              <p className="panel-kicker">Демо-данные</p>
              <h3>Выбор тестового набора</h3>
            </div>

            <label htmlFor="demo-dataset">Набор из админки</label>
            <select
              id="demo-dataset"
              value={selectedDatasetId}
              onChange={(event) => setSelectedDatasetId(event.target.value)}
              disabled={!datasets.length || datasetLoading}
            >
              <option value="">Выберите набор</option>
              {datasets.map((dataset) => (
                <option key={dataset.id} value={dataset.id}>
                  {dataset.title} ({dataset.rowCount} строк{dataset.source === 'public' ? ', встроенный' : ', admin'})
                </option>
              ))}
            </select>

            <button
              className="secondary-button filter-reset-button"
              type="button"
              onClick={handleDemoLoad}
              disabled={!datasets.length || datasetLoading}
            >
              {datasetLoading ? 'Загрузка...' : 'Загрузить тестовые данные'}
            </button>

            {selectedDatasetId ? (
              <p className="hint">
                {datasets.find((dataset) => String(dataset.id) === String(selectedDatasetId))
                  ?.description || 'Описание для выбранного набора не указано.'}
              </p>
            ) : null}
            {datasetStatus ? <p className="hint">{datasetStatus}</p> : null}
            {datasetError ? <p className="error-text">{datasetError}</p> : null}
          </section>

          <FileUploader
            fileName={fileName}
            rowCount={rawData.length}
            errorMessage={errorMessage}
            onDataLoaded={handleDataLoaded}
            onError={handleLoadError}
          />

          <section className="panel control-panel">
            <div className="panel-heading">
              <p className="panel-kicker">График</p>
              <h3>Настройка визуализации</h3>
            </div>

            <label htmlFor="chart-type">Тип графика</label>
            <select
              id="chart-type"
              value={chartType}
              onChange={(e) => setChartType(e.target.value)}
            >
              {CHART_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <label htmlFor="x-column">Ось X</label>
            <select
              id="x-column"
              value={xColumn}
              onChange={(e) => setXColumn(e.target.value)}
              disabled={!columns.length}
            >
              <option value="">Выберите колонку</option>
              {columns.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>

            <label htmlFor="y-column">Ось Y</label>
            <select
              id="y-column"
              value={yColumn}
              onChange={(e) => setYColumn(e.target.value)}
              disabled={!numericColumns.length}
            >
              <option value="">Выберите числовую колонку</option>
              {numericColumns.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>

            {chartType === 'heatmap' ? (
              <>
                <label htmlFor="z-column">Интенсивность Z</label>
                <select
                  id="z-column"
                  value={zColumn}
                  onChange={(e) => setZColumn(e.target.value)}
                  disabled={!numericColumns.length}
                >
                  <option value="">Выберите числовую колонку</option>
                  {numericColumns.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </select>
              </>
            ) : null}

            <label htmlFor="color-column">Группировка по цвету</label>
            <select
              id="color-column"
              value={colorColumn}
              onChange={(e) => setColorColumn(e.target.value)}
              disabled={!categoricalColumns.length}
            >
              <option value="">Без группировки</option>
              {categoricalColumns.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>

            <label htmlFor="aggregation">Агрегация</label>
            <select
              id="aggregation"
              value={aggregation}
              onChange={(e) => setAggregation(e.target.value)}
            >
              {AGGREGATION_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <label htmlFor="marker-size">Размер маркеров</label>
            <input
              id="marker-size"
              type="number"
              min="4"
              max="20"
              value={markerSize}
              onChange={(e) => setMarkerSize(Number(e.target.value) || 9)}
            />

            <label htmlFor="max-points">Максимум точек на графике</label>
            <input
              id="max-points"
              type="number"
              min="100"
              max="10000"
              step="100"
              value={maxPoints}
              onChange={(e) => setMaxPoints(Number(e.target.value) || 2000)}
            />
          </section>

          <section className="panel control-panel">
            <div className="panel-heading">
              <p className="panel-kicker">Фильтр</p>
              <h3>Фильтрация данных</h3>
            </div>

            <label htmlFor="filter-column">Колонка</label>
            <select
              id="filter-column"
              value={filter.column}
              onChange={(e) => handleFilterColumnChange(e.target.value)}
              disabled={!columns.length}
            >
              <option value="">Без фильтра</option>
              {columns.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>

            <label htmlFor="filter-operator">Оператор</label>
            <select
              id="filter-operator"
              value={filter.operator}
              onChange={(e) =>
                setFilter((current) => ({ ...current, operator: e.target.value }))
              }
              disabled={!filter.column}
            >
              {filterOperators.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <label htmlFor="filter-value">Значение</label>
            <input
              id="filter-value"
              type={activeFilterType === 'number' ? 'number' : 'text'}
              value={filter.value}
              onChange={(e) =>
                setFilter((current) => ({ ...current, value: e.target.value }))
              }
              placeholder={activeFilterType === 'number' ? 'Например 20' : 'Введите текст'}
              disabled={!filter.column}
            />

            <button
              className="ghost-button filter-reset-button"
              type="button"
              onClick={() =>
                setFilter({
                  column: columns[0] || '',
                  operator:
                    getColumnType(rawData, columns[0]) === 'number' ? '>' : 'contains',
                  value: '',
                })
              }
              disabled={!columns.length}
            >
              Сбросить фильтр
            </button>
          </section>

          <section className="panel control-panel">
            <div className="panel-heading">
              <p className="panel-kicker">Сортировка</p>
              <h3>Сортировка</h3>
            </div>

            <label htmlFor="sort-column">Колонка</label>
            <select
              id="sort-column"
              value={sortColumn}
              onChange={(e) => setSortColumn(e.target.value)}
              disabled={!columns.length}
            >
              <option value="">Без сортировки</option>
              {columns.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>

            <label htmlFor="sort-direction">Направление</label>
            <select
              id="sort-direction"
              value={sortDirection}
              onChange={(e) => setSortDirection(e.target.value)}
              disabled={!sortColumn}
            >
              <option value="asc">По возрастанию</option>
              <option value="desc">По убыванию</option>
            </select>
          </section>

          <section className="panel export-panel">
            <div className="panel-heading">
              <p className="panel-kicker">Экспорт</p>
              <h3>Экспорт результата</h3>
            </div>
            <div className="button-row">
              <button
                className="primary-button export-button"
                type="button"
                onClick={exportChartToPng}
                disabled={!filteredData.length}
              >
                Скачать PNG
              </button>
              <button
                className="svg-button export-button"
                type="button"
                onClick={exportChartToSvg}
                disabled={!filteredData.length}
              >
                Скачать SVG
              </button>
              <button
                className="pdf-button export-button"
                type="button"
                onClick={exportReportToPdf}
                disabled={!filteredData.length}
              >
                Скачать PDF
              </button>
            </div>
          </section>
        </aside>

        <main className="content" ref={reportRef}>
          <ChartPanel
            aggregation={aggregation}
            chartRef={chartRef}
            chartType={chartType}
            colorColumn={colorColumn}
            data={filteredData}
            markerSize={markerSize}
            maxPoints={maxPoints}
            onPlotReady={(graphDiv) => {
              plotInstanceRef.current = graphDiv
            }}
            xColumn={xColumn}
            yColumn={yColumn}
            zColumn={zColumn}
          />

          <StatsPanel
            columns={columns}
            data={filteredData}
            xColumn={xColumn}
            yColumn={yColumn}
          />

          <DataTable
            columns={columns}
            data={filteredData}
            fileName={fileName}
            sortColumn={sortColumn}
            sortDirection={sortDirection}
          />
        </main>
      </div>
    </div>
  )
}

export default Dashboard
