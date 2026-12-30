import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { ROUTE_PERMISSIONS, ROLE_PERMISSIONS, Role } from "./permissions";

export const config = {
    matcher: ["/admin/:path*"],
}


export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // Check if the route has defined permissions
    const requiredPermissions = ROUTE_PERMISSIONS[pathname];
    if (requiredPermissions) {
        const token = request.headers.get("Authorization")?.replace("Bearer ", "");
        if (!token) {
            return NextResponse.redirect(new URL("/login", request.url));
        }

        const userData = localStorage.getItem("userData"); 
        const userRole: Role | null = userData ? JSON.parse(userData).role : null;
        if (!userRole) {
            return NextResponse.redirect(new URL("/login", request.url));
        }

        const userPermissions = ROLE_PERMISSIONS[userRole];
        if (!userPermissions) {
            return NextResponse.redirect(new URL("/login", request.url));
        }

        const hasPermission = requiredPermissions.every((perm) => userPermissions.includes(perm));
        if (!hasPermission) {
            return NextResponse.redirect(new URL("/login", request.url));
        }
    }

    return NextResponse.next();
}
