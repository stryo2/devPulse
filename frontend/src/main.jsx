import ReactDOM from "react-dom/client"
import { BrowserRouter } from "react-router-dom"
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import App from "./App"
// Tokens first: every other stylesheet is written against them.
import "./index.css"
import "./styles/components.css"
import "./styles/charts.css"
import "./styles/shell.css"
import "./styles/pages.css"
import "./styles/auth.css"
import "./styles/landing.css"

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
)
