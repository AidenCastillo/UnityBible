"use client"

import { Group } from "@/lib/Types"
import { useState } from "react"
import styles from "./page.module.css"
import Link from "next/link"

export default function GroupList() {
    const [groups, setGroups] = useState<Group[]>([])

    useState(() => {
        async function fetchGroups() {
            const res = await fetch("/api/groups", {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`
                }
            })
            if (!res.ok) {
                console.error("Failed to fetch groups")
                return
            }
            const data = await res.json()
            setGroups(data)
        }
        fetchGroups()
    })

    return (
        <div>
            {groups.length === 0 ? (
                <p>You are not a member of any groups.</p>
            ) : (
                <ul className={styles.groupList}>
                    {groups.map((group: Group) => (
                        <li className={styles.groupItem} key={group.id}>
                            <Link href={`/groups/${group.id}`} className={styles.groupName}>
                                {group.name}
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}
