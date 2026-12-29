declare global {
  var process: {
    env: {
      EXPO_PUBLIC_API_URL?: string;
      EXPO_PUBLIC_ALLOW_CLEARTEXT?: string;
      EXPO_PUBLIC_ALLOW_DEV_SCREENSHOTS?: string;
    };
  };
}

export {};
