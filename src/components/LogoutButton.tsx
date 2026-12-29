import Auth from "@/hooks/useAuth";
import { Button } from "./ui/button";

const LogoutButton = () => {
  const { logout } = Auth.useAuth();
  return (
    <Button
      variant="outline"
      className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white focus-visible:ring-lavender"
      onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}
    >
      Log Out
    </Button>
  );
};

export default LogoutButton;
