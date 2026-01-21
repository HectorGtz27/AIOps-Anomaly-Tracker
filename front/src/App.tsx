import { BrowserRouter} from "react-router-dom"
import { AppRoutes } from "@/routes/Routes"
import MainLayout from "./Layouts/MainLayout"
import { AuthProvider } from "./contexts/AuthContext"

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <MainLayout>
          <AppRoutes/>
        </MainLayout>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App