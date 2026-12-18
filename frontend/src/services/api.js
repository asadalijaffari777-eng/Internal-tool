const API_URL = import.meta.env.VITE_API_URL

export async function loginRequest(email, password) {
    const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    })

    const data = await response.json()

    if (!response.ok) {
        throw new Error(data.message || 'Login failed')
    }

    return data
}

export async function getUsersRequest() {
    const token = localStorage.getItem('token')

    const response = await fetch(`${API_URL}/users`, {
        headers: { Authorization: `Bearer ${token}` }
    })

    const data = await response.json()

    if (!response.ok) {
        throw new Error(data.message || 'Could not load users')
    }

    return data
}

export async function createUserRequest(userData) {
    const token = localStorage.getItem('token')

    const response = await fetch(`${API_URL}/users`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(userData)
    })

    const data = await response.json()

    if (!response.ok) {
        throw new Error(data.message || 'Could not create user')
    }

    return data
}
// One shared helper for requests that need the login token
async function authRequest(path, method = 'GET', body) {
    const token = localStorage.getItem('token')

    const headers = { Authorization: `Bearer ${token}` }
    if (body) headers['Content-Type'] = 'application/json'

    const response = await fetch(`${API_URL}${path}`, {
        method: method,
        headers: headers,
        body: body ? JSON.stringify(body) : undefined
    })

    // Not logged in, token expired, or account deactivated: back to login
    if (response.status === 401) {
        localStorage.removeItem('token')
        window.location.href = '/'
        throw new Error('Please log in again')
    }

    const data = await response.json()

    if (!response.ok) {
        throw new Error(data.message || 'Request failed')
    }

    return data
}

export function getTodayRequest() {
    return authRequest('/attendance/today')
}

export function checkInRequest() {
    return authRequest('/attendance/check-in', 'POST')
}

export function checkOutRequest() {
    return authRequest('/attendance/check-out', 'POST')
}

export function startBreakRequest() {
    return authRequest('/attendance/break/start', 'POST')
}

export function endBreakRequest() {
    return authRequest('/attendance/break/end', 'POST')
}
export function getMeRequest() {
    return authRequest('/auth/me')
}
export function getSettingsRequest() {
    return authRequest('/attendance/settings')
}

export function getHistoryRequest(month) {
    return authRequest(`/attendance/history?month=${month}`)
}
export function resumeRequest() {
    return authRequest('/attendance/resume', 'POST')
}
export function changePasswordRequest(currentPassword, newPassword) {
    return authRequest('/auth/password', 'PATCH', { currentPassword, newPassword })
}
export function getAdminDayRequest(date = '') {
    return authRequest(`/attendance/admin/day?date=${date}`)
}

export function getAdminReportRequest(period) {
    return authRequest(`/attendance/admin/report?period=${period}`)
}
export function setUserStatusRequest(id, isActive) {
    return authRequest(`/users/${id}/status`, 'PATCH', { isActive })
}
export function getWeekRequest() {
    return authRequest('/attendance/week')
}