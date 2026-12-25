import { useEffect, useState } from "react";
import { IconGradients } from "@/components/base/IconGradients";
import { PreviewControl } from "@/components/preview/PreviewControl";
import { ToastStack } from "@/components/shared/ToastStack";
import { runTransition } from "@/lib/motion";
import { useTheme } from "@/lib/useTheme";
import { AdminShell } from "@/screens/admin/AdminShell";
import { AuthScreen } from "@/screens/auth/AuthScreen";
import { BusinessShell } from "@/screens/business/BusinessShell";
import { CustomerShell } from "@/screens/customer/CustomerShell";
import { authService } from "@/services/api";
import { getCurrentRole, useDb } from "@/services/store";
import type { Role } from "@/types/domain";

export default function App() {
  const db = useDb();
  const activeRole = getCurrentRole(db);
  const [theme, toggleTheme] = useTheme();
  const [authVisible, setAuthVisible] = useState(false);
  const [startOnboarding, setStartOnboarding] = useState(false);

  const showAuth = authVisible || activeRole === null;

  const switchRole = (role: Role, onboarding = false) => {
    runTransition(
      role === "customer" ? "back" : "forward",
      () => {
        authService.switchRole(role);
        setAuthVisible(false);
        setStartOnboarding(onboarding);
      },
      () => window.scrollTo(0, 0),
    );
  };

  const handleOpenAuth = () => {
    runTransition(
      "forward",
      () => setAuthVisible(true),
      () => window.scrollTo(0, 0),
    );
  };

  const handleAuthenticated = (needsOnboarding: boolean) => {
    runTransition(
      "forward",
      () => {
        setAuthVisible(false);
        setStartOnboarding(needsOnboarding);
      },
      () => window.scrollTo(0, 0),
    );
  };

  const isAdmin = !showAuth && activeRole === "admin";
  useEffect(() => {
    if (!isAdmin && location.hash.startsWith("#/admin/"))
      history.replaceState(null, "", location.pathname + location.search);
  }, [isAdmin]);

  return (
    <>
      <IconGradients />
      {!isAdmin && <ToastStack />}

      {isAdmin ? (
        <AdminShell
          theme={theme}
          onToggleTheme={toggleTheme}
          onSwitchToCustomer={() => switchRole("customer")}
          onLoggedOut={() => setAuthVisible(true)}
          onSelectRole={switchRole}
          onOpenAuth={handleOpenAuth}
        />
      ) : (
        <div className="relative mx-auto min-h-dvh w-full max-w-app overflow-x-clip bg-bg bg-gradient-page text-text">
          {showAuth && (
            <AuthScreen
              onAuthenticated={handleAuthenticated}
              onCancel={activeRole ? () => setAuthVisible(false) : undefined}
            />
          )}

          {!showAuth && activeRole === "customer" && (
            <CustomerShell
              theme={theme}
              onToggleTheme={toggleTheme}
              onSwitchToBusiness={() => switchRole("business")}
              onStartOnboarding={() => switchRole("business", true)}
              onLoggedOut={() => setAuthVisible(true)}
            />
          )}

          {!showAuth && (activeRole === "business" || activeRole === "staff") && (
            <BusinessShell
              key={`${activeRole}-${startOnboarding}`}
              isStaff={activeRole === "staff"}
              startOnboarding={startOnboarding}
              theme={theme}
              onToggleTheme={toggleTheme}
              onSwitchToCustomer={() => switchRole("customer")}
              onLoggedOut={() => setAuthVisible(true)}
            />
          )}
        </div>
      )}

      {!isAdmin && (
        <PreviewControl
          activeRole={showAuth ? null : activeRole}
          onSelectRole={(role) => switchRole(role)}
          onOpenAuth={handleOpenAuth}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      )}
    </>
  );
}
