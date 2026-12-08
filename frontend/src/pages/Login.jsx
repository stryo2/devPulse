import { useEffect } from "react"
import AuthLayout from "../components/auth/AuthLayout"
import AuthForm from "../components/auth/AuthForm"

function Login() {
  useEffect(() => {
    document.title = "Sign in · DevPulse"
  }, [])

  return (
    <AuthLayout>
      <AuthForm mode="login" />
    </AuthLayout>
  )
}

export default Login
