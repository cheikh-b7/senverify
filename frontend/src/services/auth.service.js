import api from "./api"

export const authService = {
  async login(email, password) {
    const form = new URLSearchParams()
    form.append("username", email)
    form.append("password", password)
    const { data } = await api.post("/auth/login", form, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" }
    })
    localStorage.setItem("access_token", data.access_token)
    localStorage.setItem("refresh_token", data.refresh_token)
    return data
  },

  async getMe() {
    const { data } = await api.get("/auth/me")
    return data
  },

  async register(payload) {
    const { data } = await api.post("/auth/register", payload)
    return data
  },

  logout() {
    localStorage.removeItem("access_token")
    localStorage.removeItem("refresh_token")
    localStorage.removeItem("user")
  },

  isAuthenticated() {
    return !!localStorage.getItem("access_token")
  },
}