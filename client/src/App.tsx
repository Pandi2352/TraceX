import { useRoutes } from "react-router-dom";
import { routes } from "./routes";
import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";

export default function App() {
  const element = useRoutes(routes);

  return (
    <AuthProvider>
      <ThemeProvider>
        {element}
      </ThemeProvider>
    </AuthProvider>
  );
}
