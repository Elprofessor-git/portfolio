import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email:    { label: "Email",    type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const adminEmail    = process.env.ADMIN_EMAIL
        const adminHashedPw = process.env.ADMIN_HASHED_PASSWORD

        if (!credentials?.email || !credentials?.password) return null
        if (credentials.email !== adminEmail) return null

        const valid = await bcrypt.compare(
          credentials.password as string,
          adminHashedPw as string
        )
        if (!valid) return null

        return { id: "1", email: adminEmail, role: "admin" }
      },
    }),
  ],
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 }, // 8h
  callbacks: {
    jwt({ token, user }) {
      if (user) token.role = (user as { role?: string }).role
      return token
    },
    session({ session, token }) {
      session.user.role = token.role as string
      return session
    },
  },
  pages: {
    signIn: "/admin/login",
    error:  "/admin/login",
  },
})
