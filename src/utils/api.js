import Papa from 'papaparse'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api'

let csrfTokenPromise = null

async function readJson(response) {
  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const message = data.detail || 'Ошибка запроса к серверу.'
    throw new Error(message)
  }

  return data
}

async function getCsrfToken() {
  if (!csrfTokenPromise) {
    csrfTokenPromise = fetch(`${API_BASE_URL}/auth/csrf/`, {
      credentials: 'include',
    })
      .then(readJson)
      .then((data) => data.csrfToken)
  }

  return csrfTokenPromise
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })

  return readJson(response)
}

export async function getSession() {
  const response = await fetch(`${API_BASE_URL}/auth/session/`, {
    method: 'GET',
    credentials: 'include',
  })

  if (response.status === 401) {
    return { authenticated: false }
  }

  return readJson(response)
}

export async function loginUser(payload) {
  const csrfToken = await getCsrfToken()
  return request('/auth/login/', {
    method: 'POST',
    headers: {
      'X-CSRFToken': csrfToken,
    },
    body: JSON.stringify(payload),
  })
}

export async function registerUser(payload) {
  const csrfToken = await getCsrfToken()
  return request('/auth/register/', {
    method: 'POST',
    headers: {
      'X-CSRFToken': csrfToken,
    },
    body: JSON.stringify(payload),
  })
}

export async function logoutUser() {
  const csrfToken = await getCsrfToken()
  return request('/auth/logout/', {
    method: 'POST',
    headers: {
      'X-CSRFToken': csrfToken,
    },
    body: JSON.stringify({}),
  })
}

export async function getDemoDatasets() {
  const data = await request('/datasets/', {
    method: 'GET',
  })

  return data.results || []
}

export async function getDemoDataset(datasetId) {
  return request(`/datasets/${datasetId}/`, {
    method: 'GET',
  })
}

export async function getPublicDemoDatasets() {
  const response = await fetch('/demo-datasets/index.json', {
    method: 'GET',
  })

  return readJson(response)
}

export async function getPublicDemoDataset(dataset) {
  const response = await fetch(dataset.file, {
    method: 'GET',
  })

  if (!response.ok) {
    throw new Error('Не удалось загрузить тестовый CSV файл.')
  }

  const csvText = await response.text()
  const parsed = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: true,
  })

  if (parsed.errors?.length) {
    throw new Error('Не удалось прочитать тестовый CSV файл.')
  }

  return {
    id: dataset.id,
    title: dataset.title,
    description: dataset.description,
    data: parsed.data,
  }
}
