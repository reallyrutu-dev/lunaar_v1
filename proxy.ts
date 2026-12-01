
import { NextRequest, NextResponse } from "next/server"

const ALLOWED = new Set([
    "https://www.lunaar.online",
    "https://lunaar.online",
    "http://localhost:3000",
])

export function proxy(req: NextRequest) {
    const origin = req.headers.get("origin") || ""
    const headers = new Headers()

    if (ALLOWED.has(origin)) {
        headers.set("Access-Control-Allow-Origin", origin)
        headers.set("Access-Control-Allow-Credentials", "true")
        headers.set("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS")
        headers.set(
            "Access-Control-Allow-Headers",
            req.headers.get("access-control-request-headers") || "Content-Type, Authorization"
        )
        headers.set("Access-Control-Max-Age", "86400")
        headers.set("Vary", "Origin")
    }

    if (req.method === "OPTIONS") {
        return new NextResponse(null, { status: 204, headers })
    }

    const res = NextResponse.next()
    headers.forEach((value, key) => res.headers.set(key, value))
    return res
}

export const config = {
    matcher: "/api/:path*",
}