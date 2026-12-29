import { createBrowserRouter } from "react-router";
import App from "./pages/App/App";
import LoginPage from "./pages/Login/Login";
import NotFound from "./pages/NotFound";
import PrivateRoute from "./components/PrivateRoute";

const router = createBrowserRouter([
  {
    path: "/",
    element: (
      <PrivateRoute>
        <App />
      </PrivateRoute>
    ),
  },
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: '*',
    element: <NotFound />,
  }
]);

export { router };
