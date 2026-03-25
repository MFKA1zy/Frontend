import {
  countMissingValues,
  getCorrelation,
  summarizeNumericColumn,
} from '../utils/dataHelpers'

function StatsPanel({ columns, data, xColumn, yColumn }) {
  if (!data.length || !yColumn) {
    return (
      <section className="panel">
        <div className="panel-heading">
          <p className="panel-kicker">Статистика</p>
          <h3>Сводка по значениям</h3>
        </div>
        <p className="empty-state">Нет данных для расчёта статистики.</p>
      </section>
    )
  }

  const summary = summarizeNumericColumn(data, yColumn)
  const correlation = getCorrelation(data, xColumn, yColumn)
  const missingValues = countMissingValues(data, columns)

  if (!summary) {
    return (
      <section className="panel">
        <div className="panel-heading">
          <p className="panel-kicker">Статистика</p>
          <h3>Сводка по значениям</h3>
        </div>
        <p className="empty-state">
          Выбранная колонка не содержит числовых значений.
        </p>
      </section>
    )
  }

  return (
    <section className="panel stats-panel">
      <div className="panel-heading panel-heading-inline">
        <div>
          <p className="panel-kicker">Статистика</p>
          <h3>Сводка по значениям</h3>
        </div>
        <div className="mini-badge">{yColumn}</div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span>Количество</span>
          <strong>{summary.count}</strong>
        </div>
        <div className="stat-card">
          <span>Минимум</span>
          <strong>{summary.min.toFixed(2)}</strong>
        </div>
        <div className="stat-card">
          <span>Максимум</span>
          <strong>{summary.max.toFixed(2)}</strong>
        </div>
        <div className="stat-card">
          <span>Среднее</span>
          <strong>{summary.average.toFixed(2)}</strong>
        </div>
        <div className="stat-card">
          <span>Медиана</span>
          <strong>{summary.median.toFixed(2)}</strong>
        </div>
        <div className="stat-card">
          <span>Станд. отклонение</span>
          <strong>{summary.stdDev.toFixed(2)}</strong>
        </div>
        <div className="stat-card">
          <span>Сумма</span>
          <strong>{summary.total.toFixed(2)}</strong>
        </div>
        <div className="stat-card">
          <span>Пустые значения</span>
          <strong>{missingValues}</strong>
        </div>
        <div className="stat-card stat-card-wide">
          <span>Корреляция X/Y</span>
          <strong>{correlation === null ? 'недоступно' : correlation.toFixed(3)}</strong>
        </div>
      </div>
    </section>
  )
}

export default StatsPanel
