import { auth } from "@/auth"
import { redirect } from "next/navigation"

export async function requireAdmin() {
  const session = await auth()
  if (!session || session.user.role !== "admin") {
    redirect("/admin/login")
  }
  return session
}

export async function requireAdminAPI() {
  const session = await auth()
  if (!session || session.user.role !== "admin") {
    return Response.json({ error: "Non autorisé" }, { status: 401 })
  }
  return null
}
