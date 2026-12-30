import AdminAuthProvider from "./components/AdminAuthProvider";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {

    return (
        <div className="admin-layout">
            <AdminAuthProvider>
                {children}
            </AdminAuthProvider>
        </div>
    )
};
