import PlotComponent from 'react-plotly.js'
import { interpolateTurbo, interpolateYlGnBu } from 'd3'
import {
  aggregateByColumn,
  buildHeatmapMatrix,
  getUniqueValues,
  sampleRows,
} from '../utils/dataHelpers'

const Plot = PlotComponent.default || PlotComponent
const D3_TURBO_SCALE = [0, 0.2, 0.4, 0.6, 0.8, 1].map((step) => [
  step,
  interpolateTurbo(step),
])
const D3_HEATMAP_SCALE = [0, 0.2, 0.4, 0.6, 0.8, 1].map((step) => [
  step,
  interpolateYlGnBu(step),
])

function buildGroupedTraces({
  chartType,
  colorColumn,
  data,
  markerSize,
  xColumn,
  yColumn,
}) {
  const groupValues = colorColumn ? getUniqueValues(data, colorColumn, 8) : []
  const groupedData =
    groupValues.length > 0
      ? groupValues.map((groupValue) => ({
          name: String(groupValue),
          rows: data.filter((row) => row[colorColumn] === groupValue),
        }))
      : [{ name: '', rows: data }]

  const traceType = chartType === 'line' ? 'scatter' : chartType
  const mode = chartType === 'line' ? 'lines+markers' : 'markers'

  return groupedData.map((group, index) => {
    const rows = group.rows.filter((row) => !Number.isNaN(Number(row[yColumn])))

    return {
      name: group.name || undefined,
      x: rows.map((row) => row[xColumn]),
      y: rows.map((row) => Number(row[yColumn])),
      type: traceType,
      mode: chartType === 'bar' ? undefined : mode,
      marker: {
        size: markerSize,
      },
      line: {
        width: 3,
      },
      ...(groupValues.length > 0 ? { legendgroup: `group-${index}` } : {}),
    }
  })
}

function ChartPanel({
  aggregation,
  chartRef,
  chartType,
  colorColumn,
  data,
  markerSize,
  maxPoints,
  onPlotReady,
  xColumn,
  yColumn,
  zColumn,
}) {
  if (!data.length || !xColumn || !yColumn) {
    return (
      <section className="panel chart-panel">
        <div className="panel-heading">
          <p className="panel-kicker">График</p>
          <h3>Область визуализации</h3>
        </div>
        <p className="empty-state">
          Загрузите данные и выберите оси, чтобы построить график.
        </p>
      </section>
    )
  }

  const sampledRows =
    chartType === 'bar' || chartType === 'line'
      ? aggregateByColumn(data, xColumn, yColumn, aggregation)
      : sampleRows(data, maxPoints)

  const points = sampledRows
    .map((row) => ({
      x: row[xColumn],
      y: Number(row[yColumn]),
    }))
    .filter((point) => !Number.isNaN(point.y))

  if (!points.length && chartType !== 'heatmap') {
    return (
      <section className="panel chart-panel">
        <div className="panel-heading">
          <p className="panel-kicker">График</p>
          <h3>Область визуализации</h3>
        </div>
        <p className="empty-state">
          В выбранной колонке Y нет числовых значений после фильтрации.
        </p>
      </section>
    )
  }

  let traces = []

  if (chartType === 'histogram') {
    traces = [
      {
        x: sampledRows
          .map((row) => Number(row[yColumn]))
          .filter((value) => !Number.isNaN(value)),
        type: 'histogram',
        marker: { color: '#2f5fbf' },
      },
    ]
  } else if (chartType === 'box') {
    const boxRows = sampledRows.filter((row) => !Number.isNaN(Number(row[yColumn])))

    traces = [
      {
        x: boxRows.map((row) => row[xColumn]),
        y: boxRows.map((row) => Number(row[yColumn])),
        type: 'box',
        boxpoints: 'outliers',
        marker: { color: '#2f5fbf' },
      },
    ]
  } else if (chartType === 'heatmap') {
    const heatmap = buildHeatmapMatrix(data, xColumn, yColumn, zColumn)

    if (!heatmap) {
      return (
        <section className="panel chart-panel">
          <div className="panel-heading">
            <p className="panel-kicker">График</p>
            <h3>Область визуализации</h3>
          </div>
          <p className="empty-state">
            Для тепловой карты выберите колонки X, Y и числовую колонку Z.
          </p>
        </section>
      )
    }

    traces = [
      {
        x: heatmap.xValues,
        y: heatmap.yValues,
        z: heatmap.matrix,
        type: 'heatmap',
        colorscale: D3_TURBO_SCALE,
      },
    ]
  } else {
    traces = buildGroupedTraces({
      chartType,
      colorColumn,
      data: sampledRows,
      markerSize,
      xColumn,
      yColumn,
    })
  }

  return (
    <section className="panel chart-panel" ref={chartRef}>
      <div className="panel-heading panel-heading-inline">
        <div>
          <p className="panel-kicker">График</p>
          <h3>Область визуализации</h3>
        </div>
        <div className="mini-badge">
          {chartType === 'heatmap'
            ? 'тепловая карта'
            : `${points.length} точек из ${data.length}`}
        </div>
      </div>

      <Plot
        config={{
          displaylogo: false,
          responsive: true,
        }}
        data={[...traces]}
        layout={{
          title:
            chartType === 'heatmap'
              ? `${zColumn} по ${xColumn} и ${yColumn}`
              : chartType === 'histogram'
                ? `Распределение ${yColumn}`
                : `${yColumn} по отношению к ${xColumn}`,
          paper_bgcolor: '#ffffff',
          plot_bgcolor: '#fcfcfd',
          autosize: true,
          margin: { l: 56, r: 24, t: 64, b: 56 },
          xaxis: {
            title: chartType === 'histogram' ? yColumn : xColumn,
            gridcolor: '#e7edf5',
            zerolinecolor: '#d2dbe7',
          },
          yaxis: {
            title:
              chartType === 'histogram'
                ? 'Частота'
                : chartType === 'heatmap'
                  ? yColumn
                  : yColumn,
            gridcolor: '#e7edf5',
            zerolinecolor: '#d2dbe7',
          },
          showlegend: Boolean(colorColumn && chartType !== 'heatmap'),
        }}
        onInitialized={(_, graphDiv) => onPlotReady?.(graphDiv)}
        onUpdate={(_, graphDiv) => onPlotReady?.(graphDiv)}
        style={{ width: '100%', height: 'clamp(320px, 52vh, 460px)' }}
        useResizeHandler
      />
    </section>
  )
}

export default ChartPanel
