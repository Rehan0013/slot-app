import * as Keychain from "react-native-keychain";

const ACCESS_SERVICE = "com.slottracker.access-token";
const REFRESH_SERVICE = "com.slottracker.refresh-token";

export interface StoredTokens {
  accessToken: string | null;
  refreshToken: string | null;
}

export const tokenStorage = {
  async getTokens(): Promise<StoredTokens> {
    const [accessCreds, refreshCreds] = await Promise.all([
      Keychain.getGenericPassword({ service: ACCESS_SERVICE }).catch(() => false as const),
      Keychain.getGenericPassword({ service: REFRESH_SERVICE }).catch(() => false as const),
    ]);
    return {
      accessToken: accessCreds ? accessCreds.password : null,
      refreshToken: refreshCreds ? refreshCreds.password : null,
    };
  },

  async getAccessToken(): Promise<string | null> {
    const creds = await Keychain.getGenericPassword({ service: ACCESS_SERVICE }).catch(
      () => false as const
    );
    return creds ? creds.password : null;
  },

  async getRefreshToken(): Promise<string | null> {
    const creds = await Keychain.getGenericPassword({ service: REFRESH_SERVICE }).catch(
      () => false as const
    );
    return creds ? creds.password : null;
  },

  async setTokens(accessToken: string, refreshToken: string): Promise<void> {
    await Promise.all([
      Keychain.setGenericPassword("session", accessToken, { service: ACCESS_SERVICE }),
      Keychain.setGenericPassword("session", refreshToken, { service: REFRESH_SERVICE }),
    ]);
  },

  async clearTokens(): Promise<void> {
    await Promise.all([
      Keychain.resetGenericPassword({ service: ACCESS_SERVICE }).catch(() => false),
      Keychain.resetGenericPassword({ service: REFRESH_SERVICE }).catch(() => false),
    ]);
  },
};
