import Papa from 'papaparse'
import * as XLSX from 'xlsx'

export function parseFile(file) {
  const extension = file.name.split('.').pop()?.toLowerCase()

  if (extension === 'csv') {
    return parseCSV(file)
  }

  if (extension === 'json') {
    return parseJSON(file)
  }

  if (extension === 'xlsx' || extension === 'xls') {
    return parseExcel(file)
  }

  return Promise.reject(new Error('Неподдерживаемый формат файла'))
}

function parseCSV(file) {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => resolve(results.data),
      error: (error) => reject(error),
    })
  })
}

function parseJSON(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target.result)

        if (Array.isArray(json)) {
          resolve(json)
        } else {
          reject(new Error('JSON должен содержать массив объектов'))
        }
      } catch (error) {
        reject(error)
      }
    }

    reader.onerror = () => reject(new Error('Ошибка чтения JSON'))
    reader.readAsText(file)
  })
}

function parseExcel(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target.result)
        const workbook = XLSX.read(data, { type: 'array' })
        const firstSheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[firstSheetName]
        const jsonData = XLSX.utils.sheet_to_json(worksheet)
        resolve(jsonData)
      } catch (error) {
        reject(error)
      }
    }

    reader.onerror = () => reject(new Error('Ошибка чтения Excel'))
    reader.readAsArrayBuffer(file)
  })
}
