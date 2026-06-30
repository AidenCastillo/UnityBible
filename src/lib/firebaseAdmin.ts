// import admin, { cert, getApps } from "firebase-admin"
// import { getAuth } from "firebase-admin/auth"
// import { getFirestore } from "firebase-admin/firestore"

// const app = getApps().length === 0 
//     ? admin.initializeApp({
//     credential: cert({
//         projectId: process.env.ADMIN_PROJECT_ID,
//         privateKey: process.env.ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n"),
//         clientEmail: process.env.ADMIN_CLIENT_EMAIL
//     }),
//     databaseURL: process.env.ADMIN_DATABASE_URL
// })
// : getApps()[0]

// export const dbAdmin = getFirestore()
// export const authAdmin = getAuth(app)
