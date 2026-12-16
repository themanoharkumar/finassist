import api from './api.js'
export const getEmployeeTasks = () => api.get('/employee/tasks').then(({ data }) => data)
export const updateEmployeeTask = (taskId, changes) => api.patch(`/employee/tasks/${encodeURIComponent(taskId)}`, changes).then(({ data }) => data)
