import Auth from "@/hooks/useAuth";
import { Button } from "./ui/button";

const LoginButton = () => {
  const { loginWithRedirect } = Auth.useAuth();
  return (
    <Button size="lg" className="h-12 w-full text-base" onClick={() => loginWithRedirect()}>
      Log In
    </Button>
  );
};

export default LoginButton;
