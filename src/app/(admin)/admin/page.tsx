"use client";

import { useEffect, useState } from "react";
import styles from "./page.module.css";
import AdminOverlay from "./AdminOverlay";

type User = {
  id: string;
  display_name: string;
  email: string;
  role: string;
};

type Group = {
  id: string;
  name: string;
  code: string;
  description: string;
};

export default function AdminPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);

  const [loading, setLoading] = useState(true);

  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);

  async function load() {
    const usersRes = await fetch("/api/admin/users", {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${localStorage.getItem("token")}`
            }
        }
    );
    const groupsRes = await fetch("/api/admin/groups", {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${localStorage.getItem("token")}`
            }
        }
    );

    console.log("Users response:", usersRes);
    console.log("Groups response:", groupsRes);
    if (!usersRes.ok) {
        console.error("Failed to fetch users:", await usersRes.text());
        return;
    }
    setUsers((await usersRes.json()).rows);
    setGroups((await groupsRes.json()).rows);

    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function updateUser() {
    if (!selectedUser) return;
    await fetch(`/api/admin/users?userId=${selectedUser.id}`, {
      method: "POST",
      headers: { 
        "Authorization": `Bearer ${localStorage.getItem("token")}`,
        "Content-Type": "application/json" },
      body: JSON.stringify(selectedUser)
    });

    await load();
    setSelectedUser(null);
  }

  async function updateGroup() {
    if (!selectedGroup) return;
    await fetch(`/api/admin/groups?groupId=${selectedGroup.id}`, {
      method: "POST",
      headers: { 
        "Authorization": `Bearer ${localStorage.getItem("token")}`,
        "Content-Type": "application/json" 
      },
      body: JSON.stringify(selectedGroup)
    });

    await load();
    setSelectedGroup(null);
  }

  if (loading) return <p>Loading...</p>;

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Admin Panel</h1>
      <p>Quickly manage users and groups.</p>

      <div className={styles.section}>
        <h2>Users</h2>
        <ul className={styles.list}>
          {users.map(u => (
            <li
              key={u.id}
              className={styles.item}
              onClick={() => setSelectedUser(u)}
            >
              {u.display_name} ({u.email}) — {u.role}
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.section}>
        <h2>Groups</h2>
        <ul className={styles.list}>
          {groups.map(g => (
            <li
              key={g.id}
              className={styles.item}
              onClick={() => setSelectedGroup(g)}
            >
              {g.name} — Code: {g.code}
            </li>
          ))}
        </ul>
      </div>

      <AdminOverlay
        visible={!!selectedUser}
        title="Edit User"
        onClose={() => setSelectedUser(null)}
      >
        {selectedUser && (
          <>
            <label>Name</label>
            <input
              className={styles.input}
              value={selectedUser.display_name}
              onChange={e =>
                setSelectedUser({ ...selectedUser, display_name: e.target.value })
              }
            />

            <label>Email</label>
            <input
              className={styles.input}
              value={selectedUser.email}
              onChange={e =>
                setSelectedUser({ ...selectedUser, email: e.target.value })
              }
            />

            <label>Role</label>
            <input
              className={styles.input}
              value={selectedUser.role}
              onChange={e =>
                setSelectedUser({ ...selectedUser, role: e.target.value })
              }
            />

            <button className={styles.primaryButton} onClick={updateUser}>
              Save Changes
            </button>
          </>
        )}
      </AdminOverlay>

      <AdminOverlay
        visible={!!selectedGroup}
        title="Edit Group"
        onClose={() => setSelectedGroup(null)}
      >
        {selectedGroup && (
          <>
            <label>Name</label>
            <input
              className={styles.input}
              value={selectedGroup.name}
              onChange={e =>
                setSelectedGroup({ ...selectedGroup, name: e.target.value })
              }
            />

            <label>Code</label>
            <input
              className={styles.input}
              value={selectedGroup.code}
              onChange={e =>
                setSelectedGroup({ ...selectedGroup, code: e.target.value })
              }
            />

            <label>Description</label>
            <textarea
              className={styles.textarea}
              value={selectedGroup.description}
              onChange={e =>
                setSelectedGroup({ ...selectedGroup, description: e.target.value })
              }
            />

            <button className={styles.primaryButton} onClick={updateGroup}>
              Save Changes
            </button>
          </>
        )}
      </AdminOverlay>
    </div>
  );
}
