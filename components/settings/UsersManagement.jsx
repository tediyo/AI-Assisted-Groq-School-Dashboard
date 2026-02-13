'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { getSchoolUsers, addUserToSchool, updateUserRole, removeUserFromSchool } from '@/services/schools'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'

// Simple inline spinner component
const Spinner = ({ size = 'md', text }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
  }
  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className={`${sizeClasses[size]} border-2 border-gray-300 border-t-gray-900 rounded-full animate-spin`}></div>
      {text && <div className="text-sm text-gray-600">{text}</div>}
    </div>
  )
}

const roleLabels = {
  owner: 'Owner',
  admin: 'Admin',
  manager: 'Manager',
  reviewer: 'Reviewer',
  guest: 'Guest',
}

const roleColors = {
  owner: 'bg-purple-100 text-purple-800',
  admin: 'bg-blue-100 text-blue-800',
  manager: 'bg-green-100 text-green-800',
  reviewer: 'bg-yellow-100 text-yellow-800',
  guest: 'bg-gray-100 text-gray-800',
}

export default function UsersManagement() {
  const { schoolId, user: currentUser, role: currentRole } = useAuth()

  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [addingUser, setAddingUser] = useState(false)
  const [newUserEmail, setNewUserEmail] = useState('')
  const [newUserRole, setNewUserRole] = useState('admin')

  const canManageUsers = currentRole === 'owner' || currentRole === 'admin'

  useEffect(() => {
    if (schoolId) {
      fetchUsers()
    }
  }, [schoolId])

  const fetchUsers = async () => {
    if (!schoolId) return

    setLoading(true)
    setError('')
    try {
      const schoolUsers = await getSchoolUsers(schoolId)
      setUsers(schoolUsers || [])
    } catch (err) {
      console.error('Error fetching users:', err)
      setError(err.message || 'Failed to fetch users')
    } finally {
      setLoading(false)
    }
  }

  const handleAddUser = async (e) => {
    e.preventDefault()
    if (!schoolId || !newUserEmail.trim()) return

    setAddingUser(true)
    setError('')
    setSuccess('')

    try {
      await addUserToSchool(newUserEmail.trim(), schoolId, newUserRole)
      setSuccess(`User ${newUserEmail} has been added to the school`)
      setNewUserEmail('')
      setNewUserRole('admin')
      setShowAddForm(false)
      await fetchUsers()
    } catch (err) {
      console.error('Error adding user:', err)
      setError(err.message || 'Failed to add user')
    } finally {
      setAddingUser(false)
    }
  }

  const handleUpdateRole = async (userId, newRole) => {
    if (!schoolId) return

    setError('')
    setSuccess('')

    try {
      await updateUserRole(userId, schoolId, newRole)
      setSuccess('User role updated successfully')
      await fetchUsers()
    } catch (err) {
      console.error('Error updating role:', err)
      setError(err.message || 'Failed to update user role')
    }
  }

  const handleRemoveUser = async (userId, userEmail) => {
    if (!schoolId) return
    if (!confirm(`Are you sure you want to remove ${userEmail} from this school?`)) return

    setError('')
    setSuccess('')

    try {
      await removeUserFromSchool(userId, schoolId)
      setSuccess('User removed from school successfully')
      await fetchUsers()
    } catch (err) {
      console.error('Error removing user:', err)
      setError(err.message || 'Failed to remove user')
    }
  }

  const isCurrentUser = (userId) => {
    return currentUser?.id === userId
  }

  if (!schoolId) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
        <div className="text-gray-600">No school found. Please create a school first.</div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-1">Team Members</h2>
          <p className="text-sm text-gray-600">
            Manage users who have access to your school dashboard
          </p>
        </div>
        {canManageUsers && (
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            {showAddForm ? 'Cancel' : '+ Add User'}
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded text-sm">
          {success}
        </div>
      )}

      {showAddForm && canManageUsers && (
        <form onSubmit={handleAddUser} className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                User Email
              </label>
              <Input
                type="email"
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                placeholder="user@example.com"
                required
                disabled={addingUser}
              />
              <p className="mt-1 text-xs text-gray-500">
                The user must already have an account. They will be added to this school.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Role
              </label>
              <Select
                value={newUserRole}
                onChange={(e) => setNewUserRole(e.target.value)}
                disabled={addingUser}
              >
                {Object.entries(roleLabels).map(([value, label]) => {
                  // Only owners can create other owners
                  if (value === 'owner' && currentRole !== 'owner') {
                    return null
                  }
                  return (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  )
                })}
              </Select>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false)
                  setNewUserEmail('')
                  setError('')
                }}
                className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                disabled={addingUser}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={addingUser}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {addingUser ? 'Adding...' : 'Add User'}
              </button>
            </div>
          </div>
        </form>
      )}

      {loading ? (
        <div className="py-8">
          <Spinner size="md" text="Loading users..." />
        </div>
      ) : users.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No users found. {canManageUsers && 'Add your first team member above.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-4 py-3.5 font-semibold text-gray-700 uppercase text-xs tracking-wider bg-gray-50/50">
                  Email
                </th>
                <th className="px-4 py-3.5 font-semibold text-gray-700 uppercase text-xs tracking-wider bg-gray-50/50">
                  Name
                </th>
                <th className="px-4 py-3.5 font-semibold text-gray-700 uppercase text-xs tracking-wider bg-gray-50/50">
                  Role
                </th>
                <th className="px-4 py-3.5 font-semibold text-gray-700 uppercase text-xs tracking-wider bg-gray-50/50">
                  Joined
                </th>
                <th className="px-4 py-3.5 font-semibold text-gray-700 uppercase text-xs tracking-wider bg-gray-50/50">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((user) => (
                <tr
                  key={user.id}
                  className="hover:bg-gray-50/80 transition-colors duration-150"
                >
                  <td className="px-4 py-3.5 text-gray-800">
                    <div className="font-medium text-gray-900">{user.email}</div>
                  </td>
                  <td className="px-4 py-3.5 text-gray-800">
                    <div className="text-gray-600">{user.full_name || '—'}</div>
                  </td>
                  <td className="px-4 py-3.5 text-gray-800">
                    <div className="flex items-center gap-2">
                      {canManageUsers && !isCurrentUser(user.user_id) ? (
                        <Select
                          value={user.role}
                          onChange={(e) => handleUpdateRole(user.user_id, e.target.value)}
                          className="text-xs py-1 px-2"
                        >
                          {Object.entries(roleLabels).map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </Select>
                      ) : (
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            roleColors[user.role] || roleColors.guest
                          }`}
                        >
                          {roleLabels[user.role] || user.role}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-gray-800">
                    <div className="text-sm text-gray-600">
                      {new Date(user.created_at).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-gray-800">
                    <div className="flex items-center gap-2">
                      {canManageUsers && !isCurrentUser(user.user_id) && (
                        <button
                          onClick={() => handleRemoveUser(user.user_id, user.email)}
                          className="text-red-600 hover:text-red-800 text-sm font-medium"
                        >
                          Remove
                        </button>
                      )}
                      {isCurrentUser(user.user_id) && (
                        <span className="text-sm text-gray-400">You</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

