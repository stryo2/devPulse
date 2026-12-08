import { useEffect } from "react"
import AuthLayout from "../components/auth/AuthLayout"
import AuthForm from "../components/auth/AuthForm"

function Register() {
  useEffect(() => {
    document.title = "Create account · DevPulse"
  }, [])

  return (
    <AuthLayout>
      <AuthForm mode="register" />
    </AuthLayout>
  )
}

export default Register
