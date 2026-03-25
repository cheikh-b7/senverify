import { create } from "zustand"
import { persist } from "zustand/middleware"
import { authService } from "../services/auth.service"

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,

      login: async (email, password) => {
        await authService.login(email, password)
        const user = await authService.getMe()
        set({ user, isAuthenticated: true })
        return user
      },

      register: async (payload) => {
        return await authService.register(payload)
      },

      setUser: (user) => set({ user, isAuthenticated: true }),

      logout: () => {
        authService.logout()
        set({ user: null, isAuthenticated: false })
      },
    }),
    {
      name: "senverify-auth",
      partialize: (s) => ({ user: s.user, isAuthenticated: s.isAuthenticated }),
    }
  )
)