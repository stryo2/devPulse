import { createContext, useContext } from "react"

export const DashboardContext = createContext(null)

export const useDashboard = () => {
  const value = useContext(DashboardContext)

  if (!value) {
    throw new Error("useDashboard must be used inside <DashboardProvider>")
  }

  return value
}
