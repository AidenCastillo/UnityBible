"use client"
import { useParams } from 'next/navigation'

export default function UserPage() {
    const params = useParams()
    const userId = params.user_id

    return (
        <div>
            <h1>User Page</h1>
            <p>User ID: {userId}</p>
        </div>
    )
}
