function isNumericValue(value) {
  if (value === null || value === undefined || value === '') {
    return false
  }

  return !Number.isNaN(Number(value))
}

function toComparableValue(value) {
  if (value === null || value === undefined) {
    return ''
  }

  if (typeof value === 'string') {
    return value.trim()
  }

  if (typeof value === 'object') {
    return JSON.stringify(value)
  }

  return value
}

export function normalizeData(data) {
  if (!Array.isArray(data)) {
    return []
  }

  const columnSet = new Set()

  data.forEach((row) => {
    if (row && typeof row === 'object' && !Array.isArray(row)) {
      Object.keys(row).forEach((key) => {
        if (key) {
          columnSet.add(key)
        }
      })
    }
  })

  const columns = [...columnSet]

  return data
    .filter((row) => row && typeof row === 'object' && !Array.isArray(row))
    .map((row) => {
      const normalizedRow = {}

      columns.forEach((column) => {
        normalizedRow[column] = toComparableValue(row[column])
      })

      return normalizedRow
    })
}

export function getColumnType(data, column) {
  if (!column || !data.length) {
    return 'text'
  }

  const nonEmptyValues = data
    .map((row) => row[column])
    .filter((value) => value !== '' && value !== null && value !== undefined)

  if (!nonEmptyValues.length) {
    return 'text'
  }

  return nonEmptyValues.every((value) => isNumericValue(value)) ? 'number' : 'text'
}

export function getNumericColumns(data, columns) {
  if (!data.length) return []

  return columns.filter((column) => getColumnType(data, column) === 'number')
}

export function getCategoricalColumns(data, columns) {
  if (!data.length) return []

  return columns.filter((column) => getColumnType(data, column) === 'text')
}

function matchesFilter(rowValue, operator, filterValue, columnType) {
  if (filterValue === '') {
    return true
  }

  if (columnType === 'number') {
    const left = Number(rowValue)
    const right = Number(filterValue)

    if (Number.isNaN(left) || Number.isNaN(right)) {
      return false
    }

    if (operator === '>') return left > right
    if (operator === '>=') return left >= right
    if (operator === '<') return left < right
    if (operator === '<=') return left <= right
    return left === right
  }

  const left = String(rowValue ?? '').toLowerCase()
  const right = String(filterValue).toLowerCase()

  if (operator === 'equals') return left === right
  if (operator === 'startsWith') return left.startsWith(right)
  return left.includes(right)
}

export function applyFilterAndSort(data, filter, sortColumn, sortDirection) {
  let nextData = [...data]

  if (filter.column && filter.value !== '') {
    const filterType = getColumnType(data, filter.column)
    nextData = nextData.filter((row) =>
      matchesFilter(row[filter.column], filter.operator, filter.value, filterType),
    )
  }

  if (!sortColumn) {
    return nextData
  }

  const sortType = getColumnType(nextData, sortColumn)

  nextData.sort((leftRow, rightRow) => {
    const left = leftRow[sortColumn]
    const right = rightRow[sortColumn]

    if (sortType === 'number') {
      const leftNumber = Number(left)
      const rightNumber = Number(right)
      return leftNumber - rightNumber
    }

    return String(left ?? '').localeCompare(String(right ?? ''), undefined, {
      numeric: true,
      sensitivity: 'base',
    })
  })

  return sortDirection === 'desc' ? nextData.reverse() : nextData
}

export function sampleRows(data, maxPoints) {
  if (!maxPoints || data.length <= maxPoints) {
    return data
  }

  const sampled = []
  const step = (data.length - 1) / (maxPoints - 1)

  for (let index = 0; index < maxPoints; index += 1) {
    sampled.push(data[Math.round(index * step)])
  }

  return sampled
}

export function getUniqueValues(data, column, limit = 12) {
  if (!column) {
    return []
  }

  return [...new Set(data.map((row) => row[column]).filter(Boolean))].slice(0, limit)
}

function getNumericValues(data, column) {
  return data
    .map((row) => Number(row[column]))
    .filter((value) => !Number.isNaN(value))
}

export function summarizeNumericColumn(data, column) {
  const values = getNumericValues(data, column)

  if (!values.length) {
    return null
  }

  const sorted = [...values].sort((left, right) => left - right)
  const total = values.reduce((sum, value) => sum + value, 0)
  const average = total / values.length
  const variance =
    values.reduce((sum, value) => sum + (value - average) ** 2, 0) / values.length
  const middleIndex = Math.floor(sorted.length / 2)
  const median =
    sorted.length % 2 === 0
      ? (sorted[middleIndex - 1] + sorted[middleIndex]) / 2
      : sorted[middleIndex]

  return {
    count: values.length,
    min: Math.min(...values),
    max: Math.max(...values),
    average,
    median,
    total,
    stdDev: Math.sqrt(variance),
  }
}

export function countMissingValues(data, columns) {
  return data.reduce((total, row) => {
    return (
      total +
      columns.reduce((rowTotal, column) => {
        return row[column] === '' || row[column] === null || row[column] === undefined
          ? rowTotal + 1
          : rowTotal
      }, 0)
    )
  }, 0)
}

export function getCorrelation(data, xColumn, yColumn) {
  if (!xColumn || !yColumn) {
    return null
  }

  const pairs = data
    .map((row) => ({
      x: Number(row[xColumn]),
      y: Number(row[yColumn]),
    }))
    .filter((pair) => !Number.isNaN(pair.x) && !Number.isNaN(pair.y))

  if (pairs.length < 2) {
    return null
  }

  const meanX = pairs.reduce((sum, pair) => sum + pair.x, 0) / pairs.length
  const meanY = pairs.reduce((sum, pair) => sum + pair.y, 0) / pairs.length

  const numerator = pairs.reduce((sum, pair) => {
    return sum + (pair.x - meanX) * (pair.y - meanY)
  }, 0)

  const denominatorX = Math.sqrt(
    pairs.reduce((sum, pair) => sum + (pair.x - meanX) ** 2, 0),
  )
  const denominatorY = Math.sqrt(
    pairs.reduce((sum, pair) => sum + (pair.y - meanY) ** 2, 0),
  )

  if (denominatorX === 0 || denominatorY === 0) {
    return null
  }

  return numerator / (denominatorX * denominatorY)
}

export function aggregateByColumn(data, xColumn, yColumn, mode) {
  if (!xColumn || !mode || mode === 'none') {
    return data
  }

  const buckets = new Map()

  data.forEach((row) => {
    const key = row[xColumn]
    const numericValue = Number(row[yColumn])

    if (!buckets.has(key)) {
      buckets.set(key, {
        key,
        count: 0,
        sum: 0,
        min: Number.POSITIVE_INFINITY,
        max: Number.NEGATIVE_INFINITY,
      })
    }

    const bucket = buckets.get(key)

    if (!Number.isNaN(numericValue)) {
      bucket.count += 1
      bucket.sum += numericValue
      bucket.min = Math.min(bucket.min, numericValue)
      bucket.max = Math.max(bucket.max, numericValue)
    }
  })

  return [...buckets.values()].map((bucket) => {
    const average = bucket.count ? bucket.sum / bucket.count : 0
    let value = average

    if (mode === 'sum') value = bucket.sum
    if (mode === 'count') value = bucket.count
    if (mode === 'min') value = bucket.min
    if (mode === 'max') value = bucket.max

    return {
      [xColumn]: bucket.key,
      [yColumn]: Number.isFinite(value) ? value : 0,
    }
  })
}

export function buildHeatmapMatrix(data, xColumn, yColumn, zColumn) {
  if (!xColumn || !yColumn || !zColumn) {
    return null
  }

  const xValues = [...new Set(data.map((row) => row[xColumn]).filter(Boolean))]
  const yValues = [...new Set(data.map((row) => row[yColumn]).filter(Boolean))]

  if (!xValues.length || !yValues.length) {
    return null
  }

  const matrix = yValues.map(() => xValues.map(() => null))
  const buckets = new Map()

  data.forEach((row) => {
    const x = row[xColumn]
    const y = row[yColumn]
    const z = Number(row[zColumn])

    if (!x || !y || Number.isNaN(z)) {
      return
    }

    const key = `${x}::${y}`
    const bucket = buckets.get(key) || { sum: 0, count: 0 }
    bucket.sum += z
    bucket.count += 1
    buckets.set(key, bucket)
  })

  yValues.forEach((yValue, yIndex) => {
    xValues.forEach((xValue, xIndex) => {
      const bucket = buckets.get(`${xValue}::${yValue}`)
      matrix[yIndex][xIndex] = bucket ? bucket.sum / bucket.count : null
    })
  })

  return { xValues, yValues, matrix }
}
