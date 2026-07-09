"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import styles from "./page.module.css"
import { User } from "@/lib/Types"
import UserDetailsModal from "./UserDetailsModal"

interface GroupJoinRequest {
  id: string
  display_name: string
  email: string
  user_id: string
  group_id: string
  status: "pending" | "approved" | "rejected"
  created_at: string
}

export default function GroupSettingsPage() {
  const params = useParams()
  const groupId = params.group_id

  const [group, setGroup] = useState(null)
  const [members, setMembers] = useState<User[]>([])
  const [user, setUser] = useState<User | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)

  const [newName, setNewName] = useState("")
  const [newCode, setNewCode] = useState("")
  const [requests, setRequests] = useState<GroupJoinRequest[]>([])
  const [newDescription, setNewDescription] = useState("")

  const [selectedUser, setSelectedUser] = useState<User | null>(null)

  async function load() {
      const token = localStorage.getItem("token")
      if (!token) {
          window.location.href = "/login"
          return
      }

      // Fetch user
      const userRes = await fetch("/api/auth/me", {
          headers: { Authorization: `Bearer ${token}` }
      })
      if (!userRes.ok) {
          localStorage.removeItem("token")
          window.location.href = "/login"
          return
      }
      const userData = await userRes.json()
      console.log("Current user:", userData)
      setUser(userData)

      // Fetch group
      const groupRes = await fetch(`/api/groups/${groupId}`, {
          headers: { Authorization: `Bearer ${token}` }
      })
      if (!groupRes.ok) {
          setLoading(false)
          return
      }
      const groupData = await groupRes.json()
      console.log("Current group:", groupData)
      setGroup(groupData)
      setNewName(groupData.name)
      setNewCode(groupData.code)
      setNewDescription(groupData.description)

      // Fetch members to check admin role
      const membersRes = await fetch(`/api/groups/${groupId}/members`, {
          headers: { Authorization: `Bearer ${token}` }
      })
      if (membersRes.ok) {
          const membersData = await membersRes.json()
          setMembers(membersData)
          for (const member of membersData) {
              console.log("Member:", member)
              if (member.id === userData.id && member.role === "admin") {
                  setIsAdmin(true)
                  break
              }
          }
      }

      // Fetch join requests
      const reqRes = await fetch(`/api/groups/${groupId}/requests`, {
          headers: { Authorization: `Bearer ${token}` }
      })
      if (reqRes.ok) {
          const reqData = await reqRes.json()
          console.log("Join requests:", reqData)
          setRequests(reqData)
      }

      setLoading(false)
  }
  // Load group + user
  useEffect(() => {
    load()
  }, [groupId, selectedUser])

  // Update group name
  async function updateName() {
    const token = localStorage.getItem("token")
    const res = await fetch(`/api/groups/${groupId}?name=${newName}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      }
    })

    if (res.ok) {
      alert("Group name updated!")
    } else {
      alert("Failed to update name.")
    }
    await load() // Refresh group data
  }

  // Update group code
  async function updateCode() {
    const token = localStorage.getItem("token")
    const res = await fetch(`/api/groups/${groupId}?code=${newCode}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      }
    })

    if (res.ok) {
      alert("Group code updated!")
    } else {
      alert("Failed to update code.")
    }
    await load() // Refresh group data
  }

  async function updateDescription() {
    const token = localStorage.getItem("token")
    const res = await fetch(`/api/groups/${groupId}?description=${newDescription}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      }
    })

    if (res.ok) {
      alert("Group description updated!")
    } else {
      alert("Failed to update description.")
    }
    await load() // Refresh group data
  }

  // Approve / reject join requests
  async function handleRequest(id: string, action: "approve" | "reject") {
    const token = localStorage.getItem("token")
    const res = await fetch(`/api/groups/${groupId}/requests?id=${id}&action=${action}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      }
    })

    if (res.ok) {
      setRequests(req => req.filter(r => r.id !== id))
    } else {
      alert("Failed to update request.")
    }
    await load() // Refresh group data
  }

  if (loading) return <p>Loading...</p>
  if (!group) return <p>Group not found.</p>
  if (!isAdmin) return <p>You do not have permission to view this page.</p>

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Group Settings</h1>

      <div className={styles.section}>
        <h2>Group Info</h2>

        <label className={styles.label}>Group Name</label>
        <input
          className={styles.input}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <button className={styles.primaryButton} onClick={updateName}>
          Update Name
        </button>

        <label className={styles.label}>Group Code</label>
        <input
          className={styles.input}
          value={newCode}
          onChange={(e) => setNewCode(e.target.value)}
        />
        <button className={styles.primaryButton} onClick={updateCode}>
          Update Code
        </button>

        <label className={styles.label}>Group Description</label>
        <textarea
          className={styles.textarea}
          value={newDescription}
          onChange={(e) => setNewDescription(e.target.value)}
        />
        <button className={styles.primaryButton} onClick={updateDescription}>
          Update Description
        </button>
      </div>

      <div className={styles.section}>
        <h2>Members</h2>
        <ul className={styles.memberList}>
          {members.map((member: any) => (
            <li key={member.id} className={styles.memberItem} onClick={() => setSelectedUser(member)}>
              {member.display_name} ({member.role})
            </li>
          ))}
        </ul>
      </div>
      
      <UserDetailsModal 
        visible={!!selectedUser}
        user={selectedUser} 
        onClose={() => setSelectedUser(null)} />

      <div className={styles.section}>
        <h2>Join Requests</h2>

        {requests.length === 0 ? (
          <p>No pending requests.</p>
        ) : (
          <ul className={styles.requestList}>
            {requests.map((req: GroupJoinRequest) => (
              <li key={req.id} className={styles.requestItem}>
                <table>
                    <tbody>
                        <tr>
                            <td>{req.display_name}</td>
                            <td>{req.email}</td>
                        </tr>
                    </tbody>
                </table>
                
                <button
                  className={styles.primaryButton}
                  onClick={() => handleRequest(req.id, "approve")}
                >
                  Approve
                </button>
                <button
                  className={styles.primaryButton}
                  onClick={() => handleRequest(req.id, "reject")}
                >
                  Reject
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
