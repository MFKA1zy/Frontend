import { useEffect, useMemo, useState } from 'react'

function DataTable({ data, columns, fileName, sortColumn, sortDirection }) {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)

  useEffect(() => {
    setPage(1)
  }, [data, pageSize])

  const totalPages = Math.max(1, Math.ceil(data.length / pageSize))
  const pagedRows = useMemo(() => {
    const start = (page - 1) * pageSize
    return data.slice(start, start + pageSize)
  }, [data, page, pageSize])

  if (!data.length) {
    return (
      <section className="panel">
        <div className="panel-heading">
          <p className="panel-kicker">Таблица</p>
          <h3>Просмотр данных</h3>
        </div>
        <p className="empty-state">Нет данных для отображения.</p>
      </section>
    )
  }

  return (
    <section className="panel table-panel">
      <div className="panel-heading panel-heading-inline">
        <div>
          <p className="panel-kicker">Таблица</p>
          <h3>Просмотр данных</h3>
        </div>
        <div className="table-meta">
          <span>{fileName || 'набор данных'}</span>
          <span>
            {sortColumn
              ? `сортировка: ${sortColumn} ${sortDirection === 'asc' ? 'по возрастанию' : 'по убыванию'}`
              : 'без сортировки'}
          </span>
        </div>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pagedRows.map((row, index) => (
              <tr key={`${index + page * pageSize}-${columns[0] || 'row'}`}>
                {columns.map((col) => (
                  <td key={`${index}-${col}`}>{String(row[col] ?? '')}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="table-footer">
        <p className="hint">
          Показано {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, data.length)} из{' '}
          {data.length} строк
        </p>
        <div className="table-controls">
          <label className="table-control">
            <span>Строк на странице</span>
            <select
              value={pageSize}
              onChange={(event) => setPageSize(Number(event.target.value))}
            >
              {[10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
          <div className="pagination">
            <button
              className="ghost-button"
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page === 1}
            >
              Назад
            </button>
            <span className="page-indicator">
              {page} / {totalPages}
            </span>
            <button
              className="ghost-button"
              type="button"
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              disabled={page === totalPages}
            >
              Вперед
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default DataTable
