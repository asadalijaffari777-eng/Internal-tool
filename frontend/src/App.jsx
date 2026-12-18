import { Routes, Route } from 'react-router-dom'
import LoginPage from './pages/loginPage/LoginPage.jsx'
import AdminLayout from './components/adminLayout/AdminLayout.jsx'
import AdminDashboard from './pages/adminDashboard/AdminDashboard.jsx'
import EmployeesPage from './pages/employeesPage/EmployeesPage.jsx'
import AttendancePage from './pages/attendancePage/AttendancePage.jsx'
import ReportsPage from './pages/reportsPage/ReportsPage.jsx'
import EmployeeDashboard from './pages/employeeDashboard/EmployeeDashboard.jsx'
import EmployeeLayout from './components/employeeLayout/EmployeeLayout.jsx'
import MyAttendance from './pages/myAttendance/MyAttendance.jsx'
import EmployeeProfile from './pages/employeeProfile/EmployeeProfile.jsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />

      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboard />} />
        <Route path="employees" element={<EmployeesPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="reports" element={<ReportsPage />} />
      </Route>

      <Route path="/employee" element={<EmployeeLayout />}>
        <Route index element={<EmployeeDashboard />} />
        <Route path="history" element={<MyAttendance />} />
        <Route path="profile" element={<EmployeeProfile />} />
      </Route>
    </Routes>
  )
}

export default App
