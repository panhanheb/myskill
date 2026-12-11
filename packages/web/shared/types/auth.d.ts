// Shape of the nuxt-auth-utils session user for the registry.
declare module '#auth-utils' {
  interface User {
    id: number
    githubId: number
    login: string
    name: string | null
    avatarUrl: string | null
    /** UI hint only; the server re-checks admin rights on every request. */
    admin: boolean
  }
}

export {}
