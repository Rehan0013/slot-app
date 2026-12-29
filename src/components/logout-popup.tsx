import React, { useState } from "react";
import { LogOut } from "lucide-react-native";
import { ConfirmPopup } from "@/components/confirm-popup";
import { useAuth } from "@/providers/auth-provider";
import { useAppTheme } from "@/providers/theme-provider";

export interface LogoutPopupProps {
  visible: boolean;
  onClose: () => void;
}

export function LogoutPopup({ visible, onClose }: LogoutPopupProps) {
  const { user, signOut } = useAuth();
  const { palette } = useAppTheme();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const displayName = user?.name || user?.username || "Trader";
  const details = [
    { label: "Account", value: displayName },
    ...(user?.username ? [{ label: "Username", value: `@${user.username}` }] : []),
    { label: "Action", value: "End Session", accent: true },
  ];

  const handleConfirmLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await signOut();
      onClose();
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <ConfirmPopup
      visible={visible}
      tone="danger"
      badge="SESSION"
      title="Log Out Session?"
      message="Ending your current session will lock your portfolio and require signing back in."
      details={details}
      confirmLabel="Log Out"
      cancelLabel="Cancel"
      loading={isLoggingOut}
      icon={<LogOut size={20} color={palette.error} />}
      onConfirm={() => {
        void handleConfirmLogout();
      }}
      onCancel={onClose}
    />
  );
}
